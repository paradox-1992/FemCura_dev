import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowUpRight, Plus, X } from 'lucide-react';
import { useBackHandler } from '../lib/backHandler';
import {
  addDays,
  getCycleVariationInfo,
  isValidIsoDate,
  parseIsoDate,
  toIsoDate,
} from '../lib/cycleMath';
import { useSmoothClose } from '../lib/useSmoothClose';
import type { PastCycleRecord, UserProfile } from '../types';

interface CycleDotRowProps {
  cycleLength: number;
  periodLength: number;
  highlightDay?: number;
}

function CycleDotStrip({ cycleLength, periodLength, highlightDay }: CycleDotRowProps) {
  const safeCycle = Math.min(45, Math.max(20, cycleLength));
  const safePeriod = Math.min(10, Math.max(2, periodLength));
  const ovulationDay = Math.max(safePeriod + 2, safeCycle - 14);
  const fertileStart = Math.max(safePeriod + 1, ovulationDay - 4);
  const fertileEnd = Math.min(safeCycle - 2, ovulationDay + 1);

  return (
    <div className="flex flex-wrap gap-1.5" aria-label={`Cycle phase timeline of ${safeCycle} days`}>
      {Array.from({ length: safeCycle }, (_, idx) => {
        const day = idx + 1;
        let dotColor = 'bg-[#8357E8]'; // Luteal
        if (day <= safePeriod) {
          dotColor = 'bg-[#E63946]'; // Period
        } else if (day >= fertileStart && day <= fertileEnd) {
          dotColor =
            day === ovulationDay
              ? 'bg-[#1E9E6A] ring-2 ring-[#2BB3A3]/45'
              : 'bg-[#2BB3A3]'; // Fertile / Ovulation
        } else if (day < fertileStart) {
          dotColor = 'bg-[#FF9E6D]'; // Follicular
        }

        const isCurrent = highlightDay === day;

        return (
          <span
            key={day}
            title={`Day ${day}`}
            className={`w-2.5 h-2.5 rounded-full transition-transform ${dotColor} ${
              isCurrent ? 'scale-125 ring-2 ring-[var(--fc-text)]' : ''
            }`}
          />
        );
      })}
    </div>
  );
}

export function CycleLegendRow() {
  return (
    <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-[11px] font-medium text-[var(--fc-text-secondary)]">
      <span className="inline-flex items-center gap-1.5">
        <span className="w-2 h-2 rounded-full bg-[#E63946]" />
        Period
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="w-2 h-2 rounded-full bg-[#FF9E6D]" />
        Follicular
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="w-2 h-2 rounded-full bg-[#2BB3A3]" />
        Fertile
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="w-2 h-2 rounded-full bg-[#8357E8]" />
        Luteal
      </span>
    </div>
  );
}

interface CycleAnalysisCardProps {
  profile: UserProfile;
  currentDayInCycle: number;
  pastCycles: PastCycleRecord[];
  onOpenDetail: () => void;
  onAddPastCycle: (record: PastCycleRecord) => void;
}

