import { useEffect, useState } from 'react';
import { Check, Droplets, Moon, Plus, Minus } from 'lucide-react';
import { formatReadableDate, MOOD_OPTIONS, SYMPTOM_OPTIONS } from '../lib/cycleMath';
import type { DailyLog, FlowLevel, MoodLevel } from '../types';

interface DailyCheckInProps {
  date: string;
  userId: string;
  existingLog?: DailyLog;
  waterGoalMl: number;
  isSaving: boolean;
  onSave: (log: DailyLog) => Promise<void>;
}

const FLOW_LEVELS: Array<{ id: FlowLevel; label: string }> = [
  { id: 'none', label: 'None' },
  { id: 'spotting', label: 'Spotting' },
  { id: 'light', label: 'Light' },
  { id: 'medium', label: 'Medium' },
  { id: 'heavy', label: 'Heavy' },
];

export function DailyCheckIn({
  date,
  userId,
  existingLog,
  waterGoalMl,
  isSaving,
  onSave,
}: DailyCheckInProps) {
  const [flow, setFlow] = useState<FlowLevel>(existingLog?.flow ?? 'none');
  const [symptoms, setSymptoms] = useState<string[]>(existingLog?.symptoms ?? []);
  const [mood, setMood] = useState<MoodLevel>(existingLog?.mood ?? 'calm');
  const [energy, setEnergy] = useState<number>(existingLog?.energy ?? 3);
  const [sleepHours, setSleepHours] = useState<number>(existingLog?.sleepHours ?? 7.5);
  const [waterMl, setWaterMl] = useState<number>(existingLog?.waterMl ?? 1250);
  const [notes, setNotes] = useState<string>(existingLog?.notes ?? '');
  const [justSaved, setJustSaved] = useState(false);

  useEffect(() => {
    setFlow(existingLog?.flow ?? 'none');
    setSymptoms(existingLog?.symptoms ?? []);
    setMood(existingLog?.mood ?? 'none');
    setEnergy(existingLog?.energy ?? 3);
    setSleepHours(existingLog?.sleepHours ?? 7.5);
    setWaterMl(existingLog?.waterMl ?? 1000);
    setNotes(existingLog?.notes ?? '');
    setJustSaved(false);
  }, [date, existingLog]);

  function toggleSymptom(id: string) {
    setSymptoms((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 12) return prev;
      return [...prev, id];
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await onSave({
      id: date,
      userId,
      date,
      flow,
      symptoms,
      mood,
      energy,
      sleepHours,
      waterMl,
      notes: notes.trim().slice(0, 600),
    });
    setJustSaved(true);
    window.setTimeout(() => setJustSaved(false), 2400);
  }

  const waterPct = Math.min(100, Math.round((waterMl / Math.max(500, waterGoalMl)) * 100));

  return (
    <form onSubmit={handleSubmit} className="fc-card rounded-[24px] p-5 sm:p-6 space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-[var(--fc-border)]">
        <div>
          <h2 className="font-display text-xl font-medium text-[var(--fc-text)]">Daily Check-In</h2>
          <p className="text-xs text-[var(--fc-text-secondary)] mt-0.5">
            {formatReadableDate(date)} · Log flow, symptoms, mood & hydration
          </p>
        </div>
        {justSaved && (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E9E6A] dark:text-[#2BB3A3]">
            <Check className="w-4 h-4" />
            Saved
          </span>
        )}
      </div>

      {/* Period Flow */}
      <div className="space-y-2.5">
        <label className="block text-sm font-semibold text-[var(--fc-text)]">Menstrual Flow</label>
        <div className="grid grid-cols-5 gap-1 p-1 bg-[var(--fc-surface-muted)] rounded-xl border border-[var(--fc-border)]">
          {FLOW_LEVELS.map((item) => {
            const active = flow === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setFlow(item.id)}
                className={`min-h-[44px] px-1 sm:px-2 py-2 text-[11px] sm:text-xs font-semibold rounded-lg transition-all whitespace-nowrap truncate cursor-pointer ${
                  active
                    ? 'bg-[#E63946] text-white shadow-xs'
                    : 'text-[var(--fc-text-secondary)] hover:text-[var(--fc-text)] hover:bg-[var(--fc-surface)]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Symptoms Multi-Select */}
      <div className="space-y-2.5">
        <div className="flex items-baseline justify-between">
          <label className="text-sm font-semibold text-[var(--fc-text)]">Physical Symptoms</label>
          <span className="text-xs font-medium text-[var(--fc-text-secondary)] tabular-nums">
            {symptoms.length} selected
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {SYMPTOM_OPTIONS.map((opt) => {
            const selected = symptoms.includes(opt.id);
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => toggleSymptom(opt.id)}
                aria-pressed={selected}
                className={`min-h-[44px] px-3 py-2 text-left text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                  selected
                    ? 'bg-[#8357E8]/12 border-[#8357E8] text-[#8357E8] dark:text-[#E5DCFF]'
                    : 'bg-[var(--fc-surface-muted)] border-[var(--fc-border)] text-[var(--fc-text-secondary)] hover:border-[#8357E8]/45 hover:text-[var(--fc-text)]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Mood & Energy */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-3 border-t border-[var(--fc-border)]">
        <div className="space-y-2.5">
          <label className="block text-sm font-semibold text-[var(--fc-text)]">Mood</label>
          <div className="grid grid-cols-2 gap-1.5">
            {MOOD_OPTIONS.map((opt) => {
              const active = mood === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setMood(active ? 'none' : (opt.id as MoodLevel))}
                  className={`min-h-[44px] px-3 py-2 text-xs font-semibold rounded-xl border transition-colors text-left cursor-pointer ${
                    active
                      ? 'bg-[#C44B8F]/12 border-[#C44B8F] text-[#C44B8F] dark:text-[#FBCFE8]'
                      : 'bg-[var(--fc-surface-muted)] border-[var(--fc-border)] text-[var(--fc-text-secondary)] hover:border-[#8357E8]/45 hover:text-[var(--fc-text)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-5">
          <div className="space-y-2">
            <div className="flex items-baseline justify-between">
              <label className="text-sm font-semibold text-[var(--fc-text)]">Energy Level</label>
              <span className="text-xs font-mono tabular-nums text-[var(--fc-text-secondary)]">
                {energy} / 5
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {[1, 2, 3, 4, 5].map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setEnergy(lvl)}
                  className={`min-h-[44px] rounded-xl text-sm font-mono tabular-nums font-semibold border transition-colors cursor-pointer ${
                    energy === lvl
                      ? 'bg-[#2BB3A3] border-[#2BB3A3] text-white'
                      : 'bg-[var(--fc-surface-muted)] border-[var(--fc-border)] text-[var(--fc-text-secondary)] hover:border-[#8357E8]/45'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--fc-text)]">
                <Moon className="w-4 h-4 text-[#8357E8]" />
                Sleep
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSleepHours((h) => Math.max(0, Math.round((h - 0.5) * 10) / 10))}
                  aria-label="Decrease sleep hours"
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-[var(--fc-border)] bg-[var(--fc-surface-muted)] text-[var(--fc-text)] hover:border-[#8357E8]/50 cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-16 text-center text-sm font-mono font-semibold tabular-nums text-[var(--fc-text)]">
                  {sleepHours.toFixed(1)} h
                </span>
                <button
                  type="button"
                  onClick={() => setSleepHours((h) => Math.min(24, Math.round((h + 0.5) * 10) / 10))}
                  aria-label="Increase sleep hours"
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-[var(--fc-border)] bg-[var(--fc-surface-muted)] text-[var(--fc-text)] hover:border-[#8357E8]/50 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--fc-text)]">
                  <Droplets className="w-4 h-4 text-[#2BB3A3]" />
                  Hydration
                </span>
                <span className="text-xs font-mono tabular-nums text-[var(--fc-text-secondary)]">
                  {waterMl} / {waterGoalMl} ml ({waterPct}%)
                </span>
              </div>
              <div className="h-2 bg-[var(--fc-surface-muted)] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#2BB3A3] transition-all duration-300"
                  style={{ width: `${waterPct}%` }}
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setWaterMl((w) => Math.max(0, w - 250))}
                  className="min-h-[40px] px-3 text-xs font-semibold rounded-lg border border-[var(--fc-border)] bg-[var(--fc-surface-muted)] text-[var(--fc-text-secondary)] hover:text-[var(--fc-text)] cursor-pointer"
                >
                  -250 ml
                </button>
                <button
                  type="button"
                  onClick={() => setWaterMl((w) => Math.min(6000, w + 250))}
                  className="min-h-[40px] px-3 text-xs font-semibold rounded-lg bg-[#2BB3A3]/14 border border-[#2BB3A3]/40 text-[#1E9E6A] dark:text-[#2BB3A3] hover:bg-[#2BB3A3]/22 cursor-pointer"
                >
                  +250 ml Glass
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Personal Reflection */}
      <div className="space-y-2 pt-3 border-t border-[var(--fc-border)]">
        <label htmlFor="daily-note" className="block text-sm font-semibold text-[var(--fc-text)]">
          Daily Note
        </label>
        <textarea
          id="daily-note"
          rows={2}
          maxLength={600}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="How did your body feel today? Notice cravings, digestion, or workout recovery..."
          className="w-full rounded-xl border border-[var(--fc-border)] bg-[var(--fc-surface-muted)] px-3.5 py-2.5 text-sm text-[var(--fc-text)] placeholder:text-[var(--fc-text-secondary)]/70 focus:outline-none focus:border-[#8357E8]"
        />
      </div>

      <div className="flex items-center justify-end">
        <button
          type="submit"
          disabled={isSaving}
          className="fc-btn-primary min-h-[44px] px-6 py-2.5 text-sm font-semibold disabled:opacity-50 whitespace-nowrap cursor-pointer"
        >
          {isSaving ? 'Saving Check-In...' : 'Save Daily Check-In'}
        </button>
      </div>
    </form>
  );
}
