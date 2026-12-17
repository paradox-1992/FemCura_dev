import { useMemo } from 'react';

interface HorizontalRulerPickerProps {
  mode: 'height' | 'weight';
  valueMetric: number; // cm for height, kg for weight
  unit: 'metric' | 'imperial';
  onUnitChange: (unit: 'metric' | 'imperial') => void;
  onChangeMetric: (nextMetric: number) => void;
}

export function formatHeightImperial(cm: number): { feet: number; inches: number; label: string } {
  const totalInches = Math.round(cm / 2.54);
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  return { feet, inches, label: `${feet}'${inches}"` };
}

export function kgToLbs(kg: number): number {
  return Math.round(kg * 2.20462);
}

export function HorizontalRulerPicker({
  mode,
  valueMetric,
  unit,
  onUnitChange,
  onChangeMetric,
}: HorizontalRulerPickerProps) {
  const minVal = mode === 'height' ? 130 : 35;
  const maxVal = mode === 'height' ? 210 : 150;
  const clamped = Math.min(maxVal, Math.max(minVal, Math.round(valueMetric)));

  const displayText = useMemo(() => {
    if (mode === 'height') {
      if (unit === 'imperial') {
        const imp = formatHeightImperial(clamped);
        return { main: `${imp.feet} ft ${imp.inches} in`, sub: `${clamped} cm` };
      }
      const imp = formatHeightImperial(clamped);
      return { main: `${clamped} cm`, sub: imp.label };
    }
    if (unit === 'imperial') {
      return { main: `${kgToLbs(clamped)} lbs`, sub: `${clamped} kg` };
    }
    return { main: `${clamped} kg`, sub: `${kgToLbs(clamped)} lbs` };
  }, [mode, unit, clamped]);

  const ticks = useMemo(() => {
    const arr: number[] = [];
    for (let offset = -12; offset <= 12; offset++) {
      arr.push(clamped + offset);
    }
    return arr;
  }, [clamped]);

  return (
    <div className="w-full space-y-6">
      {/* Unit segmented pill */}
      <div className="flex justify-center">
        <div className="inline-grid grid-cols-2 p-1 rounded-full bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] min-w-[168px]">
          <button
            type="button"
            onClick={() => onUnitChange(mode === 'height' ? 'imperial' : 'metric')}
            className={`min-h-[38px] px-4 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              (mode === 'height' ? unit === 'imperial' : unit === 'metric')
                ? 'fc-gradient text-white shadow-sm'
                : 'text-[var(--fc-text-secondary)] hover:text-[var(--fc-text)]'
            }`}
          >
            {mode === 'height' ? 'ft,in' : 'Kgs'}
          </button>
          <button
            type="button"
            onClick={() => onUnitChange(mode === 'height' ? 'metric' : 'imperial')}
            className={`min-h-[38px] px-4 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              (mode === 'height' ? unit === 'metric' : unit === 'imperial')
                ? 'fc-gradient text-white shadow-sm'
                : 'text-[var(--fc-text-secondary)] hover:text-[var(--fc-text)]'
            }`}
          >
            {mode === 'height' ? 'cm' : 'lbs'}
          </button>
        </div>
      </div>

      {/* Big live readout */}
      <div className="text-center space-y-1">
        <div className="font-display text-4xl sm:text-5xl font-semibold text-[var(--fc-text)] tabular-nums tracking-tight">
          {displayText.main}
        </div>
        <div className="text-xs font-mono text-[var(--fc-text-secondary)] tabular-nums">
          {displayText.sub}
        </div>
      </div>

      {/* Tactile Horizontal Ruler Visual + Interactive Slider */}
      <div className="relative rounded-2xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] px-4 py-6 overflow-hidden select-none">
        {/* Center Violet Indicator Needle */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-2 bottom-2 left-1/2 -translate-x-1/2 flex flex-col items-center z-10"
        >
          <span className="w-2.5 h-2.5 rounded-full bg-[#8357E8] shadow-md shadow-[#8357E8]/50" />
          <span className="w-[3px] flex-1 rounded-full bg-[#8357E8]" />
        </div>

        {/* Dynamic Ticks */}
        <div className="flex items-end justify-between h-16 px-1" aria-hidden="true">
          {ticks.map((val, idx) => {
            const inRange = val >= minVal && val <= maxVal;
            const isMajor = val % 5 === 0;
            const isCenter = val === clamped;
            return (
              <div
                key={`${val}-${idx}`}
                className="flex flex-col items-center justify-end h-full gap-1.5 w-2.5"
              >
                <span
                  className={`w-[2px] rounded-full transition-all ${
                    !inRange
                      ? 'h-2 bg-transparent'
                      : isCenter
                        ? 'h-11 bg-[#8357E8]'
                        : isMajor
                          ? 'h-8 bg-[var(--fc-text-secondary)]/70'
                          : 'h-4 bg-[var(--fc-border)]'
                  }`}
                />
                {isMajor && inRange ? (
                  <span className="text-[9px] font-mono tabular-nums text-[var(--fc-text-secondary)]">
                    {mode === 'weight' && unit === 'imperial'
                      ? kgToLbs(val)
                      : mode === 'height' && unit === 'imperial'
                        ? formatHeightImperial(val).label
                        : val}
                  </span>
                ) : (
                  <span className="text-[9px] opacity-0">0</span>
                )}
              </div>
            );
          })}
        </div>

        {/* Fine step controls + accessible range slider */}
        <div className="mt-4 flex items-center gap-3">
          <button
            type="button"
            onClick={() => onChangeMetric(Math.max(minVal, clamped - 1))}
            aria-label={`Decrease ${mode}`}
            className="w-10 h-10 rounded-xl bg-[var(--fc-surface)] border border-[var(--fc-border)] text-[var(--fc-text)] text-base font-semibold flex items-center justify-center shrink-0 cursor-pointer hover:border-[#8357E8]/50"
          >
            −
          </button>
          <input
            type="range"
            aria-label={mode === 'height' ? 'Select height' : 'Select weight'}
            min={minVal}
            max={maxVal}
            step={1}
            value={clamped}
            onChange={(e) => onChangeMetric(Number(e.target.value))}
            className="flex-1 accent-[#8357E8] h-2 cursor-pointer"
          />
          <button
            type="button"
            onClick={() => onChangeMetric(Math.min(maxVal, clamped + 1))}
            aria-label={`Increase ${mode}`}
            className="w-10 h-10 rounded-xl bg-[var(--fc-surface)] border border-[var(--fc-border)] text-[var(--fc-text)] text-base font-semibold flex items-center justify-center shrink-0 cursor-pointer hover:border-[#8357E8]/50"
          >
            +
          </button>
        </div>
      </div>
    </div>
  );
}