export function CycleAnalysisCard({
  profile,
  currentDayInCycle,
  pastCycles,
  onOpenDetail,
  onAddPastCycle,
}: CycleAnalysisCardProps) {
  const [showLogModal, setShowLogModal] = useState(false);

  const startedLabel = useMemo(() => {
    return parseIsoDate(profile.lastPeriodStart).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  }, [profile.lastPeriodStart]);

  return (
    <>
      <section className="fc-card rounded-[24px] p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm sm:text-base font-bold text-[var(--fc-text)]">Cycle Analysis</h2>
          <button
            type="button"
            onClick={onOpenDetail}
            className="text-xs font-semibold text-[#8357E8] dark:text-[#C4B5FD] hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            See all
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <CycleLegendRow />

        <div className="rounded-2xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] p-3.5 space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs font-bold text-[var(--fc-text)] font-mono tabular-nums">
              Current Cycle: {profile.cycleLength} Days
            </span>
            <span className="text-[11px] font-medium text-[var(--fc-text-secondary)]">
              Started {startedLabel}
            </span>
          </div>
          <CycleDotStrip
            cycleLength={profile.cycleLength}
            periodLength={profile.periodLength}
            highlightDay={currentDayInCycle}
          />
        </div>

        {pastCycles.length > 0 && (
          <div className="text-xs text-[var(--fc-text-secondary)] flex items-center justify-between">
            <span>
              {pastCycles.length} previous {pastCycles.length === 1 ? 'cycle' : 'cycles'} recorded
            </span>
            <button
              type="button"
              onClick={onOpenDetail}
              className="font-semibold text-[#8357E8] dark:text-[#C4B5FD] hover:underline cursor-pointer"
            >
              Compare history
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => setShowLogModal(true)}
          className="fc-btn-primary w-full min-h-[44px] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Log Previous Cycle
        </button>
      </section>

      {showLogModal && (
        <LogPreviousCycleModal
          defaultStart={addDays(profile.lastPeriodStart, -profile.cycleLength)}
          defaultPeriodLength={profile.periodLength}
          defaultCycleLength={profile.cycleLength}
          onClose={() => setShowLogModal(false)}
          onSave={(rec) => {
            onAddPastCycle(rec);
            setShowLogModal(false);
          }}
        />
      )}
    </>
  );
}

interface CycleDetailOverlayProps {
  profile: UserProfile;
  currentDayInCycle: number;
  pastCycles: PastCycleRecord[];
  onClose: () => void;
  onAddPastCycle: (record: PastCycleRecord) => void;
}

export function CycleDetailOverlay({
  profile,
  currentDayInCycle,
  pastCycles,
  onClose,
  onAddPastCycle,
}: CycleDetailOverlayProps) {
  const [showLogModal, setShowLogModal] = useState(false);
  const { isClosing, triggerClose } = useSmoothClose(onClose, 190);

  useBackHandler(true, () => {
    if (showLogModal) {
      setShowLogModal(false);
    } else {
      triggerClose();
    }
  });

  const avgCycleLength = useMemo(() => {
    const all = [profile.cycleLength, ...pastCycles.map((c) => c.cycleLength)];
    return Math.round(all.reduce((sum, n) => sum + n, 0) / all.length);
  }, [profile.cycleLength, pastCycles]);

  const avgPeriodLength = useMemo(() => {
    const all = [profile.periodLength, ...pastCycles.map((c) => c.periodLength)];
    return Math.round(all.reduce((sum, n) => sum + n, 0) / all.length);
  }, [profile.periodLength, pastCycles]);

  const variationLabel = useMemo(() => {
    const info = getCycleVariationInfo(profile.cycleLength, pastCycles);
    if (avgCycleLength >= 24 && avgCycleLength <= 35 && info.isNormal) return 'Regular';
    return 'Variable';
  }, [avgCycleLength, profile.cycleLength, pastCycles]);

  return (
    <div
      className={`fixed inset-0 z-50 bg-[var(--fc-bg)] flex flex-col ${
        isClosing ? 'fc-page-exit-right' : 'fc-page-forward'
      }`}
    >
      <header className="fc-header-bar px-4 border-b border-[var(--fc-border)] flex items-center justify-between shrink-0 bg-[var(--fc-surface)]">
        <button
          type="button"
          onClick={triggerClose}
          aria-label="Back to Periods"
          className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center text-[var(--fc-text)] rounded-xl cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="font-display text-lg font-medium text-[var(--fc-text)]">Cycle Analysis</h1>
        <button
          type="button"
          onClick={() => setShowLogModal(true)}
          className="min-h-[38px] px-3.5 rounded-full bg-[#8357E8]/12 text-[#8357E8] dark:text-[#C4B5FD] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Log
        </button>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-5 pb-[calc(28px+var(--fc-safe-bottom))] max-w-2xl w-full mx-auto space-y-5">
        {/* Summary Stats */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="fc-card rounded-2xl p-3.5">
            <div className="text-[11px] font-medium text-[var(--fc-text-secondary)]">Variation</div>
            <div className="text-base font-bold text-[#8357E8] dark:text-[#C4B5FD] mt-1">
              {variationLabel}
            </div>
          </div>
          <div className="fc-card rounded-2xl p-3.5">
            <div className="text-[11px] font-medium text-[var(--fc-text-secondary)]">
              Avg. Cycle
            </div>
            <div className="text-base font-bold text-[var(--fc-text)] font-mono tabular-nums mt-1">
              {avgCycleLength} days
            </div>
          </div>
          <div className="fc-card rounded-2xl p-3.5">
            <div className="text-[11px] font-medium text-[var(--fc-text-secondary)]">
              Avg. Period
            </div>
            <div className="text-base font-bold text-[#E63946] font-mono tabular-nums mt-1">
              {avgPeriodLength} days
            </div>
          </div>
        </div>

        <div className="fc-card rounded-2xl p-4">
          <CycleLegendRow />
        </div>

        {/* Current Cycle */}
        <div className="fc-card rounded-[22px] p-4 sm:p-5 space-y-3 border-[#8357E8]/35">
          <div className="flex items-baseline justify-between">
            <div>
              <div className="text-xs font-semibold text-[#8357E8] dark:text-[#C4B5FD]">
                Active Cycle
              </div>
              <div className="text-sm font-bold text-[var(--fc-text)] font-mono tabular-nums mt-0.5">
                Current Cycle: {profile.cycleLength} Days
              </div>
            </div>
            <span className="text-xs text-[var(--fc-text-secondary)]">
              Started{' '}
              {parseIsoDate(profile.lastPeriodStart).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
              })}
            </span>
          </div>
          <CycleDotStrip
            cycleLength={profile.cycleLength}
            periodLength={profile.periodLength}
            highlightDay={currentDayInCycle}
          />
          <p className="text-xs text-[var(--fc-text-secondary)]">
            Today is Cycle Day{' '}
            <span className="text-[var(--fc-text)] font-mono font-bold">{currentDayInCycle}</span>.
          </p>
        </div>

        {/* Previous Cycles */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[var(--fc-text)]">Previous Cycles</h2>
            <span className="text-xs text-[var(--fc-text-secondary)] tabular-nums">
              {pastCycles.length} logged
            </span>
          </div>

          {pastCycles.length === 0 ? (
            <div className="fc-card rounded-[22px] p-6 text-center space-y-3">
              <p className="text-sm text-[var(--fc-text-secondary)]">
                Log 1–3 past cycles to unlock tighter cycle variation tracking and ovulation forecasts.
              </p>
              <button
                type="button"
                onClick={() => setShowLogModal(true)}
                className="fc-btn-primary min-h-[44px] px-5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Log Previous Cycle
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {pastCycles.map((cycle) => (
                <div key={cycle.id} className="fc-card rounded-[20px] p-4 space-y-3">
                  <div className="flex items-baseline justify-between">
                    <span className="text-sm font-bold text-[var(--fc-text)] font-mono tabular-nums">
                      {cycle.cycleLength} Days · {cycle.periodLength}d period
                    </span>
                    <span className="text-xs text-[var(--fc-text-secondary)]">
                      Started{' '}
                      {parseIsoDate(cycle.startDate).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                  <CycleDotStrip
                    cycleLength={cycle.cycleLength}
                    periodLength={cycle.periodLength}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {showLogModal && (
        <LogPreviousCycleModal
          defaultStart={addDays(profile.lastPeriodStart, -profile.cycleLength)}
          defaultPeriodLength={profile.periodLength}
          defaultCycleLength={profile.cycleLength}
          onClose={() => setShowLogModal(false)}
          onSave={(rec) => {
            onAddPastCycle(rec);
            setShowLogModal(false);
          }}
        />
      )}
    </div>
  );
}

function LogPreviousCycleModal({
  defaultStart,
  defaultPeriodLength,
  defaultCycleLength,
  onClose,
  onSave,
}: {
  defaultStart: string;
  defaultPeriodLength: number;
  defaultCycleLength: number;
  onClose: () => void;
  onSave: (record: PastCycleRecord) => void;
}) {
  const todayIso = toIsoDate(new Date());
  const [startDate, setStartDate] = useState(defaultStart > todayIso ? todayIso : defaultStart);
  const [periodLength, setPeriodLength] = useState(defaultPeriodLength);
  const [cycleLength, setCycleLength] = useState(defaultCycleLength);
  const [dateError, setDateError] = useState('');

  useBackHandler(true, onClose);

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[60] bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 fc-backdrop-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md rounded-t-[28px] sm:rounded-[28px] fc-card p-5 pb-[calc(24px+var(--fc-safe-bottom))] sm:p-6 space-y-5 shadow-2xl fc-sheet-up"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-display text-xl font-medium text-[var(--fc-text)]">
            Log Previous Cycle
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-9 h-9 rounded-full bg-[var(--fc-surface-muted)] text-[var(--fc-text-secondary)] hover:text-[var(--fc-text)] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="prev-cycle-start"
              className="block text-xs font-semibold text-[var(--fc-text)]"
            >
              Period Start Date
            </label>
            <input
              id="prev-cycle-start"
              type="date"
              max={todayIso}
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setDateError('');
              }}
              className="w-full min-h-[46px] px-3.5 rounded-xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] text-sm text-[var(--fc-text)] focus:outline-none focus:border-[#8357E8]"
            />
            {dateError && <p className="text-xs text-[#E63946]">{dateError}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label
                htmlFor="prev-period-len"
                className="block text-xs font-semibold text-[var(--fc-text)]"
              >
                Period Duration (days)
              </label>
              <input
                id="prev-period-len"
                type="number"
                min={2}
                max={10}
                value={periodLength}
                onChange={(e) =>
                  setPeriodLength(Math.min(10, Math.max(2, Number(e.target.value) || 5)))
                }
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] text-sm font-mono text-[var(--fc-text)] focus:outline-none focus:border-[#8357E8]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="prev-cycle-len"
                className="block text-xs font-semibold text-[var(--fc-text)]"
              >
                Cycle Length (days)
              </label>
              <input
                id="prev-cycle-len"
                type="number"
                min={20}
                max={45}
                value={cycleLength}
                onChange={(e) =>
                  setCycleLength(Math.min(45, Math.max(20, Number(e.target.value) || 28)))
                }
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] text-sm font-mono text-[var(--fc-text)] focus:outline-none focus:border-[#8357E8]"
              />
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!isValidIsoDate(startDate)) {
              setDateError('Please choose a valid start date.');
              return;
            }
            if (startDate > todayIso) {
              setDateError('Start date cannot be in the future.');
              return;
            }
            onSave({
              id: `cycle_${Date.now()}`,
              startDate,
              periodLength,
              cycleLength,
            });
          }}
          className="fc-btn-primary w-full min-h-[48px] text-sm font-semibold cursor-pointer"
        >
          Save Previous Cycle
        </button>
      </div>
    </div>
  );
}
