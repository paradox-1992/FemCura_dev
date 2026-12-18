import type { CyclePhaseInfo, PregnancyStageInfo, TrackingMode } from '../types';

interface CycleRingProps {
  mode: TrackingMode;
  cyclePhase: CyclePhaseInfo;
  cycleLength: number;
  periodLength: number;
  pregnancy: PregnancyStageInfo;
  logButtonLabel?: string;
  onLogPeriodToday: () => void;
}

const PHASE_LEGEND = [
  { id: 'menstrual', label: 'Period', color: '#E63946' },
  { id: 'follicular', label: 'Follicular', color: '#FF9E6D' },
  { id: 'ovulation', label: 'Fertile', color: '#2BB3A3' },
  { id: 'luteal', label: 'Luteal', color: '#8357E8' },
] as const;

export function CycleRing({
  mode,
  cyclePhase,
  cycleLength,
  periodLength,
  pregnancy,
  logButtonLabel = 'Log Period Start',
  onLogPeriodToday,
}: CycleRingProps) {
  const size = 240;
  const center = size / 2;
  const radius = 94;
  const circumference = 2 * Math.PI * radius;

  if (mode === 'pregnancy') {
    const progress = Math.min(1, pregnancy.gestationalWeek / 40);
    const dashOffset = circumference * (1 - progress);
    return (
      <div className="flex flex-col items-center">
        <div className="relative w-56 h-56 sm:w-60 sm:h-60 flex items-center justify-center">
          <svg
            viewBox={`0 0 ${size} ${size}`}
            className="w-full h-full -rotate-90"
            aria-label={`Pregnancy progress: week ${pregnancy.gestationalWeek} of 40`}
          >
            <defs>
              <linearGradient id="fcPregRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#8357E8" />
                <stop offset="52%" stopColor="#C44B8F" />
                <stop offset="100%" stopColor="#EA5C36" />
              </linearGradient>
            </defs>
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke="var(--fc-ring-track)"
              strokeWidth="15"
            />
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke="url(#fcPregRingGrad)"
              strokeWidth="15"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-all duration-500 ease-out"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6">
            <span className="text-xs font-semibold text-[#C44B8F]">
              Trimester {pregnancy.trimester}
            </span>
            <div className="font-display text-4xl text-[var(--fc-text)] tabular-nums mt-1">
              Week {pregnancy.gestationalWeek}
            </div>
            <span className="text-xs text-[var(--fc-text-secondary)] mt-1 tabular-nums">
              +{pregnancy.gestationalDay}d · {pregnancy.daysRemaining}d left
            </span>
          </div>
        </div>
        <p className="text-xs text-[var(--fc-text-secondary)] mt-3 text-center">
          Estimated due date ·{' '}
          <span className="font-semibold text-[var(--fc-text)]">
            {pregnancy.dueDateFormatted}
          </span>
        </p>
      </div>
    );
  }

  const safeCycle = Math.max(20, cycleLength);
  const segLen = (days: number) => (days / safeCycle) * circumference;

  const menstrualLen = segLen(periodLength);
  const follicularDays = Math.max(1, cyclePhase.ovulationDay - 1 - periodLength);
  const follicularLen = segLen(follicularDays);
  const ovulationDays = 3;
  const ovulationLen = segLen(ovulationDays);
  const lutealDays = Math.max(1, safeCycle - periodLength - follicularDays - ovulationDays);
  const lutealLen = segLen(lutealDays);

  const gap = 5;
  const seg1Offset = 0;
  const seg2Offset = -menstrualLen;
  const seg3Offset = -(menstrualLen + follicularLen);
  const seg4Offset = -(menstrualLen + follicularLen + ovulationLen);

  // Designer Color.kt Phase Semantics
  const phaseColorMap = {
    menstrual: '#E63946',
    follicular: '#FF9E6D',
    ovulation: '#2BB3A3',
    luteal: '#8357E8',
  };
  const activeColor = phaseColorMap[cyclePhase.id];

  const angleRad = (((cyclePhase.dayInCycle - 0.5) / safeCycle) * 360 - 90) * (Math.PI / 180);
  const markerX = center + radius * Math.cos(angleRad);
  const markerY = center + radius * Math.sin(angleRad);

  return (
    <div className="flex flex-col items-center w-full">
      <div className="relative w-56 h-56 sm:w-60 sm:h-60 flex items-center justify-center">
        <svg
          viewBox={`0 0 ${size} ${size}`}
          className="w-full h-full"
          aria-label={`Cycle day ${cyclePhase.dayInCycle} of ${safeCycle}, ${cyclePhase.name}`}
        >
          <g transform={`rotate(-90 ${center} ${center})`}>
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke="var(--fc-ring-track)"
              strokeWidth="15"
            />
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke="#E63946"
              strokeWidth="15"
              strokeLinecap="round"
              strokeDasharray={`${Math.max(4, menstrualLen - gap)} ${circumference}`}
              strokeDashoffset={seg1Offset}
              opacity={cyclePhase.id === 'menstrual' ? 1 : 0.42}
            />
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke="#FF9E6D"
              strokeWidth="15"
              strokeLinecap="round"
              strokeDasharray={`${Math.max(4, follicularLen - gap)} ${circumference}`}
              strokeDashoffset={seg2Offset}
              opacity={cyclePhase.id === 'follicular' ? 1 : 0.42}
            />
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke="#2BB3A3"
              strokeWidth="15"
              strokeLinecap="round"
              strokeDasharray={`${Math.max(4, ovulationLen - gap)} ${circumference}`}
              strokeDashoffset={seg3Offset}
              opacity={cyclePhase.id === 'ovulation' ? 1 : 0.42}
            />
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke="#8357E8"
              strokeWidth="15"
              strokeLinecap="round"
              strokeDasharray={`${Math.max(4, lutealLen - gap)} ${circumference}`}
              strokeDashoffset={seg4Offset}
              opacity={cyclePhase.id === 'luteal' ? 1 : 0.42}
            />
          </g>

          <circle
            cx={markerX}
            cy={markerY}
            r="9.5"
            fill="var(--fc-surface)"
            stroke={activeColor}
            strokeWidth="4.5"
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6">
          <span className="text-xs font-bold" style={{ color: activeColor }}>
            {cyclePhase.shortName}
          </span>
          <div className="font-display text-4xl text-[var(--fc-text)] tabular-nums mt-0.5">
            Day {cyclePhase.dayInCycle}
          </div>
          <span className="text-xs text-[var(--fc-text-secondary)] mt-1 tabular-nums">
            {cyclePhase.daysUntilNextPeriod === 0
              ? 'Period predicted today'
              : `${cyclePhase.daysUntilNextPeriod}d until period`}
          </span>
        </div>
      </div>

      {/* 4-Phase Color Legend (Matching Charts.kt) */}
      <div className="flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1.5 mt-3">
        {PHASE_LEGEND.map((item) => (
          <span
            key={item.id}
            className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--fc-text-secondary)]"
          >
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: item.color }}
            />
            {item.label}
          </span>
        ))}
      </div>

      <button
        type="button"
        onClick={onLogPeriodToday}
        className="mt-4 w-full min-h-[48px] px-4 py-2.5 text-sm fc-btn-primary whitespace-nowrap shrink-0 cursor-pointer"
      >
        {logButtonLabel}
      </button>
    </div>
  );
}
