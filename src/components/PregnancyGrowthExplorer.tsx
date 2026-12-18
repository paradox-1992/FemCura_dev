import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  MessageCircleHeart,
  Sparkles,
} from 'lucide-react';
import { getPregnancyWeekDetail, type PregnancyWeekDetail } from '../data/pregnancyWeeks';
import { useBackHandler } from '../lib/backHandler';
import { useSmoothClose } from '../lib/useSmoothClose';

interface StageIllustrationProps {
  stage: PregnancyWeekDetail['stageVisual'];
  size?: 'hero' | 'explorer';
}

export function PregnancyStageVisual({ stage, size = 'explorer' }: StageIllustrationProps) {
  const dim = size === 'hero' ? 'w-32 h-32 sm:w-40 sm:h-40' : 'w-44 h-44 sm:w-52 sm:h-52';

  return (
    <div className={`relative flex items-center justify-center ${dim}`} aria-hidden="true">
      <div
        className="absolute inset-0 rounded-full blur-2xl opacity-65"
        style={{
          background:
            'radial-gradient(circle, rgba(255,158,109,0.5) 0%, rgba(131,87,232,0.28) 58%, transparent 78%)',
        }}
      />

      <svg viewBox="0 0 180 180" fill="none" className="relative z-10 w-full h-full">
        <path
          d="M28 118 C46 112, 54 128, 70 120 M112 58 C128 52, 138 66, 154 60 M118 134 C132 126, 146 138, 158 128"
          stroke="#FFD6C4"
          strokeOpacity="0.45"
          strokeWidth="1.5"
          strokeLinecap="round"
        />

        {stage === 'cell' && (
          <g transform="translate(90 90)">
            <circle cx="-18" cy="-8" r="24" fill="url(#peachCell)" />
            <circle cx="16" cy="-14" r="21" fill="url(#peachCell)" fillOpacity="0.92" />
            <circle cx="6" cy="18" r="22" fill="url(#peachCell)" fillOpacity="0.95" />
            <circle cx="-16" cy="16" r="18" fill="url(#peachCell)" fillOpacity="0.88" />
            <circle cx="-24" cy="-16" r="5" fill="#FFF1EA" fillOpacity="0.65" />
            <circle cx="20" cy="-20" r="4" fill="#FFF1EA" fillOpacity="0.65" />
          </g>
        )}

        {stage === 'cluster' && (
          <g transform="translate(90 90)">
            {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => {
              const rad = (angle * Math.PI) / 180;
              const cx = Math.cos(rad) * 28;
              const cy = Math.sin(rad) * 28;
              return <circle key={angle} cx={cx} cy={cy} r="13" fill="url(#peachCell)" />;
            })}
            <circle cx="0" cy="0" r="16" fill="#2A1745" fillOpacity="0.35" />
          </g>
        )}

        {stage === 'embryo' && (
          <g transform="translate(90 90)">
            <path
              d="M2 -42 C28 -40, 36 -14, 24 10 C18 22, 14 38, -2 42 C-18 46, -32 30, -24 14 C-18 2, -6 4, -8 -10 C-10 -24, -14 -44, 2 -42Z"
              fill="url(#peachCell)"
            />
            <circle cx="-4" cy="-18" r="4" fill="#6B3258" fillOpacity="0.5" />
            <path
              d="M6 20 C14 36, 12 52, 4 64"
              stroke="#FFB7A3"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </g>
        )}

        {(stage === 'early_fetus' || stage === 'mid_fetus') && (
          <g transform="translate(90 90)">
            <circle cx="-6" cy="-28" r="24" fill="url(#peachCell)" />
            <path
              d="M-4 -6 C22 -8, 36 12, 26 36 C18 52, -4 56, -18 44 C-28 34, -22 10, -4 -6Z"
              fill="url(#peachCell)"
            />
            <ellipse cx="-16" cy="24" rx="10" ry="6" fill="#FDE0D4" fillOpacity="0.9" />
            <ellipse cx="-8" cy="46" rx="11" ry="7" fill="#FDE0D4" fillOpacity="0.9" />
            <path
              d="M8 22 C24 38, 26 56, 16 70"
              stroke="#FFB7A3"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
          </g>
        )}

        {stage === 'full_term' && (
          <g transform="translate(90 90)">
            <circle cx="-10" cy="-30" r="26" fill="url(#peachCell)" />
            <path
              d="M-6 -6 C26 -8, 42 16, 30 44 C20 62, -6 66, -24 52 C-34 40, -28 10, -6 -6Z"
              fill="url(#peachCell)"
            />
            <path
              d="M-24 12 C-32 18, -28 30, -14 30"
              stroke="#FFF0E8"
              strokeWidth="7"
              strokeLinecap="round"
            />
            <path
              d="M-20 44 C-26 56, -12 62, 2 56"
              stroke="#FFF0E8"
              strokeWidth="8"
              strokeLinecap="round"
            />
            <path
              d="M12 24 C28 40, 30 58, 22 72"
              stroke="#FFB7A3"
              strokeWidth="5"
              strokeLinecap="round"
            />
          </g>
        )}

        <defs>
          <radialGradient
            id="peachCell"
            cx="0"
            cy="0"
            r="1"
            gradientUnits="userSpaceOnUse"
            gradientTransform="translate(-6 -10) rotate(50) scale(64)"
          >
            <stop stopColor="#FFF0E6" />
            <stop offset="0.55" stopColor="#FFB098" />
            <stop offset="1" stopColor="#C44B8F" />
          </radialGradient>
        </defs>
      </svg>
    </div>
  );
}

