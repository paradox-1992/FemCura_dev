import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Droplet, Pencil, Sparkles, X } from 'lucide-react';
import { useBackHandler } from '../lib/backHandler';
import {
  getCyclePhaseForDate,
  getLatePeriodInfo,
  parseIsoDate,
  SYMPTOM_OPTIONS,
  toIsoDate,
} from '../lib/cycleMath';
import { useSmoothClose } from '../lib/useSmoothClose';
import type { DailyLog, UserProfile } from '../types';

interface PeriodCalendarSheetProps {
  initialDate: string;
  todayIso: string;
  startInEditMode?: boolean;
  profile: UserProfile;
  dailyLogs: Record<string, DailyLog>;
  onSelectDate: (iso: string) => void;
  onMarkPeriodStart: (iso: string) => Promise<void>;
  onTogglePeriodDay: (iso: string, isCurrentlyPeriod: boolean) => Promise<void>;
  onOpenSymptomLog: (iso: string) => void;
  onClose: () => void;
}

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

function buildMonthGrid(year: number, monthIndex: number) {
  const firstDay = new Date(year, monthIndex, 1, 12, 0, 0);
  const startDow = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const label = firstDay.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const cells: Array<{ iso: string; day: number } | null> = [];
  for (let i = 0; i < startDow; i++) cells.push(null);
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push({
      iso: toIsoDate(new Date(year, monthIndex, day, 12, 0, 0)),
      day,
    });
  }
  return { key: `${year}-${monthIndex}`, label, cells };
}

