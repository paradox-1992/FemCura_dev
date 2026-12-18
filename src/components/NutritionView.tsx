import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Baby,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Droplet,
  Loader2,
  Plus,
  ScanBarcode,
  Sparkles,
  Trash2,
  Trophy,
  Utensils,
  X,
} from 'lucide-react';
import { apiUrl } from '../lib/apiBase';
import { useBackHandler } from '../lib/backHandler';
import { addDays, parseIsoDate } from '../lib/cycleMath';
import {
  buildPersonalizedDailyMealPlan,
  calculateMacroTargets,
  NUTRITION_PROGRAMS,
} from '../data/nutritionPrograms';
import { NutritionAnalyticsView } from './NutritionAnalyticsView';
import { NutritionBreakdownView } from './NutritionBreakdownView';
import { NutritionProgramsView, ProgramArtwork } from './NutritionProgramsView';
import type {
  CyclePhaseInfo,
  GeneratedMealPlan,
  MealEntry,
  MealType,
  NutritionPreferences,
  NutritionProgram,
  PlannedMealRecipe,
  PregnancyStageInfo,
  UserProfile,
} from '../types';

interface NutritionViewProps {
  selectedDate: string;
  todayIso: string;
  profile: UserProfile;
  nutritionPrefs: NutritionPreferences;
  cyclePhase: CyclePhaseInfo;
  pregnancy: PregnancyStageInfo;
  loggedSymptoms: string[];
  meals: MealEntry[];
  initialScreen?: 'logged' | 'report' | null;
  onConsumeInitialScreen?: () => void;
  onSelectDate: (iso: string) => void;
  onAddMeal: (meal: MealEntry) => Promise<void>;
  onDeleteMeal: (id: string) => Promise<void>;
  onUpdateProfile: (patch: Partial<UserProfile>) => Promise<void>;
  onSelectProgram: (program: NutritionProgram) => void;
  onStopProgram?: () => void;
  onOpenPeriodsPromo: () => void;
  onOpenPregnancyPromo: () => void;
  onNotify: (msg: string) => void;
}

type LogMethod = 'menu' | 'manual' | 'scan_meal' | 'scan_barcode';

