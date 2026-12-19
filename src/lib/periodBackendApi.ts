import { auth, isNativeCapacitorPlatform } from './firebase';

export const DEFAULT_BACKEND_BASE_URL =
  'https://0sez8z2d1a.execute-api.us-east-1.amazonaws.com/v1';

export type BackendAuthMode = 'open' | 'firebase';

const INSTALL_ID_KEY = 'femcura_backend_install_id_v1';
const CONVERSATION_ID_KEY = 'femcura_backend_conversation_id_v1';
const REQUEST_TIMEOUT_MS = 35_000;
const ALLOWED_FOOD_MEDIA_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_FOOD_BASE64_CHARS = 5_000_000;
const MAX_FOOD_DECODED_BYTES = Math.floor(3.5 * 1024 * 1024);

export function getBackendBaseUrl(): string {
  const configured = (import.meta.env.VITE_BACKEND_BASE_URL as string | undefined)?.trim();
  const base = configured || DEFAULT_BACKEND_BASE_URL;
  return base.replace(/\/+$/, '');
}

export function getBackendAuthMode(): BackendAuthMode {
  const raw = (import.meta.env.VITE_BACKEND_AUTH_MODE as string | undefined)?.trim().toLowerCase();
  return raw === 'firebase' ? 'firebase' : 'open';
}

