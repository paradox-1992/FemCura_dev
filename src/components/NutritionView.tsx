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
  RotateCcw,
  ScanBarcode,
  Sparkles,
  Trash2,
  Trophy,
  Utensils,
  X,
} from 'lucide-react';
import { estimateFoodPhoto, type FoodEstimateData } from '../lib/periodBackendApi';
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

function formatFoodCountdown(seconds: number): string {
  const safe = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function encodeResizedJpeg(
  img: HTMLImageElement,
  maxDim: number,
  quality: number,
): { base64: string; dataUrl: string } {
  let { width, height } = img;
  if (width > maxDim || height > maxDim) {
    const ratio = Math.min(maxDim / width, maxDim / height);
    width = Math.max(1, Math.round(width * ratio));
    height = Math.max(1, Math.round(height * ratio));
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas context unavailable.');
  }
  ctx.drawImage(img, 0, 0, width, height);
  const dataUrl = canvas.toDataURL('image/jpeg', quality);
  const base64 = dataUrl.split(',')[1] || '';
  return { base64, dataUrl };
}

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
        try {
          // AWS /v1/food recommends resizing long edge <= 1280px, JPEG quality 80 (~150-350 KB)
          let encoded = encodeResizedJpeg(img, 1280, 0.8);
          // Safety re-compression if base64 still exceeds safe threshold (< 5,000,000 chars / 3.5 MB decoded)
          if (encoded.base64.length > 4_500_000) {
            encoded = encodeResizedJpeg(img, 960, 0.65);
          }
          resolve({
            base64: encoded.base64,
            mimeType: 'image/jpeg',
            previewUrl: encoded.dataUrl,
          });
        } catch (err) {
          reject(err instanceof Error ? err : new Error('Unable to process image.'));
        }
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
  const [foodEstimate, setFoodEstimate] = useState<FoodEstimateData | null>(null);
  const [foodRateLimitSec, setFoodRateLimitSec] = useState(0);
  const [foodRetryable, setFoodRetryable] = useState(false);

  // Manual meal logging fields (AWS /v1/food is photo-only)
  const [manualName, setManualName] = useState('');
  const [manualCalories, setManualCalories] = useState('');
  const [manualProtein, setManualProtein] = useState('');
  const [manualCarbs, setManualCarbs] = useState('');
  const [manualFat, setManualFat] = useState('');
  const [manualError, setManualError] = useState('');

  const [planSeedOffset, setPlanSeedOffset] = useState(0);
  const [refreshingPlan, setRefreshingPlan] = useState(false);
  const [tipIndex, setTipIndex] = useState(0);
  const [confirmDeleteMealId, setConfirmDeleteMealId] = useState<string | null>(null);

  useEffect(() => {
    if (foodRateLimitSec <= 0) return;
    const timer = window.setInterval(() => {
      setFoodRateLimitSec((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [foodRateLimitSec]);

  useBackHandler(logSheetOpen, () => {
    if (logMethod !== 'menu') {
      setLogMethod('menu');
      setFoodEstimate(null);
      setAnalyzeError('');
      setFoodRetryable(false);
      setManualError('');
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
    const planDateKey =
      planSeedOffset === 0 ? selectedDate : addDays(selectedDate, planSeedOffset * 3);
    return buildPersonalizedDailyMealPlan(nutritionPrefs, targets, activeStageLabel, planDateKey);
  }, [planSeedOffset, nutritionPrefs, targets, activeStageLabel, selectedDate]);

  useEffect(() => {
    setPlanSeedOffset(0);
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

  function handleRefreshMealPlan() {
    setRefreshingPlan(true);
    setPlanSeedOffset((prev) => (prev + 1) % 7);
    onNotify('Refreshed your personalized meal plan');
    window.setTimeout(() => {
      setRefreshingPlan(false);
    }, 260);
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setAnalyzeError('');
    setFoodRetryable(false);
    setFoodEstimate(null);
    try {
      const processed = await fileToResizedBase64(file);
      setPhotoBase64(processed.base64);
      setPhotoMime(processed.mimeType);
      setPhotoPreview(processed.previewUrl);
    } catch (err) {
      setAnalyzeError(err instanceof Error ? err.message : 'Unable to process image.');
    }
  }

  async function runFoodPhotoEstimate() {
    if (analyzing || foodRateLimitSec > 0) return;
    if (!photoBase64) {
      setAnalyzeError('Please take or select a meal photo first.');
      return;
    }

    setAnalyzing(true);
    setAnalyzeError('');
    setFoodRetryable(false);
    setFoodEstimate(null);

    try {
      const result = await estimateFoodPhoto(photoBase64, photoMime, mealQuery);
      if (result.ok) {
        setFoodEstimate(result.value);
        return;
      }

      if (result.kind === 'invalid_photo') {
        setAnalyzeError(`This photo can't be used: ${result.reason}`);
      } else if (result.kind === 'photo_too_large') {
        setAnalyzeError('That photo is too large. Please try a smaller or closer photo.');
      } else if (result.kind === 'rate_limited') {
        setFoodRateLimitSec(result.retryAfterSeconds);
        setAnalyzeError(
          `Hourly food photo limit reached. You can scan another photo in ${formatFoodCountdown(result.retryAfterSeconds)}.`,
        );
      } else if (result.kind === 'unavailable') {
        setAnalyzeError(
          'Food scanner is temporarily unavailable. Try again, or pick a different photo if this one may be corrupted.',
        );
        setFoodRetryable(true);
      } else if (result.kind === 'unauthorized') {
        setAnalyzeError(result.message);
      } else if (result.kind === 'offline') {
        setAnalyzeError('No internet connection. Check your network and try again.');
        setFoodRetryable(true);
      } else if (result.kind === 'timeout') {
        setAnalyzeError('Photo analysis timed out. Please try again.');
        setFoodRetryable(true);
      } else {
        setAnalyzeError(
          `Something went wrong while analyzing your photo${result.requestId ? ` (ref ${result.requestId})` : ''}.`,
        );
        setFoodRetryable(true);
      }
    } catch {
      setAnalyzeError('Could not analyze photo right now. Please try again.');
      setFoodRetryable(true);
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleAnalyzeFood(e: React.FormEvent) {
    e.preventDefault();
    await runFoodPhotoEstimate();
  }

  async function handleSaveFoodEstimate() {
    if (!foodEstimate || !foodEstimate.foodDetected) return;
    const itemSummary = foodEstimate.items
      .map((i) => i.name.trim())
      .filter(Boolean)
      .slice(0, 3)
      .join(', ');
    const mealName = (itemSummary || mealQuery.trim() || 'Scanned Meal').slice(0, 120);
    const rangeNote = `Estimated ${foodEstimate.totalLow}–${foodEstimate.totalHigh} kcal (${foodEstimate.confidence} confidence).${foodEstimate.notes ? ` ${foodEstimate.notes}` : ''}`;

    await onAddMeal({
      id: `meal_${Date.now()}`,
      userId: profile.userId,
      date: selectedDate,
      mealType: selectedMealSlot,
      name: mealName,
      calories: foodEstimate.totalBest,
      proteinG: 0,
      carbsG: 0,
      fatG: 0,
      ironMg: 0,
      folateMcg: 0,
      magnesiumMg: 0,
      calciumMg: 0,
      cycleNote: rangeNote.slice(0, 300),
    });
    onNotify(`Logged ${mealName} (~${foodEstimate.totalBest} kcal)`);
    setFoodEstimate(null);
    setMealQuery('');
    setPhotoBase64('');
    setPhotoPreview('');
    setAnalyzeError('');
    setFoodRetryable(false);
    setLogMethod('menu');
    setLogSheetOpen(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  async function handleSaveManualMeal(e: React.FormEvent) {
    e.preventDefault();
    const trimmedName = manualName.trim();
    const kcal = Math.round(Number(manualCalories));
    if (!trimmedName) {
      setManualError('Please enter a meal name.');
      return;
    }
    if (!manualCalories.trim() || Number.isNaN(kcal) || kcal < 0 || kcal > 10000) {
      setManualError('Please enter a valid calorie amount (0–10000 kcal).');
      return;
    }

    const proteinG = Math.max(0, Math.round((Number(manualProtein) || 0) * 10) / 10);
    const carbsG = Math.max(0, Math.round((Number(manualCarbs) || 0) * 10) / 10);
    const fatG = Math.max(0, Math.round((Number(manualFat) || 0) * 10) / 10);

    await onAddMeal({
      id: `meal_${Date.now()}`,
      userId: profile.userId,
      date: selectedDate,
      mealType: selectedMealSlot,
      name: trimmedName.slice(0, 120),
      calories: kcal,
      proteinG,
      carbsG,
      fatG,
      ironMg: 0,
      folateMcg: 0,
      magnesiumMg: 0,
      calciumMg: 0,
      cycleNote: `Logged manually for ${activeStageLabel}.`,
    });

    onNotify(`Logged ${trimmedName} (${kcal} cal)`);
    setManualName('');
    setManualCalories('');
    setManualProtein('');
    setManualCarbs('');
    setManualFat('');
    setManualError('');
    setLogMethod('menu');
    setLogSheetOpen(false);
  }

  function openLoggingModal(slot: MealType = 'breakfast') {
    setSelectedMealSlot(slot);
    setLogMethod('menu');
    setAnalyzeError('');
    setFoodRetryable(false);
    setFoodEstimate(null);
    setManualError('');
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
            disabled={refreshingPlan}
            onClick={handleRefreshMealPlan}
            className="min-h-[34px] px-3 rounded-full bg-[#8357E8]/12 border border-[#8357E8]/35 hover:border-[#8357E8] text-[11px] font-semibold text-[#8357E8] dark:text-[#C4B5FD] inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
          >
            {refreshingPlan ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            <span>{refreshingPlan ? 'Updating...' : 'Fresh Plan'}</span>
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
                      setFoodEstimate(null);
                      setAnalyzeError('');
                      setFoodRetryable(false);
                      setManualError('');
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
                        ? 'Scan Food / Label Photo'
                        : 'Log Meal Manually'}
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
                    <div className="text-sm font-bold text-[var(--fc-text)]">Scan Meal Photo</div>
                    <div className="text-xs text-[var(--fc-text-secondary)]">
                      Snap or upload a plate photo for an estimated calorie range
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
                      Scan Packaged Food / Label
                    </div>
                    <div className="text-xs text-[var(--fc-text-secondary)]">
                      Upload a photo of your food or snack for an instant estimate
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setManualError('');
                    setLogMethod('manual');
                  }}
                  className="w-full rounded-2xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] hover:border-[#8357E8] p-4 flex items-center gap-3.5 text-left cursor-pointer transition-colors"
                >
                  <span className="w-11 h-11 rounded-2xl bg-[#8357E8]/14 text-[#8357E8] dark:text-[#C4B5FD] flex items-center justify-center shrink-0">
                    <Utensils className="w-5 h-5" />
                  </span>
                  <div className="space-y-0.5">
                    <div className="text-sm font-bold text-[var(--fc-text)]">Log Meal Manually</div>
                    <div className="text-xs text-[var(--fc-text-secondary)]">
                      Enter meal name, calories, and optional macros directly
                    </div>
                  </div>
                </button>
              </div>
            ) : logMethod === 'manual' ? (
              <form onSubmit={handleSaveManualMeal} className="space-y-3.5">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[var(--fc-text-secondary)]">
                    Meal name
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={manualName}
                    onChange={(e) => {
                      setManualName(e.target.value);
                      setManualError('');
                    }}
                    placeholder="e.g. Grilled salmon, quinoa & spinach"
                    className="w-full min-h-[46px] px-3.5 rounded-xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] text-sm text-[var(--fc-text)] placeholder:text-[var(--fc-text-secondary)]/70 focus:outline-none focus:border-[#8357E8]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[var(--fc-text-secondary)]">
                    Calories (kcal)
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={10000}
                    value={manualCalories}
                    onChange={(e) => {
                      setManualCalories(e.target.value);
                      setManualError('');
                    }}
                    placeholder="e.g. 520"
                    className="w-full min-h-[46px] px-3.5 rounded-xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] text-sm font-mono text-[var(--fc-text)] placeholder:text-[var(--fc-text-secondary)]/70 focus:outline-none focus:border-[#8357E8]"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-[var(--fc-text-secondary)]">
                      Protein (g)
                    </label>
                    <input
                      type="number"
                      inputMode="decimal"
                      min={0}
                      max={500}
                      value={manualProtein}
                      onChange={(e) => setManualProtein(e.target.value)}
                      placeholder="Optional"
                      className="w-full min-h-[42px] px-3 rounded-xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] text-xs font-mono text-[var(--fc-text)] placeholder:text-[var(--fc-text-secondary)]/60 focus:outline-none focus:border-[#8357E8]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-[var(--fc-text-secondary)]">
                      Carbs (g)
                    </label>
                    <input
                      type="number"
                      inputMode="decimal"
                      min={0}
                      max={1000}
                      value={manualCarbs}
                      onChange={(e) => setManualCarbs(e.target.value)}
                      placeholder="Optional"
                      className="w-full min-h-[42px] px-3 rounded-xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] text-xs font-mono text-[var(--fc-text)] placeholder:text-[var(--fc-text-secondary)]/60 focus:outline-none focus:border-[#8357E8]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-[var(--fc-text-secondary)]">
                      Fat (g)
                    </label>
                    <input
                      type="number"
                      inputMode="decimal"
                      min={0}
                      max={500}
                      value={manualFat}
                      onChange={(e) => setManualFat(e.target.value)}
                      placeholder="Optional"
                      className="w-full min-h-[42px] px-3 rounded-xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] text-xs font-mono text-[var(--fc-text)] placeholder:text-[var(--fc-text-secondary)]/60 focus:outline-none focus:border-[#8357E8]"
                    />
                  </div>
                </div>

                {manualError && (
                  <p className="text-xs font-medium text-[#E63946]" role="alert">
                    {manualError}
                  </p>
                )}

                <button
                  type="submit"
                  className="fc-btn-primary w-full min-h-[46px] text-sm font-semibold cursor-pointer"
                >
                  Save to {selectedMealSlot.charAt(0).toUpperCase() + selectedMealSlot.slice(1)}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setLogMethod('scan_meal');
                    fileInputRef.current?.click();
                  }}
                  className="w-full py-1.5 text-xs font-semibold text-[#8357E8] dark:text-[#C4B5FD] hover:underline cursor-pointer"
                >
                  Have a photo? Scan Meal Photo instead
                </button>
              </form>
            ) : (
              <form onSubmit={handleAnalyzeFood} className="space-y-3.5">
                {photoPreview ? (
                  <div className="relative rounded-2xl overflow-hidden border border-[var(--fc-border)] bg-[var(--fc-surface-muted)]">
                    <img
                      src={photoPreview}
                      alt="Selected meal preview"
                      className="h-44 w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setPhotoBase64('');
                        setPhotoPreview('');
                        setFoodEstimate(null);
                        setAnalyzeError('');
                        setFoodRetryable(false);
                        if (fileInputRef.current) fileInputRef.current.value = '';
                      }}
                      aria-label="Remove photo"
                      className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-black/65 text-white flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full min-h-[112px] rounded-2xl border-2 border-dashed border-[var(--fc-border)] hover:border-[#2BB3A3] bg-[var(--fc-surface-muted)]/70 flex flex-col items-center justify-center gap-2 p-4 text-center transition-colors cursor-pointer"
                  >
                    <Camera className="w-6 h-6 text-[#2BB3A3]" />
                    <span className="text-sm font-semibold text-[var(--fc-text)]">
                      Tap to take or select a meal photo
                    </span>
                    <span className="text-[11px] text-[var(--fc-text-secondary)]">
                      JPEG, PNG, or WebP · automatically resized for fast analysis
                    </span>
                  </button>
                )}

                <div className="space-y-1">
                  <input
                    type="text"
                    maxLength={200}
                    value={mealQuery}
                    onChange={(e) => setMealQuery(e.target.value)}
                    placeholder="Optional note (e.g. 2 slices, no oil, restaurant portion)"
                    className="w-full min-h-[46px] px-3.5 rounded-xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] text-sm text-[var(--fc-text)] placeholder:text-[var(--fc-text-secondary)]/70 focus:outline-none focus:border-[#8357E8]"
                  />
                  {mealQuery.length > 150 && (
                    <div className="text-[10px] font-mono text-right text-[var(--fc-text-secondary)]">
                      {mealQuery.length}/200
                    </div>
                  )}
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={analyzing}
                    onClick={() => fileInputRef.current?.click()}
                    className="min-h-[44px] px-4 rounded-xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] text-xs font-semibold text-[var(--fc-text)] disabled:opacity-50 inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Camera className="w-4 h-4 text-[#2BB3A3]" />
                    {photoPreview ? 'Change Photo' : 'Add Photo'}
                  </button>
                  <button
                    type="submit"
                    disabled={analyzing || foodRateLimitSec > 0 || !photoBase64}
                    className="fc-btn-primary flex-1 min-h-[44px] disabled:opacity-50 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {analyzing && <Loader2 className="w-4 h-4 animate-spin" />}
                    {analyzing
                      ? 'Estimating...'
                      : foodRateLimitSec > 0
                        ? `Wait ${formatFoodCountdown(foodRateLimitSec)}`
                        : 'Estimate Calories'}
                  </button>
                </div>

                {foodRateLimitSec > 0 && (
                  <div className="rounded-xl bg-[#FF9E6D]/12 border border-[#FF9E6D]/35 px-3.5 py-2.5 text-xs text-[#D96B38] dark:text-[#FF9E6D] flex items-center justify-between gap-2">
                    <span>Hourly food photo limit reached. Try again shortly.</span>
                    <span className="font-mono font-bold tabular-nums shrink-0">
                      {formatFoodCountdown(foodRateLimitSec)}
                    </span>
                  </div>
                )}

                {analyzeError && foodRateLimitSec === 0 && (
                  <div
                    role="alert"
                    className="rounded-xl bg-[#E63946]/10 border border-[#E63946]/30 px-3.5 py-2.5 space-y-2"
                  >
                    <p className="text-xs font-medium text-[#E63946] leading-relaxed">
                      {analyzeError}
                    </p>
                    {foodRetryable && photoBase64 && (
                      <button
                        type="button"
                        disabled={analyzing}
                        onClick={() => void runFoodPhotoEstimate()}
                        className="min-h-[32px] px-3 rounded-full bg-[#E63946] hover:bg-[#D12B38] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Try again
                      </button>
                    )}
                  </div>
                )}

                {foodEstimate && !foodEstimate.foodDetected && (
                  <div className="rounded-2xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] p-4 space-y-3">
                    <div className="space-y-1">
                      <div className="text-sm font-bold text-[var(--fc-text)]">
                        I couldn’t see any food in this photo
                      </div>
                      {foodEstimate.notes && (
                        <p className="text-xs text-[var(--fc-text-secondary)] leading-relaxed">
                          {foodEstimate.notes}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full min-h-[42px] rounded-full fc-btn-secondary text-xs font-semibold cursor-pointer"
                    >
                      Try Another Photo
                    </button>
                    <p className="text-[11px] text-[var(--fc-text-secondary)] leading-snug">
                      {foodEstimate.disclaimer}
                    </p>
                  </div>
                )}

                {foodEstimate && foodEstimate.foodDetected && (
                  <div className="rounded-2xl bg-[var(--fc-surface-muted)] border border-[#2BB3A3]/45 p-4 space-y-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-0.5 min-w-0">
                        <div className="text-base font-bold text-[var(--fc-text)] leading-tight">
                          About {foodEstimate.totalBest} kcal
                        </div>
                        <div className="text-xs font-mono tabular-nums text-[var(--fc-text-secondary)]">
                          Range: {foodEstimate.totalLow}–{foodEstimate.totalHigh} kcal
                        </div>
                      </div>
                      <span
                        className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-semibold capitalize ${
                          foodEstimate.confidence === 'high'
                            ? 'bg-[#2BB3A3]/18 text-[#1E9E6A] dark:text-[#2BB3A3]'
                            : foodEstimate.confidence === 'medium'
                              ? 'bg-[#8357E8]/15 text-[#8357E8] dark:text-[#C4B5FD]'
                              : 'bg-[#FF9E6D]/18 text-[#D96B38] dark:text-[#FF9E6D]'
                        }`}
                      >
                        {foodEstimate.confidence} confidence
                      </span>
                    </div>

                    {foodEstimate.confidence === 'low' && (
                      <div className="rounded-xl bg-[#FF9E6D]/12 border border-[#FF9E6D]/30 px-3 py-2 text-[11px] text-[var(--fc-text-secondary)] leading-relaxed">
                        Low confidence — adding a short note about portion size or ingredients above and re-scanning can narrow the range.
                      </div>
                    )}

                    {foodEstimate.items.length > 0 && (
                      <div className="space-y-2 border-t border-[var(--fc-border)] pt-2.5">
                        {foodEstimate.items.map((item, idx) => (
                          <div
                            key={`${item.name}_${idx}`}
                            className="flex items-start justify-between gap-3 text-xs"
                          >
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="font-semibold text-[var(--fc-text)] break-words leading-snug">
                                {item.name}
                              </div>
                              {item.portion && (
                                <div className="text-[11px] text-[var(--fc-text-secondary)] break-words leading-snug">
                                  {item.portion}
                                </div>
                              )}
                            </div>
                            <div className="text-right font-mono tabular-nums shrink-0">
                              <div className="font-bold text-[var(--fc-text)]">
                                ~{item.caloriesBest} kcal
                              </div>
                              <div className="text-[10px] text-[var(--fc-text-secondary)]">
                                {item.caloriesLow}–{item.caloriesHigh}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {foodEstimate.notes && (
                      <p className="text-xs text-[var(--fc-text-secondary)] leading-relaxed border-t border-[var(--fc-border)] pt-2.5">
                        {foodEstimate.notes}
                      </p>
                    )}

                    <button
                      type="button"
                      onClick={() => void handleSaveFoodEstimate()}
                      className="w-full min-h-[44px] rounded-full bg-[#2BB3A3] hover:bg-[#23998B] text-white text-sm font-bold cursor-pointer"
                    >
                      Save to {selectedMealSlot.charAt(0).toUpperCase() + selectedMealSlot.slice(1)} (~
                      {foodEstimate.totalBest} kcal)
                    </button>

                    <p className="text-[11px] text-[var(--fc-text-secondary)] leading-snug">
                      {foodEstimate.disclaimer}
                    </p>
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
