import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Bell, Check, ChevronLeft, Loader2, Plus, Sparkles, X } from 'lucide-react';
import { FemVerseLogo } from './FemVerseLogo';
import { GoogleSignInButton } from './GoogleSignInButton';
import { HorizontalRulerPicker } from './HorizontalRulerPicker';
import { NutritionPlanProgressScreen } from './NutritionPlanProgressScreen';
import { HorizontalNumberWheel, VerticalNumberWheel } from './OnboardingWheelPickers';
import { useBackHandler } from '../lib/backHandler';
import { addDays, parseIsoDate, toIsoDate } from '../lib/cycleMath';
import { FEMCURA_MEDIA } from '../lib/femcuraMedia';
import {
  ACTIVITY_LEVEL_OPTIONS,
  ALLERGY_OPTIONS,
  calculateMacroTargets,
  DEFAULT_NUTRITION_PREFS,
  DIET_OPTIONS,
  MEDICAL_CONDITION_OPTIONS,
  WELLNESS_GOAL_OPTIONS,
} from '../data/nutritionPrograms';
import type { ActivityLevelId, NutritionPreferences, TrackingMode } from '../types';

export type OnboardingGoal = 'periods' | 'pregnancy' | 'conceive' | 'nutrition' | 'fitness';
export type PregnancyCalcMethod = 'lmp' | 'conception' | 'ivf';

export interface OnboardingResult {
  goal: OnboardingGoal;
  trackingMode: TrackingMode;
  displayName?: string;
  age: number;
  lastPeriodStart: string;
  dueDate?: string;
  periodLength: number;
  cycleLength: number;
  nutritionPrefs?: NutritionPreferences;
  calorieGoal?: number;
  notificationsAllowed?: boolean;
}

interface OnboardingFlowProps {
  initialLastPeriodStart: string;
  initialPeriodLength: number;
  initialCycleLength: number;
  onComplete: (result: OnboardingResult) => void;
  onLoginExisting?: () => Promise<void>;
  loginPending?: boolean;
  authError?: string;
  onSkip?: () => void;
}

const PLAN_STEPS = [
  'Gathering your information',
  'Understanding your body patterns',
  'Aligning insights with your lifestyle',
  'Tailoring recommendations just for you',
];

const WEEKDAYS_SHORT = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

function GoalIllustration({ type }: { type: OnboardingGoal }) {
  const srcMap: Record<OnboardingGoal, { src: string; alt: string }> = {
    periods: { src: FEMCURA_MEDIA.periodCare, alt: 'Track periods' },
    pregnancy: { src: FEMCURA_MEDIA.pregnancyHero, alt: 'Track pregnancy' },
    conceive: { src: FEMCURA_MEDIA.mindfulnessCalm, alt: 'Fertility and conception' },
    nutrition: { src: FEMCURA_MEDIA.nutritionBowl, alt: 'Nutrition tracking' },
    fitness: { src: FEMCURA_MEDIA.welcomeHero, alt: 'Fitness and movement' },
  };
  const meta = srcMap[type];
  return (
    <div className="w-20 h-20 rounded-2xl overflow-hidden border border-[var(--fc-border)] bg-[var(--fc-surface-muted)] shadow-xs">
      <img src={meta.src} alt={meta.alt} className="w-full h-full object-cover" />
    </div>
  );
}

function PregnancyMethodIllustration() {
  return (
    <div className="relative w-36 h-36 mx-auto flex items-center justify-center">
      <div
        className="absolute inset-0 rounded-full blur-2xl opacity-40"
        style={{
          background:
            'radial-gradient(circle, rgba(131,87,232,0.55) 0%, rgba(255,107,107,0.3) 65%, transparent 100%)',
        }}
      />
      <div className="relative w-32 h-32 rounded-full overflow-hidden border-2 border-[#8357E8]/35 shadow-lg">
        <img
          src={FEMCURA_MEDIA.pregnancyHero}
          alt="Pregnancy calculation"
          className="w-full h-full object-cover"
        />
      </div>
    </div>
  );
}

