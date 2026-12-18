import { useEffect, useMemo, useState } from 'react';
import {
  Apple,
  ArrowUpRight,
  Baby,
  ChevronLeft,
  ChevronRight,
  Droplet,
  Dumbbell,
  Heart,
  Pencil,
  Sparkles,
  X,
} from 'lucide-react';
import { DAILY_TIPS_BY_PHASE } from '../data/dailyTips';
import { INSIGHTS_LIBRARY } from '../data/insightsLibrary';
import { PREGNANCY_TIPS } from '../data/pregnancyWeeks';
import { useBackHandler } from '../lib/backHandler';
import { FEMCURA_MEDIA } from '../lib/femcuraMedia';
import { FITNESS_NOTIFY_KEY } from '../lib/localStore';
import { ArticleCoverArt } from './ArticleCoverArt';
import { FemVerseLogo } from './FemVerseLogo';
import type {
  CyclePhaseInfo,
  NutritionPreferences,
  PregnancyStageInfo,
  UserGoal,
  UserProfile,
} from '../types';

interface HomeDashboardViewProps {
  profile: UserProfile;
  nutritionPrefs: NutritionPreferences;
  cyclePhase: CyclePhaseInfo;
  pregnancyStage: PregnancyStageInfo;
  dayNutrition: {
    calories: number;
    ironMg: number;
    folateMcg: number;
    magnesiumMg: number;
  };
  onOpenPeriods: (openCheckIn?: boolean) => void;
  onOpenCalendarEditor: () => void;
  onOpenGrowthExplorer: (week: number) => void;
  onOpenNutrition: () => void;
  onOpenInsights: (articleId?: string) => void;
  onOpenPregnancy: () => void;
  onUnlockHealthGoal: (goal: UserGoal) => void;
}

const CYCLE_INSIGHT_CHIPS = [
  'Reproductive Wellness',
  'Birth Control',
  'Cycle Syncing',
  'Everyday Wellness',
  'Fertility Insights',
  'PMS Support',
] as const;

const PREGNANCY_INSIGHT_CHIPS = [
  'Your Pregnancy Journey',
  'Pregnancy Symptoms',
  'First Trimester Guide',
  'Nourishing Your Baby',
  'Body Changes',
] as const;

