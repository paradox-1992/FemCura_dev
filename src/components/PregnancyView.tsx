import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Baby,
  ChevronLeft,
  ChevronRight,
  FilePlus2,
  HeartPulse,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { INSIGHTS_LIBRARY } from '../data/insightsLibrary';
import { getPregnancyWeekDetail, PREGNANCY_TIPS } from '../data/pregnancyWeeks';
import { addDays, formatReadableDate, getPregnancyStage, parseIsoDate } from '../lib/cycleMath';
import { FEMCURA_MEDIA } from '../lib/femcuraMedia';
import { ArticleCoverArt } from './ArticleCoverArt';
import { DailyCheckIn } from './DailyCheckIn';
import { PregnancyStageVisual } from './PregnancyGrowthExplorer';
import type { DailyLog, KickSession, UserProfile } from '../types';

interface PregnancyViewProps {
  selectedDate: string;
  todayIso: string;
  profile: UserProfile;
  selectedLog?: DailyLog;
  savingLog: boolean;
  kickSessions: KickSession[];
  reportCount: number;
  onSelectDate: (iso: string) => void;
  onSaveDailyLog: (entry: DailyLog) => Promise<void>;
  onAddKickSession: (session: KickSession) => Promise<void>;
  onDeleteKickSession: (id: string) => Promise<void>;
  onOpenGrowthExplorer: (week: number) => void;
  onOpenNutrition: () => void;
  onOpenReports: () => void;
  onOpenInsightArticle: (articleId: string) => void;
  onOpenAllInsights: () => void;
  onAskLunaWithPrompt: (prompt: string) => void;
}

const PERSONALIZED_STORY_CARDS = [
  {
    id: 'tender_breasts',
    title: 'Tender Breasts',
    subtitle: 'you may have Tender Breasts',
    accentBg: 'bg-[#E63946]/12 text-[#E63946]',
    prompt: 'Why do I have tender breasts during pregnancy and how can I soothe them?',
  },
  {
    id: 'fatigue',
    title: 'Fatigue',
    subtitle: 'you may have Fatigue',
    accentBg: 'bg-[#FF9E6D]/18 text-[#D96B38] dark:text-[#FF9E6D]',
    prompt: 'How can I gently manage pregnancy fatigue while keeping my iron and energy steady?',
  },
  {
    id: 'frequent_urination',
    title: 'Frequent Urination',
    subtitle: 'you may have Frequent Urination',
    accentBg: 'bg-[#8357E8]/14 text-[#8357E8] dark:text-[#C4B5FD]',
    prompt: 'Is frequent urination normal in my current week of pregnancy?',
  },
  {
    id: 'nausea',
    title: 'Nausea',
    subtitle: 'you may have Nausea',
    accentBg: 'bg-[#2BB3A3]/14 text-[#1E9E6A] dark:text-[#2BB3A3]',
    prompt: 'What foods and hydration tips help ease pregnancy nausea?',
  },
  {
    id: 'mood_swings',
    title: 'Mood Swings',
    subtitle: 'you may have Mood Swings',
    accentBg: 'bg-[#C44B8F]/14 text-[#C44B8F] dark:text-[#F472B6]',
    prompt: 'Why are pregnancy mood swings so common and what calming habits help?',
  },
] as const;

const PREGNANCY_CHIPS = ['Body Changes', 'First Trimester Guide', 'Nourishing Your Baby'] as const;