function AgeHeaderIllustration() {
  return (
    <div className="relative w-40 h-32 mx-auto flex items-center justify-center" aria-hidden="true">
      <div
        className="absolute inset-2 rounded-full blur-2xl opacity-35"
        style={{
          background:
            'radial-gradient(circle, rgba(131,87,232,0.55) 0%, rgba(255,107,107,0.28) 65%, transparent 100%)',
        }}
      />
      <div className="relative flex items-center justify-center">
        <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-[#8357E8]/35 shadow-md">
          <img
            src={FEMCURA_MEDIA.mindfulnessCalm}
            alt=""
            className="w-full h-full object-cover"
          />
        </div>
        <span className="absolute -left-5 bottom-2 px-3 py-1 rounded-xl fc-gradient text-white text-xs font-bold shadow-md">
          Age
        </span>
      </div>
    </div>
  );
}

function PeriodCalendarIllustration({ periodLength }: { periodLength: number }) {
  const heartCount = Math.min(7, Math.max(2, periodLength));
  return (
    <div className="relative w-64 h-40 mx-auto flex items-center justify-center" aria-hidden="true">
      <div
        className="absolute inset-4 rounded-full blur-2xl opacity-30"
        style={{
          background:
            'radial-gradient(circle, rgba(131,87,232,0.45) 0%, rgba(230,57,70,0.22) 65%, transparent 100%)',
        }}
      />
      <svg viewBox="0 0 260 154" fill="none" className="relative z-10 w-64 h-40">
        <g transform="translate(58 20)">
          <rect
            x="0"
            y="8"
            width="144"
            height="108"
            rx="16"
            fill="var(--fc-surface)"
            stroke="var(--fc-border)"
            strokeWidth="2"
          />
          <rect x="0" y="8" width="144" height="24" rx="12" fill="#8357E8" />
          {[22, 46, 72, 98, 122].map((rx) => (
            <rect key={rx} x={rx - 3} y="2" width="6" height="14" rx="3" fill="#2A1745" />
          ))}
          {Array.from({ length: 21 }, (_, idx) => {
            const col = idx % 7;
            const row = Math.floor(idx / 7);
            const x = 14 + col * 19;
            const y = 48 + row * 22;
            const isMarked = idx < heartCount;
            return (
              <g key={idx}>
                {isMarked ? (
                  <path
                    d={`M${x} ${y - 2} C${x} ${y - 5.5} ${x + 5.5} ${y - 5.5} ${x + 5.5} ${y - 2} C${x + 5.5} ${y + 2} ${x} ${y + 5.5} ${x} ${y + 5.5} C${x} ${y + 5.5} ${x - 5.5} ${y + 2} ${x - 5.5} ${y - 2} C${x - 5.5} ${y - 5.5} ${x} ${y - 5.5} ${x} ${y - 2} Z`}
                    fill="#E63946"
                  />
                ) : (
                  <rect
                    x={x - 5}
                    y={y - 4}
                    width="10"
                    height="8"
                    rx="2.5"
                    fill="var(--fc-border)"
                  />
                )}
              </g>
            );
          })}
        </g>
        <circle cx="216" cy="116" r="4" fill="#FF6B6B" fillOpacity="0.7" />
        <circle cx="44" cy="36" r="4" fill="#8357E8" fillOpacity="0.65" />
      </svg>
    </div>
  );
}

function CycleWheelGraphic({ cycleLength }: { cycleLength: number }) {
  const size = 216;
  const cx = size / 2;
  const cy = size / 2;
  const r = 78;
  const circ = 2 * Math.PI * r;
  const seg = (frac: number) => circ * frac;

  return (
    <div className="relative w-56 h-44 mx-auto flex items-center justify-center" aria-hidden="true">
      <div className="relative w-44 h-44 flex items-center justify-center">
        <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-full -rotate-90">
          <circle
            cx={cx}
            cy={cy}
            r={r}
            fill="var(--fc-surface-muted)"
            stroke="var(--fc-ring-track)"
            strokeWidth="18"
          />
          <circle
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            stroke="#E63946"
            strokeWidth="18"
            strokeDasharray={`${seg(0.18)} ${circ}`}
            strokeDashoffset="0"
          />
          <circle
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            stroke="#FF9E6D"
            strokeWidth="18"
            strokeDasharray={`${seg(0.28)} ${circ}`}
            strokeDashoffset={-seg(0.19)}
          />
          <circle
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            stroke="#2BB3A3"
            strokeWidth="18"
            strokeDasharray={`${seg(0.14)} ${circ}`}
            strokeDashoffset={-seg(0.48)}
          />
          <circle
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            stroke="#8357E8"
            strokeWidth="18"
            strokeDasharray={`${seg(0.36)} ${circ}`}
            strokeDashoffset={-seg(0.63)}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <FemVerseLogo size={40} />
          <span className="text-[11px] font-mono font-semibold tabular-nums text-[var(--fc-text)] mt-1.5">
            {cycleLength}-day cycle
          </span>
        </div>
      </div>
    </div>
  );
}

export function OnboardingFlow({
  initialLastPeriodStart,
  initialPeriodLength,
  initialCycleLength,
  onComplete,
  onLoginExisting,
  loginPending: externalLoginPending = false,
  authError = '',
  onSkip,
}: OnboardingFlowProps) {
  const todayIso = useMemo(() => toIsoDate(new Date()), []);
  // Shared: 0 = Splash, 99 = Welcome, 1 = Goal, 2 = Age
  // Periods/Conceive path: 3 = Last Period, 4 = Period Days, 5 = Cycle Length, 6 = Creating Plan
  // Pregnancy path: 21 = Due Date Method, 22 = Pregnancy Date Calendar (with 7-day validation), 6 = Creating Plan
  // Nutrition path: 11..17 = Questions & Rulers, 18 = Nutrition Plan Progress
  const [step, setStep] = useState<number>(0);
  const [stepDir, setStepDir] = useState<'forward' | 'backward'>('forward');
  const [splashProgress, setSplashProgress] = useState<number>(15);
  const [welcomeLoading, setWelcomeLoading] = useState(false);
  const [welcomeLegalModal, setWelcomeLegalModal] = useState<'terms' | 'privacy' | null>(null);
  const [localLoginPending, setLocalLoginPending] = useState(false);
  const isLoggingIn = externalLoginPending || localLoginPending;

  const goToStep = useCallback((nextStep: number, dir: 'forward' | 'backward' = 'forward') => {
    setStepDir(dir);
    setStep(nextStep);
  }, []);

  const [selectedGoal, setSelectedGoal] = useState<OnboardingGoal | null>(null);
  const [firstName, setFirstName] = useState<string>('');
  const [age, setAge] = useState<number>(24);

  // Period/Conceive state
  const [lastPeriodDate, setLastPeriodDate] = useState<string>(
    initialLastPeriodStart || addDays(todayIso, -11),
  );
  const [dateTouched, setDateTouched] = useState<boolean>(false);
  const [calendarToast, setCalendarToast] = useState<string | null>(null);
  const [periodLength, setPeriodLength] = useState<number>(
    Math.min(10, Math.max(2, initialPeriodLength || 5)),
  );
  const [cycleLength, setCycleLength] = useState<number>(
    Math.min(45, Math.max(20, initialCycleLength || 28)),
  );
  const [planBars, setPlanBars] = useState<number[]>([0, 0, 0, 0]);
  const [showNotifPrompt, setShowNotifPrompt] = useState(false);
  const pendingResultRef = useRef<OnboardingResult | null>(null);
  const periodCalendarContainerRef = useRef<HTMLDivElement>(null);

  // Pregnancy Onboarding state
  const [pregMethod, setPregMethod] = useState<PregnancyCalcMethod>('lmp');
  const [pregPickedDate, setPregPickedDate] = useState<string>('');
  const pregCalendarContainerRef = useRef<HTMLDivElement>(null);

  // Nutrition Onboarding state
  const [wellnessGoal, setWellnessGoal] = useState<string>('Maintain weight');
  const [dietType, setDietType] = useState<string>('Balanced Diet');
  const [activityLevel, setActivityLevel] = useState<ActivityLevelId>('lightly_active');
  const [allergies, setAllergies] = useState<string[]>(['None']);
  const [medicalConditions, setMedicalConditions] = useState<string[]>(['None']);
  const [customMedicalConditions, setCustomMedicalConditions] = useState<string[]>([]);
  const [showCustomConditionModal, setShowCustomConditionModal] = useState(false);
  const [customConditionDraft, setCustomConditionDraft] = useState('');
  const [heightCm, setHeightCm] = useState<number>(164);
  const [heightUnit, setHeightUnit] = useState<'metric' | 'imperial'>('imperial');
  const [weightKg, setWeightKg] = useState<number>(60);
  const [weightUnit, setWeightUnit] = useState<'metric' | 'imperial'>('metric');

  // Splash animation
  useEffect(() => {
    if (step !== 0) return;
    const interval = window.setInterval(() => {
      setSplashProgress((prev) => {
        if (prev >= 100) {
          window.clearInterval(interval);
          window.setTimeout(() => setStep(99), 200);
          return 100;
        }
        return prev + 22;
      });
    }, 160);
    return () => window.clearInterval(interval);
  }, [step]);

  useEffect(() => {
    if (step === 3) {
      const el = periodCalendarContainerRef.current;
      if (el) el.scrollTop = el.scrollHeight;
    } else if (step === 22) {
      const el = pregCalendarContainerRef.current;
      if (el) el.scrollTop = el.scrollHeight;
    }
  }, [step]);

  const buildPlanResult = useCallback((): OnboardingResult => {
    const goal = selectedGoal ?? 'periods';
    if (goal === 'pregnancy') {
      const anchorDate = pregPickedDate || addDays(todayIso, -14);
      let computedDueDate = addDays(anchorDate, 280);
      let computedLmp = anchorDate;
      if (pregMethod === 'conception') {
        computedDueDate = addDays(anchorDate, 266);
        computedLmp = addDays(anchorDate, -14);
      } else if (pregMethod === 'ivf') {
        computedDueDate = addDays(anchorDate, 261);
        computedLmp = addDays(anchorDate, -19);
      }
      return {
        goal: 'pregnancy',
        trackingMode: 'pregnancy',
        displayName: firstName.trim() || undefined,
        age,
        lastPeriodStart: computedLmp,
        dueDate: computedDueDate,
        periodLength,
        cycleLength,
      };
    }

    return {
      goal,
      trackingMode: 'cycle',
      displayName: firstName.trim() || undefined,
      age,
      lastPeriodStart: lastPeriodDate,
      periodLength,
      cycleLength,
    };
  }, [selectedGoal, firstName, pregPickedDate, pregMethod, todayIso, age, lastPeriodDate, periodLength, cycleLength]);

  useEffect(() => {
    if (step !== 6) return;
    setPlanBars([0, 0, 0, 0]);
    setShowNotifPrompt(false);
    let currentBar = 0;
    let currentVal = 0;

    const timer = window.setInterval(() => {
      currentVal += 4;
      if (currentVal >= 100) {
        const finishedIdx = currentBar;
        setPlanBars((prev) => prev.map((v, i) => (i === finishedIdx ? 100 : v)));
        currentBar += 1;
        currentVal = 0;
        if (currentBar >= PLAN_STEPS.length) {
          window.clearInterval(timer);
          pendingResultRef.current = buildPlanResult();
          window.setTimeout(() => {
            setShowNotifPrompt(true);
          }, 260);
        }
      } else {
        const activeIdx = currentBar;
        const valSnap = currentVal;
        setPlanBars((prev) => prev.map((v, i) => (i === activeIdx ? valSnap : v)));
      }
    }, 42);

    return () => window.clearInterval(timer);
  }, [step, buildPlanResult]);

  const handleNotificationChoice = useCallback(
    (allowed: boolean) => {
      setShowNotifPrompt(false);
      if (allowed && typeof window !== 'undefined' && 'Notification' in window) {
        try {
          if (window.Notification.permission === 'default') {
            void window.Notification.requestPermission().catch(() => {});
          }
        } catch {
          // ignore if blocked inside iframe
        }
      }
      const res = pendingResultRef.current ?? buildPlanResult();
      onComplete({ ...res, notificationsAllowed: allowed });
    },
    [buildPlanResult, onComplete],
  );

  const handleFinishNutritionPlan = useCallback(() => {
    const nutritionPrefs: NutritionPreferences = {
      ...DEFAULT_NUTRITION_PREFS,
      nutritionEnabled: true,
      healthEnabled: false,
      wellnessGoal,
      dietType,
      activityLevel,
      allergies,
      medicalConditions,
      customMedicalConditions,
      heightCm,
      weightKg,
      age,
    };
    const targets = calculateMacroTargets(nutritionPrefs);
    pendingResultRef.current = {
      goal: 'nutrition',
      trackingMode: 'cycle',
      displayName: firstName.trim() || undefined,
      age,
      lastPeriodStart: lastPeriodDate,
      periodLength,
      cycleLength,
      nutritionPrefs,
      calorieGoal: targets.calories,
    };
    setShowNotifPrompt(true);
  }, [
    firstName,
    wellnessGoal,
    dietType,
    activityLevel,
    allergies,
    medicalConditions,
    customMedicalConditions,
    heightCm,
    weightKg,
    age,
    lastPeriodDate,
    periodLength,
    cycleLength,
  ]);

  function triggerToast(message: string) {
    setCalendarToast(message);
    window.setTimeout(() => {
      setCalendarToast((prev) => (prev === message ? null : prev));
    }, 2600);
  }

  const buildCalendarMonths = useCallback(
    (monthsBack: number) => {
      const now = parseIsoDate(todayIso);
      const list: Date[] = [];
      for (let m = monthsBack; m >= 0; m--) {
        list.push(new Date(now.getFullYear(), now.getMonth() - m, 1, 12, 0, 0));
      }
      return list.map((first) => {
        const y = first.getFullYear();
        const m = first.getMonth();
        const daysInMonth = new Date(y, m + 1, 0).getDate();
        const mondayOffset = (first.getDay() + 6) % 7;
        const cells: Array<{ iso: string | null; day: number | null; isFuture: boolean }> = [];
        for (let i = 0; i < mondayOffset; i++) {
          cells.push({ iso: null, day: null, isFuture: false });
        }
        for (let d = 1; d <= daysInMonth; d++) {
          const iso = toIsoDate(new Date(y, m, d, 12, 0, 0));
          cells.push({ iso, day: d, isFuture: iso > todayIso });
        }
        const label = first.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
        return { label, cells };
      });
    },
    [todayIso],
  );

  const periodCalendarMonths = useMemo(() => buildCalendarMonths(5), [buildCalendarMonths]);
  const pregnancyCalendarMonths = useMemo(() => buildCalendarMonths(8), [buildCalendarMonths]);
  const minPregLmpCutoff = useMemo(() => addDays(todayIso, -7), [todayIso]);

  function handleSelectPeriodDate(iso: string, isFuture: boolean) {
    if (isFuture) {
      triggerToast('You cannot select future date');
      return;
    }
    setLastPeriodDate(iso);
    setDateTouched(true);
    setCalendarToast(null);
  }

  function handleSelectPregnancyDate(iso: string, isFuture: boolean) {
    if (isFuture) {
      triggerToast(
        pregMethod === 'lmp'
          ? 'Please select a date at least 7 days ago'
          : 'You cannot select future date',
      );
      return;
    }
    if (pregMethod === 'lmp' && iso > minPregLmpCutoff) {
      triggerToast('Please select a date at least 7 days ago');
      return;
    }
    setPregPickedDate(iso);
    setCalendarToast(null);
  }

  function toggleMultiChoice(
    item: string,
    current: string[],
    setter: (next: string[]) => void,
    exclusiveLabels: string[],
  ) {
    if (exclusiveLabels.includes(item)) {
      setter([item]);
      return;
    }
    const withoutExclusive = current.filter((v) => !exclusiveLabels.includes(v));
    if (withoutExclusive.includes(item)) {
      const next = withoutExclusive.filter((v) => v !== item);
      setter(next.length > 0 ? next : [exclusiveLabels[0]]);
    } else {
      setter([...withoutExclusive, item]);
    }
  }

  function handleBack() {
    if (step === 1) {
      goToStep(99, 'backward');
    } else if (step === 2) {
      goToStep(1, 'backward');
    } else if (step === 11 || step === 21) {
      goToStep(2, 'backward');
    } else if (step === 22) {
      goToStep(21, 'backward');
    } else if (step >= 12 && step <= 17) {
      goToStep(step - 1, 'backward');
    } else if (step >= 3 && step <= 5) {
      goToStep(step - 1, 'backward');
    }
  }

  const canHardwareBackInOnboarding =
    Boolean(welcomeLegalModal) ||
    showCustomConditionModal ||
    showNotifPrompt ||
    step === 1 ||
    (step >= 2 && step <= 5) ||
    (step >= 11 && step <= 17) ||
    step === 21 ||
    step === 22;

  useBackHandler(canHardwareBackInOnboarding, () => {
    if (welcomeLegalModal) {
      setWelcomeLegalModal(null);
      return;
    }
    if (showCustomConditionModal) {
      setShowCustomConditionModal(false);
      return;
    }
    if (showNotifPrompt) {
      handleNotificationChoice(false);
      return;
    }
    handleBack();
  });

  const formattedSelectedDate = useMemo(() => {
    const dt = parseIsoDate(lastPeriodDate);
    return dt.toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' });
  }, [lastPeriodDate]);

  const formattedPregDate = useMemo(() => {
    if (!pregPickedDate) return '';
    const dt = parseIsoDate(pregPickedDate);
    return dt.toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' });
  }, [pregPickedDate]);

  // STEP 0: Splash Screen
  if (step === 0) {
    return (
      <div className="min-h-dvh bg-[var(--fc-bg)] text-[var(--fc-text)] flex flex-col items-center justify-between px-6 py-16 relative overflow-hidden">
        <div
          className="pointer-events-none absolute -top-28 left-1/2 -translate-x-1/2 w-[520px] h-[320px] rounded-full opacity-30 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(131,87,232,0.55) 0%, rgba(255,107,107,0.35) 55%, transparent 100%)',
          }}
        />
        <div />
        <div className="flex flex-col items-center text-center space-y-4 z-10">
          <FemVerseLogo size={108} />
          <h1 className="font-display text-5xl font-medium tracking-tight text-[var(--fc-text)]">
            FemCura
          </h1>
          <p className="text-sm font-medium text-[var(--fc-text-secondary)]">
            Care for every cycle.
          </p>
        </div>

        <div className="w-full max-w-xs space-y-3 z-10">
          <div className="h-1.5 w-full bg-[var(--fc-border)] rounded-full overflow-hidden">
            <div
              className="h-full rounded-full fc-gradient transition-all duration-200"
              style={{ width: `${splashProgress}%` }}
            />
          </div>
        </div>
      </div>
    );
  }

  // STEP 99: Welcome / Landing Screen
  if (step === 99) {
    return (
      <div className="min-h-dvh bg-[var(--fc-bg)] text-[var(--fc-text)] flex flex-col items-center justify-center sm:px-4 sm:py-8 fc-fade-in">
        <div className="w-full sm:max-w-md min-h-dvh sm:min-h-[700px] sm:rounded-[32px] sm:border sm:border-[var(--fc-border)] shadow-2xl flex flex-col justify-between p-6 pb-[calc(32px+var(--fc-safe-bottom))] relative overflow-hidden bg-[#17102B]">
          {/* Editorial Sunlit Hero Photo Background */}
          <img
            src={FEMCURA_MEDIA.welcomeHero}
            alt=""
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(23,16,43,0.42) 0%, rgba(23,16,43,0.18) 38%, rgba(23,16,43,0.88) 70%, rgba(23,16,43,0.98) 100%)',
            }}
          />

          {/* Top Brand Mark */}
          <div className="flex items-center justify-between pt-[calc(8px+var(--fc-safe-top))] relative z-10">
            <div className="inline-flex items-center gap-2.5">
              <FemVerseLogo size={32} />
              <span className="font-display text-xl font-medium tracking-tight text-white drop-shadow-xs">
                FemCura
              </span>
            </div>
            {onSkip && (
              <button
                type="button"
                onClick={onSkip}
                className="text-xs font-semibold text-white/90 hover:text-white px-3 py-1.5 rounded-full bg-white/15 backdrop-blur-xs border border-white/20 cursor-pointer"
              >
                Skip
              </button>
            )}
          </div>

          <div className="flex-1" />

          {/* Bottom Headline + Get Started + Log in + Terms */}
          <div className="space-y-4 relative z-10">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-white/95 bg-white/15 backdrop-blur-xs border border-white/20 px-3 py-1 rounded-full">
                <Sparkles className="w-3 h-3 text-[#FF9E6D]" />
                Cycle · Pregnancy · Nutrition · Aria
              </span>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white leading-[1.1] tracking-tight pt-1">
                Care for every cycle.
              </h1>
              <p className="text-xs sm:text-sm text-[#E5DCF8] leading-relaxed">
                Track periods, pregnancy milestones, cycle-synced nutrition, and AI health insights in one calm space.
              </p>
            </div>

            <button
              type="button"
              disabled={welcomeLoading}
              onClick={() => {
                setWelcomeLoading(true);
                window.setTimeout(() => {
                  setWelcomeLoading(false);
                  goToStep(1, 'forward');
                }, 420);
              }}
              className="fc-btn-primary w-full min-h-[54px] text-base font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Get Started</span>
              {welcomeLoading && <Loader2 className="w-4 h-4 animate-spin" />}
            </button>

            <GoogleSignInButton
              variant="glass"
              loading={isLoggingIn}
              label="Continue with Google"
              onClick={async () => {
                if (!onLoginExisting) {
                  goToStep(1, 'forward');
                  return;
                }
                setLocalLoginPending(true);
                try {
                  await onLoginExisting();
                } finally {
                  setLocalLoginPending(false);
                }
              }}
            />

            {authError && (
              <p className="text-center text-xs text-[#FFB4B4] bg-[#E63946]/20 border border-[#E63946]/40 rounded-2xl px-3.5 py-2 leading-relaxed">
                {authError}
              </p>
            )}

            <p className="text-center text-[11px] text-[#C9BEE3] leading-relaxed">
              I agree to accept{' '}
              <button
                type="button"
                onClick={() => setWelcomeLegalModal('terms')}
                className="underline text-white hover:text-[#FF9E6D] cursor-pointer"
              >
                Terms & Conditions
              </button>{' '}
              and{' '}
              <button
                type="button"
                onClick={() => setWelcomeLegalModal('privacy')}
                className="underline text-white hover:text-[#FF9E6D] cursor-pointer"
              >
                Privacy Policy
              </button>
            </p>
          </div>
        </div>

        {/* Legal Modal */}
        {welcomeLegalModal && (
          <div
            onClick={() => setWelcomeLegalModal(null)}
            className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-4 pb-[calc(16px+var(--fc-safe-bottom))] fc-backdrop-in"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md fc-card rounded-[28px] p-5 space-y-4 shadow-2xl fc-sheet-up"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-medium text-[var(--fc-text)]">
                  {welcomeLegalModal === 'terms' ? 'Terms & Conditions' : 'Privacy Policy'}
                </h2>
                <button
                  type="button"
                  onClick={() => setWelcomeLegalModal(null)}
                  aria-label="Close"
                  className="w-8 h-8 rounded-full bg-[var(--fc-surface-muted)] text-[var(--fc-text-secondary)] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs sm:text-sm text-[var(--fc-text-secondary)] leading-relaxed">
                {welcomeLegalModal === 'terms'
                  ? 'FemCura provides educational period tracking, pregnancy milestones, nutrition logging, and AI wellness conversations. It is not a medical device, clinical diagnosis tool, or contraception method. Always consult a qualified healthcare professional for medical advice.'
                  : 'Your health logs, cycle dates, meals, and AI conversations belong strictly to you. Signed-in accounts store data in your private per-user cloud space, and you can delete your account and all data at any time from Settings.'}
              </p>
              <button
                type="button"
                onClick={() => setWelcomeLegalModal(null)}
                className="fc-btn-primary w-full min-h-[46px] text-sm font-semibold cursor-pointer"
              >
                Understood
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  const isNutritionStep = step >= 11 && step <= 17;
  const isPregnancyStep = step === 21 || step === 22;
  const showProgressHeader = (step >= 2 && step <= 5) || isNutritionStep || isPregnancyStep;
  const progressPct = isNutritionStep
    ? ((step - 10) / 8) * 100
    : step === 2 && selectedGoal === 'nutrition'
      ? 12
      : step === 2 && selectedGoal === 'pregnancy'
        ? 33
        : step === 21
          ? 66
          : step === 22
            ? 92
            : step >= 2 && step <= 5
              ? ((step - 1) / 4) * 100
              : 0;

  return (
    <div className="min-h-dvh bg-[var(--fc-bg)] text-[var(--fc-text)] flex flex-col items-center justify-center px-3 sm:px-4 pt-[calc(16px+var(--fc-safe-top))] pb-[calc(16px+var(--fc-safe-bottom))] sm:py-8">
      <div className="w-full max-w-xl fc-card rounded-[28px] p-5 sm:p-8 flex flex-col justify-between min-h-[600px] max-h-[calc(100dvh-32px-var(--fc-safe-top)-var(--fc-safe-bottom))] sm:max-h-[92dvh] relative overflow-hidden">
        {/* Top Progress Header */}
        {showProgressHeader && (
          <div className="flex items-center gap-3 mb-5 shrink-0">
            <button
              type="button"
              onClick={handleBack}
              aria-label="Previous step"
              className="min-h-[42px] min-w-[42px] -ml-1 flex items-center justify-center rounded-xl text-[var(--fc-text)] hover:bg-[var(--fc-surface-muted)] cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="flex-1 h-1.5 bg-[var(--fc-border)] rounded-full overflow-hidden">
              <div
                className="h-full fc-gradient rounded-full transition-all duration-300"
                style={{ width: `${Math.min(100, progressPct)}%` }}
              />
            </div>
            {isNutritionStep ? (
              <button
                type="button"
                onClick={() => goToStep(step < 17 ? step + 1 : 18, 'forward')}
                className="text-xs font-semibold text-[var(--fc-text-secondary)] hover:text-[var(--fc-text)] min-h-[40px] px-2 cursor-pointer"
              >
                Skip
              </button>
            ) : onSkip ? (
              <button
                type="button"
                onClick={onSkip}
                className="text-xs font-semibold text-[var(--fc-text-secondary)] hover:text-[var(--fc-text)] min-h-[40px] px-2 cursor-pointer"
              >
                Skip
              </button>
            ) : null}
          </div>
        )}

        <div
          key={`onboarding-step-${step}`}
          className={`flex-1 flex flex-col min-h-0 ${
            stepDir === 'backward' ? 'fc-page-backward' : 'fc-page-forward'
          }`}
        >
        {/* STEP 1: Goal Selection */}
        {step === 1 && (
          <div className="flex-1 flex flex-col justify-between space-y-5 overflow-y-auto no-scrollbar">
            <div className="space-y-5">
              <h1 className="font-display text-2xl sm:text-3xl font-medium text-[var(--fc-text)] text-center">
                What can we help you get started with?
              </h1>

              <div className="grid grid-cols-2 gap-3">
                {(
                  [
                    { id: 'periods', label: 'Track periods', comingSoon: false },
                    { id: 'pregnancy', label: 'Track Pregnancy', comingSoon: false },
                    { id: 'conceive', label: 'I want to conceive', comingSoon: false },
                    { id: 'nutrition', label: 'Nutrition', comingSoon: false },
                    { id: 'fitness', label: 'Fitness', comingSoon: true },
                  ] as const
                ).map((item) => {
                  const active = selectedGoal === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={item.comingSoon}
                      onClick={() => setSelectedGoal(item.id)}
                      className={`relative p-3.5 rounded-2xl border flex flex-col items-center justify-center gap-2.5 text-center transition-all min-h-[146px] ${
                        item.comingSoon
                          ? 'bg-[var(--fc-surface-muted)] border-[var(--fc-border)] opacity-60 cursor-not-allowed'
                          : active
                            ? 'bg-[#8357E8]/10 border-2 border-[#8357E8] shadow-sm cursor-pointer'
                            : 'bg-[var(--fc-surface-muted)] border-[var(--fc-border)] hover:border-[#8357E8]/50 cursor-pointer'
                      }`}
                    >
                      {active && (
                        <span className="absolute top-2.5 right-2.5 w-6 h-6 rounded-full fc-gradient text-white flex items-center justify-center shadow-xs">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </span>
                      )}
                      <GoalIllustration type={item.id} />
                      <div className="space-y-0.5">
                        <div className="text-sm font-semibold text-[var(--fc-text)]">
                          {item.label}
                        </div>
                        {item.comingSoon && (
                          <div className="text-[11px] font-semibold text-[#8357E8] dark:text-[#C4B5FD]">
                            Coming Soon
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 pt-2 shrink-0">
              <button
                type="button"
                disabled={!selectedGoal}
                onClick={() => goToStep(2, 'forward')}
                className={`w-full min-h-[50px] rounded-full text-sm font-semibold transition-all ${
                  selectedGoal
                    ? 'fc-btn-primary cursor-pointer'
                    : 'bg-[var(--fc-surface-muted)] text-[var(--fc-text-secondary)] border border-[var(--fc-border)] cursor-not-allowed'
                }`}
              >
                Next
              </button>
              {onSkip && (
                <button
                  type="button"
                  onClick={onSkip}
                  className="w-full min-h-[38px] text-xs font-medium text-[var(--fc-text-secondary)] hover:text-[var(--fc-text)] cursor-pointer"
                >
                  Skip setup for now
                </button>
              )}
            </div>
          </div>
        )}

        {/* STEP 2: Name & Age Picker */}
        {step === 2 && (
          <div className="flex-1 flex flex-col justify-between space-y-4 overflow-y-auto no-scrollbar">
            <div className="space-y-3">
              <AgeHeaderIllustration />
              <div className="text-center space-y-1">
                <h1 className="font-display text-2xl sm:text-3xl font-medium text-[var(--fc-text)]">
                  Tell us about you
                </h1>
                <p className="text-xs text-[var(--fc-text-secondary)]">
                  Add your first name and age for a more personalized experience
                </p>
              </div>

              <div className="max-w-xs mx-auto pt-1">
                <label htmlFor="onboarding-first-name" className="sr-only">
                  First name (optional)
                </label>
                <input
                  id="onboarding-first-name"
                  type="text"
                  maxLength={40}
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Your first name (optional)"
                  className="w-full min-h-[44px] px-4 rounded-2xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] text-sm text-center text-[var(--fc-text)] placeholder:text-[var(--fc-text-secondary)]/70 focus:outline-none focus:border-[#8357E8]"
                />
              </div>
            </div>

            <div className="py-1">
              <VerticalNumberWheel
                min={13}
                max={65}
                value={age}
                onChange={setAge}
                unitLabel="Years"
                ariaLabel="Select your age in years"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                if (selectedGoal === 'nutrition') {
                  goToStep(11, 'forward');
                } else if (selectedGoal === 'pregnancy') {
                  goToStep(21, 'forward');
                } else {
                  goToStep(3, 'forward');
                }
              }}
              className="fc-btn-primary w-full min-h-[50px] text-sm font-semibold cursor-pointer shrink-0"
            >
              Next
            </button>
          </div>
        )}

        {/* ================= PREGNANCY ONBOARDING STEPS (21–22) ================= */}

        {/* STEP 21: Choose the method for calculating the due date */}
        {step === 21 && (
          <div className="flex-1 flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              <PregnancyMethodIllustration />
              <div className="text-center space-y-1">
                <h1 className="font-display text-2xl sm:text-3xl font-medium text-[var(--fc-text)] leading-tight">
                  Choose the method for calculating the due date
                </h1>
              </div>

              <div className="space-y-2.5 pt-1">
                {(
                  [
                    { id: 'lmp', label: 'First day of last cycle' },
                    { id: 'conception', label: 'Conception date' },
                    { id: 'ivf', label: 'IVF Date' },
                  ] as const
                ).map((item) => {
                  const active = pregMethod === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setPregMethod(item.id);
                        setPregPickedDate('');
                      }}
                      className={`w-full min-h-[54px] px-4 rounded-2xl border text-left text-sm font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#8357E8]/10 border-[#8357E8] text-[#8357E8] dark:text-[#C4B5FD]'
                          : 'bg-[var(--fc-surface-muted)] border-[var(--fc-border)] text-[var(--fc-text)] hover:border-[#8357E8]/45'
                      }`}
                    >
                      <span>{item.label}</span>
                      {active && (
                        <span className="w-5 h-5 rounded-full fc-gradient text-white flex items-center justify-center">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={() => goToStep(22, 'forward')}
              className="fc-btn-primary w-full min-h-[50px] text-sm font-semibold cursor-pointer"
            >
              Next
            </button>
          </div>
        )}

        {/* STEP 22: Track your pregnancy date picker (with 7-day validation toast) */}
        {step === 22 && (
          <div className="flex-1 flex flex-col justify-between space-y-4 min-h-0">
            <div className="text-center space-y-1 shrink-0">
              <h1 className="font-display text-2xl sm:text-3xl font-medium text-[var(--fc-text)]">
                Track your pregnancy
              </h1>
              <p className="text-xs text-[var(--fc-text-secondary)]">
                {pregPickedDate
                  ? pregMethod === 'lmp'
                    ? `Your last Cycle first day is ${formattedPregDate}`
                    : pregMethod === 'conception'
                      ? `Your conception date is ${formattedPregDate}`
                      : `Your IVF transfer date is ${formattedPregDate}`
                  : pregMethod === 'lmp'
                    ? 'Select first day of your last cycle'
                    : pregMethod === 'conception'
                      ? 'Select estimated conception date'
                      : 'Select IVF embryo transfer date'}
              </p>
            </div>

            {/* Sticky weekday header */}
            <div className="grid grid-cols-7 text-center text-xs font-semibold text-[var(--fc-text-secondary)] pb-1 border-b border-[var(--fc-border)] shrink-0">
              {WEEKDAYS_SHORT.map((wd) => (
                <div key={wd} className="py-1">
                  {wd}
                </div>
              ))}
            </div>

            <div
              ref={pregCalendarContainerRef}
              className="flex-1 overflow-y-auto no-scrollbar pr-1 space-y-6"
            >
              {pregnancyCalendarMonths.map((month) => (
                <div key={month.label} className="space-y-2.5">
                  <div className="text-center text-sm font-semibold text-[var(--fc-text)]">
                    {month.label}
                  </div>
                  <div className="grid grid-cols-7 gap-y-2">
                    {month.cells.map((cell, idx) => {
                      if (!cell.iso || !cell.day) {
                        return <div key={`pblank-${idx}`} className="h-12" />;
                      }
                      const selected = cell.iso === pregPickedDate;
                      const tooRecent = pregMethod === 'lmp' && cell.iso > minPregLmpCutoff;
                      const disabledVisual = cell.isFuture || tooRecent;
                      return (
                        <button
                          key={cell.iso}
                          type="button"
                          onClick={() => handleSelectPregnancyDate(cell.iso!, cell.isFuture)}
                          className={`h-12 flex flex-col items-center justify-center gap-1 rounded-xl transition-colors cursor-pointer ${
                            disabledVisual
                              ? 'text-[var(--fc-text-secondary)]/45 hover:bg-[var(--fc-surface-muted)]'
                              : 'text-[var(--fc-text)] hover:bg-[var(--fc-surface-muted)]'
                          }`}
                        >
                          <span className="text-xs font-mono tabular-nums">{cell.day}</span>
                          {selected ? (
                            <span className="w-5 h-5 rounded-full fc-gradient text-white flex items-center justify-center">
                              <Check className="w-3 h-3 stroke-[3]" />
                            </span>
                          ) : (
                            <span
                              className={`w-4 h-4 rounded-full border ${
                                disabledVisual
                                  ? 'border-[var(--fc-border)]'
                                  : 'border-[#8357E8]/55'
                              }`}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {calendarToast && (
              <div
                role="status"
                className="mx-auto px-4 py-2.5 rounded-full bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] text-xs font-medium text-[var(--fc-text)] flex items-center gap-2 shrink-0 shadow-sm"
              >
                <FemVerseLogo size={18} />
                <span>{calendarToast}</span>
              </div>
            )}

            <button
              type="button"
              disabled={!pregPickedDate}
              onClick={() => goToStep(6, 'forward')}
              className={`w-full min-h-[50px] rounded-full text-sm font-semibold transition-all shrink-0 ${
                pregPickedDate
                  ? 'fc-btn-primary cursor-pointer'
                  : 'bg-[var(--fc-surface-muted)] text-[var(--fc-text-secondary)] border border-[var(--fc-border)] cursor-not-allowed'
              }`}
            >
              Next
            </button>
          </div>
        )}

        {/* ================= NUTRITION ONBOARDING STEPS (11–18) ================= */}

        {/* STEP 11: Wellness Goal */}
        {step === 11 && (
          <div className="flex-1 flex flex-col justify-between min-h-0 space-y-4">
            <div className="space-y-1">
              <h1 className="font-display text-2xl sm:text-3xl font-medium text-[var(--fc-text)]">
                What is your wellness goal?
              </h1>
              <p className="text-xs text-[var(--fc-text-secondary)]">
                We will calibrate your daily calories and macro split around this goal.
              </p>
            </div>

            <div className="flex-1 overflow-y-auto no-scrollbar space-y-2.5 pr-0.5">
              {WELLNESS_GOAL_OPTIONS.map((option) => {
                const active = wellnessGoal === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setWellnessGoal(option)}
                    className={`w-full min-h-[50px] px-4 rounded-2xl border text-left text-sm font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#8357E8]/10 border-[#8357E8] text-[var(--fc-text)]'
                        : 'bg-[var(--fc-surface-muted)] border-[var(--fc-border)] text-[var(--fc-text)] hover:border-[#8357E8]/45'
                    }`}
                  >
                    <span>{option}</span>
                    {active && (
                      <span className="w-5 h-5 rounded-full fc-gradient text-white flex items-center justify-center shrink-0">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => goToStep(12, 'forward')}
              className="fc-btn-primary w-full min-h-[50px] text-sm font-semibold cursor-pointer shrink-0"
            >
              Next
            </button>
          </div>
        )}

        {/* STEP 12: Specific Diet */}
        {step === 12 && (
          <div className="flex-1 flex flex-col justify-between min-h-0 space-y-4">
            <div className="space-y-1">
              <h1 className="font-display text-2xl sm:text-3xl font-medium text-[var(--fc-text)]">
                Do you follow a specific diet?
              </h1>
              <p className="text-xs text-[var(--fc-text-secondary)]">
                Select the eating pattern that feels most natural for you.
              </p>
            </div>

            <div className="flex-1 overflow-y-auto no-scrollbar space-y-2.5 pr-0.5">
              {DIET_OPTIONS.map((option) => {
                const active = dietType === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setDietType(option)}
                    className={`w-full min-h-[50px] px-4 rounded-2xl border text-left text-sm font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#8357E8]/10 border-[#8357E8] text-[var(--fc-text)]'
                        : 'bg-[var(--fc-surface-muted)] border-[var(--fc-border)] text-[var(--fc-text)] hover:border-[#8357E8]/45'
                    }`}
                  >
                    <span>{option}</span>
                    {active && (
                      <span className="w-5 h-5 rounded-full fc-gradient text-white flex items-center justify-center shrink-0">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => goToStep(13, 'forward')}
              className="fc-btn-primary w-full min-h-[50px] text-sm font-semibold cursor-pointer shrink-0"
            >
              Next
            </button>
          </div>
        )}

        {/* STEP 13: Activity Level */}
        {step === 13 && (
          <div className="flex-1 flex flex-col justify-between min-h-0 space-y-4">
            <div className="space-y-1">
              <h1 className="font-display text-2xl sm:text-3xl font-medium text-[var(--fc-text)]">
                Which best describes your activity level?
              </h1>
              <p className="text-xs text-[var(--fc-text-secondary)]">
                Helps estimate your daily calorie burn accurately.
              </p>
            </div>

            <div className="flex-1 overflow-y-auto no-scrollbar space-y-2.5 pr-0.5">
              {ACTIVITY_LEVEL_OPTIONS.map((item) => {
                const active = activityLevel === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActivityLevel(item.id)}
                    className={`w-full px-4 py-3.5 rounded-2xl border text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#8357E8]/10 border-[#8357E8]'
                        : 'bg-[var(--fc-surface-muted)] border-[var(--fc-border)] hover:border-[#8357E8]/45'
                    }`}
                  >
                    <div className="space-y-0.5">
                      <div className="text-sm font-semibold text-[var(--fc-text)]">
                        {item.label}
                      </div>
                      <div className="text-xs text-[var(--fc-text-secondary)]">
                        {item.description}
                      </div>
                    </div>
                    {active && (
                      <span className="w-5 h-5 rounded-full fc-gradient text-white flex items-center justify-center shrink-0">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => goToStep(14, 'forward')}
              className="fc-btn-primary w-full min-h-[50px] text-sm font-semibold cursor-pointer shrink-0"
            >
              Next
            </button>
          </div>
        )}

        {/* STEP 14: Food Allergies */}
        {step === 14 && (
          <div className="flex-1 flex flex-col justify-between min-h-0 space-y-4">
            <div className="space-y-1">
              <h1 className="font-display text-2xl sm:text-3xl font-medium text-[var(--fc-text)]">
                Do you have any food allergies?
              </h1>
              <p className="text-xs text-[var(--fc-text-secondary)]">
                Select all that apply so we filter ingredients safely.
              </p>
            </div>

            <div className="flex-1 overflow-y-auto no-scrollbar space-y-2 pr-0.5">
              {ALLERGY_OPTIONS.map((item) => {
                const active = allergies.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleMultiChoice(item, allergies, setAllergies, ['None'])}
                    className={`w-full min-h-[48px] px-4 rounded-2xl border text-left text-sm font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#8357E8]/10 border-[#8357E8] text-[var(--fc-text)]'
                        : 'bg-[var(--fc-surface-muted)] border-[var(--fc-border)] text-[var(--fc-text)] hover:border-[#8357E8]/45'
                    }`}
                  >
                    <span>{item}</span>
                    <span
                      className={`w-5 h-5 rounded-md border flex items-center justify-center ${
                        active
                          ? 'bg-[#8357E8] border-[#8357E8] text-white'
                          : 'border-[var(--fc-border)] text-transparent'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => goToStep(15, 'forward')}
              className="fc-btn-primary w-full min-h-[50px] text-sm font-semibold cursor-pointer shrink-0"
            >
              Next
            </button>
          </div>
        )}

        {/* STEP 15: Medical Conditions */}
        {step === 15 && (
          <div className="flex-1 flex flex-col justify-between min-h-0 space-y-4">
            <div className="space-y-1">
              <h1 className="font-display text-2xl sm:text-3xl font-medium text-[var(--fc-text)]">
                Do you have any medical conditions we should consider?
              </h1>
              <p className="text-xs text-[var(--fc-text-secondary)]">
                Optional — helps personalize nutrient suggestions gently.
              </p>
            </div>

            <div className="flex-1 overflow-y-auto no-scrollbar space-y-2 pr-0.5">
              {customMedicalConditions.length > 0 && (
                <div className="flex flex-wrap gap-2 pb-1">
                  {customMedicalConditions.map((c) => (
                    <span
                      key={c}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#8357E8]/12 border border-[#8357E8]/50 text-xs font-semibold text-[var(--fc-text)]"
                    >
                      <span>{c}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setCustomMedicalConditions((prev) => prev.filter((item) => item !== c))
                        }
                        aria-label={`Remove ${c}`}
                        className="text-[#8357E8] hover:text-[var(--fc-text)] cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {MEDICAL_CONDITION_OPTIONS.map((item) => {
                const active = medicalConditions.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() =>
                      toggleMultiChoice(item, medicalConditions, setMedicalConditions, [
                        'None',
                        'Prefer not to say',
                      ])
                    }
                    className={`w-full min-h-[48px] px-4 rounded-2xl border text-left text-sm font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#8357E8]/10 border-[#8357E8] text-[var(--fc-text)]'
                        : 'bg-[var(--fc-surface-muted)] border-[var(--fc-border)] text-[var(--fc-text)] hover:border-[#8357E8]/45'
                    }`}
                  >
                    <span>{item}</span>
                    <span
                      className={`w-5 h-5 rounded-md border flex items-center justify-center ${
                        active
                          ? 'bg-[#8357E8] border-[#8357E8] text-white'
                          : 'border-[var(--fc-border)] text-transparent'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setShowCustomConditionModal(true)}
                className="w-full min-h-[48px] px-4 rounded-2xl border border-dashed border-[#8357E8]/50 bg-[var(--fc-surface-muted)] hover:border-[#8357E8] text-left text-sm font-semibold text-[#8357E8] dark:text-[#C4B5FD] flex items-center justify-between cursor-pointer"
              >
                <span>Other (Add custom medical condition)</span>
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => goToStep(16, 'forward')}
              className="fc-btn-primary w-full min-h-[50px] text-sm font-semibold cursor-pointer shrink-0"
            >
              Next
            </button>
          </div>
        )}

        {/* STEP 16: Height Ruler */}
        {step === 16 && (
          <div className="flex-1 flex flex-col justify-between space-y-6">
            <div className="text-center space-y-1.5">
              <h1 className="font-display text-2xl sm:text-3xl font-medium text-[var(--fc-text)]">
                What’s your height?
              </h1>
              <p className="text-xs text-[var(--fc-text-secondary)]">
                Used to calculate your daily energy needs.
              </p>
            </div>

            <HorizontalRulerPicker
              mode="height"
              valueMetric={heightCm}
              unit={heightUnit}
              onUnitChange={setHeightUnit}
              onChangeMetric={setHeightCm}
            />

            <button
              type="button"
              onClick={() => goToStep(17, 'forward')}
              className="fc-btn-primary w-full min-h-[50px] text-sm font-semibold cursor-pointer"
            >
              Next
            </button>
          </div>
        )}

        {/* STEP 17: Weight Ruler */}
        {step === 17 && (
          <div className="flex-1 flex flex-col justify-between space-y-6">
            <div className="text-center space-y-1.5">
              <h1 className="font-display text-2xl sm:text-3xl font-medium text-[var(--fc-text)]">
                What’s your current weight?
              </h1>
              <p className="text-xs text-[var(--fc-text-secondary)]">
                You can update your measurements anytime in General Settings.
              </p>
            </div>

            <HorizontalRulerPicker
              mode="weight"
              valueMetric={weightKg}
              unit={weightUnit}
              onUnitChange={setWeightUnit}
              onChangeMetric={setWeightKg}
            />

            <button
              type="button"
              onClick={() => goToStep(18, 'forward')}
              className="fc-btn-primary w-full min-h-[50px] text-sm font-semibold cursor-pointer"
            >
              Build My Plan
            </button>
          </div>
        )}

        {/* STEP 18: Your Personalized Plan is in Progress */}
        {step === 18 && <NutritionPlanProgressScreen onFinished={handleFinishNutritionPlan} />}

        {/* ================= PERIODS / CONCEIVE ONBOARDING STEPS (3–6) ================= */}

        {/* STEP 3: Last Period Start Date Calendar */}
        {step === 3 && (
          <div className="flex-1 flex flex-col justify-between space-y-4 min-h-0">
            <div className="text-center space-y-1.5 shrink-0">
              <h1 className="font-display text-2xl sm:text-3xl font-medium text-[var(--fc-text)]">
                When did your last period start?
              </h1>
              <p className="text-xs text-[var(--fc-text-secondary)]">
                {dateTouched
                  ? `Your last period started date is ${formattedSelectedDate}`
                  : 'Select the first day of your last period.'}
              </p>
            </div>

            <div className="grid grid-cols-7 text-center text-xs font-semibold text-[var(--fc-text-secondary)] pb-1 border-b border-[var(--fc-border)] shrink-0">
              {WEEKDAYS_SHORT.map((wd) => (
                <div key={wd} className="py-1">
                  {wd}
                </div>
              ))}
            </div>

            <div
              ref={periodCalendarContainerRef}
              className="flex-1 overflow-y-auto no-scrollbar pr-1 space-y-6"
            >
              {periodCalendarMonths.map((month) => (
                <div key={month.label} className="space-y-2.5">
                  <div className="text-center text-sm font-semibold text-[var(--fc-text)]">
                    {month.label}
                  </div>
                  <div className="grid grid-cols-7 gap-y-2">
                    {month.cells.map((cell, idx) => {
                      if (!cell.iso || !cell.day) {
                        return <div key={`blank-${idx}`} className="h-12" />;
                      }
                      const selected = dateTouched && cell.iso === lastPeriodDate;
                      return (
                        <button
                          key={cell.iso}
                          type="button"
                          onClick={() => handleSelectPeriodDate(cell.iso!, cell.isFuture)}
                          className={`h-12 flex flex-col items-center justify-center gap-1 rounded-xl transition-colors cursor-pointer ${
                            cell.isFuture
                              ? 'text-[var(--fc-text-secondary)]/45 hover:bg-[var(--fc-surface-muted)]'
                              : 'text-[var(--fc-text)] hover:bg-[var(--fc-surface-muted)]'
                          }`}
                        >
                          <span className="text-xs font-mono tabular-nums">{cell.day}</span>
                          {selected ? (
                            <span className="w-5 h-5 rounded-full bg-[#E63946] text-white flex items-center justify-center">
                              <Check className="w-3 h-3 stroke-[3]" />
                            </span>
                          ) : (
                            <span
                              className={`w-4 h-4 rounded-full border ${
                                cell.isFuture
                                  ? 'border-[var(--fc-border)]'
                                  : 'border-[#E63946]/55'
                              }`}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {calendarToast && (
              <div
                role="status"
                className="mx-auto px-4 py-2.5 rounded-full bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] text-xs font-medium text-[var(--fc-text)] flex items-center gap-2 shrink-0 shadow-sm"
              >
                <FemVerseLogo size={18} />
                <span>{calendarToast}</span>
              </div>
            )}

            <button
              type="button"
              disabled={!dateTouched}
              onClick={() => goToStep(4, 'forward')}
              className={`w-full min-h-[50px] rounded-full text-sm font-semibold transition-all shrink-0 ${
                dateTouched
                  ? 'fc-btn-primary cursor-pointer'
                  : 'bg-[var(--fc-surface-muted)] text-[var(--fc-text-secondary)] border border-[var(--fc-border)] cursor-not-allowed'
              }`}
            >
              Next
            </button>
          </div>
        )}

        {/* STEP 4: Period Duration */}
        {step === 4 && (
          <div className="flex-1 flex flex-col justify-between space-y-5">
            <div className="text-center space-y-3 pt-1">
              <PeriodCalendarIllustration periodLength={periodLength} />

              <h1 className="font-display text-2xl sm:text-3xl font-medium text-[var(--fc-text)]">
                How many days does your period usually last?
              </h1>
              <p className="text-xs text-[var(--fc-text-secondary)] max-w-sm mx-auto leading-relaxed">
                Count from the first day of bleeding to the last day of your period. Most people’s periods last 3–7 days.
              </p>
            </div>

            <HorizontalNumberWheel
              min={2}
              max={10}
              value={periodLength}
              onChange={setPeriodLength}
              unitLabel="Days"
              ariaLabel="Select period duration in days"
            />

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => goToStep(5, 'forward')}
                className="fc-btn-primary w-full min-h-[50px] text-sm font-semibold cursor-pointer"
              >
                Next
              </button>
              <button
                type="button"
                onClick={() => {
                  setPeriodLength(5);
                  goToStep(5, 'forward');
                }}
                className="w-full min-h-[42px] text-xs font-semibold text-[var(--fc-text-secondary)] hover:text-[var(--fc-text)] cursor-pointer"
              >
                I don’t Know
              </button>
            </div>
          </div>
        )}

        {/* STEP 5: Full Cycle Length */}
        {step === 5 && (
          <div className="flex-1 flex flex-col justify-between space-y-5">
            <div className="text-center space-y-2.5">
              <CycleWheelGraphic cycleLength={cycleLength} />
              <h1 className="font-display text-2xl sm:text-3xl font-medium text-[var(--fc-text)]">
                What’s the length of your full menstrual cycle?
              </h1>
              <p className="text-xs text-[var(--fc-text-secondary)] max-w-sm mx-auto leading-relaxed">
                Count from the first day of one period to the first day of your next period. A typical cycle lasts between 26–32 days
              </p>
            </div>

            <HorizontalNumberWheel
              min={20}
              max={45}
              value={cycleLength}
              onChange={setCycleLength}
              unitLabel="Days"
              ariaLabel="Select full menstrual cycle length in days"
            />

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => goToStep(6, 'forward')}
                className="fc-btn-primary w-full min-h-[50px] text-sm font-semibold cursor-pointer"
              >
                Next
              </button>
              <button
                type="button"
                onClick={() => {
                  setCycleLength(28);
                  goToStep(6, 'forward');
                }}
                className="w-full min-h-[42px] text-xs font-semibold text-[var(--fc-text-secondary)] hover:text-[var(--fc-text)] cursor-pointer"
              >
                I don’t Know
              </button>
            </div>
          </div>
        )}

        {/* STEP 6: Creating Your Personalized Plan */}
        {step === 6 && (
          <div className="flex-1 flex flex-col items-center justify-center space-y-10 py-8">
            <div className="flex flex-col items-center space-y-3">
              <FemVerseLogo size={72} />
              <span className="font-display text-2xl text-[var(--fc-text)]">FemCura</span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-medium text-[var(--fc-text)] text-center">
              Creating your personalized plan
            </h1>

            <div className="w-full max-w-md space-y-6">
              {PLAN_STEPS.map((label, idx) => {
                const pct = planBars[idx] ?? 0;
                const done = pct >= 100;
                return (
                  <div key={label} className="space-y-2">
                    <div className="flex items-center justify-between text-xs sm:text-sm">
                      <span
                        className={
                          pct > 0
                            ? 'text-[var(--fc-text)] font-semibold'
                            : 'text-[var(--fc-text-secondary)]'
                        }
                      >
                        {label}
                      </span>
                      {done ? (
                        <span className="w-5 h-5 rounded-full fc-gradient text-white flex items-center justify-center">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </span>
                      ) : (
                        <span className="font-mono tabular-nums text-xs text-[var(--fc-text-secondary)]">
                          {pct > 0 ? `${pct}%` : ''}
                        </span>
                      )}
                    </div>
                    <div className="h-1.5 w-full bg-[var(--fc-border)] rounded-full overflow-hidden">
                      <div
                        className="h-full fc-gradient rounded-full transition-all duration-150"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
        </div>

        {/* Notification Permission Dialog */}
        {showNotifPrompt && (
          <div className="fixed inset-0 z-[60] bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-4 pb-[calc(16px+var(--fc-safe-bottom))] sm:p-5 fc-backdrop-in">
            <div className="w-full max-w-sm fc-card rounded-[28px] p-6 text-center space-y-5 shadow-2xl fc-sheet-up">
              <div className="w-12 h-12 rounded-2xl bg-[#8357E8]/12 text-[#8357E8] dark:text-[#C4B5FD] flex items-center justify-center mx-auto">
                <Bell className="w-5 h-5" />
              </div>
              <h2 className="text-base font-semibold text-[var(--fc-text)] leading-snug px-2">
                Allow FemCura to send you notifications?
              </h2>
              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => handleNotificationChoice(true)}
                  className="fc-btn-primary w-full min-h-[46px] text-xs tracking-wider font-bold uppercase cursor-pointer"
                >
                  Allow
                </button>
                <button
                  type="button"
                  onClick={() => handleNotificationChoice(false)}
                  className="fc-btn-secondary w-full min-h-[46px] text-xs tracking-wider font-semibold uppercase cursor-pointer"
                >
                  Don’t allow
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Custom Medical Condition Modal */}
        {showCustomConditionModal && (
          <div
            onClick={() => setShowCustomConditionModal(false)}
            className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-4 pb-[calc(16px+var(--fc-safe-bottom))] fc-backdrop-in"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm fc-card rounded-[28px] p-5 space-y-4 shadow-2xl fc-sheet-up"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-medium text-[var(--fc-text)]">
                  Add Custom Medical Condition
                </h2>
                <button
                  type="button"
                  onClick={() => setShowCustomConditionModal(false)}
                  aria-label="Close"
                  className="w-8 h-8 rounded-full bg-[var(--fc-surface-muted)] text-[var(--fc-text-secondary)] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <input
                type="text"
                maxLength={60}
                value={customConditionDraft}
                onChange={(e) => setCustomConditionDraft(e.target.value)}
                placeholder="e.g. Gestational diabetes, Endometriosis..."
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] text-sm text-[var(--fc-text)] placeholder:text-[var(--fc-text-secondary)]/70 focus:outline-none focus:border-[#8357E8]"
              />
              <button
                type="button"
                disabled={!customConditionDraft.trim()}
                onClick={() => {
                  const trimmed = customConditionDraft.trim();
                  if (!trimmed) return;
                  if (!customMedicalConditions.includes(trimmed)) {
                    setCustomMedicalConditions((prev) => [...prev, trimmed]);
                    setMedicalConditions((prev) =>
                      prev.filter((c) => c !== 'None' && c !== 'Prefer not to say'),
                    );
                  }
                  setCustomConditionDraft('');
                  setShowCustomConditionModal(false);
                }}
                className="fc-btn-primary w-full min-h-[46px] disabled:opacity-40 text-sm font-semibold cursor-pointer"
              >
                Add Condition
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