interface PregnancyGrowthExplorerProps {
  initialWeek: number;
  onAskLuna: (prompt: string) => void;
  onClose: () => void;
}

export function PregnancyGrowthExplorer({
  initialWeek,
  onAskLuna,
  onClose,
}: PregnancyGrowthExplorerProps) {
  const clampedInitialWeek = Math.min(42, Math.max(1, initialWeek));
  const [selectedWeek, setSelectedWeek] = useState<number>(clampedInitialWeek);
  const [weekDir, setWeekDir] = useState<'forward' | 'backward'>('forward');
  const activePillRef = useRef<HTMLButtonElement>(null);
  const { isClosing, triggerClose } = useSmoothClose(onClose, 195);

  useBackHandler(true, triggerClose);

  function goToWeek(target: number) {
    const next = Math.min(42, Math.max(1, target));
    if (next === selectedWeek) return;
    setWeekDir(next > selectedWeek ? 'forward' : 'backward');
    setSelectedWeek(next);
  }

  useEffect(() => {
    activePillRef.current?.scrollIntoView({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest',
    });
  }, [selectedWeek]);

  const detail = getPregnancyWeekDetail(selectedWeek);

  return (
    <div
      className={`fixed inset-0 z-50 bg-[var(--fc-bg)] flex flex-col ${
        isClosing ? 'fc-page-exit-down' : 'fc-page-rise'
      }`}
    >
      {/* Top Bar */}
      <header className="fc-header-bar px-4 flex items-center justify-between shrink-0 bg-[var(--fc-surface)] border-b border-[var(--fc-border)]">
        <button
          type="button"
          onClick={triggerClose}
          aria-label="Back to Pregnancy"
          className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center text-[var(--fc-text)] rounded-xl cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="font-display text-lg font-medium text-[var(--fc-text)]">
          Growth: Week {selectedWeek}
        </h1>
        {selectedWeek !== clampedInitialWeek ? (
          <button
            type="button"
            onClick={() => goToWeek(clampedInitialWeek)}
            className="min-h-[34px] px-3 rounded-full bg-[#8357E8]/12 border border-[#8357E8]/35 text-[11px] font-semibold text-[#8357E8] dark:text-[#C4B5FD] whitespace-nowrap cursor-pointer"
          >
            Wk {clampedInitialWeek}
          </button>
        ) : (
          <span className="min-h-[34px] px-3 rounded-full bg-[var(--fc-surface-muted)] text-[11px] font-semibold text-[var(--fc-text-secondary)] inline-flex items-center whitespace-nowrap">
            Current
          </span>
        )}
      </header>

      {/* Horizontally Scrollable Week 1..42 Pill Selector */}
      <div className="px-4 py-2.5 shrink-0 bg-[var(--fc-surface)] border-b border-[var(--fc-border)]">
        <div className="flex gap-2 overflow-x-auto no-scrollbar py-0.5 max-w-2xl mx-auto">
          {Array.from({ length: 42 }, (_, idx) => {
            const wk = idx + 1;
            const active = wk === selectedWeek;
            return (
              <button
                key={wk}
                ref={active ? activePillRef : undefined}
                type="button"
                onClick={() => goToWeek(wk)}
                className={`shrink-0 min-h-[38px] px-4 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  active
                    ? 'fc-gradient text-white shadow-sm'
                    : 'bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] text-[var(--fc-text-secondary)] hover:text-[var(--fc-text)]'
                }`}
              >
                Week {wk}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Scrollable Stage Illustration + Bottom Editorial Guide */}
      <div className="flex-1 overflow-y-auto flex flex-col justify-between">
        <div className="py-7 sm:py-9 px-4 flex flex-col items-center justify-center gap-3 shrink-0 fc-gradient text-white">
          <div className="w-full max-w-md flex items-center justify-between gap-2">
            <button
              type="button"
              disabled={selectedWeek <= 1}
              onClick={() => goToWeek(selectedWeek - 1)}
              aria-label="Previous week"
              className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center text-white shrink-0 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <div
              key={`visual-${selectedWeek}`}
              className={weekDir === 'forward' ? 'fc-page-forward' : 'fc-page-backward'}
            >
              <PregnancyStageVisual stage={detail.stageVisual} size="explorer" />
            </div>

            <button
              type="button"
              disabled={selectedWeek >= 42}
              onClick={() => goToWeek(selectedWeek + 1)}
              aria-label="Next week"
              className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center text-white shrink-0 transition-colors cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
          <div className="text-xs font-mono font-semibold text-white/95 tabular-nums bg-white/15 backdrop-blur-xs px-3.5 py-1 rounded-full border border-white/20">
            Trimester {detail.trimester} · {detail.approxSize} ({detail.lengthCm})
          </div>
        </div>

        {/* Bottom Editorial Sheet */}
        <div className="flex-1 bg-[var(--fc-surface)] border-t border-[var(--fc-border)] rounded-t-[28px] -mt-4 relative z-10 px-5 pt-6 pb-[calc(28px+var(--fc-safe-bottom))] max-w-2xl w-full mx-auto space-y-5 shadow-lg">
          <div className="w-10 h-1 rounded-full bg-[var(--fc-border)] mx-auto -mt-1" />

          <div
            key={`detail-${selectedWeek}`}
            className={`space-y-5 ${weekDir === 'forward' ? 'fc-page-forward' : 'fc-page-backward'}`}
          >
            <div className="space-y-2">
              <h2 className="font-display text-2xl font-medium text-[var(--fc-text)] leading-snug">
                Week {detail.week} of Pregnancy: {detail.title}
              </h2>
              <p className="text-sm text-[var(--fc-text-secondary)] leading-relaxed">
                {detail.summary}
              </p>
            </div>

            <div className="space-y-2 pt-3 border-t border-[var(--fc-border)]">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8357E8] dark:text-[#C4B5FD]">
                Your Body This Week
              </h3>
              <p className="text-sm text-[var(--fc-text-secondary)] leading-relaxed">
                {detail.bodyChanges}
              </p>
            </div>

            <div className="rounded-2xl bg-[#2BB3A3]/10 border border-[#2BB3A3]/35 p-4 space-y-1.5">
              <div className="text-xs font-bold text-[#1E9E6A] dark:text-[#2BB3A3] inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Prenatal Nutrition Focus
              </div>
              <p className="text-xs sm:text-sm text-[var(--fc-text)] leading-relaxed">
                {detail.nutritionTip}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onAskLuna(
                `I am in Week ${detail.week} of pregnancy. What symptoms, checkups, and meals should I focus on this week?`,
              );
            }}
            className="fc-btn-primary w-full min-h-[48px] text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <MessageCircleHeart className="w-4 h-4" />
            Ask Aria about Week {detail.week}
          </button>
        </div>
      </div>
    </div>
  );
}