function generateInstallId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `fc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
}

export function getOrCreateInstallId(): string {
  try {
    const existing = window.localStorage.getItem(INSTALL_ID_KEY)?.trim();
    if (existing && /^[A-Za-z0-9_-]{1,64}$/.test(existing)) {
      return existing;
    }
    const created = generateInstallId().replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64);
    window.localStorage.setItem(INSTALL_ID_KEY, created);
    return created;
  } catch {
    return generateInstallId().replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64);
  }
}

export function loadSavedConversationId(): string | null {
  try {
    const val = window.localStorage.getItem(CONVERSATION_ID_KEY)?.trim();
    return val || null;
  } catch {
    return null;
  }
}

export function saveConversationId(id: string | null): void {
  try {
    if (id && id.trim()) {
      window.localStorage.setItem(CONVERSATION_ID_KEY, id.trim());
    } else {
      window.localStorage.removeItem(CONVERSATION_ID_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

async function getIdentityHeaders(forceRefreshToken = false): Promise<
  | { ok: true; headers: Record<string, string> }
  | { ok: false; kind: 'unauthorized'; message: string }
> {
  if (getBackendAuthMode() === 'firebase') {
    const user = auth.currentUser;
    if (!user) {
      return {
        ok: false,
        kind: 'unauthorized',
        message: 'Please sign in with Google to use this feature.',
      };
    }
    try {
      const token = await user.getIdToken(forceRefreshToken);
      return { ok: true, headers: { Authorization: `Bearer ${token}` } };
    } catch {
      return {
        ok: false,
        kind: 'unauthorized',
        message: 'Your session expired. Please sign in again.',
      };
    }
  }

  return {
    ok: true,
    headers: { 'X-User-Id': getOrCreateInstallId() },
  };
}

interface CapacitorHttpPlugin {
  request: (options: {
    url: string;
    method: string;
    headers?: Record<string, string>;
    data?: unknown;
    connectTimeout?: number;
    readTimeout?: number;
  }) => Promise<{
    status: number;
    headers?: Record<string, string>;
    data: unknown;
  }>;
}

interface RawHttpResponse {
  status: number;
  headers: Record<string, string>;
  data: Record<string, unknown> | null;
}

function getHeaderCaseInsensitive(headers: Record<string, string>, name: string): string | null {
  const lower = name.toLowerCase();
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === lower) return v;
  }
  return null;
}

function parseRetryAfterSeconds(headers: Record<string, string>): number {
  const raw = getHeaderCaseInsensitive(headers, 'retry-after');
  if (!raw) return 60;
  const asNum = Number(raw.trim());
  if (Number.isFinite(asNum) && asNum > 0) {
    return Math.ceil(asNum);
  }
  const asDate = Date.parse(raw);
  if (!Number.isNaN(asDate)) {
    return Math.max(1, Math.ceil((asDate - Date.now()) / 1000));
  }
  return 60;
}

function parseMaybeJson(value: unknown): Record<string, unknown> | null {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  if (typeof value === 'string' && value.trim()) {
    try {
      const parsed = JSON.parse(value);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      return null;
    }
  }
  return null;
}

function isAbortError(err: unknown): boolean {
  return (
    err instanceof Error &&
    (err.name === 'AbortError' || err.name === 'TimeoutError' || /timeout|aborted/i.test(err.message))
  );
}

async function fetchJsonWithTimeout(
  url: string,
  headers: Record<string, string>,
  body: Record<string, unknown>,
): Promise<RawHttpResponse> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const resHeaders: Record<string, string> = {};
    res.headers.forEach((v, k) => {
      resHeaders[k.toLowerCase()] = v;
    });
    const text = await res.text();
    return {
      status: res.status,
      headers: resHeaders,
      data: parseMaybeJson(text),
    };
  } finally {
    window.clearTimeout(timeoutId);
  }
}

async function postBackendEndpoint(
  endpoint: '/chat' | '/food',
  body: Record<string, unknown>,
  identityHeaders: Record<string, string>,
): Promise<RawHttpResponse> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...identityHeaders,
  };
  const directUrl = `${getBackendBaseUrl()}${endpoint}`;
  const preferDirect =
    (import.meta.env.VITE_BACKEND_DIRECT as string | undefined)?.trim().toLowerCase() === 'true';

  // 1. Inside Capacitor Android/iOS APK, use native CapacitorHttp to call AWS directly with zero CORS.
  if (isNativeCapacitorPlatform()) {
    const capPlugins = (
      window as unknown as {
        Capacitor?: { Plugins?: { CapacitorHttp?: CapacitorHttpPlugin } };
      }
    ).Capacitor?.Plugins;

    if (capPlugins?.CapacitorHttp?.request) {
      const nativeRes = await capPlugins.CapacitorHttp.request({
        url: directUrl,
        method: 'POST',
        headers,
        data: body,
        connectTimeout: REQUEST_TIMEOUT_MS,
        readTimeout: REQUEST_TIMEOUT_MS,
      });
      return {
        status: nativeRes.status,
        headers: nativeRes.headers ?? {},
        data: parseMaybeJson(nativeRes.data),
      };
    }

    return fetchJsonWithTimeout(directUrl, headers, body);
  }

  // 2. On web, call direct if explicitly configured; otherwise use same-origin Express proxy to avoid CORS blocks.
  if (preferDirect) {
    return fetchJsonWithTimeout(directUrl, headers, body);
  }

  const proxyUrl = `/api/backend${endpoint}`;
  const proxyRes = await fetchJsonWithTimeout(proxyUrl, headers, body);
  // If hosted as static SPA without Node Express proxy, fall back to direct AWS URL automatically.
  if (proxyRes.status === 404 && proxyRes.data === null) {
    return fetchJsonWithTimeout(directUrl, headers, body);
  }
  return proxyRes;
}

export type ChatApiResult =
  | {
      ok: true;
      conversationId: string;
      messageId: string;
      reply: string;
      requestId: string;
    }
  | { ok: false; kind: 'unauthorized'; message: string }
  | { ok: false; kind: 'conversation_gone' }
  | { ok: false; kind: 'invalid_input'; message: string; requestId?: string }
  | { ok: false; kind: 'rate_limited'; retryAfterSeconds: number }
  | { ok: false; kind: 'unavailable'; requestId?: string }
  | { ok: false; kind: 'offline' }
  | { ok: false; kind: 'timeout' }
  | { ok: false; kind: 'failed'; code: number; message: string; requestId?: string };

export async function sendPeriodChat(
  message: string,
  conversationId: string | null,
): Promise<ChatApiResult> {
  const trimmed = message.trim();
  if (!trimmed || trimmed.length > 2000) {
    return {
      ok: false,
      kind: 'invalid_input',
      message: 'Please enter a message between 1 and 2000 characters.',
    };
  }

  const payload: Record<string, unknown> = { message: trimmed };
  if (conversationId && conversationId.trim()) {
    payload.conversation_id = conversationId.trim();
  }

  const attempt = async (forceRefresh: boolean): Promise<ChatApiResult> => {
    const authRes = await getIdentityHeaders(forceRefresh);
    if (!authRes.ok) {
      return { ok: false, kind: 'unauthorized', message: authRes.message };
    }

    let res: RawHttpResponse;
    try {
      res = await postBackendEndpoint('/chat', payload, authRes.headers);
    } catch (err) {
      if (isAbortError(err)) return { ok: false, kind: 'timeout' };
      return { ok: false, kind: 'offline' };
    }

    const json = res.data;
    const requestId = typeof json?.request_id === 'string' ? json.request_id : undefined;

    if (res.status === 200 && json && typeof json.reply === 'string') {
      return {
        ok: true,
        conversationId:
          typeof json.conversation_id === 'string'
            ? json.conversation_id
            : conversationId || '',
        messageId: typeof json.message_id === 'string' ? json.message_id : `m_${Date.now()}`,
        reply: json.reply,
        requestId: requestId || '',
      };
    }

    if (res.status === 401) {
      if (getBackendAuthMode() === 'firebase' && !forceRefresh) {
        return attempt(true);
      }
      return {
        ok: false,
        kind: 'unauthorized',
        message: 'Please sign in again to continue chatting with Aria.',
      };
    }

    if (res.status === 404) {
      return { ok: false, kind: 'conversation_gone' };
    }

    if (res.status === 422) {
      return {
        ok: false,
        kind: 'invalid_input',
        message:
          typeof json?.error === 'string'
            ? json.error
            : 'Please check your message and try again.',
        requestId,
      };
    }

    if (res.status === 429) {
      return {
        ok: false,
        kind: 'rate_limited',
        retryAfterSeconds: parseRetryAfterSeconds(res.headers),
      };
    }

    if (res.status === 503) {
      return { ok: false, kind: 'unavailable', requestId };
    }

    return {
      ok: false,
      kind: 'failed',
      code: res.status,
      message:
        typeof json?.error === 'string'
          ? json.error
          : 'Something went wrong while contacting Aria.',
      requestId,
    };
  };

  return attempt(false);
}

export interface FoodEstimateItem {
  name: string;
  portion: string;
  caloriesLow: number;
  caloriesBest: number;
  caloriesHigh: number;
}

export interface FoodEstimateData {
  foodDetected: boolean;
  items: FoodEstimateItem[];
  totalLow: number;
  totalBest: number;
  totalHigh: number;
  confidence: 'low' | 'medium' | 'high';
  notes: string;
  disclaimer: string;
  requestId: string;
}

export type FoodApiResult =
  | { ok: true; value: FoodEstimateData }
  | { ok: false; kind: 'unauthorized'; message: string }
  | { ok: false; kind: 'invalid_photo'; reason: string }
  | { ok: false; kind: 'photo_too_large' }
  | { ok: false; kind: 'rate_limited'; retryAfterSeconds: number }
  | { ok: false; kind: 'unavailable'; requestId?: string }
  | { ok: false; kind: 'offline' }
  | { ok: false; kind: 'timeout' }
  | { ok: false; kind: 'failed'; code: number; requestId?: string };

function parseFoodEstimate(json: Record<string, unknown>): FoodEstimateData | null {
  if (typeof json.food_detected !== 'boolean') return null;
  const rawItems = Array.isArray(json.items) ? json.items : [];
  const items: FoodEstimateItem[] = rawItems
    .filter((i): i is Record<string, unknown> => Boolean(i && typeof i === 'object'))
    .map((i) => ({
      name: String(i.name ?? 'Food item'),
      portion: String(i.portion ?? ''),
      caloriesLow: Math.max(0, Math.round(Number(i.calories_low) || 0)),
      caloriesBest: Math.max(0, Math.round(Number(i.calories_best) || 0)),
      caloriesHigh: Math.max(0, Math.round(Number(i.calories_high) || 0)),
    }));

  const rawTotal =
    json.total && typeof json.total === 'object' ? (json.total as Record<string, unknown>) : {};
  const confRaw = String(json.confidence ?? 'low').toLowerCase();
  const confidence: 'low' | 'medium' | 'high' =
    confRaw === 'high' ? 'high' : confRaw === 'medium' ? 'medium' : 'low';

  return {
    foodDetected: json.food_detected,
    items,
    totalLow: Math.max(0, Math.round(Number(rawTotal.low) || 0)),
    totalBest: Math.max(0, Math.round(Number(rawTotal.best) || 0)),
    totalHigh: Math.max(0, Math.round(Number(rawTotal.high) || 0)),
    confidence,
    notes: typeof json.notes === 'string' ? json.notes : '',
    disclaimer:
      typeof json.disclaimer === 'string' && json.disclaimer.trim()
        ? json.disclaimer
        : 'Estimate only. Real calories vary with ingredients and portion size. Not medical or dietary advice.',
    requestId: typeof json.request_id === 'string' ? json.request_id : '',
  };
}

export async function estimateFoodPhoto(
  imageBase64: string,
  mediaType: string,
  note?: string,
): Promise<FoodApiResult> {
  const cleanBase64 = imageBase64.replace(/\s+/g, '');
  if (!cleanBase64) {
    return { ok: false, kind: 'invalid_photo', reason: 'Please attach a meal photo first.' };
  }
  if (!ALLOWED_FOOD_MEDIA_TYPES.has(mediaType)) {
    return {
      ok: false,
      kind: 'invalid_photo',
      reason: 'Unsupported photo format. Please use JPEG, PNG, or WebP.',
    };
  }
  const estimatedBytes = Math.floor((cleanBase64.length * 3) / 4);
  if (cleanBase64.length > MAX_FOOD_BASE64_CHARS || estimatedBytes > MAX_FOOD_DECODED_BYTES) {
    return { ok: false, kind: 'photo_too_large' };
  }

  const payload: Record<string, unknown> = {
    image_base64: cleanBase64,
    media_type: mediaType,
  };
  const trimmedNote = note?.trim();
  if (trimmedNote) {
    payload.note = trimmedNote.slice(0, 200);
  }

  const attempt = async (forceRefresh: boolean): Promise<FoodApiResult> => {
    const authRes = await getIdentityHeaders(forceRefresh);
    if (!authRes.ok) {
      return { ok: false, kind: 'unauthorized', message: authRes.message };
    }

    let res: RawHttpResponse;
    try {
      res = await postBackendEndpoint('/food', payload, authRes.headers);
    } catch (err) {
      if (isAbortError(err)) return { ok: false, kind: 'timeout' };
      return { ok: false, kind: 'offline' };
    }

    const json = res.data;
    const requestId = typeof json?.request_id === 'string' ? json.request_id : undefined;

    if (res.status === 200 && json) {
      const parsed = parseFoodEstimate(json);
      if (parsed) {
        return { ok: true, value: parsed };
      }
    }

    if (res.status === 401) {
      if (getBackendAuthMode() === 'firebase' && !forceRefresh) {
        return attempt(true);
      }
      return {
        ok: false,
        kind: 'unauthorized',
        message: 'Please sign in again to analyze meal photos.',
      };
    }

    if (res.status === 422) {
      return {
        ok: false,
        kind: 'invalid_photo',
        reason: typeof json?.error === 'string' ? json.error : 'Invalid photo format or size.',
      };
    }

    if (res.status === 413 || (res.status === 500 && !requestId)) {
      return { ok: false, kind: 'photo_too_large' };
    }

    if (res.status === 429) {
      return {
        ok: false,
        kind: 'rate_limited',
        retryAfterSeconds: parseRetryAfterSeconds(res.headers),
      };
    }

    if (res.status === 503) {
      return { ok: false, kind: 'unavailable', requestId };
    }

    return {
      ok: false,
      kind: 'failed',
      code: res.status,
      requestId,
    };
  };

  return attempt(false);
}
