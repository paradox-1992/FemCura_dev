import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Droplet,
  Flower2,
  Frown,
  Smile,
  Sparkles,
  Sun,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { DAILY_TIPS_BY_PHASE } from '../data/dailyTips';
import { INSIGHTS_LIBRARY } from '../data/insightsLibrary';
import { addDays, getCycleVariationInfo, parseIsoDate } from '../lib/cycleMath';
import { FEMCURA_MEDIA } from '../lib/femcuraMedia';
import { ArticleCoverArt } from './ArticleCoverArt';
import { CycleAnalysisCard } from './CycleAnalysisSection';
import { CycleRing } from './CycleRing';
import { DailyCheckIn } from './DailyCheckIn';
import { FemVerseLogo } from './FemVerseLogo';
import type {
  CyclePhaseId,
  CyclePhaseInfo,
  DailyLog,
  MoodLevel,
  PastCycleRecord,
  PregnancyStageInfo,
  UserProfile,
} from '../types';

interface PeriodsHomeViewProps {
  selectedDate: string;
  todayIso: string;
  initialOpenCheckIn?: boolean;
  profile: UserProfile;
  cyclePhase: CyclePhaseInfo;
  pregnancyStage: PregnancyStageInfo;
  selectedLog?: DailyLog;
  pastCycles: PastCycleRecord[];
  dayNutrition: {
    calories: number;
    ironMg: number;
    folateMcg: number;
    magnesiumMg: number;
  };
  savingLog: boolean;
  onSelectDate: (iso: string) => void;
  onSaveDailyLog: (entry: DailyLog) => Promise<void>;
  onMarkPeriodStart: (iso: string) => Promise<void>;
  onUpdateProfile: (patch: Partial<UserProfile>) => Promise<void>;
  onRequestPregnancyMode?: () => void;
  onAddPastCycle: (record: PastCycleRecord) => void;
  onOpenNutrition: () => void;
  onOpenLuna: () => void;
  onOpenCalendarOverlay: (focusIso?: string) => void;
  onOpenCycleDetail: () => void;
  onOpenInsightArticle: (articleId: string) => void;
}

const PHASE_COPY: Record<CyclePhaseId, { headline: string; subtext: string; accent: string }> = {
  menstrual: {
    headline: 'Time to rest and renew',
    subtext: 'Honor slower pacing and replenish iron-rich foods today.',
    accent: '#E63946',
  },
  follicular: {
    headline: 'Your energy is building',
    subtext: 'This is a good time to start new routines and creative projects.',
    accent: '#FF9E6D',
  },
  ovulation: {
    headline: 'You are at peak vitality',
    subtext: 'Confidence, stamina, and social energy are naturally elevated.',
    accent: '#2BB3A3',
  },
  luteal: {
    headline: 'Steady rhythm & wind-down',
    subtext: 'Support calm focus with magnesium, complex carbs, and early rest.',
    accent: '#8357E8',
  },
};

