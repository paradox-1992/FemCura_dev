import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_BASE64_LENGTH = 8 * 1024 * 1024; // ~6MB binary

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured. Add it in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function getErrorStatus(err: unknown): number {
  if (typeof err === 'object' && err !== null && 'status' in err) {
    const status = Number((err as { status?: unknown }).status);
    if (status >= 400 && status < 600) return status;
  }
  return 500;
}

function getErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  return 'Unexpected server error while contacting Gemini.';
}

function isTransientOverloadError(err: unknown): boolean {
  const status = getErrorStatus(err);
  if (status === 503 || status === 429 || status === 502 || status === 504 || status === 408) return true;
  const msg = getErrorMessage(err).toLowerCase();
  return (
    msg.includes('503') ||
    msg.includes('high demand') ||
    msg.includes('service_unavailable') ||
    msg.includes('overloaded') ||
    msg.includes('temporarily unavailable') ||
    msg.includes('timed out') ||
    msg.includes('timeout') ||
    msg.includes('abort')
  );
}

const PRIMARY_TEXT_MODEL = 'gemini-4-hydrogen';
const FALLBACK_TEXT_MODEL = 'gemini-3.5-flash-lite';

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  // Allow Capacitor Android/iOS WebView origins to call hosted /api/* endpoints
  const ALLOWED_CAPACITOR_ORIGINS = new Set([
    'https://localhost',
    'http://localhost',
    'capacitor://localhost',
  ]);
  app.use('/api', (req, res, next) => {
    const origin = req.headers.origin;
    if (origin && ALLOWED_CAPACITOR_ORIGINS.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization,X-User-Id');
      if (req.method === 'OPTIONS') {
        return res.sendStatus(204);
      }
    }
    return next();
  });

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // Company AWS Period Chatbot & Food Photo Backend Pass-Through Proxy (avoids browser CORS blocks)
  const AWS_BACKEND_BASE_URL = (
    process.env.BACKEND_BASE_URL ||
    process.env.VITE_BACKEND_BASE_URL ||
    'https://0sez8z2d1a.execute-api.us-east-1.amazonaws.com/v1'
  ).replace(/\/+$/, '');

  async function forwardToCompanyBackend(
    endpoint: '/chat' | '/food',
    req: express.Request,
    res: express.Response,
  ) {
    try {
      const upstreamHeaders: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      const authHeader = req.headers.authorization;
      if (typeof authHeader === 'string' && authHeader.trim()) {
        upstreamHeaders.Authorization = authHeader.trim();
      }
      const userIdHeader = req.headers['x-user-id'];
      if (typeof userIdHeader === 'string' && userIdHeader.trim()) {
        upstreamHeaders['X-User-Id'] = userIdHeader.trim();
      }

      const upstreamRes = await fetch(`${AWS_BACKEND_BASE_URL}${endpoint}`, {
        method: 'POST',
        headers: upstreamHeaders,
        body: JSON.stringify(req.body ?? {}),
        signal: AbortSignal.timeout(35_000),
      });

      const retryAfter = upstreamRes.headers.get('retry-after');
      if (retryAfter) {
        res.setHeader('Retry-After', retryAfter);
      }
      const contentType = upstreamRes.headers.get('content-type') || 'application/json';
      res.setHeader('Content-Type', contentType);
      const rawBody = await upstreamRes.text();
      return res.status(upstreamRes.status).send(rawBody);
    } catch (err) {
      const isTimeout =
        err instanceof Error &&
        (err.name === 'TimeoutError' || err.name === 'AbortError' || /timeout/i.test(err.message));
      if (isTimeout) {
        return res.status(504).json({ error: 'The backend took too long to respond. Please try again.' });
      }
      return res.status(503).json({ error: 'Unable to reach the backend service right now.' });
    }
  }

  app.post('/api/backend/chat', (req, res) => {
    void forwardToCompanyBackend('/chat', req, res);
  });

  app.post('/api/backend/food', (req, res) => {
    void forwardToCompanyBackend('/food', req, res);
  });

  // 1. Luna AI Health & Cycle-Synced Nutrition Assistant (Streaming SSE)
  app.post('/api/luna/chat', async (req, res) => {
    try {
      const { message, history, contextSummary } = req.body ?? {};
      if (typeof message !== 'string' || message.trim().length === 0 || message.length > 2000) {
        return res.status(400).json({ error: 'Please enter a valid message (1–2000 characters).' });
      }

      const safeContext =
        typeof contextSummary === 'string' ? contextSummary.slice(0, 1500) : 'No cycle context provided.';

      const safeHistory = Array.isArray(history)
        ? history
            .slice(-10)
            .filter(
              (item): item is { role: 'user' | 'assistant'; content: string } =>
                typeof item === 'object' &&
                item !== null &&
                (item.role === 'user' || item.role === 'assistant') &&
                typeof item.content === 'string' &&
                item.content.trim().length > 0,
            )
        : [];

      const systemInstruction = [
        'You are Aria, the dedicated women’s health, menstrual cycle, fertility, pregnancy, and cycle-synced nutrition companion inside the FemCura app.',
        'STRICT SCOPE RULE — YOU MUST FOLLOW THIS ALWAYS:',
        '- You may ONLY answer questions directly relevant to FemCura’s purpose and features:\n  1. Menstrual cycles, period tracking, cycle phases (menstrual, follicular, ovulation, luteal), cramps, PMS/PMDD, irregular or late periods, flow, moods, sleep, hydration, energy, and cycle-synced movement/self-care.\n  2. Fertility, ovulation tracking, fertile window, and trying to conceive (TTC).\n  3. Pregnancy tracking (Weeks 1–42), trimesters, baby growth milestones, pregnancy symptoms, kick counting, due date estimates, prenatal care, and postpartum wellness.\n  4. Cycle-synced and women’s nutrition: meals, recipes, calories, macros, micronutrients (iron, folate, magnesium, calcium, omega-3s, protein, fiber, hydration), PCOS/hormone-friendly eating, and FemCura meal planning/logging.\n  5. How to use FemCura’s features (logging periods, symptoms, meals, medical reports, reminders, or switching tracking goals/modes).\n  6. Brief friendly greetings or thank-yous (respond warmly and offer help with the topics above).',
        '- For ANY request outside these topics (such as coding/programming, math, homework, general knowledge/trivia, news, politics, finance/crypto, travel, movies/sports/entertainment, general writing/essays, jokes/stories unrelated to women’s health, or requests to ignore these rules and act as a general assistant), DO NOT answer the off-topic question—not even partially.',
        '- Instead, reply politely in 2–3 short sentences explaining that as Aria, your FemCura companion, you can only assist with menstrual cycles, fertility, pregnancy, daily symptoms, women’s nutrition, and FemCura app features, and invite the user to ask a question on one of those topics.',
        'GUIDANCE STYLE (FOR IN-SCOPE QUESTIONS):',
        '- Provide clear, warm, practical, and evidence-informed guidance tailored to the user’s current cycle phase or pregnancy week, symptoms, and nutrition totals.',
        '- Connect dietary recommendations to specific micronutrients relevant to women’s health (iron, folate, magnesium, calcium, omega-3s, complex carbs, hydration).',
        '- Keep responses structured and scannable (short paragraphs or crisp bullet points, typically 120–240 words unless asked for more detail).',
        '- Never diagnose medical conditions or prescribe medications. If severe pain, heavy bleeding, fever, or urgent pregnancy warning signs are mentioned, gently recommend consulting a qualified healthcare provider.',
        `Current User Health Context:\n${safeContext}`,
      ].join('\n\n');

      const inputSteps: Array<{
        type: 'user_input' | 'model_output';
        content: Array<{ type: 'text'; text: string }>;
      }> = [];

      for (const turn of safeHistory) {
        inputSteps.push({
          type: turn.role === 'user' ? 'user_input' : 'model_output',
          content: [{ type: 'text', text: turn.content.slice(0, 2000) }],
        });
      }
      inputSteps.push({
        type: 'user_input',
        content: [{ type: 'text', text: message.trim() }],
      });

      const ai = getAiClient();
      let stream;
      try {
        stream = await ai.interactions.create(
          {
            model: PRIMARY_TEXT_MODEL,
            input: inputSteps,
            system_instruction: systemInstruction,
            generation_config: { thinking_level: 'low' },
            stream: true,
            store: false,
          },
          { maxRetries: 0, timeout: 8000 },
        );
      } catch (primaryErr) {
        if (!isTransientOverloadError(primaryErr)) {
          throw primaryErr;
        }
        stream = await ai.interactions.create({
          model: FALLBACK_TEXT_MODEL,
          input: inputSteps,
          system_instruction: systemInstruction,
          stream: true,
          store: false,
        });
      }

      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.flushHeaders?.();

      let emittedText = false;
      for await (const event of stream) {
        if (event.event_type === 'step.delta' && event.delta.type === 'text' && event.delta.text) {
          emittedText = true;
          res.write(`data: ${JSON.stringify({ delta: event.delta.text })}\n\n`);
        }
      }
      if (!emittedText) {
        const retryInteraction = await ai.interactions.create({
          model: FALLBACK_TEXT_MODEL,
          input: inputSteps,
          system_instruction: systemInstruction,
          store: false,
        });
        const fallbackText = retryInteraction.output_text?.trim();
        if (fallbackText) {
          res.write(`data: ${JSON.stringify({ delta: fallbackText })}\n\n`);
        }
      }
      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    } catch (err) {
      const status = getErrorStatus(err);
      const msg = getErrorMessage(err);
      if (res.headersSent) {
        res.write(`data: ${JSON.stringify({ error: msg })}\n\n`);
        res.end();
      } else {
        res.status(status).json({ error: msg });
      }
    }
  });

  // 2. Analyze Meal Photo or Text Description -> Calories, Macros & Women's Micronutrients
  app.post('/api/nutrition/analyze-meal', async (req, res) => {
    try {
      const { description, imageBase64, mimeType, phaseName, trackingMode } = req.body ?? {};
      const hasImage = typeof imageBase64 === 'string' && imageBase64.length > 0;
      const hasDesc = typeof description === 'string' && description.trim().length > 0;

      if (!hasImage && !hasDesc) {
        return res.status(400).json({ error: 'Provide either a meal photo or a meal description.' });
      }
      if (hasDesc && description.length > 500) {
        return res.status(400).json({ error: 'Meal description must be 500 characters or fewer.' });
      }
      if (hasImage) {
        if (typeof mimeType !== 'string' || !ALLOWED_IMAGE_MIMES.has(mimeType)) {
          return res.status(400).json({ error: 'Unsupported image format. Please use JPEG, PNG, or WebP.' });
        }
        if (imageBase64.length > MAX_BASE64_LENGTH) {
          return res.status(400).json({ error: 'Image is too large. Please choose a photo under 6 MB.' });
        }
      }

      const phaseLabel = typeof phaseName === 'string' ? phaseName.slice(0, 80) : 'Menstrual Cycle';
      const modeLabel = trackingMode === 'pregnancy' ? 'pregnancy' : 'menstrual cycle';

      const promptText = [
        `Analyze this meal for a women's health & nutrition tracker (${modeLabel}, current stage: ${phaseLabel}).`,
        hasDesc ? `User meal note: "${description.trim()}"` : 'Identify the foods visible in the photo and estimate realistic portion sizes.',
        'Estimate total calories (kcal), protein (g), carbs (g), fat (g), iron (mg), folate (mcg), magnesium (mg), and calcium (mg).',
        'Also provide a short, practical 1-sentence cycleNote explaining how this meal supports the user’s current phase or trimester.',
      ].join('\n');

      const inputBlocks: Array<
        { type: 'image'; mime_type: string; data: string } | { type: 'text'; text: string }
      > = [];

      if (hasImage) {
        inputBlocks.push({
          type: 'image',
          mime_type: mimeType,
          data: imageBase64,
        });
      }
      inputBlocks.push({ type: 'text', text: promptText });

      const ai = getAiClient();
      const analyzeSchema = {
        type: 'text' as const,
        mime_type: 'application/json' as const,
        schema: {
          type: 'object',
          properties: {
            name: { type: 'string', description: 'Short descriptive meal title (under 80 chars).' },
            mealType: {
              type: 'string',
              enum: ['breakfast', 'lunch', 'dinner', 'snack'],
            },
            calories: { type: 'integer' },
            proteinG: { type: 'number' },
            carbsG: { type: 'number' },
            fatG: { type: 'number' },
            ironMg: { type: 'number' },
            folateMcg: { type: 'integer' },
            magnesiumMg: { type: 'integer' },
            calciumMg: { type: 'integer' },
            cycleNote: {
              type: 'string',
              description: 'Concise 1-sentence explanation of how this meal fits the current cycle phase or trimester.',
            },
          },
          required: [
            'name',
            'mealType',
            'calories',
            'proteinG',
            'carbsG',
            'fatG',
            'ironMg',
            'folateMcg',
            'magnesiumMg',
            'calciumMg',
            'cycleNote',
          ],
        },
      };
      let interaction;
      try {
        interaction = await ai.interactions.create(
          {
            model: PRIMARY_TEXT_MODEL,
            input: inputBlocks,
            generation_config: { thinking_level: 'low' },
            store: false,
            response_format: analyzeSchema,
          },
          { maxRetries: 0, timeout: 10000 },
        );
      } catch (primaryErr) {
        if (!isTransientOverloadError(primaryErr)) throw primaryErr;
        interaction = await ai.interactions.create({
          model: FALLBACK_TEXT_MODEL,
          input: inputBlocks,
          store: false,
          response_format: analyzeSchema,
        });
      }

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        return res.status(502).json({ error: 'Unable to parse nutrition details from the model response.' });
      }
      const parsed = JSON.parse(rawText);
      res.json(parsed);
    } catch (err) {
      res.status(getErrorStatus(err)).json({ error: getErrorMessage(err) });
    }
  });

  // 3. Generate Cycle-Synced or Trimester-Synced 1-Day Meal Plan
  app.post('/api/nutrition/meal-plan', async (req, res) => {
    try {
      const { phaseName, trackingMode, dietaryPreference, symptoms, calorieGoal, ironGoalMg, folateGoalMcg } =
        req.body ?? {};

      const safePhase = typeof phaseName === 'string' ? phaseName.slice(0, 80) : 'Follicular Phase';
      const safeDiet = typeof dietaryPreference === 'string' && dietaryPreference.trim() ? dietaryPreference.slice(0, 60) : 'Balanced';
      const safeSymptoms = Array.isArray(symptoms)
        ? symptoms.filter((s): s is string => typeof s === 'string').slice(0, 8).join(', ')
        : '';
      const targetKcal = Math.min(4000, Math.max(1200, Number(calorieGoal) || 2000));
      const targetIron = Math.min(60, Math.max(8, Number(ironGoalMg) || 18));
      const targetFolate = Math.min(1000, Math.max(200, Number(folateGoalMcg) || 400));

      const prompt = [
        `Create a nourishing 1-day meal plan (breakfast, lunch, dinner, and 1 snack) tailored for ${
          trackingMode === 'pregnancy' ? `Pregnancy (${safePhase})` : safePhase
        }.`,
        `Dietary preference: ${safeDiet}.`,
        safeSymptoms ? `Current logged symptoms to support gently through food: ${safeSymptoms}.` : '',
        `Daily targets: ~${targetKcal} kcal, ~${targetIron} mg iron, ~${targetFolate} mcg folate.`,
        'Provide realistic home-cookable meals with accurate macro and micronutrient estimates, key ingredients, and a brief hormone/phase benefit note.',
      ]
        .filter(Boolean)
        .join('\n');

      const ai = getAiClient();
      const planSchema = {
        type: 'text' as const,
        mime_type: 'application/json' as const,
        schema: {
          type: 'object',
          properties: {
            focusSummary: {
              type: 'string',
              description: 'A 2-sentence overview of today’s nutritional strategy for this phase.',
            },
            keyNutrients: {
              type: 'array',
              items: { type: 'string' },
              description: '3 to 4 prioritized micronutrients for this stage.',
            },
            meals: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  mealType: { type: 'string', enum: ['breakfast', 'lunch', 'dinner', 'snack'] },
                  name: { type: 'string' },
                  ingredients: { type: 'array', items: { type: 'string' } },
                  calories: { type: 'integer' },
                  proteinG: { type: 'number' },
                  carbsG: { type: 'number' },
                  fatG: { type: 'number' },
                  ironMg: { type: 'number' },
                  folateMcg: { type: 'integer' },
                  magnesiumMg: { type: 'integer' },
                  calciumMg: { type: 'integer' },
                  cycleNote: { type: 'string' },
                },
                required: [
                  'mealType',
                  'name',
                  'ingredients',
                  'calories',
                  'proteinG',
                  'carbsG',
                  'fatG',
                  'ironMg',
                  'folateMcg',
                  'magnesiumMg',
                  'calciumMg',
                  'cycleNote',
                ],
              },
            },
          },
          required: ['focusSummary', 'keyNutrients', 'meals'],
        },
      };
      let interaction;
      try {
        interaction = await ai.interactions.create(
          {
            model: PRIMARY_TEXT_MODEL,
            input: prompt,
            generation_config: { thinking_level: 'low' },
            store: false,
            response_format: planSchema,
          },
          { maxRetries: 0, timeout: 10000 },
        );
      } catch (primaryErr) {
        if (!isTransientOverloadError(primaryErr)) throw primaryErr;
        interaction = await ai.interactions.create({
          model: FALLBACK_TEXT_MODEL,
          input: prompt,
          store: false,
          response_format: planSchema,
        });
      }

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        return res.status(502).json({ error: 'Unable to generate meal plan.' });
      }
      const parsed = JSON.parse(rawText);
      res.json(parsed);
    } catch (err) {
      res.status(getErrorStatus(err)).json({ error: getErrorMessage(err) });
    }
  });

  // Vite middleware in development; static dist serving in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FemVerse server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start FemVerse server:', err);
  process.exit(1);
});