function fileToResizedBase64(
  file: File,
): Promise<{ base64: string; mimeType: string; previewUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Selected file is not a supported image.'));
      img.onload = () => {
        const maxDim = 1024;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const mimeType = 'image/jpeg';
        const dataUrl = canvas.toDataURL(mimeType, 0.85);
        const base64 = dataUrl.split(',')[1] || '';
        resolve({ base64, mimeType, previewUrl: dataUrl });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function NutritionView({
  selectedDate,
  todayIso,
  profile,
  nutritionPrefs,
  cyclePhase,
  pregnancy,
  loggedSymptoms,
  meals,
  initialScreen,
  onConsumeInitialScreen,
  onSelectDate,
  onAddMeal,
  onDeleteMeal,
  onSelectProgram,
  onStopProgram,
  onOpenPeriodsPromo,
  onOpenPregnancyPromo,
  onNotify,
}: NutritionViewProps) {
  const dateStripRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [analyticsMode, setAnalyticsMode] = useState<'macros' | 'logged' | null>(null);
  const [breakdownMeal, setBreakdownMeal] = useState<PlannedMealRecipe | null>(null);
  const [programsOverlay, setProgramsOverlay] = useState<{ open: boolean; programId: string | null }>({
    open: false,
    programId: null,
  });

  useEffect(() => {
    if (!initialScreen) return;
    setAnalyticsMode(initialScreen === 'logged' ? 'logged' : 'macros');
    onConsumeInitialScreen?.();
  }, [initialScreen, onConsumeInitialScreen]);

  const [logSheetOpen, setLogSheetOpen] = useState(false);
  const [logMethod, setLogMethod] = useState<LogMethod>('menu');
  const [selectedMealSlot, setSelectedMealSlot] = useState<MealType>('breakfast');
  const [mealQuery, setMealQuery] = useState('');
  const [photoBase64, setPhotoBase64] = useState('');
  const [photoMime, setPhotoMime] = useState('image/jpeg');
  const [photoPreview, setPhotoPreview] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState('');
  const [parsedDraft, setParsedDraft] = useState<Omit<MealEntry, 'id' | 'userId' | 'date'> | null>(
    null,
  );

  const [aiMeals, setAiMeals] = useState<PlannedMealRecipe[] | null>(null);
  const [generatingAiPlan, setGeneratingAiPlan] = useState(false);
  const [tipIndex, setTipIndex] = useState(0);
  const [confirmDeleteMealId, setConfirmDeleteMealId] = useState<string | null>(null);

  useBackHandler(logSheetOpen, () => {
    if (logMethod !== 'menu') {
      setLogMethod('menu');
      setParsedDraft(null);
      setAnalyzeError('');
      return true;
    }
    setLogSheetOpen(false);
    return true;
  });

  const stripDates = useMemo(() => {
    const arr: Array<{ iso: string; dayNum: number; weekday: string; monthLabel: string }> = [];
    for (let offset = -45; offset <= 10; offset++) {
      const iso = addDays(todayIso, offset);
      const dt = parseIsoDate(iso);
      arr.push({
        iso,
        dayNum: dt.getDate(),
        weekday: dt.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 1),
        monthLabel: dt.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
      });
    }
    return arr;
  }, [todayIso]);

  useEffect(() => {
    const container = dateStripRef.current;
    if (!container) return;
    const activeBtn = container.querySelector<HTMLButtonElement>(`[data-date="${selectedDate}"]`);
    if (activeBtn) {
      activeBtn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [selectedDate]);

  const targets = useMemo(() => {
    const calc = calculateMacroTargets(nutritionPrefs);
    return {
      ...calc,
      calories: profile.calorieGoal || calc.calories,
    };
  }, [nutritionPrefs, profile.calorieGoal]);

  const activeStageLabel =
    profile.trackingMode === 'pregnancy'
      ? `Trimester ${pregnancy.trimester} (Week ${pregnancy.gestationalWeek})`
      : cyclePhase.name;

  const dayMeals = useMemo(
    () => meals.filter((m) => m.date === selectedDate),
    [meals, selectedDate],
  );

  const totals = useMemo(() => {
    return dayMeals.reduce(
      (acc, m) => ({
        calories: acc.calories + m.calories,
        proteinG: Math.round((acc.proteinG + m.proteinG) * 10) / 10,
        carbsG: Math.round((acc.carbsG + m.carbsG) * 10) / 10,
        fatG: Math.round((acc.fatG + m.fatG) * 10) / 10,
        ironMg: Math.round((acc.ironMg + m.ironMg) * 10) / 10,
        folateMcg: acc.folateMcg + m.folateMcg,
        magnesiumMg: acc.magnesiumMg + m.magnesiumMg,
      }),
      { calories: 0, proteinG: 0, carbsG: 0, fatG: 0, ironMg: 0, folateMcg: 0, magnesiumMg: 0 },
    );
  }, [dayMeals]);

  const activeProgram = useMemo(
    () =>
      nutritionPrefs.activeProgramId
        ? NUTRITION_PROGRAMS.find((p) => p.id === nutritionPrefs.activeProgramId) ?? null
        : null,
    [nutritionPrefs.activeProgramId],
  );

  const plannedMeals = useMemo(() => {
    if (aiMeals && aiMeals.length > 0) return aiMeals;
    return buildPersonalizedDailyMealPlan(nutritionPrefs, targets, activeStageLabel, selectedDate);
  }, [aiMeals, nutritionPrefs, targets, activeStageLabel, selectedDate]);

  useEffect(() => {
    setAiMeals(null);
  }, [
    nutritionPrefs.dietType,
    nutritionPrefs.mealsPerDay,
    nutritionPrefs.cuisine,
    nutritionPrefs.allergies,
    nutritionPrefs.wellnessGoal,
    nutritionPrefs.activeProgramId,
    selectedDate,
  ]);

  const completedPlanIds = useMemo(() => {
    const set = new Set<string>();
    for (const planItem of plannedMeals) {
      if (dayMeals.some((m) => m.name.toLowerCase() === planItem.name.toLowerCase())) {
        set.add(planItem.id);
      }
    }
    return set;
  }, [plannedMeals, dayMeals]);

  const completedCount = completedPlanIds.size;
  const remainingPlanCount = Math.max(0, plannedMeals.length - completedCount);

  const exceededCalories = Math.max(0, totals.calories - targets.calories);
  const remainingCalories = Math.max(0, targets.calories - totals.calories);
  const caloriePct = Math.min(100, Math.round((totals.calories / Math.max(1, targets.calories)) * 100));
  const isExceeded = exceededCalories > 0;

  const dynamicTips = useMemo(() => {
    const proteinLeft = Math.max(0, Math.round(targets.proteinG - totals.proteinG));
    return [
      {
        title:
          proteinLeft > 20
            ? `Aim for ${proteinLeft}g more protein today`
            : 'Great protein consistency today!',
        body:
          proteinLeft > 20
            ? `Adding Greek yogurt, lentils, eggs, or tofu to your next meal keeps blood sugar steady and supports ${activeStageLabel.toLowerCase()} recovery.`
            : 'Hitting your protein target stabilizes afternoon energy, supports lean tissue, and calms late-night cravings.',
      },
      {
        title: `Sync your plate with ${nutritionPrefs.dietType}`,
        body: 'Pairing colorful greens with healthy fats like olive oil or avocado improves absorption of vitamins A, D, E, and K.',
      },
      {
        title: 'Hydration & mineral timing',
        body: 'Sip water between meals and pair iron-rich plant foods with fresh lemon or bell pepper for stronger absorption.',
      },
    ];
  }, [targets.proteinG, totals.proteinG, activeStageLabel, nutritionPrefs.dietType]);

  const activeTip = dynamicTips[tipIndex % dynamicTips.length];

  const readablePlanDate = useMemo(() => {
    const dt = parseIsoDate(selectedDate);
    const label = dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
    return selectedDate === todayIso ? `Today, ${label}` : label;
  }, [selectedDate, todayIso]);

  const monthHeading = useMemo(() => {
    return parseIsoDate(selectedDate).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
  }, [selectedDate]);

  async function handleTogglePlannedMeal(item: PlannedMealRecipe) {
    const matching = dayMeals.filter((m) => m.name.toLowerCase() === item.name.toLowerCase());
    if (matching.length > 0) {
      for (const m of matching) {
        await onDeleteMeal(m.id);
      }
      onNotify(`Removed ${item.slotLabel}`);
      return;
    }
    await onAddMeal({
      id: `meal_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      userId: profile.userId,
      date: selectedDate,
      mealType: item.mealType,
      name: item.name,
      calories: item.calories,
      proteinG: item.proteinG,
      carbsG: item.carbsG,
      fatG: item.fatG,
      ironMg: item.ironMg,
      folateMcg: item.folateMcg,
      magnesiumMg: item.magnesiumMg,
      calciumMg: item.calciumMg,
      cycleNote: item.cycleNote,
    });
    onNotify(`${item.slotLabel} logged (+${item.calories} cal)`);
  }

  async function handleLogBreakdownMeal(item: PlannedMealRecipe) {
    await onAddMeal({
      id: `meal_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      userId: profile.userId,
      date: selectedDate,
      mealType: item.mealType,
      name: item.name,
      calories: item.calories,
      proteinG: item.proteinG,
      carbsG: item.carbsG,
      fatG: item.fatG,
      ironMg: item.ironMg,
      folateMcg: item.folateMcg,
      magnesiumMg: item.magnesiumMg,
      calciumMg: item.calciumMg,
      cycleNote: item.cycleNote,
    });
    onNotify(`Added to ${item.slotLabel} (+${item.calories} cal)`);
  }

  async function handleGenerateAiMealPlan() {
    setGeneratingAiPlan(true);
    try {
      const res = await fetch(apiUrl('/api/nutrition/meal-plan'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phaseName: activeStageLabel,
          trackingMode: profile.trackingMode,
          dietaryPreference: `${nutritionPrefs.dietType} (${nutritionPrefs.cuisine} cuisine, ${nutritionPrefs.mealsPerDay} meals/day, allergies: ${nutritionPrefs.allergies.join(', ')})`,
          symptoms: loggedSymptoms,
          calorieGoal: targets.calories,
          ironGoalMg: profile.ironGoalMg,
          folateGoalMcg: profile.folateGoalMcg,
        }),
      });
      const data = (await res.json()) as GeneratedMealPlan & { error?: string };
      if (!res.ok || !Array.isArray(data.meals)) {
        throw new Error(data.error || 'Could not refresh meal plan.');
      }
      const tones: PlannedMealRecipe['imageTone'][] = ['emerald', 'amber', 'rose', 'violet', 'sky'];
      const mapped: PlannedMealRecipe[] = data.meals.map((m, idx) => ({
        id: `ai_plan_${Date.now()}_${idx}`,
        slotLabel: m.mealType.charAt(0).toUpperCase() + m.mealType.slice(1),
        mealType: m.mealType,
        name: m.name,
        calories: Math.round(Number(m.calories) || 400),
        carbsG: Math.round(Number(m.carbsG) || 45),
        proteinG: Math.round(Number(m.proteinG) || 25),
        fatG: Math.round(Number(m.fatG) || 14),
        ironMg: Math.round((Number(m.ironMg) || 3.5) * 10) / 10,
        folateMcg: Math.round(Number(m.folateMcg) || 120),
        magnesiumMg: Math.round(Number(m.magnesiumMg) || 95),
        calciumMg: Math.round(Number(m.calciumMg) || 120),
        ingredients:
          Array.isArray(m.ingredients) && m.ingredients.length > 0
            ? m.ingredients
            : ['Fresh seasonal produce', 'Quality protein source', 'Whole grains & healthy fat'],
        recipeSteps: [
          'Prep and wash all fresh ingredients cleanly.',
          'Cook the protein and whole-grain base gently using olive or avocado oil.',
          'Combine in a warm bowl, season with herbs and fresh citrus, and enjoy mindfully.',
        ],
        cycleNote: m.cycleNote || `Personalized for ${activeStageLabel}.`,
        imageTone: tones[idx % tones.length],
      }));
      setAiMeals(mapped);
      onNotify('Fresh AI meal plan ready');
    } catch {
      onNotify('AI planner unavailable right now — showing your personalized plan');
    } finally {
      setGeneratingAiPlan(false);
    }
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setAnalyzeError('');
    try {
      const processed = await fileToResizedBase64(file);
      setPhotoBase64(processed.base64);
      setPhotoMime(processed.mimeType);
      setPhotoPreview(processed.previewUrl);
    } catch (err) {
      setAnalyzeError(err instanceof Error ? err.message : 'Unable to process image.');
    }
  }

  async function handleAnalyzeFood(e: React.FormEvent) {
    e.preventDefault();
    if (!mealQuery.trim() && !photoBase64) {
      setAnalyzeError(
        logMethod === 'scan_barcode'
          ? 'Upload a package nutrition label photo or type the product name.'
          : 'Describe what you ate or attach a meal photo.',
      );
      return;
    }
    setAnalyzing(true);
    setAnalyzeError('');
    setParsedDraft(null);

    try {
      const promptPrefix =
        logMethod === 'scan_barcode'
          ? `Packaged food / barcode label scan (${selectedMealSlot}): `
          : `${selectedMealSlot}: `;
      const res = await fetch(apiUrl('/api/nutrition/analyze-meal'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description: mealQuery.trim() ? `${promptPrefix}${mealQuery.trim()}` : promptPrefix,
          imageBase64: photoBase64 || undefined,
          mimeType: photoBase64 ? photoMime : undefined,
          phaseName: activeStageLabel,
          trackingMode: profile.trackingMode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not analyze meal.');
      }
      setParsedDraft({
        name: String(data.name || mealQuery || 'Logged Meal').slice(0, 120),
        mealType: selectedMealSlot,
        calories: Math.round(Number(data.calories) || 0),
        proteinG: Math.round((Number(data.proteinG) || 0) * 10) / 10,
        carbsG: Math.round((Number(data.carbsG) || 0) * 10) / 10,
        fatG: Math.round((Number(data.fatG) || 0) * 10) / 10,
        ironMg: Math.round((Number(data.ironMg) || 0) * 10) / 10,
        folateMcg: Math.round(Number(data.folateMcg) || 0),
        magnesiumMg: Math.round(Number(data.magnesiumMg) || 0),
        calciumMg: Math.round(Number(data.calciumMg) || 0),
        cycleNote: String(data.cycleNote || '').slice(0, 300),
      });
    } catch (err) {
      setAnalyzeError(err instanceof Error ? err.message : 'Analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleSaveParsedMeal() {
    if (!parsedDraft) return;
    await onAddMeal({
      id: `meal_${Date.now()}`,
      userId: profile.userId,
      date: selectedDate,
      ...parsedDraft,
    });
    onNotify(`Logged ${parsedDraft.name}`);
    setParsedDraft(null);
    setMealQuery('');
    setPhotoBase64('');
    setPhotoPreview('');
    setLogMethod('menu');
    setLogSheetOpen(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  function openLoggingModal(slot: MealType = 'breakfast') {
    setSelectedMealSlot(slot);
    setLogMethod('menu');
    setAnalyzeError('');
    setParsedDraft(null);
    setLogSheetOpen(true);
  }

  const ringSize = 166;
  const ringR = 68;
  const ringCirc = 2 * Math.PI * ringR;
  const ringOffset = ringCirc * (1 - caloriePct / 100);

  return (
    <div className="space-y-5 pb-6 max-w-2xl mx-auto">
      {/* Dynamic Month & Scrollable Date Strip */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <span className="text-sm font-bold text-[var(--fc-text)]">{monthHeading}</span>
          {selectedDate !== todayIso && (
            <button
              type="button"
              onClick={() => onSelectDate(todayIso)}
              className="text-xs font-semibold text-[#8357E8] dark:text-[#C4B5FD] hover:underline cursor-pointer"
            >
              Back to Today
            </button>
          )}
        </div>

        <div
          ref={dateStripRef}
          className="flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 py-0.5"
        >
          {stripDates.map((d) => {
            const active = d.iso === selectedDate;
            const isToday = d.iso === todayIso;
            const hasLogged = meals.some((m) => m.date === d.iso);
            return (
              <button
                key={d.iso}
                type="button"
                data-date={d.iso}
                onClick={() => onSelectDate(d.iso)}
                className={`shrink-0 w-11 py-2 rounded-2xl flex flex-col items-center gap-1 transition-all cursor-pointer ${
                  active
                    ? 'fc-gradient text-white shadow-sm'
                    : isToday
                      ? 'bg-[#8357E8]/12 border border-[#8357E8]/55 text-[#8357E8] dark:text-[#C4B5FD]'
                      : 'bg-[var(--fc-surface)] border border-[var(--fc-border)] text-[var(--fc-text-secondary)] hover:border-[#8357E8]/45'
                }`}
              >
                <span className="text-[10px] font-semibold opacity-80">{d.weekday}</span>
                <span
                  className={`text-xs font-mono font-semibold tabular-nums ${
                    active ? 'text-white' : 'text-[var(--fc-text)]'
                  }`}
                >
                  {d.dayNum}
                </span>
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    hasLogged ? (active ? 'bg-white' : 'bg-[#2BB3A3]') : 'bg-transparent'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </section>

      {/* Calorie Ring Hero Card */}
      <section
        className={`fc-card rounded-[28px] p-4 sm:p-5 space-y-4 ${
          isExceeded ? 'border-[#E63946]/45' : ''
        }`}
      >
        <div className="flex items-center justify-between gap-4">
          {/* Left: Circular Progress Gauge */}
          <div className="relative w-[166px] h-[166px] shrink-0 flex items-center justify-center">
            <svg viewBox={`0 0 ${ringSize} ${ringSize}`} className="w-full h-full -rotate-90">
              <circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={ringR}
                fill="none"
                stroke="var(--fc-ring-track)"
                strokeWidth="12"
              />
              <circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={ringR}
                fill="none"
                stroke={isExceeded ? '#E63946' : '#2BB3A3'}
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={ringCirc}
                strokeDashoffset={ringOffset}
                className="transition-all duration-500"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4 gap-1.5">
              {totals.calories === 0 ? (
                <span className="text-[11px] font-medium text-[var(--fc-text-secondary)] leading-tight">
                  Let’s add what you’ve eaten today!
                </span>
              ) : isExceeded ? (
                <>
                  <span className="font-mono text-lg font-bold text-[#E63946] tabular-nums leading-none">
                    +{exceededCalories}
                  </span>
                  <span className="text-[10px] font-semibold text-[#E63946] leading-tight">
                    Calories exceeded
                  </span>
                </>
              ) : (
                <>
                  <span className="font-mono text-xl font-bold text-[var(--fc-text)] tabular-nums leading-none">
                    {remainingCalories}
                  </span>
                  <span className="text-[10px] font-medium text-[var(--fc-text-secondary)] leading-tight">
                    Cal remaining
                  </span>
                </>
              )}
              <button
                type="button"
                onClick={() => openLoggingModal('breakfast')}
                className="fc-btn-primary mt-0.5 min-h-[30px] px-3.5 text-[11px] font-bold cursor-pointer"
              >
                Log food
              </button>
            </div>
          </div>

          {/* Right: Target & Eaten Stats */}
          <div className="flex-1 space-y-3 min-w-0">
            <div className="rounded-2xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] p-3 flex items-center gap-3">
              <span className="w-9 h-9 rounded-xl bg-[#FF9E6D]/18 text-[#D96B38] dark:text-[#FF9E6D] flex items-center justify-center shrink-0">
                <Trophy className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <div className="text-[11px] font-medium text-[var(--fc-text-secondary)]">
                  Target
                </div>
                <div className="text-sm sm:text-base font-mono font-bold text-[var(--fc-text)] tabular-nums truncate">
                  {targets.calories} cal
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] p-3 flex items-center gap-3">
              <span className="w-9 h-9 rounded-xl bg-[#2BB3A3]/15 text-[#1E9E6A] dark:text-[#2BB3A3] flex items-center justify-center shrink-0">
                <Utensils className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <div className="text-[11px] font-medium text-[var(--fc-text-secondary)]">Eaten</div>
                <div
                  className={`text-sm sm:text-base font-mono font-bold tabular-nums truncate ${
                    isExceeded ? 'text-[#E63946]' : 'text-[var(--fc-text)]'
                  }`}
                >
                  {totals.calories} cal
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Amber Warning Tip when Exceeded */}
        {isExceeded && (
          <div className="rounded-2xl bg-[#FF9E6D]/15 border border-[#FF9E6D]/45 px-3.5 py-2.5 flex items-center gap-2.5 text-xs font-medium text-[var(--fc-text)]">
            <AlertTriangle className="w-4 h-4 text-[#D96B38] dark:text-[#FF9E6D] shrink-0" />
            <span>Over your goal — consider lighter, fiber-rich meals tomorrow.</span>
          </div>
        )}
      </section>

      {/* Macros Card */}
      <section className="fc-card rounded-[24px] p-4 space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm sm:text-base font-bold text-[var(--fc-text)]">Macros</h2>
          <button
            type="button"
            onClick={() => setAnalyticsMode('macros')}
            className="text-xs font-semibold text-[#8357E8] dark:text-[#C4B5FD] hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            See all
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'Carbs', eaten: totals.carbsG, goal: targets.carbsG, color: '#2BB3A3' },
            { label: 'Fats', eaten: totals.fatG, goal: targets.fatG, color: '#8357E8' },
            { label: 'Protein', eaten: totals.proteinG, goal: targets.proteinG, color: '#FF9E6D' },
          ].map((m) => {
            const pct = Math.min(100, Math.round((m.eaten / Math.max(1, m.goal)) * 100));
            return (
              <div key={m.label} className="space-y-1.5">
                <div className="text-xs font-semibold text-[var(--fc-text)]">{m.label}</div>
                <div className="h-2 w-full rounded-full bg-[var(--fc-surface-muted)] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${pct}%`, backgroundColor: m.color }}
                  />
                </div>
                <div className="text-[11px] font-mono tabular-nums text-[var(--fc-text-secondary)]">
                  <span className="text-[var(--fc-text)] font-bold">{Math.round(m.eaten)}</span>/
                  {m.goal}g
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Logged Food Card */}
      <section className="fc-card rounded-[24px] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm sm:text-base font-bold text-[var(--fc-text)]">Logged Food</h2>
          <button
            type="button"
            onClick={() => setAnalyticsMode('logged')}
            className="text-xs font-semibold text-[#8357E8] dark:text-[#C4B5FD] hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            See all
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {dayMeals.length === 0 ? (
          <div className="rounded-2xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] p-4 flex items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-sm font-semibold text-[var(--fc-text)]">No meals logged yet</div>
              <p className="text-xs text-[var(--fc-text-secondary)]">
                Tap + to log, scan a plate, or check off your plan.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openLoggingModal('breakfast')}
              aria-label="Log food"
              className="w-10 h-10 rounded-full fc-gradient text-white flex items-center justify-center shrink-0 shadow-sm cursor-pointer"
            >
              <Plus className="w-5 h-5 stroke-[2.5]" />
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {dayMeals.slice(0, 3).map((m) => {
              const confirming = confirmDeleteMealId === m.id;
              return (
                <div
                  key={m.id}
                  className="rounded-2xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] px-3.5 py-3 flex items-center justify-between gap-2.5"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-xs font-bold text-[var(--fc-text)] truncate">{m.name}</div>
                    <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums text-[var(--fc-text-secondary)]">
                      <span className="capitalize text-[#8357E8] dark:text-[#C4B5FD] font-sans font-semibold">
                        {m.mealType}
                      </span>
                      <span>•</span>
                      <span className="text-[var(--fc-text)] font-semibold">{m.calories} cal</span>
                      <span>•</span>
                      <span>P {m.proteinG}g</span>
                      <span>C {m.carbsG}g</span>
                    </div>
                  </div>
                  {confirming ? (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmDeleteMealId(null);
                          void onDeleteMeal(m.id);
                        }}
                        className="min-h-[30px] px-2.5 rounded-lg bg-[#E63946] text-white text-[11px] font-bold cursor-pointer"
                      >
                        Remove
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteMealId(null)}
                        className="min-h-[30px] px-2 rounded-lg bg-[var(--fc-surface)] text-[var(--fc-text-secondary)] text-[11px] font-semibold cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteMealId(m.id)}
                      aria-label={`Delete ${m.name}`}
                      className="w-8 h-8 rounded-lg text-[var(--fc-text-secondary)] hover:text-[#E63946] flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              );
            })}
            {dayMeals.length > 3 && (
              <button
                type="button"
                onClick={() => setAnalyticsMode('logged')}
                className="w-full py-2 text-xs font-semibold text-[#8357E8] dark:text-[#C4B5FD] hover:underline cursor-pointer"
              >
                View all {dayMeals.length} logged items
              </button>
            )}
          </div>
        )}
      </section>

      {/* Personalized Daily Meal Plan Card */}
      <section className="fc-card rounded-[24px] p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-bold text-[var(--fc-text)]">Meal Plan</h2>
            <p className="text-xs text-[var(--fc-text-secondary)] truncate">
              {readablePlanDate} · {nutritionPrefs.dietType}
              {activeProgram ? ` · ${activeProgram.shortTitle}` : ''}
            </p>
          </div>
          <button
            type="button"
            disabled={generatingAiPlan}
            onClick={() => void handleGenerateAiMealPlan()}
            className="min-h-[34px] px-3 rounded-full bg-[#8357E8]/12 border border-[#8357E8]/35 hover:border-[#8357E8] text-[11px] font-semibold text-[#8357E8] dark:text-[#C4B5FD] inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
          >
            {generatingAiPlan ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            <span>{generatingAiPlan ? 'Updating...' : 'AI Fresh Plan'}</span>
          </button>
        </div>

        <div className="space-y-2.5">
          {plannedMeals.map((item) => {
            const checked = completedPlanIds.has(item.id);
            return (
              <div
                key={item.id}
                className={`rounded-2xl border px-3.5 py-3 flex items-center justify-between gap-3 transition-colors ${
                  checked
                    ? 'bg-[#2BB3A3]/12 border-[#2BB3A3]/45'
                    : 'bg-[var(--fc-surface-muted)] border-[var(--fc-border)] hover:border-[#8357E8]/45'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setBreakdownMeal(item)}
                  className="flex-1 text-left min-w-0 space-y-1 cursor-pointer"
                >
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="font-semibold text-[#8357E8] dark:text-[#C4B5FD]">
                      {item.slotLabel}
                    </span>
                    <span className="text-[var(--fc-text-secondary)]">•</span>
                    <span className="font-mono tabular-nums text-[var(--fc-text-secondary)]">
                      {item.calories} Cal
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-[var(--fc-text)] leading-snug line-clamp-2">
                    {item.name}
                  </div>
                  <div className="text-[11px] font-mono tabular-nums text-[var(--fc-text-secondary)]">
                    C {item.carbsG}g · P {item.proteinG}g · F {item.fatG}g
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => void handleTogglePlannedMeal(item)}
                  aria-label={checked ? `Uncheck ${item.slotLabel}` : `Log ${item.slotLabel}`}
                  className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                    checked
                      ? 'bg-[#2BB3A3] text-white'
                      : 'bg-[var(--fc-surface)] border border-[var(--fc-border)] text-[var(--fc-text-secondary)] hover:border-[#2BB3A3] hover:text-[#2BB3A3]'
                  }`}
                >
                  <Check className="w-4 h-4 stroke-[3]" />
                </button>
              </div>
            );
          })}
        </div>

        <div className="pt-1 flex items-center gap-4 text-xs font-medium text-[var(--fc-text-secondary)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#2BB3A3]" />
            {completedCount} Completed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[var(--fc-border)]" />
            {remainingPlanCount} Remaining
          </span>
        </div>
      </section>

      {/* Nutrition Tips of the Day */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-sm sm:text-base font-bold text-[var(--fc-text)] inline-flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#2BB3A3]" />
            Tips of the day
          </h2>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTipIndex((i) => (i - 1 + dynamicTips.length) % dynamicTips.length)}
              aria-label="Previous nutrition tip"
              className="w-8 h-8 rounded-full bg-[var(--fc-surface)] border border-[var(--fc-border)] text-[var(--fc-text-secondary)] hover:text-[var(--fc-text)] flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setTipIndex((i) => (i + 1) % dynamicTips.length)}
              aria-label="Next nutrition tip"
              className="w-8 h-8 rounded-full bg-[var(--fc-surface)] border border-[var(--fc-border)] text-[var(--fc-text-secondary)] hover:text-[var(--fc-text)] flex items-center justify-center cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div
          key={tipIndex}
          className="fc-card fc-gradient-soft rounded-[22px] p-4 space-y-1.5 fc-fade-in"
        >
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#1E9E6A] dark:text-[#2BB3A3]">Nutrition Focus</span>
            <span className="font-mono tabular-nums text-[var(--fc-text-secondary)]">
              {(tipIndex % dynamicTips.length) + 1}/{dynamicTips.length}
            </span>
          </div>
          <h3 className="font-display text-lg font-medium text-[var(--fc-text)]">
            {activeTip.title}
          </h3>
          <p className="text-xs sm:text-sm text-[var(--fc-text-secondary)] leading-relaxed">
            {activeTip.body}
          </p>
        </div>
      </section>

      {/* Today's Plan Curated Nutrition Programs Carousel */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-sm sm:text-base font-bold text-[var(--fc-text)]">Today’s Plan</h2>
          <button
            type="button"
            onClick={() => setProgramsOverlay({ open: true, programId: null })}
            className="text-xs font-semibold text-[#8357E8] dark:text-[#C4B5FD] hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            See all
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex gap-3 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 pb-1">
          {NUTRITION_PROGRAMS.slice(0, 6).map((program) => {
            const isFollowing = nutritionPrefs.activeProgramId === program.id;
            return (
              <button
                key={program.id}
                type="button"
                onClick={() => setProgramsOverlay({ open: true, programId: program.id })}
                className="shrink-0 w-[196px] text-left fc-card rounded-[20px] overflow-hidden hover:border-[#8357E8]/55 transition-colors flex flex-col cursor-pointer"
              >
                <div className="relative">
                  <ProgramArtwork program={program} className="w-full h-24" />
                  {isFollowing && (
                    <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-[#2BB3A3] text-white text-[10px] font-bold inline-flex items-center gap-0.5">
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                      Following
                    </span>
                  )}
                </div>
                <div className="p-3 space-y-1 flex-1 flex flex-col justify-between">
                  <div className="text-[10px] font-bold text-[#1E9E6A] dark:text-[#2BB3A3]">
                    {program.focusTag}
                  </div>
                  <h3 className="text-xs font-bold text-[var(--fc-text)] leading-snug line-clamp-2">
                    {program.title}
                  </h3>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Quick Health Promo Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
        <div className="fc-card fc-gradient-soft rounded-[22px] p-4 flex items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E63946]">
              <Droplet className="w-3.5 h-3.5" />
              Periods Tracker
            </div>
            <div className="text-sm font-bold text-[var(--fc-text)]">
              Want to track your Periods?
            </div>
            <button
              type="button"
              onClick={onOpenPeriodsPromo}
              className="fc-btn-primary mt-1.5 min-h-[34px] px-3.5 text-xs font-semibold cursor-pointer"
            >
              Log Period Dates
            </button>
          </div>
        </div>

        <div className="fc-card rounded-[22px] p-4 flex items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8357E8] dark:text-[#C4B5FD]">
              <Baby className="w-3.5 h-3.5" />
              Pregnancy Mode
            </div>
            <div className="text-sm font-bold text-[var(--fc-text)]">Track your Pregnancy?</div>
            <button
              type="button"
              onClick={onOpenPregnancyPromo}
              className="fc-btn-secondary mt-1.5 min-h-[34px] px-3.5 text-xs font-semibold cursor-pointer"
            >
              Start Tracking
            </button>
          </div>
        </div>
      </section>

      {/* "What are you eating?" Logging Bottom Sheet */}
      {logSheetOpen && (
        <div
          onClick={() => setLogSheetOpen(false)}
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center fc-backdrop-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md rounded-t-[28px] sm:rounded-[28px] fc-card p-5 pb-[calc(28px+var(--fc-safe-bottom))] sm:pb-6 space-y-5 max-h-[88dvh] overflow-y-auto no-scrollbar shadow-2xl fc-sheet-up"
          >
            {/* Unconditionally mounted file input so Scan Meal can open picker synchronously in the user's tap gesture */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {logMethod !== 'menu' && (
                  <button
                    type="button"
                    onClick={() => {
                      setLogMethod('menu');
                      setParsedDraft(null);
                      setAnalyzeError('');
                    }}
                    aria-label="Back to logging options"
                    className="w-8 h-8 rounded-full bg-[var(--fc-surface-muted)] text-[var(--fc-text)] flex items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                )}
                <h2 className="font-display text-xl font-medium text-[var(--fc-text)]">
                  {logMethod === 'menu'
                    ? 'What are you eating?'
                    : logMethod === 'scan_meal'
                      ? 'Scan Meal Photo'
                      : logMethod === 'scan_barcode'
                        ? 'Scan Food Label'
                        : 'Log Meal'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setLogSheetOpen(false)}
                aria-label="Close"
                className="w-9 h-9 rounded-full bg-[var(--fc-surface-muted)] text-[var(--fc-text-secondary)] hover:text-[var(--fc-text)] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 4 Meal-Type Tiles */}
            <div className="grid grid-cols-4 gap-2">
              {(
                [
                  { id: 'breakfast', label: 'Breakfast' },
                  { id: 'lunch', label: 'Lunch' },
                  { id: 'snack', label: 'Snacks' },
                  { id: 'dinner', label: 'Dinner' },
                ] as const
              ).map((slot) => {
                const active = selectedMealSlot === slot.id;
                return (
                  <button
                    key={slot.id}
                    type="button"
                    onClick={() => setSelectedMealSlot(slot.id)}
                    className={`min-h-[44px] rounded-2xl border text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'fc-gradient border-transparent text-white shadow-xs'
                        : 'bg-[var(--fc-surface-muted)] border-[var(--fc-border)] text-[var(--fc-text-secondary)]'
                    }`}
                  >
                    {slot.label}
                  </button>
                );
              })}
            </div>

            {logMethod === 'menu' ? (
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => setLogMethod('manual')}
                  className="w-full rounded-2xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] hover:border-[#8357E8] p-4 flex items-center gap-3.5 text-left cursor-pointer transition-colors"
                >
                  <span className="w-11 h-11 rounded-2xl bg-[#8357E8]/14 text-[#8357E8] dark:text-[#C4B5FD] flex items-center justify-center shrink-0">
                    <Utensils className="w-5 h-5" />
                  </span>
                  <div className="space-y-0.5">
                    <div className="text-sm font-bold text-[var(--fc-text)]">Log Meal</div>
                    <div className="text-xs text-[var(--fc-text-secondary)]">
                      Type what you ate for instant calorie & macro estimates
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setLogMethod('scan_meal');
                    fileInputRef.current?.click();
                  }}
                  className="w-full rounded-2xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] hover:border-[#2BB3A3] p-4 flex items-center gap-3.5 text-left cursor-pointer transition-colors"
                >
                  <span className="w-11 h-11 rounded-2xl bg-[#2BB3A3]/15 text-[#1E9E6A] dark:text-[#2BB3A3] flex items-center justify-center shrink-0">
                    <Camera className="w-5 h-5" />
                  </span>
                  <div className="space-y-0.5">
                    <div className="text-sm font-bold text-[var(--fc-text)]">Scan Meal</div>
                    <div className="text-xs text-[var(--fc-text-secondary)]">
                      Snap or upload a plate photo for AI nutrition analysis
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setLogMethod('scan_barcode');
                    fileInputRef.current?.click();
                  }}
                  className="w-full rounded-2xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] hover:border-[#C44B8F] p-4 flex items-center gap-3.5 text-left cursor-pointer transition-colors"
                >
                  <span className="w-11 h-11 rounded-2xl bg-[#C44B8F]/14 text-[#C44B8F] dark:text-[#F472B6] flex items-center justify-center shrink-0">
                    <ScanBarcode className="w-5 h-5" />
                  </span>
                  <div className="space-y-0.5">
                    <div className="text-sm font-bold text-[var(--fc-text)]">
                      Scan Barcode / Label
                    </div>
                    <div className="text-xs text-[var(--fc-text-secondary)]">
                      Upload a nutrition facts label or enter a packaged food
                    </div>
                  </div>
                </button>
              </div>
            ) : (
              <form onSubmit={handleAnalyzeFood} className="space-y-3.5">

                <input
                  type="text"
                  maxLength={400}
                  value={mealQuery}
                  onChange={(e) => setMealQuery(e.target.value)}
                  placeholder={
                    logMethod === 'scan_barcode'
                      ? 'e.g. Chobani Plain Greek Yogurt 170g or attach label photo'
                      : 'e.g. Grilled salmon, quinoa, avocado & spinach'
                  }
                  className="w-full min-h-[46px] px-3.5 rounded-xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] text-sm text-[var(--fc-text)] placeholder:text-[var(--fc-text-secondary)]/70 focus:outline-none focus:border-[#8357E8]"
                />

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="min-h-[44px] px-4 rounded-xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] text-xs font-semibold text-[var(--fc-text)] inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Camera className="w-4 h-4 text-[#2BB3A3]" />
                    {photoPreview ? 'Change Photo' : 'Add Photo'}
                  </button>
                  <button
                    type="submit"
                    disabled={analyzing}
                    className="fc-btn-primary flex-1 min-h-[44px] disabled:opacity-50 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {analyzing && <Loader2 className="w-4 h-4 animate-spin" />}
                    {analyzing ? 'Analyzing...' : 'Analyze Nutrition'}
                  </button>
                </div>

                {photoPreview && (
                  <div className="relative inline-block">
                    <img
                      src={photoPreview}
                      alt="Selected food preview"
                      className="h-28 w-44 object-cover rounded-xl border border-[var(--fc-border)]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setPhotoBase64('');
                        setPhotoPreview('');
                        if (fileInputRef.current) fileInputRef.current.value = '';
                      }}
                      aria-label="Remove photo"
                      className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-[#E63946] text-white flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {analyzeError && (
                  <p className="text-xs font-medium text-[#E63946]" role="alert">
                    {analyzeError}
                  </p>
                )}

                {parsedDraft && (
                  <div className="rounded-2xl bg-[var(--fc-surface-muted)] border border-[#2BB3A3]/45 p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-bold text-sm text-[var(--fc-text)]">
                        {parsedDraft.name}
                      </div>
                      <span className="font-mono text-sm font-bold text-[#1E9E6A] dark:text-[#2BB3A3] shrink-0">
                        {parsedDraft.calories} cal
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-3 text-xs font-mono text-[var(--fc-text-secondary)]">
                      <span>C {parsedDraft.carbsG}g</span>
                      <span>P {parsedDraft.proteinG}g</span>
                      <span>F {parsedDraft.fatG}g</span>
                      <span>Iron {parsedDraft.ironMg}mg</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleSaveParsedMeal()}
                      className="w-full min-h-[44px] rounded-full bg-[#2BB3A3] hover:bg-[#23998B] text-white text-sm font-bold cursor-pointer"
                    >
                      Save to {selectedMealSlot.charAt(0).toUpperCase() + selectedMealSlot.slice(1)}
                    </button>
                  </div>
                )}
              </form>
            )}
          </div>
        </div>
      )}

      {/* Full-Screen Overlays */}
      {analyticsMode && (
        <NutritionAnalyticsView
          initialMode={analyticsMode}
          selectedDate={selectedDate}
          todayIso={todayIso}
          profile={profile}
          targets={targets}
          meals={meals}
          onSelectDate={onSelectDate}
          onDeleteMeal={onDeleteMeal}
          onOpenLogSheet={() => openLoggingModal('breakfast')}
          onClose={() => setAnalyticsMode(null)}
        />
      )}

      {breakdownMeal && (
        <NutritionBreakdownView
          meal={breakdownMeal}
          isLogged={completedPlanIds.has(breakdownMeal.id)}
          onLogMeal={handleLogBreakdownMeal}
          onClose={() => setBreakdownMeal(null)}
        />
      )}

      {programsOverlay.open && (
        <NutritionProgramsView
          initialProgramId={programsOverlay.programId}
          activeProgramId={nutritionPrefs.activeProgramId}
          onStartProgram={(program) => {
            onSelectProgram(program);
            onNotify('Plan started successfully');
          }}
          onStopProgram={
            onStopProgram
              ? () => {
                  onStopProgram();
                  onNotify('Returned to standard cycle-synced plan');
                }
              : undefined
          }
          onClose={() => setProgramsOverlay({ open: false, programId: null })}
        />
      )}
    </div>
  );
}