export function PeriodCalendarSheet({
  initialDate,
  todayIso,
  startInEditMode = false,
  profile,
  dailyLogs,
  onSelectDate,
  onMarkPeriodStart,
  onTogglePeriodDay,
  onOpenSymptomLog,
  onClose,
}: PeriodCalendarSheetProps) {
  const [focusedDate, setFocusedDate] = useState(initialDate);
  const [editMode, setEditMode] = useState(startInEditMode);
  const [futureNotice, setFutureNotice] = useState<string | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const { isClosing, triggerClose } = useSmoothClose(onClose, 195);

  useBackHandler(true, triggerClose);

  const months = useMemo(() => {
    const base = parseIsoDate(todayIso);
    return [-4, -3, -2, -1, 0, 1, 2].map((offset) => {
      const dt = new Date(base.getFullYear(), base.getMonth() + offset, 1, 12, 0, 0);
      return buildMonthGrid(dt.getFullYear(), dt.getMonth());
    });
  }, [todayIso]);

  function scrollToIso(iso: string, behavior: ScrollBehavior = 'smooth') {
    const target = scrollContainerRef.current?.querySelector<HTMLElement>(
      `[data-iso="${iso}"]`,
    );
    target?.scrollIntoView({ behavior, block: 'center' });
  }

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      scrollToIso(initialDate, 'auto');
    });
    return () => window.cancelAnimationFrame(frame);
  }, [initialDate]);

  const focusedPhase = useMemo(
    () =>
      getCyclePhaseForDate(
        focusedDate,
        profile.lastPeriodStart,
        profile.cycleLength,
        profile.periodLength,
      ),
    [focusedDate, profile.lastPeriodStart, profile.cycleLength, profile.periodLength],
  );

  const lateInfo = useMemo(
    () =>
      getLatePeriodInfo(
        profile.lastPeriodStart,
        profile.cycleLength,
        todayIso,
        dailyLogs,
      ),
    [profile.lastPeriodStart, profile.cycleLength, todayIso, dailyLogs],
  );

  const focusedLog = dailyLogs[focusedDate];
  const isFocusedFuture = focusedDate > todayIso;
  const focusedDateTitle = useMemo(() => {
    const dt = parseIsoDate(focusedDate);
    return `${dt.getDate()} ${dt.toLocaleDateString('en-US', { month: 'long' })} - Cycle Day ${focusedPhase.dayInCycle}`;
  }, [focusedDate, focusedPhase.dayInCycle]);

  const symptomLabels = useMemo(() => {
    if (!focusedLog) return [];
    const list: string[] = [];
    if (focusedLog.flow !== 'none') list.push(`Flow: ${focusedLog.flow}`);
    if (focusedLog.mood !== 'none') list.push(`Mood: ${focusedLog.mood}`);
    for (const sId of focusedLog.symptoms) {
      list.push(SYMPTOM_OPTIONS.find((o) => o.id === sId)?.label ?? sId);
    }
    return list;
  }, [focusedLog]);

  async function handleCellClick(iso: string, isPeriodDay: boolean) {
    setFocusedDate(iso);
    onSelectDate(iso);
    if (editMode) {
      if (iso > todayIso) {
        setFutureNotice('Future dates cannot be marked as logged period days.');
        return;
      }
      setFutureNotice(null);
      await onTogglePeriodDay(iso, isPeriodDay);
    } else {
      setFutureNotice(null);
    }
  }

  return (
    <div
      className={`fixed inset-0 z-50 bg-[var(--fc-bg)] flex flex-col ${
        isClosing ? 'fc-page-exit-down' : 'fc-page-rise'
      }`}
    >
      {/* Top Bar */}
      <header className="fc-header-bar px-4 border-b border-[var(--fc-border)] flex items-center justify-between shrink-0 bg-[var(--fc-surface)]">
        <button
          type="button"
          onClick={triggerClose}
          aria-label="Close calendar"
          className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center text-[var(--fc-text)] rounded-xl cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
        <h1 className="font-display text-lg font-medium text-[var(--fc-text)]">Calendar</h1>
        <button
          type="button"
          onClick={() => {
            setFocusedDate(todayIso);
            setFutureNotice(null);
            onSelectDate(todayIso);
            scrollToIso(todayIso, 'smooth');
          }}
          className="min-h-[36px] px-3.5 rounded-full bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] hover:border-[#8357E8] text-xs font-semibold text-[var(--fc-text)] cursor-pointer"
        >
          Today
        </button>
      </header>

      {/* Legend + Weekday Strip */}
      <div className="bg-[var(--fc-surface)] border-b border-[var(--fc-border)] px-4 py-2.5 shrink-0">
        <div className="max-w-lg mx-auto space-y-2.5">
          <div className="flex items-center justify-center gap-6 text-xs font-medium text-[var(--fc-text-secondary)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#E63946]" />
              Period
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#2BB3A3]" />
              Ovulation
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#8357E8]" />
              Late
            </span>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-[var(--fc-text-secondary)]">
            {WEEKDAYS.map((w) => (
              <div key={w}>{w}</div>
            ))}
          </div>
        </div>
      </div>

      {/* Vertically Scrollable Multi-Month Grid */}
      <div ref={scrollContainerRef} className="flex-1 overflow-y-auto px-4 py-4 pb-20">
        <div className="max-w-lg mx-auto space-y-7">
          {editMode && (
            <div className="rounded-xl bg-[#E63946]/10 border border-[#E63946]/35 px-3.5 py-2.5 text-xs text-[var(--fc-text)] space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span>
                  {isFocusedFuture
                    ? 'Select today or an earlier date to set period start.'
                    : 'Tap any date up to today to mark or remove a period day.'}
                </span>
                <button
                  type="button"
                  disabled={isFocusedFuture}
                  onClick={() => {
                    if (isFocusedFuture) return;
                    setFutureNotice(null);
                    void onMarkPeriodStart(focusedDate);
                  }}
                  className={`underline font-bold whitespace-nowrap ${
                    isFocusedFuture
                      ? 'text-[var(--fc-text-secondary)] opacity-50 cursor-not-allowed no-underline'
                      : 'text-[#E63946] cursor-pointer'
                  }`}
                >
                  Set Start Here
                </button>
              </div>
              {futureNotice && (
                <p className="text-[11px] font-medium text-[#E63946]">{futureNotice}</p>
              )}
            </div>
          )}

          {months.map((month) => (
            <section key={month.key} className="space-y-2.5">
              <h2 className="text-sm font-bold text-[var(--fc-text)] px-1">{month.label}</h2>
              <div className="grid grid-cols-7 gap-y-2 gap-x-1">
                {month.cells.map((cell, idx) => {
                  if (!cell) return <div key={`blank-${month.key}-${idx}`} className="h-11" />;

                  const info = getCyclePhaseForDate(
                    cell.iso,
                    profile.lastPeriodStart,
                    profile.cycleLength,
                    profile.periodLength,
                  );
                  const log = dailyLogs[cell.iso];
                  const hasLoggedFlow = Boolean(log && log.flow !== 'none');
                  const explicitlyCleared = Boolean(log && log.flow === 'none');
                  const isFuture = cell.iso > todayIso;
                  const isLateDay =
                    lateInfo.isLate &&
                    cell.iso >= lateInfo.expectedStartIso &&
                    cell.iso <= todayIso &&
                    !hasLoggedFlow;
                  const isPeriodDay =
                    hasLoggedFlow ||
                    (!isFuture && !isLateDay && info.id === 'menstrual' && !explicitlyCleared);
                  const isPredictedPeriod =
                    isFuture && info.id === 'menstrual' && !hasLoggedFlow && !explicitlyCleared;
                  const isPeakOvulation = !isLateDay && info.dayInCycle === info.ovulationDay;
                  const isFertileDay =
                    !isLateDay &&
                    info.dayInCycle >= info.fertileWindowStart &&
                    info.dayInCycle <= info.fertileWindowEnd;
                  const isSelected = cell.iso === focusedDate;
                  const isToday = cell.iso === todayIso;

                  return (
                    <button
                      key={cell.iso}
                      data-iso={cell.iso}
                      type="button"
                      onClick={() => void handleCellClick(cell.iso, isPeriodDay)}
                      className={`h-12 flex flex-col items-center justify-center relative cursor-pointer ${
                        editMode && isFuture ? 'opacity-55' : ''
                      }`}
                    >
                      <span
                        className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-mono tabular-nums font-semibold transition-all ${
                          isPeriodDay
                            ? 'bg-[#E63946] text-white'
                            : isLateDay
                              ? 'bg-[#8357E8] text-white'
                              : isPeakOvulation
                                ? 'bg-[#1E9E6A] text-white'
                                : isFertileDay
                                  ? 'bg-[#2BB3A3]/18 border border-[#2BB3A3]/55 text-[#147A6E] dark:text-[#7CE8DB]'
                                  : isPredictedPeriod
                                    ? 'border border-dashed border-[#E63946]/70 text-[#E63946]'
                                    : 'text-[var(--fc-text)] hover:bg-[var(--fc-surface-muted)]'
                        } ${isSelected ? 'ring-2 ring-[#8357E8] ring-offset-2 ring-offset-[var(--fc-bg)]' : ''} ${
                          isToday && !isSelected ? 'ring-1 ring-[#8357E8]' : ''
                        }`}
                      >
                        {cell.day}
                      </span>

                      <span className="h-2.5 flex items-center justify-center mt-0.5">
                        {isPeriodDay && <Droplet className="w-2.5 h-2.5 text-[#E63946] fill-[#E63946]" />}
                        {!isPeriodDay && isLateDay && (
                          <span className="w-1.5 h-1.5 rounded-full bg-[#8357E8]" />
                        )}
                        {!isPeriodDay && !isLateDay && isPeakOvulation && (
                          <Sparkles className="w-2.5 h-2.5 text-[#1E9E6A]" />
                        )}
                        {!isPeriodDay && !isLateDay && !isPeakOvulation && isPredictedPeriod && (
                          <span className="w-1 h-1 rounded-full bg-[#E63946]" />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </div>

      {/* Floating Edit Period Dates Pill + Sticky Bottom Selected Day Detail Sheet */}
      <div className="shrink-0 bg-[var(--fc-surface)] border-t border-[var(--fc-border)] px-4 pt-3 pb-[calc(20px+var(--fc-safe-bottom))] relative shadow-lg">
        <div className="absolute -top-6 left-1/2 -translate-x-1/2">
          <button
            type="button"
            onClick={() => setEditMode((v) => !v)}
            className={`min-h-[44px] px-5 rounded-full text-xs sm:text-sm font-semibold shadow-lg inline-flex items-center gap-2 whitespace-nowrap cursor-pointer transition-all ${
              editMode ? 'bg-[#2BB3A3] text-white' : 'fc-btn-primary'
            }`}
          >
            {editMode ? <Check className="w-4 h-4" /> : <Pencil className="w-3.5 h-3.5" />}
            {editMode ? 'Done Editing' : 'Edit Period Dates'}
          </button>
        </div>

        <div className="max-w-lg mx-auto pt-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm sm:text-base font-bold text-[var(--fc-text)]">
              {focusedDateTitle}
            </h3>
            <button
              type="button"
              onClick={() => {
                onSelectDate(focusedDate);
                onOpenSymptomLog(focusedDate);
              }}
              className="text-xs font-semibold text-[#8357E8] dark:text-[#C4B5FD] hover:underline whitespace-nowrap cursor-pointer"
            >
              + Log Symptoms
            </button>
          </div>

          <div className="rounded-2xl p-3.5 sm:p-4 fc-gradient-soft border border-[#8357E8]/25 space-y-1">
            <div className="text-[11px] font-semibold text-[#8357E8] dark:text-[#C4B5FD]">
              Chance of getting Pregnant
            </div>
            <div className="text-xs sm:text-sm font-semibold text-[var(--fc-text)] leading-snug">
              {focusedPhase.pregnancyChanceText}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 text-xs text-[var(--fc-text-secondary)]">
            <span className="truncate">
              {symptomLabels.length > 0
                ? `Logged: ${symptomLabels.join(' · ')}`
                : 'No symptoms or activities logged for this day yet.'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