function formatShortMonthDay(iso: string): string {
  return parseIsoDate(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function PeriodsHomeView({
  selectedDate,
  todayIso,
  initialOpenCheckIn = false,
  profile,
  cyclePhase,
  pregnancyStage,
  selectedLog,
  pastCycles,
  dayNutrition,
  savingLog,
  onSelectDate,
  onSaveDailyLog,
  onMarkPeriodStart,
  onUpdateProfile,
  onRequestPregnancyMode,
  onAddPastCycle,
  onOpenNutrition,
  onOpenLuna,
  onOpenCalendarOverlay,
  onOpenCycleDetail,
  onOpenInsightArticle,
}: PeriodsHomeViewProps) {
  const [tipIndex, setTipIndex] = useState(0);
  const [showFullCheckIn, setShowFullCheckIn] = useState(initialOpenCheckIn);
  const [showInsightTip, setShowInsightTip] = useState(true);
  const stripRef = useRef<HTMLDivElement>(null);
  const hasCenteredRef = useRef(false);
  const checkInAnchorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialOpenCheckIn) {
      setShowFullCheckIn(true);
      window.setTimeout(() => {
        checkInAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    }
  }, [initialOpenCheckIn]);

  useEffect(() => {
    const activeBtn = stripRef.current?.querySelector<HTMLElement>(
      `[data-iso="${selectedDate}"]`,
    );
    activeBtn?.scrollIntoView({
      behavior: hasCenteredRef.current ? 'smooth' : 'auto',
      inline: 'center',
      block: 'nearest',
    });
    hasCenteredRef.current = true;
  }, [selectedDate]);

  const dateStrip = useMemo(() => {
    return Array.from({ length: 29 }, (_, i) => {
      const iso = addDays(todayIso, i - 14);
      const dt = parseIsoDate(iso);
      return {
        iso,
        dow: dt.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 1),
        dayNum: dt.getDate(),
        isToday: iso === todayIso,
      };
    });
  }, [todayIso]);

  const metricDates = useMemo(() => {
    const nextPeriodIso = addDays(selectedDate, cyclePhase.daysUntilNextPeriod || profile.cycleLength);
    const daysToOvulation =
      cyclePhase.ovulationDay >= cyclePhase.dayInCycle
        ? cyclePhase.ovulationDay - cyclePhase.dayInCycle
        : profile.cycleLength - cyclePhase.dayInCycle + cyclePhase.ovulationDay;
    const nextOvulationIso = addDays(selectedDate, daysToOvulation);
    const fertileStartIso = addDays(nextOvulationIso, -4);
    const fertileEndIso = addDays(nextOvulationIso, 1);

    const variationInfo = getCycleVariationInfo(profile.cycleLength, pastCycles);
    const isRegular =
      profile.cycleLength >= 24 && profile.cycleLength <= 35 && variationInfo.isNormal;
    return {
      variation: isRegular ? 'Regular' : 'Variable',
      fertileRange: `${formatShortMonthDay(fertileStartIso)} – ${formatShortMonthDay(fertileEndIso)}`,
      fertileStartIso,
      nextOvulation: formatShortMonthDay(nextOvulationIso),
      nextOvulationIso,
      nextPeriod: formatShortMonthDay(nextPeriodIso),
      nextPeriodIso,
    };
  }, [selectedDate, cyclePhase, profile.cycleLength, pastCycles]);

  const phaseBanner = PHASE_COPY[cyclePhase.id];
  const tips = DAILY_TIPS_BY_PHASE[cyclePhase.id];
  const activeTip = tips[tipIndex % tips.length];

  const cycleRecommendations = useMemo(() => {
    const preferredIds =
      cyclePhase.id === 'menstrual'
        ? ['easing-cramps-evidence', 'period-flow-what-is-normal', 'sustainable-period-care']
        : cyclePhase.id === 'follicular'
          ? ['follicular-nutrition-blueprint', 'sync-workouts-to-phases', 'understanding-hormonal-rhythm']
          : cyclePhase.id === 'ovulation'
            ? ['fertile-window-explained', 'sync-workouts-to-phases', 'natural-fertility-nutrition']
            : ['pms-calm-toolkit', 'sleep-rhythm-across-month', 'blood-sugar-hormone-harmony'];

    return preferredIds
      .map((id) => INSIGHTS_LIBRARY.find((a) => a.id === id))
      .filter((a): a is NonNullable<typeof a> => Boolean(a));
  }, [cyclePhase.id]);

  async function quickToggleSymptom(symptomId: string) {
    const current = selectedLog?.symptoms ?? [];
    const nextSymptoms = current.includes(symptomId)
      ? current.filter((s) => s !== symptomId)
      : [...current, symptomId].slice(0, 12);

    await onSaveDailyLog({
      id: selectedDate,
      userId: profile.userId,
      date: selectedDate,
      flow: selectedLog?.flow ?? 'none',
      symptoms: nextSymptoms,
      mood: selectedLog?.mood ?? 'none',
      energy: selectedLog?.energy ?? 3,
      sleepHours: selectedLog?.sleepHours ?? 0,
      waterMl: selectedLog?.waterMl ?? 0,
      notes: selectedLog?.notes ?? '',
    });
  }

  async function quickToggleMood(moodId: MoodLevel) {
    const nextMood: MoodLevel = selectedLog?.mood === moodId ? 'none' : moodId;
    await onSaveDailyLog({
      id: selectedDate,
      userId: profile.userId,
      date: selectedDate,
      flow: selectedLog?.flow ?? 'none',
      symptoms: selectedLog?.symptoms ?? [],
      mood: nextMood,
      energy: selectedLog?.energy ?? 3,
      sleepHours: selectedLog?.sleepHours ?? 0,
      waterMl: selectedLog?.waterMl ?? 0,
      notes: selectedLog?.notes ?? '',
    });
  }

  const quickMoodItems: Array<{
    id: string;
    label: string;
    kind: 'symptom' | 'mood';
    active: boolean;
    icon: typeof Zap;
    iconBg: string;
  }> = [
    {
      id: 'fatigue',
      label: 'Fatigue',
      kind: 'symptom',
      active: Boolean(selectedLog?.symptoms.includes('fatigue')),
      icon: Zap,
      iconBg: 'bg-[#F2A93B]/15 text-[#D9881E] dark:text-[#F2A93B]',
    },
    {
      id: 'bloating',
      label: 'Bloating',
      kind: 'symptom',
      active: Boolean(selectedLog?.symptoms.includes('bloating')),
      icon: Wind,
      iconBg: 'bg-[#C44B8F]/15 text-[#C44B8F]',
    },
    {
      id: 'headache',
      label: 'Headache',
      kind: 'symptom',
      active: Boolean(selectedLog?.symptoms.includes('headache')),
      icon: Frown,
      iconBg: 'bg-[#E63946]/15 text-[#E63946]',
    },
    {
      id: 'calm',
      label: 'Calm',
      kind: 'mood',
      active: selectedLog?.mood === 'calm',
      icon: Sun,
      iconBg: 'bg-[#2BB3A3]/15 text-[#2BB3A3]',
    },
    {
      id: 'happy',
      label: 'Happy',
      kind: 'mood',
      active: selectedLog?.mood === 'happy',
      icon: Smile,
      iconBg: 'bg-[#8357E8]/15 text-[#8357E8] dark:text-[#C4B5FD]',
    },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Main Column */}
      <div className="lg:col-span-8 space-y-5 min-w-0">
        {/* Multi-Week Scrollable Date Strip */}
        <div className="space-y-1.5">
          {selectedDate !== todayIso && (
            <div className="flex items-center justify-between text-xs px-0.5">
              <span className="text-[var(--fc-text-secondary)]">
                Viewing{' '}
                <strong className="text-[var(--fc-text)]">
                  {formatShortMonthDay(selectedDate)}
                </strong>
                {selectedDate > todayIso ? ' (Forecast)' : ''}
              </span>
              <button
                type="button"
                onClick={() => onSelectDate(todayIso)}
                className="font-semibold text-[#8357E8] dark:text-[#C4B5FD] hover:underline cursor-pointer"
              >
                Back to Today
              </button>
            </div>
          )}
          <div
            ref={stripRef}
            className="flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 py-0.5 snap-x"
          >
            {dateStrip.map((d) => {
              const isSelected = d.iso === selectedDate;
              return (
                <button
                  key={d.iso}
                  data-iso={d.iso}
                  type="button"
                  onClick={() => onSelectDate(d.iso)}
                  className={`snap-center shrink-0 w-[52px] sm:w-[56px] min-h-[68px] py-2 px-1 rounded-2xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                    isSelected
                      ? 'fc-gradient text-white shadow-md shadow-[#8357E8]/25'
                      : d.isToday
                        ? 'bg-[#8357E8]/10 border border-[#8357E8]/45 text-[#8357E8] dark:text-[#C4B5FD]'
                        : 'bg-[var(--fc-surface)] border border-[var(--fc-border)] text-[var(--fc-text-secondary)] hover:border-[#8357E8]/40'
                  }`}
                >
                  <span className="text-[11px] font-semibold leading-none">
                    {d.isToday ? 'Today' : d.dow}
                  </span>
                  <span
                    className={`text-sm font-mono tabular-nums font-bold ${
                      isSelected ? 'text-white' : 'text-[var(--fc-text)]'
                    }`}
                  >
                    {d.dayNum}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Phase Energy Summary Card + Mobile Cycle Ring (Matches MainScreens.kt) */}
        <section className="fc-card p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 text-xs font-bold">
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{
                  backgroundColor:
                    profile.trackingMode === 'pregnancy' ? '#C44B8F' : phaseBanner.accent,
                }}
              />
              <span
                style={{
                  color: profile.trackingMode === 'pregnancy' ? '#C44B8F' : phaseBanner.accent,
                }}
              >
                {profile.trackingMode === 'pregnancy'
                  ? `Pregnancy · Week ${pregnancyStage.gestationalWeek}`
                  : `${cyclePhase.shortName} · Cycle day ${cyclePhase.dayInCycle}`}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                if (profile.trackingMode === 'pregnancy') {
                  void onUpdateProfile({
                    trackingMode: 'cycle',
                    ironGoalMg: 18,
                    folateGoalMcg: 400,
                  });
                } else if (onRequestPregnancyMode) {
                  onRequestPregnancyMode();
                } else {
                  void onUpdateProfile({
                    trackingMode: 'pregnancy',
                    ironGoalMg: 27,
                    folateGoalMcg: 600,
                  });
                }
              }}
              className="text-xs font-semibold text-[#8357E8] dark:text-[#C4B5FD] hover:underline underline-offset-4 cursor-pointer"
            >
              {profile.trackingMode === 'pregnancy' ? 'Switch to Periods' : 'Pregnancy mode'}
            </button>
          </div>

          <div className="space-y-1">
            <h1 className="font-display text-2xl sm:text-3xl text-[var(--fc-text)] leading-tight">
              {profile.trackingMode === 'pregnancy'
                ? `Trimester ${pregnancyStage.trimester} · ${pregnancyStage.babySize}`
                : phaseBanner.headline}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--fc-text-secondary)]">
              {profile.trackingMode === 'pregnancy'
                ? pregnancyStage.milestone
                : phaseBanner.subtext}
            </p>
          </div>

          {/* Mobile inline Cycle Ring (Desktop shows in sticky right rail) */}
          <div className="lg:hidden pt-2 border-t border-[var(--fc-border)]">
            <CycleRing
              mode={profile.trackingMode}
              cyclePhase={cyclePhase}
              cycleLength={profile.cycleLength}
              periodLength={profile.periodLength}
              pregnancy={pregnancyStage}
              logButtonLabel={
                selectedDate === todayIso
                  ? 'Log Period Start'
                  : selectedDate > todayIso
                    ? 'Log Period Today'
                    : `Log Start · ${formatShortMonthDay(selectedDate)}`
              }
              onLogPeriodToday={() =>
                void onMarkPeriodStart(selectedDate > todayIso ? todayIso : selectedDate)
              }
            />
          </div>
        </section>

        {/* 4-Card Cycle Metrics Grid */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={onOpenCycleDetail}
            className="text-left fc-card p-4 space-y-2.5 hover:border-[#8357E8]/50 transition-colors cursor-pointer"
          >
            <div className="w-9 h-9 rounded-xl bg-[#8357E8]/14 text-[#8357E8] dark:text-[#C4B5FD] flex items-center justify-center">
              <Activity className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[11px] font-medium text-[var(--fc-text-secondary)]">
                Cycle Variation
              </div>
              <div className="text-sm font-bold text-[var(--fc-text)] mt-0.5">
                {metricDates.variation}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onOpenCalendarOverlay(metricDates.fertileStartIso)}
            className="text-left fc-card p-4 space-y-2.5 hover:border-[#2BB3A3]/50 transition-colors cursor-pointer"
          >
            <div className="w-9 h-9 rounded-xl bg-[#2BB3A3]/14 text-[#2BB3A3] flex items-center justify-center">
              <Flower2 className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[11px] font-medium text-[var(--fc-text-secondary)]">
                Fertile Window
              </div>
              <div className="text-sm font-bold text-[var(--fc-text)] font-mono tabular-nums mt-0.5 truncate">
                {metricDates.fertileRange}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onOpenCalendarOverlay(metricDates.nextOvulationIso)}
            className="text-left fc-card p-4 space-y-2.5 hover:border-[#1E9E6A]/50 transition-colors cursor-pointer"
          >
            <div className="w-9 h-9 rounded-xl bg-[#1E9E6A]/14 text-[#1E9E6A] flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[11px] font-medium text-[var(--fc-text-secondary)]">
                Next Ovulation
              </div>
              <div className="text-sm font-bold text-[var(--fc-text)] font-mono tabular-nums mt-0.5">
                {metricDates.nextOvulation}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onOpenCalendarOverlay(metricDates.nextPeriodIso)}
            className="text-left fc-card p-4 space-y-2.5 hover:border-[#E63946]/50 transition-colors cursor-pointer"
          >
            <div className="w-9 h-9 rounded-xl bg-[#E63946]/14 text-[#E63946] flex items-center justify-center">
              <Droplet className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[11px] font-medium text-[var(--fc-text-secondary)]">
                Next Period
              </div>
              <div className="text-sm font-bold text-[var(--fc-text)] font-mono tabular-nums mt-0.5">
                {metricDates.nextPeriod}
              </div>
            </div>
          </button>
        </section>

        {/* Quick Mood & Symptom Row + Open Calendar Shortcut */}
        <section ref={checkInAnchorRef} className="space-y-3 pt-0.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[var(--fc-text)]">
              {selectedDate === todayIso
                ? 'Today’s symptoms & mood'
                : `Symptoms & mood · ${formatShortMonthDay(selectedDate)}`}
            </h2>
            <button
              type="button"
              onClick={() => setShowFullCheckIn((v) => !v)}
              className="text-xs font-semibold text-[#8357E8] dark:text-[#C4B5FD] hover:underline whitespace-nowrap cursor-pointer"
            >
              {showFullCheckIn ? 'Hide full log' : 'Open full log'}
            </button>
          </div>

          <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-5">
            {quickMoodItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    item.kind === 'symptom'
                      ? void quickToggleSymptom(item.id)
                      : void quickToggleMood(item.id as MoodLevel)
                  }
                  aria-pressed={item.active}
                  className={`shrink-0 w-[80px] sm:w-auto p-3 rounded-2xl border flex flex-col items-center justify-center gap-2 transition-all min-h-[90px] cursor-pointer ${
                    item.active
                      ? 'bg-[#8357E8]/12 border-[#8357E8] ring-2 ring-[#8357E8]/20'
                      : 'bg-[var(--fc-surface)] border-[var(--fc-border)] hover:border-[#8357E8]/40'
                  }`}
                >
                  <span
                    className={`w-10 h-10 rounded-full flex items-center justify-center ${item.iconBg}`}
                  >
                    <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                  </span>
                  <span className="text-[11px] sm:text-xs font-semibold text-[var(--fc-text)]">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setShowFullCheckIn((v) => !v)}
              className="min-h-[48px] px-5 fc-btn-primary text-sm cursor-pointer"
            >
              {showFullCheckIn ? 'Close Symptom Log' : 'Log Symptoms'}
            </button>
            <button
              type="button"
              onClick={() => onOpenCalendarOverlay(selectedDate)}
              className="min-h-[48px] px-5 fc-btn-secondary text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <CalendarDays className="w-4 h-4 text-[#8357E8]" />
              Open Full Calendar
            </button>
          </div>

          {showInsightTip && !showFullCheckIn && (
            <div className="fc-card-muted px-4 py-3 flex items-center justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <div className="text-xs font-bold text-[var(--fc-text)]">
                  Get smarter cycle insights
                </div>
                <p className="text-[11px] text-[var(--fc-text-secondary)]">
                  Log symptoms daily for personalized tips and more accurate predictions.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowInsightTip(false)}
                aria-label="Dismiss tip"
                className="w-8 h-8 rounded-full hover:bg-[var(--fc-surface)] text-[var(--fc-text-secondary)] flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
        </section>

        {/* Expandable Full Daily Check-In */}
        {showFullCheckIn && (
          <DailyCheckIn
            date={selectedDate}
            userId={profile.userId}
            existingLog={selectedLog}
            waterGoalMl={profile.waterGoalMl}
            isSaving={savingLog}
            onSave={onSaveDailyLog}
          />
        )}

        {/* Eat in Sync With Your Cycle Card */}
        <button
          type="button"
          onClick={onOpenNutrition}
          className="w-full text-left fc-card p-4 sm:p-5 flex items-center justify-between gap-3.5 hover:border-[#2EAB66]/50 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <img
              src={FEMCURA_MEDIA.berryBreakfast}
              alt="Nourishing cycle-synced meal"
              className="w-16 h-16 rounded-2xl object-cover shrink-0 border border-[var(--fc-border)]"
            />
            <div className="space-y-1 min-w-0">
              <div className="text-sm sm:text-base font-bold text-[var(--fc-text)]">
                Eat in sync with <span className="text-[#2EAB66]">your cycle</span>
              </div>
              <p className="text-xs text-[var(--fc-text-secondary)] leading-relaxed">
                Iron{' '}
                <span className="font-mono tabular-nums font-semibold text-[var(--fc-text)]">
                  {dayNutrition.ironMg.toFixed(1)}/{profile.ironGoalMg} mg
                </span>{' '}
                · Folate{' '}
                <span className="font-mono tabular-nums font-semibold text-[var(--fc-text)]">
                  {dayNutrition.folateMcg}/{profile.folateGoalMcg} mcg
                </span>
              </p>
            </div>
          </div>
          <span className="w-10 h-10 rounded-full bg-[#2EAB66]/14 text-[#2EAB66] flex items-center justify-center shrink-0">
            <ChevronRight className="w-5 h-5" />
          </span>
        </button>

        {/* Tips of the Day Carousel */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[var(--fc-text)] inline-flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#8357E8]" />
              Tips of the day
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setTipIndex((i) => (i - 1 + tips.length) % tips.length)}
                aria-label="Previous tip"
                className="w-8 h-8 flex items-center justify-center rounded-full bg-[var(--fc-surface)] border border-[var(--fc-border)] text-[var(--fc-text-secondary)] hover:text-[var(--fc-text)] cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setTipIndex((i) => (i + 1) % tips.length)}
                aria-label="Next tip"
                className="w-8 h-8 flex items-center justify-center rounded-full bg-[var(--fc-surface)] border border-[var(--fc-border)] text-[var(--fc-text-secondary)] hover:text-[var(--fc-text)] cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div key={`${cyclePhase.id}-${tipIndex}`} className="fc-card p-5 space-y-2 fc-fade-in">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#C44B8F]">{activeTip.category}</span>
              <span className="font-mono tabular-nums text-[var(--fc-text-secondary)]">
                {(tipIndex % tips.length) + 1}/{tips.length}
              </span>
            </div>
            <h3 className="font-display text-lg sm:text-xl text-[var(--fc-text)]">
              {activeTip.title}
            </h3>
            <p className="text-xs sm:text-sm text-[var(--fc-text-secondary)] leading-relaxed">
              {activeTip.body}
            </p>
          </div>
        </section>

        {/* Based on Your Current Cycle Horizontal Cards */}
        <section className="space-y-3">
          <h2 className="text-sm font-bold text-[var(--fc-text)]">Based on your current cycle</h2>
          <div className="flex gap-3 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-3 snap-x snap-mandatory pb-1">
            {cycleRecommendations.map((article) => (
              <button
                key={article.id}
                type="button"
                onClick={() => onOpenInsightArticle(article.id)}
                className="snap-start shrink-0 w-[210px] sm:w-auto text-left fc-card overflow-hidden hover:border-[#8357E8]/50 transition-colors flex flex-col cursor-pointer"
              >
                <ArticleCoverArt
                  style={article.artStyle}
                  palette={article.palette}
                  className="w-full h-28"
                />
                <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between">
                  <div className="space-y-1">
                    <div className="text-[10px] font-bold text-[#8357E8] dark:text-[#C4B5FD]">
                      {article.category}
                    </div>
                    <h3 className="text-xs font-semibold text-[var(--fc-text)] leading-snug line-clamp-2">
                      {article.title}
                    </h3>
                  </div>
                  <span className="text-[11px] font-bold text-[#C44B8F] inline-flex items-center gap-1">
                    Read More
                    <ArrowUpRight className="w-3 h-3" />
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Cycle Analysis Dot Matrix Card */}
        <CycleAnalysisCard
          profile={profile}
          currentDayInCycle={cyclePhase.dayInCycle}
          pastCycles={pastCycles}
          onOpenDetail={onOpenCycleDetail}
          onAddPastCycle={onAddPastCycle}
        />

        {/* Feather Crescent Footer Sign-off */}
        <footer className="py-6 text-center space-y-2">
          <div className="flex justify-center">
            <FemVerseLogo size={42} />
          </div>
          <div className="font-display text-xl text-[var(--fc-text)]">See you tomorrow</div>
          <p className="text-xs text-[var(--fc-text-secondary)] max-w-xs mx-auto leading-relaxed">
            Care for every cycle. The more you check in, the smarter FemCura becomes.
          </p>
        </footer>
      </div>

      {/* Desktop Right Rail: Live Cycle Ring + Today's Vitals + Aria */}
      <aside className="hidden lg:block lg:col-span-4 space-y-5 sticky top-20">
        <div className="fc-card p-6">
          <CycleRing
            mode={profile.trackingMode}
            cyclePhase={cyclePhase}
            cycleLength={profile.cycleLength}
            periodLength={profile.periodLength}
            pregnancy={pregnancyStage}
            logButtonLabel={
              selectedDate === todayIso
                ? 'Log Period Start'
                : selectedDate > todayIso
                  ? 'Log Period Today'
                  : `Log Start · ${formatShortMonthDay(selectedDate)}`
            }
            onLogPeriodToday={() =>
              void onMarkPeriodStart(selectedDate > todayIso ? todayIso : selectedDate)
            }
          />
        </div>

        <div className="fc-card p-5 space-y-4">
          <div className="flex items-baseline justify-between">
            <h3 className="font-display text-lg text-[var(--fc-text)]">Today’s Vitals</h3>
            <button
              type="button"
              onClick={onOpenNutrition}
              className="text-xs font-semibold text-[#2EAB66] hover:underline cursor-pointer"
            >
              Open Diary
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-2xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)]">
              <div className="text-[var(--fc-text-secondary)]">Calories</div>
              <div className="font-mono text-base font-bold text-[var(--fc-text)] tabular-nums mt-0.5">
                {dayNutrition.calories}{' '}
                <span className="text-[11px] font-normal text-[var(--fc-text-secondary)]">
                  / {profile.calorieGoal}
                </span>
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)]">
              <div className="text-[var(--fc-text-secondary)]">Hydration</div>
              <div className="font-mono text-base font-bold text-[var(--fc-text)] tabular-nums mt-0.5">
                {selectedLog?.waterMl ?? 0}{' '}
                <span className="text-[11px] font-normal text-[var(--fc-text-secondary)]">ml</span>
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)]">
              <div className="text-[var(--fc-text-secondary)]">Iron</div>
              <div className="font-mono text-base font-bold text-[#C44B8F] tabular-nums mt-0.5">
                {dayNutrition.ironMg.toFixed(1)}{' '}
                <span className="text-[11px] font-normal text-[var(--fc-text-secondary)]">
                  / {profile.ironGoalMg} mg
                </span>
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)]">
              <div className="text-[var(--fc-text-secondary)]">Folate</div>
              <div className="font-mono text-base font-bold text-[#2EAB66] tabular-nums mt-0.5">
                {dayNutrition.folateMcg}{' '}
                <span className="text-[11px] font-normal text-[var(--fc-text-secondary)]">
                  / {profile.folateGoalMcg} mcg
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenLuna}
            className="w-full min-h-[46px] fc-btn-secondary text-xs inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <img
              src={FEMCURA_MEDIA.ariaPortrait}
              alt=""
              className="w-5 h-5 rounded-full object-cover"
            />
            Chat with Aria AI Companion
          </button>
        </div>
      </aside>
    </div>
  );
}
