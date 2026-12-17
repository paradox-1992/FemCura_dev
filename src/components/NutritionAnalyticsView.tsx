import { useMemo, useState } from 'react';
import { ArrowLeft, CalendarDays, Flame, Plus, Trash2, Utensils } from 'lucide-react';
import { addDays, parseIsoDate } from '../lib/cycleMath';
import type { MacroTargets, MealEntry, UserProfile } from '../types';

interface NutritionAnalyticsViewProps {
  initialMode: 'macros' | 'logged';
  selectedDate: string;
  todayIso: string;
  profile: UserProfile;
  targets: MacroTargets;
  meals: MealEntry[];
  onSelectDate: (iso: string) => void;
  onDeleteMeal: (id: string) => Promise<void>;
  onOpenLogSheet: () => void;
  onClose: () => void;
}

type WeeklyMacroFilter = 'all' | 'carbs' | 'fat' | 'protein';

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function NutritionAnalyticsView({
  initialMode,
  selectedDate,
  todayIso,
  profile,
  targets,
  meals,
  onSelectDate,
  onDeleteMeal,
  onOpenLogSheet,
  onClose,
}: NutritionAnalyticsViewProps) {
  const [periodTab, setPeriodTab] = useState<'daily' | 'weekly'>('daily');
  const [weekOffset, setWeekOffset] = useState<number>(0);
  const [macroFilter, setMacroFilter] = useState<WeeklyMacroFilter>('all');

  const dayStrip = useMemo(() => {
    const arr: Array<{ iso: string; dayNum: number; shortDay: string }> = [];
    for (let offset = -5; offset <= 1; offset++) {
      const iso = addDays(selectedDate, offset);
      const dt = parseIsoDate(iso);
      arr.push({
        iso,
        dayNum: dt.getDate(),
        shortDay: dt.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 3),
      });
    }
    return arr;
  }, [selectedDate]);

  const dayMeals = useMemo(
    () => meals.filter((m) => m.date === selectedDate),
    [meals, selectedDate],
  );

  const dayTotals = useMemo(() => {
    return dayMeals.reduce(
      (acc, m) => ({
        calories: acc.calories + m.calories,
        carbsG: Math.round((acc.carbsG + m.carbsG) * 10) / 10,
        fatG: Math.round((acc.fatG + m.fatG) * 10) / 10,
        proteinG: Math.round((acc.proteinG + m.proteinG) * 10) / 10,
        ironMg: Math.round((acc.ironMg + m.ironMg) * 10) / 10,
        folateMcg: acc.folateMcg + m.folateMcg,
        magnesiumMg: acc.magnesiumMg + m.magnesiumMg,
      }),
      {
        calories: 0,
        carbsG: 0,
        fatG: 0,
        proteinG: 0,
        ironMg: 0,
        folateMcg: 0,
        magnesiumMg: 0,
      },
    );
  }, [dayMeals]);

  const weekRanges = useMemo(() => {
    const base = parseIsoDate(todayIso);
    const sundayOffset = -base.getDay();
    const thisSunday = addDays(todayIso, sundayOffset);
    return [-3, -2, -1, 0].map((offset) => {
      const startIso = addDays(thisSunday, offset * 7);
      const endIso = addDays(startIso, 6);
      const sDt = parseIsoDate(startIso);
      const eDt = parseIsoDate(endIso);
      const sMonth = sDt.toLocaleDateString('en-US', { month: 'short' });
      const eMonth = eDt.toLocaleDateString('en-US', { month: 'short' });
      const label =
        sMonth === eMonth
          ? `${sMonth} ${String(sDt.getDate()).padStart(2, '0')}-${String(eDt.getDate()).padStart(2, '0')}`
          : `${sMonth}-${eMonth} ${String(sDt.getDate()).padStart(2, '0')}-${String(eDt.getDate()).padStart(2, '0')}`;
      return { offset, startIso, endIso, label };
    });
  }, [todayIso]);

  const activeWeek = weekRanges.find((w) => w.offset === weekOffset) ?? weekRanges[weekRanges.length - 1];

  const weeklyDaysData = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const iso = addDays(activeWeek.startIso, i);
      const dMeals = meals.filter((m) => m.date === iso);
      const totals = dMeals.reduce(
        (acc, m) => ({
          calories: acc.calories + m.calories,
          carbsG: acc.carbsG + m.carbsG,
          fatG: acc.fatG + m.fatG,
          proteinG: acc.proteinG + m.proteinG,
        }),
        { calories: 0, carbsG: 0, fatG: 0, proteinG: 0 },
      );
      return {
        iso,
        label: WEEKDAY_LABELS[i],
        ...totals,
      };
    });
  }, [activeWeek.startIso, meals]);

  const weeklyTotals = useMemo(() => {
    return weeklyDaysData.reduce(
      (acc, d) => ({
        calories: acc.calories + d.calories,
        carbsG: Math.round(acc.carbsG + d.carbsG),
        fatG: Math.round(acc.fatG + d.fatG),
        proteinG: Math.round(acc.proteinG + d.proteinG),
      }),
      { calories: 0, carbsG: 0, fatG: 0, proteinG: 0 },
    );
  }, [weeklyDaysData]);

  // MODE A: Logged Food Calendar History Screen
  if (initialMode === 'logged') {
    const readable = parseIsoDate(selectedDate).toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    });

    return (
      <div className="fixed inset-0 z-50 bg-[var(--fc-bg)] flex flex-col">
        <header className="fc-header-bar px-4 border-b border-[var(--fc-border)] flex items-center justify-between gap-2 shrink-0 bg-[var(--fc-surface)]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              aria-label="Back to nutrition"
              className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center text-[var(--fc-text)] rounded-xl cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="font-display text-lg font-medium text-[var(--fc-text)]">Logged Food</h1>
          </div>
          <span className="text-xs font-mono font-semibold tabular-nums text-[var(--fc-text-secondary)]">
            {dayTotals.calories} / {targets.calories} cal
          </span>
        </header>

        <div className="flex-1 overflow-y-auto px-4 py-4 max-w-lg w-full mx-auto space-y-5 pb-28">
          <div className="grid grid-cols-7 gap-1.5">
            {dayStrip.map((d) => {
              const active = d.iso === selectedDate;
              const hasMeals = meals.some((m) => m.date === d.iso);
              return (
                <button
                  key={d.iso}
                  type="button"
                  onClick={() => onSelectDate(d.iso)}
                  className={`py-2.5 rounded-2xl flex flex-col items-center gap-1 transition-all cursor-pointer ${
                    active
                      ? 'fc-gradient text-white shadow-sm'
                      : 'bg-[var(--fc-surface)] border border-[var(--fc-border)] text-[var(--fc-text-secondary)]'
                  }`}
                >
                  <span className="text-[10px] font-semibold opacity-80">{d.shortDay}</span>
                  <span
                    className={`text-xs font-mono font-semibold tabular-nums ${
                      active ? 'text-white' : 'text-[var(--fc-text)]'
                    }`}
                  >
                    {d.dayNum}
                  </span>
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      hasMeals ? (active ? 'bg-white' : 'bg-[#2BB3A3]') : 'bg-transparent'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between px-0.5">
            <span className="text-sm font-bold text-[var(--fc-text)]">{readable}</span>
            <span className="text-xs text-[var(--fc-text-secondary)]">
              {dayMeals.length} {dayMeals.length === 1 ? 'meal' : 'meals'}
            </span>
          </div>

          {dayMeals.length === 0 ? (
            <div className="fc-card rounded-[24px] p-8 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#2BB3A3]/15 text-[#1E9E6A] dark:text-[#2BB3A3] flex items-center justify-center mx-auto">
                <Utensils className="w-6 h-6" />
              </div>
              <div className="text-base font-bold text-[var(--fc-text)]">
                No meals logged on this day
              </div>
              <p className="text-xs text-[var(--fc-text-secondary)] max-w-xs mx-auto leading-relaxed">
                Log a meal manually, scan a photo, or check off meals from your personalized daily plan.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {dayMeals.map((m) => (
                <div
                  key={m.id}
                  className="fc-card rounded-2xl p-4 flex items-start justify-between gap-3"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center gap-2 text-[11px] font-semibold">
                      <span className="capitalize text-[#8357E8] dark:text-[#C4B5FD]">
                        {m.mealType}
                      </span>
                      <span className="text-[var(--fc-text-secondary)]">•</span>
                      <span className="font-mono text-[var(--fc-text)] tabular-nums">
                        {m.calories} Cal
                      </span>
                    </div>
                    <div className="text-sm font-bold text-[var(--fc-text)] leading-snug">
                      {m.name}
                    </div>
                    <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-mono tabular-nums text-[var(--fc-text-secondary)]">
                      <span className="text-[#1E9E6A] dark:text-[#2BB3A3]">C {m.carbsG}g</span>
                      <span className="text-[#8357E8] dark:text-[#C4B5FD]">F {m.fatG}g</span>
                      <span className="text-[#D96B38] dark:text-[#FF9E6D]">P {m.proteinG}g</span>
                      <span>Fe {m.ironMg}mg</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void onDeleteMeal(m.id)}
                    aria-label={`Delete ${m.name}`}
                    className="w-9 h-9 rounded-xl bg-[var(--fc-surface-muted)] text-[var(--fc-text-secondary)] hover:text-[#E63946] flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-4 pb-6 bg-[var(--fc-surface)] border-t border-[var(--fc-border)] max-w-lg w-full mx-auto">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenLogSheet();
            }}
            className="fc-btn-primary w-full min-h-[50px] text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Log Food
          </button>
        </div>
      </div>
    );
  }

  // MODE B: Daily / Weekly Nutrition Analytics
  const macroBars = [
    {
      label: 'Carbohydrates',
      short: 'Carbs',
      eaten: dayTotals.carbsG,
      goal: targets.carbsG,
      color: '#2BB3A3',
    },
    {
      label: 'Fats',
      short: 'Fats',
      eaten: dayTotals.fatG,
      goal: targets.fatG,
      color: '#8357E8',
    },
    {
      label: 'Proteins',
      short: 'Protein',
      eaten: dayTotals.proteinG,
      goal: targets.proteinG,
      color: '#FF9E6D',
    },
  ];

  const chartMaxVal = useMemo(() => {
    const vals = weeklyDaysData.map((d) => {
      if (macroFilter === 'carbs') return d.carbsG;
      if (macroFilter === 'fat') return d.fatG;
      if (macroFilter === 'protein') return d.proteinG;
      return d.calories;
    });
    const goalBaseline =
      macroFilter === 'carbs'
        ? targets.carbsG
        : macroFilter === 'fat'
          ? targets.fatG
          : macroFilter === 'protein'
            ? targets.proteinG
            : targets.calories;
    return Math.max(goalBaseline, ...vals, 100);
  }, [weeklyDaysData, macroFilter, targets]);

  return (
    <div className="fixed inset-0 z-50 bg-[var(--fc-bg)] flex flex-col">
      <header className="fc-header-bar px-4 border-b border-[var(--fc-border)] flex items-center justify-between gap-2 shrink-0 bg-[var(--fc-surface)]">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            aria-label="Back to nutrition"
            className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center text-[var(--fc-text)] rounded-xl cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="font-display text-lg font-medium text-[var(--fc-text)]">
            Nutrition Analytics
          </h1>
        </div>
        <CalendarDays className="w-4 h-4 text-[var(--fc-text-secondary)]" />
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-5 max-w-lg w-full mx-auto space-y-5 pb-12">
        {/* Daily | Weekly Segmented Switch */}
        <div className="grid grid-cols-2 p-1 rounded-full bg-[var(--fc-surface)] border border-[var(--fc-border)]">
          <button
            type="button"
            onClick={() => setPeriodTab('daily')}
            className={`min-h-[40px] rounded-full text-sm font-semibold transition-all cursor-pointer ${
              periodTab === 'daily'
                ? 'fc-gradient text-white shadow-sm'
                : 'text-[var(--fc-text-secondary)] hover:text-[var(--fc-text)]'
            }`}
          >
            Daily
          </button>
          <button
            type="button"
            onClick={() => setPeriodTab('weekly')}
            className={`min-h-[40px] rounded-full text-sm font-semibold transition-all cursor-pointer ${
              periodTab === 'weekly'
                ? 'fc-gradient text-white shadow-sm'
                : 'text-[var(--fc-text-secondary)] hover:text-[var(--fc-text)]'
            }`}
          >
            Weekly
          </button>
        </div>

        {periodTab === 'daily' ? (
          <div className="space-y-5">
            <div className="grid grid-cols-7 gap-1.5">
              {dayStrip.map((d) => {
                const active = d.iso === selectedDate;
                return (
                  <button
                    key={d.iso}
                    type="button"
                    onClick={() => onSelectDate(d.iso)}
                    className={`py-2.5 rounded-2xl flex flex-col items-center gap-0.5 transition-all cursor-pointer ${
                      active
                        ? 'fc-gradient text-white shadow-sm'
                        : 'bg-[var(--fc-surface)] border border-[var(--fc-border)] text-[var(--fc-text-secondary)]'
                    }`}
                  >
                    <span className="text-[10px] opacity-80">{d.shortDay}</span>
                    <span
                      className={`text-xs font-mono font-semibold tabular-nums ${
                        active ? 'text-white' : 'text-[var(--fc-text)]'
                      }`}
                    >
                      {d.dayNum}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="fc-card rounded-2xl p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl bg-[#8357E8]/12 text-[#8357E8] dark:text-[#C4B5FD] flex items-center justify-center">
                  <Flame className="w-5 h-5" />
                </span>
                <div>
                  <div className="text-xs text-[var(--fc-text-secondary)]">Daily Calories</div>
                  <div className="text-lg font-mono font-bold text-[var(--fc-text)] tabular-nums">
                    {dayTotals.calories}{' '}
                    <span className="text-xs font-normal text-[var(--fc-text-secondary)]">
                      / {targets.calories} cal
                    </span>
                  </div>
                </div>
              </div>
              <span
                className={`text-xs font-bold font-mono tabular-nums ${
                  dayTotals.calories > targets.calories
                    ? 'text-[#E63946]'
                    : 'text-[#1E9E6A] dark:text-[#2BB3A3]'
                }`}
              >
                {Math.round((dayTotals.calories / Math.max(1, targets.calories)) * 100)}%
              </span>
            </div>

            <div className="fc-card rounded-2xl p-4 space-y-4">
              <h2 className="text-sm font-bold text-[var(--fc-text)]">Macronutrients</h2>
              {macroBars.map((bar) => {
                const pct = Math.min(100, Math.round((bar.eaten / Math.max(1, bar.goal)) * 100));
                return (
                  <div key={bar.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[var(--fc-text)]">{bar.label}</span>
                      <span className="font-mono tabular-nums text-[var(--fc-text-secondary)]">
                        <strong className="text-[var(--fc-text)]">{bar.eaten}g</strong> / {bar.goal}g
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-[var(--fc-surface-muted)] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${pct}%`, backgroundColor: bar.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="fc-card rounded-2xl overflow-hidden">
              <div className="grid grid-cols-3 px-4 py-3 bg-[var(--fc-surface-muted)] text-[11px] font-bold uppercase tracking-wider text-[var(--fc-text-secondary)]">
                <span>Nutrient</span>
                <span className="text-right">Total Intake</span>
                <span className="text-right">Goal</span>
              </div>
              <div className="divide-y divide-[var(--fc-border)] text-xs">
                {[
                  { name: 'Calories', val: `${dayTotals.calories} cal`, goal: `${targets.calories} cal` },
                  { name: 'Carbohydrates', val: `${dayTotals.carbsG} g`, goal: `${targets.carbsG} g` },
                  { name: 'Fats', val: `${dayTotals.fatG} g`, goal: `${targets.fatG} g` },
                  { name: 'Proteins', val: `${dayTotals.proteinG} g`, goal: `${targets.proteinG} g` },
                  { name: 'Iron', val: `${dayTotals.ironMg} mg`, goal: `${profile.ironGoalMg} mg` },
                  { name: 'Folate', val: `${dayTotals.folateMcg} mcg`, goal: `${profile.folateGoalMcg} mcg` },
                  { name: 'Magnesium', val: `${dayTotals.magnesiumMg} mg`, goal: `${profile.magnesiumGoalMg} mg` },
                ].map((row) => (
                  <div key={row.name} className="grid grid-cols-3 px-4 py-3 items-center">
                    <span className="font-semibold text-[var(--fc-text)]">{row.name}</span>
                    <span className="text-right font-mono tabular-nums text-[var(--fc-text)]">
                      {row.val}
                    </span>
                    <span className="text-right font-mono tabular-nums text-[var(--fc-text-secondary)]">
                      {row.goal}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
              {weekRanges.map((wk) => {
                const active = wk.offset === weekOffset;
                return (
                  <button
                    key={wk.label}
                    type="button"
                    onClick={() => setWeekOffset(wk.offset)}
                    className={`min-h-[36px] px-3.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'fc-gradient text-white shadow-xs'
                        : 'bg-[var(--fc-surface)] border border-[var(--fc-border)] text-[var(--fc-text-secondary)]'
                    }`}
                  >
                    {wk.label}
                  </button>
                );
              })}
            </div>

            <div className="flex gap-2 overflow-x-auto no-scrollbar">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'carbs', label: 'Carbohydrates' },
                  { id: 'fat', label: 'Fats' },
                  { id: 'protein', label: 'Proteins' },
                ] as const
              ).map((tab) => {
                const active = macroFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setMacroFilter(tab.id)}
                    className={`min-h-[34px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#8357E8]/14 border border-[#8357E8] text-[#8357E8] dark:text-[#E5DCFF]'
                        : 'bg-[var(--fc-surface)] border border-[var(--fc-border)] text-[var(--fc-text-secondary)]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="fc-card rounded-2xl p-4 space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[var(--fc-text)]">
                  {macroFilter === 'all'
                    ? 'Weekly Calories (Sun – Sat)'
                    : macroFilter === 'carbs'
                      ? 'Weekly Carbohydrates (g)'
                      : macroFilter === 'fat'
                        ? 'Weekly Fats (g)'
                        : 'Weekly Proteins (g)'}
                </span>
                <span className="font-mono text-[var(--fc-text-secondary)]">
                  {activeWeek.label}
                </span>
              </div>

              <div className="grid grid-cols-7 gap-2 items-end h-44 pt-4">
                {weeklyDaysData.map((d) => {
                  const val =
                    macroFilter === 'carbs'
                      ? d.carbsG
                      : macroFilter === 'fat'
                        ? d.fatG
                        : macroFilter === 'protein'
                          ? d.proteinG
                          : d.calories;
                  const pct = Math.min(100, Math.round((val / chartMaxVal) * 100));
                  const barColor =
                    macroFilter === 'carbs'
                      ? '#2BB3A3'
                      : macroFilter === 'fat'
                        ? '#8357E8'
                        : macroFilter === 'protein'
                          ? '#FF9E6D'
                          : '#C44B8F';
                  return (
                    <div key={d.iso} className="flex flex-col items-center gap-2 h-full justify-end">
                      <span className="text-[9px] font-mono tabular-nums text-[var(--fc-text-secondary)]">
                        {val > 0 ? Math.round(val) : ''}
                      </span>
                      <div className="w-full max-w-[26px] flex-1 bg-[var(--fc-surface-muted)] rounded-t-lg overflow-hidden flex items-end">
                        <div
                          className="w-full rounded-t-lg transition-all duration-300"
                          style={{
                            height: `${Math.max(val > 0 ? 8 : 0, pct)}%`,
                            backgroundColor: barColor,
                          }}
                        />
                      </div>
                      <span
                        className={`text-[10px] font-semibold ${
                          d.iso === todayIso
                            ? 'text-[#8357E8] dark:text-[#C4B5FD]'
                            : 'text-[var(--fc-text-secondary)]'
                        }`}
                      >
                        {d.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="fc-card rounded-2xl overflow-hidden">
              <div className="grid grid-cols-3 px-4 py-3 bg-[var(--fc-surface-muted)] text-[11px] font-bold uppercase tracking-wider text-[var(--fc-text-secondary)]">
                <span>Weekly Total</span>
                <span className="text-right">Logged</span>
                <span className="text-right">7-Day Goal</span>
              </div>
              <div className="divide-y divide-[var(--fc-border)] text-xs">
                {[
                  {
                    name: 'Calories',
                    val: `${weeklyTotals.calories} cal`,
                    goal: `${targets.calories * 7} cal`,
                  },
                  {
                    name: 'Carbohydrates',
                    val: `${weeklyTotals.carbsG} g`,
                    goal: `${targets.carbsG * 7} g`,
                  },
                  { name: 'Fats', val: `${weeklyTotals.fatG} g`, goal: `${targets.fatG * 7} g` },
                  {
                    name: 'Proteins',
                    val: `${weeklyTotals.proteinG} g`,
                    goal: `${targets.proteinG * 7} g`,
                  },
                ].map((row) => (
                  <div key={row.name} className="grid grid-cols-3 px-4 py-3 items-center">
                    <span className="font-semibold text-[var(--fc-text)]">{row.name}</span>
                    <span className="text-right font-mono font-semibold tabular-nums text-[var(--fc-text)]">
                      {row.val}
                    </span>
                    <span className="text-right font-mono tabular-nums text-[var(--fc-text-secondary)]">
                      {row.goal}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