export function PregnancyView({
  selectedDate,
  todayIso,
  profile,
  selectedLog,
  savingLog,
  kickSessions,
  reportCount,
  onSelectDate,
  onSaveDailyLog,
  onAddKickSession,
  onDeleteKickSession,
  onOpenGrowthExplorer,
  onOpenNutrition,
  onOpenReports,
  onOpenInsightArticle,
  onOpenAllInsights,
  onAskLunaWithPrompt,
}: PregnancyViewProps) {
  const [tipIndex, setTipIndex] = useState(0);
  const [activeChip, setActiveChip] = useState<string>(PREGNANCY_CHIPS[0]);
  const [showCheckIn, setShowCheckIn] = useState(false);
  const [showKickCounter, setShowKickCounter] = useState(false);
  const todayBtnRef = useRef<HTMLButtonElement>(null);

  const [kickCount, setKickCount] = useState(0);
  const [sessionStartMs, setSessionStartMs] = useState<number | null>(null);
  const [kickNote, setKickNote] = useState('');
  const [savingKick, setSavingKick] = useState(false);

  useEffect(() => {
    todayBtnRef.current?.scrollIntoView({
      behavior: 'auto',
      inline: 'center',
      block: 'nearest',
    });
  }, []);

  const dateStrip = useMemo(() => {
    return Array.from({ length: 56 }, (_, i) => {
      const iso = addDays(todayIso, i - 10);
      const dt = parseIsoDate(iso);
      return {
        iso,
        dow: dt.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 1),
        dayNum: dt.getDate(),
        isToday: iso === todayIso,
      };
    });
  }, [todayIso]);

  const stage = useMemo(
    () => getPregnancyStage(selectedDate, profile.dueDate, profile.lastPeriodStart),
    [selectedDate, profile.dueDate, profile.lastPeriodStart],
  );
  const weekDetail = useMemo(
    () => getPregnancyWeekDetail(stage.gestationalWeek),
    [stage.gestationalWeek],
  );

  const trimesterProgressPct = Math.min(100, Math.max(3, Math.round((stage.gestationalWeek / 40) * 100)));
  const activeTip = PREGNANCY_TIPS[tipIndex % PREGNANCY_TIPS.length];

  const pregnancyCards = useMemo(() => {
    return INSIGHTS_LIBRARY.filter((a) => a.tab === 'pregnancy').slice(0, 4);
  }, []);

  const chipArticles = useMemo(() => {
    const exact = INSIGHTS_LIBRARY.filter((a) => a.category === activeChip);
    if (exact.length >= 3) return exact;
    const extras = INSIGHTS_LIBRARY.filter(
      (a) => a.tab === 'pregnancy' && a.category !== activeChip,
    );
    return [...exact, ...extras].slice(0, 4);
  }, [activeChip]);

  function handleRecordKick() {
    if (sessionStartMs === null) setSessionStartMs(Date.now());
    setKickCount((c) => Math.min(100, c + 1));
  }

  async function handleSaveKickSession() {
    if (kickCount <= 0) return;
    setSavingKick(true);
    try {
      const elapsedMinutes =
        sessionStartMs !== null ? Math.max(1, Math.round((Date.now() - sessionStartMs) / 60000)) : 1;
      await onAddKickSession({
        id: `kick_${Date.now()}`,
        userId: profile.userId,
        date: selectedDate,
        gestationalWeek: stage.gestationalWeek,
        kickCount,
        durationMinutes: Math.min(180, elapsedMinutes),
        notes: kickNote.trim().slice(0, 300),
      });
      setKickCount(0);
      setSessionStartMs(null);
      setKickNote('');
    } finally {
      setSavingKick(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-5 pb-6">
      {/* Multi-Week Scrollable Date Strip */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 py-0.5 snap-x">
        {dateStrip.map((d) => {
          const isSelected = d.iso === selectedDate;
          return (
            <button
              key={d.iso}
              ref={d.isToday ? todayBtnRef : undefined}
              type="button"
              onClick={() => onSelectDate(d.iso)}
              className={`snap-center shrink-0 w-[50px] sm:w-[54px] min-h-[66px] py-2 px-1 rounded-2xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                isSelected
                  ? 'fc-gradient text-white shadow-sm'
                  : d.isToday
                    ? 'bg-[#8357E8]/12 border border-[#8357E8]/55 text-[#8357E8] dark:text-[#C4B5FD]'
                    : 'bg-[var(--fc-surface)] border border-[var(--fc-border)] text-[var(--fc-text-secondary)] hover:border-[#8357E8]/45'
              }`}
            >
              <span className="text-[11px] font-semibold leading-none">
                {d.isToday ? 'Today' : d.dow}
              </span>
              <span
                className={`text-sm font-mono tabular-nums font-semibold ${
                  isSelected ? 'text-white' : 'text-[var(--fc-text)]'
                }`}
              >
                {d.dayNum}
              </span>
            </button>
          );
        })}
      </div>

      {/* Dominant Editorial Pregnancy Hero Card */}
      <section className="relative rounded-[28px] overflow-hidden shadow-lg p-5 sm:p-7 flex flex-col items-center text-center space-y-4 bg-[#241A40]">
        <img
          src={FEMCURA_MEDIA.pregnancyHero}
          alt=""
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(155deg, rgba(131,87,232,0.84) 0%, rgba(196,75,143,0.78) 55%, rgba(42,23,69,0.92) 100%)',
          }}
        />

        <div className="relative z-10 flex flex-col items-center space-y-3 w-full">
          <PregnancyStageVisual stage={weekDetail.stageVisual} size="hero" />

          <div className="space-y-1">
            <h1 className="font-display text-3xl sm:text-4xl font-medium text-white tabular-nums">
              {stage.gestationalWeek} {stage.gestationalWeek === 1 ? 'Week' : 'Weeks'},{' '}
              <span className="text-white/85 font-normal">
                {stage.gestationalDay} {stage.gestationalDay === 1 ? 'Day' : 'Days'}
              </span>
            </h1>
            <p className="text-xs text-white/85 font-medium">
              Estimated due date · {stage.dueDateFormatted}
            </p>
          </div>

          {/* Clickable Baby Approximate Size Card */}
          <button
            type="button"
            onClick={() => onOpenGrowthExplorer(stage.gestationalWeek)}
            className="w-full max-w-md rounded-2xl bg-white/15 hover:bg-white/22 backdrop-blur-md border border-white/25 px-4 py-3.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-xl bg-white/20 text-white flex items-center justify-center shrink-0">
                <Baby className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <div className="text-[11px] text-white/80 font-medium">Baby approximate size:</div>
                <div className="text-sm font-semibold text-white truncate">
                  {weekDetail.approxSize}{' '}
                  <span className="text-xs font-mono font-normal text-white/85">
                    ({weekDetail.lengthCm})
                  </span>
                </div>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-white shrink-0" />
          </button>
        </div>
      </section>

      {/* Your Personalized Stories Horizontal Strip */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold text-[var(--fc-text)] inline-flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#8357E8]" />
          Your Personalized Stories
        </h2>

        <div className="flex gap-2.5 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 pb-1 snap-x">
          <button
            type="button"
            onClick={() => setShowCheckIn((v) => !v)}
            className="snap-start shrink-0 w-[124px] min-h-[146px] fc-card rounded-[20px] hover:border-[#8357E8] p-3 flex flex-col items-center justify-between text-center transition-colors cursor-pointer"
          >
            <span className="text-xs font-semibold text-[var(--fc-text)] leading-snug pt-1">
              Great progress, log more
            </span>
            <span className="w-10 h-10 rounded-full fc-gradient text-white flex items-center justify-center shadow-sm">
              <Plus className="w-5 h-5" />
            </span>
          </button>

          {PERSONALIZED_STORY_CARDS.map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={() => onAskLunaWithPrompt(card.prompt)}
              className="snap-start shrink-0 w-[136px] min-h-[146px] fc-card rounded-[20px] hover:border-[#8357E8]/60 p-3 flex flex-col justify-between text-left transition-all cursor-pointer"
            >
              <span className={`w-9 h-9 rounded-xl flex items-center justify-center ${card.accentBg}`}>
                <HeartPulse className="w-4 h-4" />
              </span>
              <div className="space-y-1">
                <div className="text-xs font-bold text-[var(--fc-text)] leading-tight">
                  {card.title}
                </div>
                <p className="text-[11px] text-[var(--fc-text-secondary)] leading-snug line-clamp-2">
                  {card.subtitle}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Expandable Pregnancy Symptom Check-In */}
      {showCheckIn && (
        <DailyCheckIn
          date={selectedDate}
          userId={profile.userId}
          existingLog={selectedLog}
          waterGoalMl={profile.waterGoalMl}
          isSaving={savingLog}
          onSave={onSaveDailyLog}
        />
      )}

      {/* Nourish You and Your Baby Banner */}
      <button
        type="button"
        onClick={onOpenNutrition}
        className="w-full text-left fc-card rounded-[22px] p-4 sm:p-5 flex items-center justify-between gap-3 hover:border-[#2BB3A3]/60 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <img
            src={FEMCURA_MEDIA.nutritionBowl}
            alt="Prenatal nutrition"
            className="w-14 h-14 rounded-2xl object-cover border border-[var(--fc-border)] shrink-0"
          />
          <div className="space-y-0.5 min-w-0">
            <div className="text-sm sm:text-base font-bold text-[var(--fc-text)]">
              Nourish you and <span className="text-[#1E9E6A] dark:text-[#2BB3A3]">your baby</span>
            </div>
            <p className="text-xs text-[var(--fc-text-secondary)]">
              Unlock personalized nutrition plan for every week.
            </p>
          </div>
        </div>
        <span className="w-9 h-9 rounded-full bg-[#2BB3A3]/15 text-[#1E9E6A] dark:text-[#2BB3A3] flex items-center justify-center shrink-0">
          <ChevronRight className="w-5 h-5" />
        </span>
      </button>

      {/* Trimester Progress Card + Quick Kick Counter Toggle */}
      <section className="fc-card rounded-[24px] p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-xl font-medium text-[var(--fc-text)] tabular-nums">
            {stage.gestationalWeek} {stage.gestationalWeek === 1 ? 'Week' : 'Weeks'}
          </h2>
          <button
            type="button"
            onClick={() => onOpenGrowthExplorer(stage.gestationalWeek)}
            className="text-xs font-semibold text-[#8357E8] dark:text-[#C4B5FD] hover:underline inline-flex items-center gap-0.5 cursor-pointer"
          >
            See more
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-4">
          <div className="w-11 h-11 rounded-full fc-gradient text-white flex items-center justify-center shrink-0 font-mono text-sm font-bold shadow-xs">
            T{stage.trimester}
          </div>
          <div className="flex-1 space-y-2 min-w-0">
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <span className="text-[var(--fc-text-secondary)]">
                Trimester <strong className="text-[var(--fc-text)]">{stage.trimester}</strong>
              </span>
              <span className="text-[var(--fc-text-secondary)] font-mono tabular-nums">
                Days left before birth{' '}
                <strong className="text-[var(--fc-text)]">{stage.daysRemaining} Days</strong>
              </span>
            </div>

            <div className="h-2.5 rounded-full bg-[var(--fc-surface-muted)] overflow-hidden relative">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${trimesterProgressPct}%`,
                  background: 'linear-gradient(90deg, #FF9E6D 0%, #2BB3A3 55%, #8357E8 100%)',
                }}
              />
            </div>

            <div className="flex items-center justify-between text-[11px] font-medium text-[var(--fc-text-secondary)]">
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#FF9E6D]" />
                T1
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#2BB3A3]" />
                T2
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#8357E8]" />
                T3
              </span>
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-[var(--fc-border)] flex items-center justify-between gap-2">
          <span className="text-xs text-[var(--fc-text-secondary)]">
            {kickSessions.length > 0
              ? `${kickSessions.length} movement ${kickSessions.length === 1 ? 'session' : 'sessions'} logged`
              : 'Track fetal movement sessions'}
          </span>
          <button
            type="button"
            onClick={() => setShowKickCounter((v) => !v)}
            className="text-xs font-semibold text-[#8357E8] dark:text-[#C4B5FD] hover:underline cursor-pointer"
          >
            {showKickCounter ? 'Hide Kick Counter' : 'Open Kick Counter'}
          </button>
        </div>

        {showKickCounter && (
          <div className="pt-3 border-t border-[var(--fc-border)] space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="font-display text-4xl font-semibold text-[var(--fc-text)] tabular-nums">
                  {kickCount}
                </div>
                <div className="text-xs text-[var(--fc-text-secondary)]">movements in session</div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleRecordKick}
                  className="fc-btn-primary min-h-[44px] px-5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Tap Kick
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setKickCount(0);
                    setSessionStartMs(null);
                  }}
                  aria-label="Reset counter"
                  className="w-10 h-10 rounded-full border border-[var(--fc-border)] bg-[var(--fc-surface-muted)] text-[var(--fc-text-secondary)] hover:text-[var(--fc-text)] flex items-center justify-center cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                maxLength={200}
                value={kickNote}
                onChange={(e) => setKickNote(e.target.value)}
                placeholder="Optional note (e.g. active after dinner)"
                className="flex-1 min-h-[42px] px-3.5 rounded-xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] text-xs text-[var(--fc-text)] placeholder:text-[var(--fc-text-secondary)]/70 focus:outline-none focus:border-[#8357E8]"
              />
              <button
                type="button"
                disabled={kickCount <= 0 || savingKick}
                onClick={() => void handleSaveKickSession()}
                className="min-h-[42px] px-4 rounded-xl bg-[#2BB3A3] hover:bg-[#23998B] disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
              >
                {savingKick ? 'Saving...' : 'Save'}
              </button>
            </div>

            {kickSessions.length > 0 && (
              <ul className="divide-y divide-[var(--fc-border)]">
                {kickSessions.slice(0, 4).map((s) => (
                  <li key={s.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                    <div>
                      <span className="font-mono font-semibold text-[var(--fc-text)]">
                        {s.kickCount} kicks
                      </span>
                      <span className="text-[var(--fc-text-secondary)]">
                        {' '}
                        · {s.durationMinutes} min · Wk {s.gestationalWeek} ·{' '}
                        {formatReadableDate(s.date)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => void onDeleteKickSession(s.id)}
                      aria-label="Delete session"
                      className="p-1.5 text-[var(--fc-text-secondary)] hover:text-[#E63946] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>

      {/* Tips of the Day */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-[var(--fc-text)] inline-flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#8357E8]" />
            Tips of the day
          </h2>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                setTipIndex((i) => (i - 1 + PREGNANCY_TIPS.length) % PREGNANCY_TIPS.length)
              }
              aria-label="Previous tip"
              className="w-8 h-8 flex items-center justify-center rounded-full border border-[var(--fc-border)] bg-[var(--fc-surface)] text-[var(--fc-text-secondary)] hover:text-[var(--fc-text)] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setTipIndex((i) => (i + 1) % PREGNANCY_TIPS.length)}
              aria-label="Next tip"
              className="w-8 h-8 flex items-center justify-center rounded-full border border-[var(--fc-border)] bg-[var(--fc-surface)] text-[var(--fc-text-secondary)] hover:text-[var(--fc-text)] cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="fc-card fc-gradient-soft rounded-[22px] p-4 sm:p-5 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#8357E8] dark:text-[#C4B5FD]">
              {activeTip.category}
            </span>
            <span className="font-mono tabular-nums text-[var(--fc-text-secondary)]">
              {(tipIndex % PREGNANCY_TIPS.length) + 1}/{PREGNANCY_TIPS.length}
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

      {/* Based on Your Current Stage Cards */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold text-[var(--fc-text)]">Based on your current week</h2>
        <div className="flex gap-3 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-2 lg:grid-cols-4 snap-x snap-mandatory pb-1">
          {pregnancyCards.map((article) => (
            <button
              key={article.id}
              type="button"
              onClick={() => onOpenInsightArticle(article.id)}
              className="snap-start shrink-0 w-[216px] sm:w-auto text-left fc-card rounded-[20px] overflow-hidden hover:border-[#8357E8]/55 flex flex-col cursor-pointer"
            >
              <ArticleCoverArt
                style={article.artStyle}
                palette={article.palette}
                className="w-full h-24"
              />
              <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between">
                <h3 className="text-xs font-semibold text-[var(--fc-text)] leading-snug line-clamp-2">
                  {article.title}
                </h3>
                <span className="text-[11px] font-semibold text-[#8357E8] dark:text-[#C4B5FD] inline-flex items-center gap-1">
                  Read More
                  <ArrowUpRight className="w-3 h-3" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Add Your Reports Card */}
      <button
        type="button"
        onClick={onOpenReports}
        className="w-full text-left fc-card rounded-[22px] p-4 sm:p-5 flex items-center justify-between gap-3 hover:border-[#8357E8]/60 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <span className="w-11 h-11 rounded-2xl bg-[#8357E8]/12 text-[#8357E8] dark:text-[#C4B5FD] flex items-center justify-center shrink-0">
            <FilePlus2 className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <div className="text-sm sm:text-base font-bold text-[var(--fc-text)]">
              Add Your Reports
            </div>
            <p className="text-xs text-[var(--fc-text-secondary)] leading-snug">
              {reportCount > 0
                ? `${reportCount} medical ${reportCount === 1 ? 'report' : 'reports'} organized and ready`
                : 'Track your pregnancy & keep your medical reports organized!'}
            </p>
          </div>
        </div>
        <span className="w-9 h-9 rounded-full fc-gradient text-white flex items-center justify-center shrink-0 shadow-xs">
          <Plus className="w-5 h-5" />
        </span>
      </button>

      {/* Pregnancy Insights Preview Strip */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-[var(--fc-text)]">Insights</h2>
          <button
            type="button"
            onClick={onOpenAllInsights}
            className="text-xs font-semibold text-[#8357E8] dark:text-[#C4B5FD] inline-flex items-center gap-1 cursor-pointer"
          >
            See all
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
          {PREGNANCY_CHIPS.map((chip) => {
            const active = activeChip === chip;
            return (
              <button
                key={chip}
                type="button"
                onClick={() => setActiveChip(chip)}
                className={`min-h-[36px] px-3.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'fc-gradient text-white shadow-xs'
                    : 'bg-[var(--fc-surface)] border border-[var(--fc-border)] text-[var(--fc-text-secondary)] hover:text-[var(--fc-text)]'
                }`}
              >
                {chip}
              </button>
            );
          })}
        </div>

        <div className="flex gap-3 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-2 lg:grid-cols-4 snap-x pb-1">
          {chipArticles.map((article) => (
            <button
              key={article.id}
              type="button"
              onClick={() => onOpenInsightArticle(article.id)}
              className="snap-start shrink-0 w-[166px] sm:w-auto text-left fc-card rounded-[20px] overflow-hidden flex flex-col cursor-pointer hover:border-[#8357E8]/55 transition-colors"
            >
              <ArticleCoverArt
                style={article.artStyle}
                palette={article.palette}
                className="w-full h-28"
              />
              <div className="p-3">
                <h3 className="text-xs font-semibold text-[var(--fc-text)] leading-snug line-clamp-2">
                  {article.title}
                </h3>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
