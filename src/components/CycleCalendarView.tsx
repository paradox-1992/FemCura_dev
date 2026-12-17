import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  formatReadableDate,
  getCyclePhaseForDate,
  parseIsoDate,
  SYMPTOM_OPTIONS,
  toIsoDate,
} from '../lib/cycleMath';
import type { DailyLog, UserProfile } from '../types';

interface CycleCalendarViewProps {
  selectedDate: string;
  onSelectDate: (iso: string) => void;
  profile: UserProfile;
  dailyLogs: Record<string, DailyLog>;
  onUpdateCycleSettings: (patch: Partial<UserProfile>) => Promise<void>;
  onMarkPeriodStart: (iso: string) => Promise<void>;
  onJumpToCheckIn: () => void;
}

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

export function CycleCalendarView({
  selectedDate,
  onSelectDate,
  profile,
  dailyLogs,
  onUpdateCycleSettings,
  onMarkPeriodStart,
  onJumpToCheckIn,
}: CycleCalendarViewProps) {
  const initialDate = parseIsoDate(selectedDate);
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());
  const [cycleLenDraft, setCycleLenDraft] = useState(profile.cycleLength);
  const [periodLenDraft, setPeriodLenDraft] = useState(profile.periodLength);
  const [lmpDraft, setLmpDraft] = useState(profile.lastPeriodStart);
  const [savingSettings, setSavingSettings] = useState(false);

  const todayIso = toIsoDate(new Date());

  const calendarCells = useMemo(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1, 12, 0, 0);
    const startWeekday = (firstOfMonth.getDay() + 6) % 7; // Monday-first matching reference app!
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    const cells: Array<{ iso: string | null; dayNum: number | null }> = [];
    for (let i = 0; i < startWeekday; i++) {
      cells.push({ iso: null, dayNum: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = toIsoDate(new Date(viewYear, viewMonth, d, 12, 0, 0));
      cells.push({ iso, dayNum: d });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const monthHeading = new Date(viewYear, viewMonth, 1, 12, 0, 0).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const selectedPhase = getCyclePhaseForDate(
    selectedDate,
    profile.lastPeriodStart,
    profile.cycleLength,
    profile.periodLength,
  );
  const selectedLog = dailyLogs[selectedDate];

  function prevMonth() {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function nextMonth() {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await onUpdateCycleSettings({
        cycleLength: Math.min(45, Math.max(20, cycleLenDraft)),
        periodLength: Math.min(10, Math.max(2, periodLenDraft)),
        lastPeriodStart: lmpDraft,
      });
    } finally {
      setSavingSettings(false);
    }
  }

  const symptomSummary = useMemo(() => {
    const counts: Record<string, number> = {};
    Object.values(dailyLogs).forEach((log) => {
      log.symptoms.forEach((s) => {
        counts[s] = (counts[s] || 0) + 1;
      });
    });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([id, count]) => ({
        id,
        label: SYMPTOM_OPTIONS.find((o) => o.id === id)?.label ?? id,
        count,
      }));
  }, [dailyLogs]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <section className="lg:col-span-8 bg-[#1A1A1F] border border-[#26262E] rounded-2xl p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl font-medium text-white">{monthHeading}</h2>
            <p className="text-xs text-[#9E9EAB] mt-0.5">
              Menstrual predictions · Fertile window · Logged flow & symptoms
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={prevMonth}
              aria-label="Previous month"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#2A2A32] text-[#C8C8D4] hover:bg-[#24242C] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                const now = new Date();
                setViewYear(now.getFullYear());
                setViewMonth(now.getMonth());
                onSelectDate(todayIso);
              }}
              className="min-h-[44px] px-3.5 text-xs font-medium rounded-xl border border-[#2A2A32] text-white hover:bg-[#24242C] whitespace-nowrap cursor-pointer"
            >
              Today
            </button>
            <button
              type="button"
              onClick={nextMonth}
              aria-label="Next month"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#2A2A32] text-[#C8C8D4] hover:bg-[#24242C] cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#A3A3B0] pb-2 border-b border-[#26262E]">
          <span className="inline-flex items-center gap-2">
            <span className="w-3 h-1.5 rounded-full bg-[#EC2E7C]" aria-hidden="true" />
            Period
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="w-3 h-1.5 rounded-full bg-[#4ADE80]" aria-hidden="true" />
            Fertile Window
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="w-3 h-1.5 rounded-full bg-[#FB923C]" aria-hidden="true" />
            Ovulation
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="w-3 h-1.5 rounded-full bg-[#A78BFA]" aria-hidden="true" />
            Follicular / Luteal
          </span>
        </div>

        <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-medium text-[#8E8E9B]">
          {WEEKDAYS.map((wd) => (
            <div key={wd} className="py-1">
              {wd}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {calendarCells.map((cell, idx) => {
            if (!cell.iso || !cell.dayNum) {
              return <div key={`empty-${idx}`} className="min-h-[58px]" />;
            }

            const phase = getCyclePhaseForDate(
              cell.iso,
              profile.lastPeriodStart,
              profile.cycleLength,
              profile.periodLength,
            );
            const log = dailyLogs[cell.iso];
            const isSelected = cell.iso === selectedDate;
            const isToday = cell.iso === todayIso;
            const isFertile =
              phase.dayInCycle >= phase.fertileWindowStart &&
              phase.dayInCycle <= phase.fertileWindowEnd;
            const hasLoggedFlow = log && log.flow !== 'none';
            const hasSymptoms = log && log.symptoms.length > 0;

            let bgStyle = 'bg-[#141418] border-[#24242C] text-[#E4E4EB] hover:border-[#3E3E4A]';
            if (hasLoggedFlow || phase.id === 'menstrual') {
              bgStyle = 'bg-[#2C1622] border-[#662646] text-[#FBCFE8]';
            } else if (phase.id === 'ovulation') {
              bgStyle = 'bg-[#2E2118] border-[#664328] text-[#FED7AA]';
            } else if (isFertile) {
              bgStyle = 'bg-[#182B20] border-[#2C553D] text-[#BBF7D0]';
            }

            return (
              <button
                key={cell.iso}
                type="button"
                onClick={() => onSelectDate(cell.iso!)}
                className={`min-h-[60px] p-2 rounded-xl border flex flex-col justify-between items-start text-left transition-all cursor-pointer ${bgStyle} ${
                  isSelected ? 'ring-2 ring-[#EC2E7C] ring-offset-1 ring-offset-[#1A1A1F]' : ''
                }`}
              >
                <div className="w-full flex items-center justify-between">
                  <span
                    className={`text-xs font-mono tabular-nums font-medium ${
                      isToday ? 'underline decoration-2 underline-offset-2 text-white' : ''
                    }`}
                  >
                    {cell.dayNum}
                  </span>
                  <span className="text-[10px] font-mono tabular-nums opacity-60">
                    D{phase.dayInCycle}
                  </span>
                </div>
                <div className="w-full flex items-center justify-between mt-1">
                  <span className="text-[10px] truncate max-w-full opacity-85">
                    {hasLoggedFlow
                      ? log.flow
                      : phase.dayInCycle === phase.ovulationDay
                        ? 'Ovulation'
                        : phase.id === 'menstrual'
                          ? 'Period'
                          : isFertile
                            ? 'Fertile'
                            : ''}
                  </span>
                  {hasSymptoms && (
                    <span className="text-[10px] font-mono tabular-nums opacity-80">
                      +{log.symptoms.length}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <aside className="lg:col-span-4 space-y-6">
        <div className="bg-[#1A1A1F] border border-[#26262E] rounded-2xl p-6 space-y-4">
          <div className="space-y-1">
            <div className="text-xs text-[#9E9EAB]">
              {formatReadableDate(selectedDate)} · Cycle Day {selectedPhase.dayInCycle}
            </div>
            <h3 className="font-display text-xl font-medium text-white">
              {selectedPhase.name}
            </h3>
            <p className="text-xs text-[#B4B4C2]">
              Fertility chance:{' '}
              <span className="font-medium text-white">{selectedPhase.fertilityLabel}</span>
            </p>
          </div>

          <p className="text-sm text-[#B8B8C6] leading-relaxed">{selectedPhase.nutritionFocus}</p>

          {selectedLog ? (
            <div className="pt-3 border-t border-[#26262E] space-y-1.5 text-xs text-[#A3A3B0]">
              <div>
                Flow: <span className="font-medium text-white capitalize">{selectedLog.flow}</span>
                {' · '}
                Mood: <span className="font-medium text-white capitalize">{selectedLog.mood}</span>
              </div>
              <div>
                Energy:{' '}
                <span className="font-mono tabular-nums text-white">{selectedLog.energy}/5</span>
                {' · '}
                Water:{' '}
                <span className="font-mono tabular-nums text-white">{selectedLog.waterMl} ml</span>
              </div>
              {selectedLog.symptoms.length > 0 && (
                <div>
                  Symptoms:{' '}
                  <span className="text-white">
                    {selectedLog.symptoms
                      .map((id) => SYMPTOM_OPTIONS.find((s) => s.id === id)?.label ?? id)
                      .join(', ')}
                  </span>
                </div>
              )}
            </div>
          ) : (
            <p className="pt-3 border-t border-[#26262E] text-xs text-[#7D7D8A]">
              No check-in logged for this date yet.
            </p>
          )}

          <div className="flex flex-col gap-2 pt-2">
            <button
              type="button"
              onClick={onJumpToCheckIn}
              className="w-full min-h-[44px] px-4 py-2 text-sm font-semibold bg-[#EC2E7C] text-white rounded-full hover:bg-[#D6246E] transition-colors cursor-pointer"
            >
              Log Symptoms for This Date
            </button>
            <button
              type="button"
              onClick={() => void onMarkPeriodStart(selectedDate)}
              className="w-full min-h-[44px] px-4 py-2 text-sm font-medium border border-[#3B2632] text-[#F472B6] hover:bg-[#261620] rounded-full transition-colors cursor-pointer"
            >
              Set as Period Start Date
            </button>
          </div>
        </div>

        <form
          onSubmit={handleSaveSettings}
          className="bg-[#1A1A1F] border border-[#26262E] rounded-2xl p-6 space-y-4"
        >
          <h3 className="font-display text-lg font-medium text-white">Cycle Parameters</h3>
          <div className="space-y-3">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#A3A3B0]">Last Period Start</span>
              <input
                type="date"
                value={lmpDraft}
                onChange={(e) => setLmpDraft(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#2A2A32] bg-[#131317] text-sm font-mono tabular-nums text-white"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#A3A3B0]">Cycle Length (days)</span>
                <input
                  type="number"
                  min={20}
                  max={45}
                  value={cycleLenDraft}
                  onChange={(e) => setCycleLenDraft(Number(e.target.value))}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#2A2A32] bg-[#131317] text-sm font-mono tabular-nums text-white"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#A3A3B0]">Period Length (days)</span>
                <input
                  type="number"
                  min={2}
                  max={10}
                  value={periodLenDraft}
                  onChange={(e) => setPeriodLenDraft(Number(e.target.value))}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#2A2A32] bg-[#131317] text-sm font-mono tabular-nums text-white"
                />
              </label>
            </div>
          </div>
          <button
            type="submit"
            disabled={savingSettings}
            className="w-full min-h-[44px] px-4 py-2 text-sm font-semibold bg-[#2A2A34] text-white rounded-full hover:bg-[#363642] disabled:opacity-50 transition-colors cursor-pointer"
          >
            {savingSettings ? 'Updating...' : 'Update Cycle Predictions'}
          </button>
        </form>

        {symptomSummary.length > 0 && (
          <div className="bg-[#1A1A1F] border border-[#26262E] rounded-2xl p-6 space-y-3">
            <h3 className="font-display text-lg font-medium text-white">Logged Patterns</h3>
            <ul className="divide-y divide-[#26262E] text-sm">
              {symptomSummary.map((item) => (
                <li key={item.id} className="py-2 flex items-center justify-between">
                  <span className="text-[#D4D4DC]">{item.label}</span>
                  <span className="font-mono tabular-nums text-xs text-[#9E9EAB]">
                    {item.count} {item.count === 1 ? 'day' : 'days'}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </aside>
    </div>
  );
}