export function HomeDashboardView({
  profile,
  nutritionPrefs,
  cyclePhase,
  pregnancyStage,
  dayNutrition,
  onOpenPeriods,
  onOpenCalendarEditor,
  onOpenGrowthExplorer,
  onOpenNutrition,
  onOpenInsights,
  onOpenPregnancy,
  onUnlockHealthGoal,
}: HomeDashboardViewProps) {
  const isPregnancy = profile.trackingMode === 'pregnancy';
  const chips = isPregnancy ? PREGNANCY_INSIGHT_CHIPS : CYCLE_INSIGHT_CHIPS;

  const [tipIndex, setTipIndex] = useState(0);
  const [selectedChip, setSelectedChip] = useState<string>(chips[0]);
  const [fitnessNotifySaved, setFitnessNotifySaved] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(FITNESS_NOTIFY_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [revealHealthModal, setRevealHealthModal] = useState(false);

  useBackHandler(revealHealthModal, () => setRevealHealthModal(false));

  const calExceeded = dayNutrition.calories > profile.calorieGoal;
  const calPct = Math.min(100, Math.round((dayNutrition.calories / Math.max(1, profile.calorieGoal)) * 100));

  useEffect(() => {
    setSelectedChip(isPregnancy ? PREGNANCY_INSIGHT_CHIPS[0] : CYCLE_INSIGHT_CHIPS[0]);
    setTipIndex(0);
  }, [isPregnancy]);

  const tips = isPregnancy ? PREGNANCY_TIPS : DAILY_TIPS_BY_PHASE[cyclePhase.id];
  const activeTip = tips[tipIndex % tips.length];

  const chipArticles = useMemo(() => {
    const exact = INSIGHTS_LIBRARY.filter((a) => a.category === selectedChip);
    if (exact.length >= 3) return exact;
    const pool = isPregnancy
      ? INSIGHTS_LIBRARY.filter((a) => a.tab === 'pregnancy' && a.category !== selectedChip)
      : INSIGHTS_LIBRARY.filter((a) => a.tab !== 'pregnancy' && a.category !== selectedChip);
    return [...exact, ...pool].slice(0, 4);
  }, [selectedChip, isPregnancy]);

  return (
    <div className="space-y-6 pb-4">
      {/* Primary Cycle / Pregnancy BrandGradient Hero Card + Nutrition Side Card on Desktop */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5">
        {/* Dominant BrandGradient Hero Card (Matches MainScreens.kt HomeScreen) */}
        <div className="lg:col-span-7 rounded-[24px] fc-gradient p-5 sm:p-6 text-white relative overflow-hidden shadow-lg shadow-[#8357E8]/20 flex flex-col justify-between min-h-[238px]">
          {/* Soft ambient light circles */}
          <div
            aria-hidden="true"
            className="absolute -top-12 -right-12 w-44 h-44 rounded-full bg-white/12 blur-2xl pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="absolute -bottom-16 -left-10 w-44 h-44 rounded-full bg-[#EA5C36]/30 blur-2xl pointer-events-none"
          />

          <div className="relative z-10 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/18 backdrop-blur-xs text-xs font-semibold text-white">
                {isPregnancy ? (
                  <Baby className="w-3.5 h-3.5" />
                ) : (
                  <Droplet className="w-3.5 h-3.5" />
                )}
                {!nutritionPrefs.healthEnabled
                  ? 'Health Tracking'
                  : isPregnancy
                    ? `Trimester ${pregnancyStage.trimester}`
                    : `${cyclePhase.shortName} · Day ${cyclePhase.dayInCycle}`}
              </span>

              <div className="flex items-center gap-1.5">
                {nutritionPrefs.healthEnabled && (
                  <button
                    type="button"
                    onClick={() =>
                      isPregnancy
                        ? onOpenGrowthExplorer(pregnancyStage.gestationalWeek)
                        : onOpenCalendarEditor()
                    }
                    aria-label={isPregnancy ? 'Explore weekly baby growth' : 'Edit period dates'}
                    className="w-9 h-9 rounded-full bg-white/18 hover:bg-white/28 text-white flex items-center justify-center transition-colors cursor-pointer"
                  >
                    {isPregnancy ? <Baby className="w-4 h-4" /> : <Pencil className="w-3.5 h-3.5" />}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    !nutritionPrefs.healthEnabled
                      ? setRevealHealthModal(true)
                      : isPregnancy
                        ? onOpenPregnancy()
                        : onOpenPeriods(false)
                  }
                  aria-label="Open health tracking"
                  className="w-9 h-9 rounded-full bg-white/18 hover:bg-white/28 text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ArrowUpRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {!nutritionPrefs.healthEnabled ? (
              <div className="space-y-1.5 pt-1">
                <h1 className="font-display text-2xl sm:text-3xl leading-tight">
                  Small check-ins. Big health insights.
                </h1>
                <p className="text-xs sm:text-sm text-white/88 max-w-md leading-relaxed">
                  Track your periods, fertility window, or pregnancy week-by-week alongside nutrition.
                </p>
              </div>
            ) : (
              <div className="space-y-2 pt-0.5">
                <h1 className="font-display text-3xl sm:text-4xl tracking-tight tabular-nums leading-tight">
                  {isPregnancy
                    ? `Week ${pregnancyStage.gestationalWeek}, Day ${pregnancyStage.gestationalDay}`
                    : cyclePhase.daysUntilNextPeriod === 0
                      ? 'Period starts today'
                      : `Period in ${cyclePhase.daysUntilNextPeriod} days`}
                </h1>
                <p className="text-xs sm:text-sm text-white/90 leading-relaxed">
                  {isPregnancy
                    ? `${pregnancyStage.daysRemaining} days until due date · Baby size: ${pregnancyStage.babySize}`
                    : cyclePhase.pregnancyChanceText}
                </p>

                {/* Translucent White Chips matching MainScreens.kt */}
                <div className="flex flex-wrap gap-2 pt-1">
                  {isPregnancy ? (
                    <>
                      <span className="px-3 py-1 rounded-full bg-white/18 text-[11px] font-semibold text-white">
                        Due {pregnancyStage.dueDateFormatted}
                      </span>
                      <span className="px-3 py-1 rounded-full bg-white/18 text-[11px] font-semibold text-white">
                        {pregnancyStage.babySize}
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="px-3 py-1 rounded-full bg-white/18 text-[11px] font-semibold text-white">
                        Cycle Day {cyclePhase.dayInCycle} of {profile.cycleLength}
                      </span>
                      <span className="px-3 py-1 rounded-full bg-white/18 text-[11px] font-semibold text-white">
                        Fertility: {cyclePhase.fertilityLabel}
                      </span>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="relative z-10 pt-5">
            {!nutritionPrefs.healthEnabled ? (
              <button
                type="button"
                onClick={() => setRevealHealthModal(true)}
                className="w-full min-h-[48px] px-5 rounded-full bg-white text-[#2A1745] hover:bg-white/95 text-sm font-bold transition-colors shadow-sm cursor-pointer"
              >
                Reveal Health Tracking
              </button>
            ) : (
              <button
                type="button"
                onClick={() => (isPregnancy ? onOpenPregnancy() : onOpenPeriods(true))}
                className="w-full min-h-[48px] px-5 rounded-full bg-white text-[#2A1745] hover:bg-white/95 text-sm font-bold transition-colors shadow-sm cursor-pointer"
              >
                Log Symptoms
              </button>
            )}
          </div>
        </div>

        {/* Nutrition Summary Card */}
        <div className="lg:col-span-5 fc-card p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-full bg-[#2EAB66]/14 text-[#2EAB66] flex items-center justify-center shrink-0">
                  <Apple className="w-4 h-4" />
                </span>
                <div>
                  <div className="text-sm font-bold text-[var(--fc-text)]">Nutrition</div>
                  <div className="text-[11px] text-[var(--fc-text-secondary)]">
                    Cycle-synced fuel
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenNutrition}
                aria-label="Open nutrition diary"
                className="w-9 h-9 rounded-full bg-[var(--fc-surface-muted)] hover:bg-[var(--fc-border)] text-[var(--fc-text)] flex items-center justify-center transition-colors cursor-pointer"
              >
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-3.5">
              <img
                src={FEMCURA_MEDIA.nutritionBowl}
                alt="Balanced wellness bowl"
                className="w-20 h-20 rounded-2xl object-cover shrink-0 border border-[var(--fc-border)]"
              />
              {nutritionPrefs.nutritionEnabled ? (
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs text-[var(--fc-text-secondary)]">Logged</span>
                    <span
                      className={`font-mono text-base font-bold tabular-nums ${
                        calExceeded ? 'text-[#E63946]' : 'text-[var(--fc-text)]'
                      }`}
                    >
                      {dayNutrition.calories}{' '}
                      <span className="text-xs font-normal text-[var(--fc-text-secondary)]">
                        / {profile.calorieGoal} kcal
                      </span>
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[var(--fc-surface-muted)] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        calExceeded ? 'bg-[#E63946]' : 'fc-gradient'
                      }`}
                      style={{ width: `${calPct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[var(--fc-text-secondary)] font-mono tabular-nums">
                    <span>Iron {dayNutrition.ironMg.toFixed(1)}mg</span>
                    <span>Folate {dayNutrition.folateMcg}mcg</span>
                  </div>
                </div>
              ) : (
                <div className="flex-1 min-w-0 space-y-1">
                  <h2 className="font-display text-lg text-[var(--fc-text)] leading-snug">
                    {isPregnancy ? 'What you eat matters more now' : 'Your cycle shapes your diet'}
                  </h2>
                  <p className="text-xs text-[var(--fc-text-secondary)] leading-snug">
                    Track calories, iron, folate, and meals with AI photo scan.
                  </p>
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenNutrition}
            className="w-full min-h-[48px] fc-btn-primary text-sm cursor-pointer"
          >
            {nutritionPrefs.nutritionEnabled ? 'Log Food' : 'Start Logging'}
          </button>
        </div>
      </section>

      {/* Tip of the Day Card */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm sm:text-base font-bold text-[var(--fc-text)] inline-flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#8357E8]" />
            Tip of the day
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

        <div className="fc-card overflow-hidden">
          <div className="relative h-32 sm:h-36 w-full overflow-hidden">
            <img
              src={isPregnancy ? FEMCURA_MEDIA.sleepCalm : FEMCURA_MEDIA.mindfulnessCalm}
              alt={activeTip.title}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#17102B]/55 via-transparent to-transparent" />
            <div className="absolute top-3 left-3 right-3 flex items-center justify-between text-xs">
              <span className="px-2.5 py-1 rounded-full bg-white/90 text-[#2A1745] font-semibold shadow-xs">
                {activeTip.category}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-[#17102B]/65 text-white font-mono tabular-nums backdrop-blur-xs">
                {(tipIndex % tips.length) + 1}/{tips.length}
              </span>
            </div>
          </div>
          <div
            key={`${isPregnancy ? 'p' : cyclePhase.id}-${tipIndex}`}
            className="p-5 space-y-1.5 fc-fade-in"
          >
            <h3 className="font-display text-xl text-[var(--fc-text)] leading-snug line-clamp-2">
              {activeTip.title}
            </h3>
            <p className="text-xs sm:text-sm text-[var(--fc-text-secondary)] leading-relaxed line-clamp-2">
              {activeTip.body}
            </p>
          </div>
        </div>
      </section>

      {/* For You — Curated Insights Strip */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm sm:text-base font-bold text-[var(--fc-text)]">For you</h2>
          <button
            type="button"
            onClick={() => onOpenInsights()}
            className="text-xs font-semibold text-[#8357E8] dark:text-[#C4B5FD] hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            See all
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 pb-0.5">
          {chips.map((chip) => {
            const active = selectedChip === chip;
            return (
              <button
                key={chip}
                type="button"
                onClick={() => setSelectedChip(chip)}
                className={`min-h-[38px] px-4 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  active
                    ? 'fc-gradient text-white shadow-sm'
                    : 'bg-[var(--fc-surface)] border border-[var(--fc-border)] text-[var(--fc-text-secondary)] hover:text-[var(--fc-text)]'
                }`}
              >
                {chip}
              </button>
            );
          })}
        </div>

        <div
          key={selectedChip}
          className="flex gap-3 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-2 lg:grid-cols-4 snap-x snap-mandatory pb-1 fc-fade-in"
        >
          {chipArticles.map((article) => (
            <button
              key={article.id}
              type="button"
              onClick={() => onOpenInsights(article.id)}
              className="snap-start shrink-0 w-[184px] sm:w-auto text-left fc-card overflow-hidden hover:border-[#8357E8]/50 transition-all flex flex-col cursor-pointer group"
            >
              <ArticleCoverArt
                style={article.artStyle}
                palette={article.palette}
                className="w-full h-32 group-hover:scale-[1.02] transition-transform"
              />
              <div className="p-3.5 space-y-1.5 flex-1 flex flex-col justify-between">
                <div className="text-[11px] font-semibold text-[#C44B8F] truncate">
                  {article.category}
                </div>
                <h3 className="text-xs sm:text-[13px] font-semibold text-[var(--fc-text)] leading-snug line-clamp-2">
                  {article.title}
                </h3>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Cycle-Synced Movement Banner with Editorial Photography */}
      <section className="fc-card overflow-hidden grid grid-cols-1 sm:grid-cols-12 items-stretch">
        <div className="sm:col-span-7 p-5 sm:p-6 flex flex-col justify-center space-y-3">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#8357E8] dark:text-[#C4B5FD]">
            <Dumbbell className="w-3.5 h-3.5" />
            Cycle-Synced Movement
          </div>
          <h3 className="font-display text-xl sm:text-2xl text-[var(--fc-text)] leading-snug">
            Move gently with every phase of your rhythm.
          </h3>
          <p className="text-xs sm:text-sm text-[var(--fc-text-secondary)] leading-relaxed">
            Guided stretches, restorative yoga, and strength routines matched to your hormones are on the way.
          </p>
          <div className="pt-1">
            <button
              type="button"
              onClick={() => {
                try {
                  window.localStorage.setItem(FITNESS_NOTIFY_KEY, 'true');
                } catch {
                  // ignore storage failures
                }
                setFitnessNotifySaved(true);
              }}
              className={`min-h-[42px] px-5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                fitnessNotifySaved
                  ? 'bg-[#2EAB66]/14 text-[#2EAB66] border border-[#2EAB66]/35'
                  : 'fc-btn-secondary'
              }`}
            >
              {fitnessNotifySaved ? 'Early access noted' : 'Notify me at launch'}
            </button>
          </div>
        </div>

        <div className="sm:col-span-5 relative min-h-[168px]">
          <img
            src={FEMCURA_MEDIA.welcomeHero}
            alt="Sunrise terrace stretch"
            className="w-full h-full object-cover object-center"
          />
        </div>
      </section>

      {/* Reveal Health Modal */}
      {revealHealthModal && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setRevealHealthModal(false);
          }}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center fc-backdrop-in"
        >
          <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-[var(--fc-surface)] border-t sm:border border-[var(--fc-border)] p-5 pb-[calc(28px+var(--fc-safe-bottom))] sm:pb-7 space-y-5 shadow-2xl fc-sheet-up">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <FemVerseLogo size={38} />
                <div>
                  <h2 className="font-display text-xl text-[var(--fc-text)]">
                    Choose your health goal
                  </h2>
                  <p className="text-xs text-[var(--fc-text-secondary)]">
                    Track cycle, fertility, or pregnancy alongside nutrition.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRevealHealthModal(false)}
                aria-label="Close"
                className="w-9 h-9 rounded-full bg-[var(--fc-surface-muted)] text-[var(--fc-text-secondary)] flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              {(
                [
                  {
                    id: 'track_periods' as const,
                    label: 'Track Periods',
                    desc: 'Cycle calendar, daily symptoms & phase predictions',
                    icon: Droplet,
                    color: 'text-[#E63946] bg-[#E63946]/12',
                  },
                  {
                    id: 'get_pregnant' as const,
                    label: 'Get Pregnant',
                    desc: 'Peak 6-day fertile window & ovulation forecasts',
                    icon: Heart,
                    color: 'text-[#2BB3A3] bg-[#2BB3A3]/12',
                  },
                  {
                    id: 'track_pregnancy' as const,
                    label: 'Track Pregnancy',
                    desc: '42-week baby growth explorer & prenatal guide',
                    icon: Baby,
                    color: 'text-[#8357E8] bg-[#8357E8]/12',
                  },
                ]
              ).map((opt) => {
                const Icon = opt.icon;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setRevealHealthModal(false);
                      onUnlockHealthGoal(opt.id);
                    }}
                    className="w-full rounded-2xl bg-[var(--fc-surface-muted)]/60 border border-[var(--fc-border)] hover:border-[#8357E8] p-4 flex items-center gap-3.5 text-left transition-colors cursor-pointer"
                  >
                    <span className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${opt.color}`}>
                      <Icon className="w-5 h-5" />
                    </span>
                    <div>
                      <div className="text-sm font-semibold text-[var(--fc-text)]">{opt.label}</div>
                      <div className="text-xs text-[var(--fc-text-secondary)]">{opt.desc}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
