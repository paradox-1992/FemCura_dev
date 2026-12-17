import { useCallback, useEffect, useMemo, useRef } from 'react';

interface WheelPickerProps {
  min: number;
  max: number;
  value: number;
  onChange: (next: number) => void;
  unitLabel?: string;
  ariaLabel: string;
}

const H_ITEM_WIDTH = 68;
const V_ITEM_HEIGHT = 54;

/**
 * Smooth horizontal scroll-snap + mouse-drag number wheel with a centered
 * violet-bordered selection box in Light & Dark modes.
 */
export function HorizontalNumberWheel({
  min,
  max,
  value,
  onChange,
  unitLabel = 'Days',
  ariaLabel,
}: WheelPickerProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<{ active: boolean; startX: number; startScroll: number; moved: boolean }>({
    active: false,
    startX: 0,
    startScroll: 0,
    moved: false,
  });
  const suppressSyncRef = useRef(false);
  const scrollTimeoutRef = useRef<number | null>(null);

  const values = useMemo(
    () => Array.from({ length: max - min + 1 }, (_, i) => min + i),
    [min, max],
  );

  const clampedValue = Math.min(max, Math.max(min, value));

  const scrollToValue = useCallback(
    (targetVal: number, behavior: ScrollBehavior = 'smooth') => {
      const el = scrollerRef.current;
      if (!el) return;
      const idx = Math.min(max, Math.max(min, targetVal)) - min;
      el.scrollTo({ left: idx * H_ITEM_WIDTH, behavior });
    },
    [min, max],
  );

  useEffect(() => {
    if (suppressSyncRef.current) return;
    scrollToValue(clampedValue, 'auto');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [min, max]);

  useEffect(() => {
    if (suppressSyncRef.current) return;
    const el = scrollerRef.current;
    if (!el) return;
    const expectedLeft = (clampedValue - min) * H_ITEM_WIDTH;
    if (Math.abs(el.scrollLeft - expectedLeft) > H_ITEM_WIDTH * 0.45) {
      el.scrollTo({ left: expectedLeft, behavior: 'smooth' });
    }
  }, [clampedValue, min]);

  function handleScroll() {
    const el = scrollerRef.current;
    if (!el) return;
    const rawIdx = Math.round(el.scrollLeft / H_ITEM_WIDTH);
    const nextVal = Math.min(max, Math.max(min, min + rawIdx));
    if (nextVal !== clampedValue) {
      suppressSyncRef.current = true;
      onChange(nextVal);
      if (scrollTimeoutRef.current) window.clearTimeout(scrollTimeoutRef.current);
      scrollTimeoutRef.current = window.setTimeout(() => {
        suppressSyncRef.current = false;
      }, 140);
    }
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== 'mouse') return;
    const el = scrollerRef.current;
    if (!el) return;
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startScroll: el.scrollLeft,
      moved: false,
    };
    el.setPointerCapture(e.pointerId);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragStateRef.current.active) return;
    const el = scrollerRef.current;
    if (!el) return;
    const dx = e.clientX - dragStateRef.current.startX;
    if (Math.abs(dx) > 4) dragStateRef.current.moved = true;
    el.scrollLeft = dragStateRef.current.startScroll - dx;
  }

  function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragStateRef.current.active) return;
    dragStateRef.current.active = false;
    const el = scrollerRef.current;
    if (el) {
      if (el.hasPointerCapture(e.pointerId)) {
        el.releasePointerCapture(e.pointerId);
      }
      const snappedIdx = Math.round(el.scrollLeft / H_ITEM_WIDTH);
      const snappedVal = Math.min(max, Math.max(min, min + snappedIdx));
      el.scrollTo({ left: snappedIdx * H_ITEM_WIDTH, behavior: 'smooth' });
      onChange(snappedVal);
    }
  }

  function handleWheel(e: React.WheelEvent<HTMLDivElement>) {
    const el = scrollerRef.current;
    if (!el) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      el.scrollLeft += e.deltaY * 0.7;
    }
  }

  return (
    <div className="w-full flex flex-col items-center space-y-2.5 select-none">
      <div className="relative w-full max-w-[340px] h-[76px] flex items-center">
        {/* Left & Right Soft Edge Masks */}
        <div className="pointer-events-none absolute inset-y-0 left-0 w-12 bg-gradient-to-r from-[var(--fc-surface)] to-transparent z-20" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-[var(--fc-surface)] to-transparent z-20" />

        {/* Fixed Centered Violet Selection Frame */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[74px] h-[68px] rounded-2xl border-2 border-[#8357E8] bg-[#8357E8]/10 z-10 shadow-sm shadow-[#8357E8]/15"
        />

        {/* Scrollable Number Track */}
        <div
          ref={scrollerRef}
          role="listbox"
          aria-label={ariaLabel}
          onScroll={handleScroll}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onWheel={handleWheel}
          className="relative z-10 w-full h-full overflow-x-auto no-scrollbar snap-x snap-mandatory flex items-center cursor-grab active:cursor-grabbing"
          style={{
            paddingLeft: `calc(50% - ${H_ITEM_WIDTH / 2}px)`,
            paddingRight: `calc(50% - ${H_ITEM_WIDTH / 2}px)`,
          }}
        >
          {values.map((val) => {
            const dist = Math.abs(val - clampedValue);
            const active = dist === 0;
            return (
              <button
                key={val}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  if (dragStateRef.current.moved) return;
                  onChange(val);
                  scrollToValue(val, 'smooth');
                }}
                style={{ width: `${H_ITEM_WIDTH}px` }}
                className={`shrink-0 h-[68px] snap-center flex items-center justify-center font-mono tabular-nums transition-all cursor-pointer ${
                  active
                    ? 'text-[var(--fc-text)] text-3xl font-bold'
                    : dist === 1
                      ? 'text-[var(--fc-text-secondary)] text-lg font-medium'
                      : 'text-[var(--fc-text-secondary)]/55 text-sm font-normal'
                }`}
              >
                {val}
              </button>
            );
          })}
        </div>
      </div>

      {unitLabel && (
        <span className="text-xs font-semibold text-[var(--fc-text-secondary)]">{unitLabel}</span>
      )}
    </div>
  );
}

/**
 * Smooth vertical scroll-snap + mouse-drag number wheel for Age selection
 * with a centered violet-bordered window and unit label on the right.
 */
export function VerticalNumberWheel({
  min,
  max,
  value,
  onChange,
  unitLabel = 'Years',
  ariaLabel,
}: WheelPickerProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<{ active: boolean; startY: number; startScroll: number; moved: boolean }>({
    active: false,
    startY: 0,
    startScroll: 0,
    moved: false,
  });
  const suppressSyncRef = useRef(false);
  const scrollTimeoutRef = useRef<number | null>(null);

  const values = useMemo(
    () => Array.from({ length: max - min + 1 }, (_, i) => min + i),
    [min, max],
  );

  const clampedValue = Math.min(max, Math.max(min, value));

  const scrollToValue = useCallback(
    (targetVal: number, behavior: ScrollBehavior = 'smooth') => {
      const el = scrollerRef.current;
      if (!el) return;
      const idx = Math.min(max, Math.max(min, targetVal)) - min;
      el.scrollTo({ top: idx * V_ITEM_HEIGHT, behavior });
    },
    [min, max],
  );

  useEffect(() => {
    if (suppressSyncRef.current) return;
    scrollToValue(clampedValue, 'auto');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [min, max]);

  useEffect(() => {
    if (suppressSyncRef.current) return;
    const el = scrollerRef.current;
    if (!el) return;
    const expectedTop = (clampedValue - min) * V_ITEM_HEIGHT;
    if (Math.abs(el.scrollTop - expectedTop) > V_ITEM_HEIGHT * 0.45) {
      el.scrollTo({ top: expectedTop, behavior: 'smooth' });
    }
  }, [clampedValue, min]);

  function handleScroll() {
    const el = scrollerRef.current;
    if (!el) return;
    const rawIdx = Math.round(el.scrollTop / V_ITEM_HEIGHT);
    const nextVal = Math.min(max, Math.max(min, min + rawIdx));
    if (nextVal !== clampedValue) {
      suppressSyncRef.current = true;
      onChange(nextVal);
      if (scrollTimeoutRef.current) window.clearTimeout(scrollTimeoutRef.current);
      scrollTimeoutRef.current = window.setTimeout(() => {
        suppressSyncRef.current = false;
      }, 140);
    }
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== 'mouse') return;
    const el = scrollerRef.current;
    if (!el) return;
    dragStateRef.current = {
      active: true,
      startY: e.clientY,
      startScroll: el.scrollTop,
      moved: false,
    };
    el.setPointerCapture(e.pointerId);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragStateRef.current.active) return;
    const el = scrollerRef.current;
    if (!el) return;
    const dy = e.clientY - dragStateRef.current.startY;
    if (Math.abs(dy) > 4) dragStateRef.current.moved = true;
    el.scrollTop = dragStateRef.current.startScroll - dy;
  }

  function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragStateRef.current.active) return;
    dragStateRef.current.active = false;
    const el = scrollerRef.current;
    if (el) {
      if (el.hasPointerCapture(e.pointerId)) {
        el.releasePointerCapture(e.pointerId);
      }
      const snappedIdx = Math.round(el.scrollTop / V_ITEM_HEIGHT);
      const snappedVal = Math.min(max, Math.max(min, min + snappedIdx));
      el.scrollTo({ top: snappedIdx * V_ITEM_HEIGHT, behavior: 'smooth' });
      onChange(snappedVal);
    }
  }

  return (
    <div className="relative w-full max-w-[260px] mx-auto flex items-center justify-center select-none">
      <div className="relative w-40 h-[162px] flex items-center justify-center">
        {/* Top & Bottom Soft Fade Masks */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-[var(--fc-surface)] to-transparent z-20" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[var(--fc-surface)] to-transparent z-20" />

        {/* Fixed Centered Violet Selection Frame */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-1 top-1/2 -translate-y-1/2 h-[56px] rounded-2xl border-2 border-[#8357E8] bg-[#8357E8]/10 z-10 shadow-sm shadow-[#8357E8]/15"
        />

        <div
          ref={scrollerRef}
          role="listbox"
          aria-label={ariaLabel}
          onScroll={handleScroll}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="relative z-10 w-full h-full overflow-y-auto no-scrollbar snap-y snap-mandatory cursor-grab active:cursor-grabbing"
          style={{
            paddingTop: `${V_ITEM_HEIGHT}px`,
            paddingBottom: `${V_ITEM_HEIGHT}px`,
          }}
        >
          {values.map((val) => {
            const dist = Math.abs(val - clampedValue);
            const active = dist === 0;
            return (
              <button
                key={val}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  if (dragStateRef.current.moved) return;
                  onChange(val);
                  scrollToValue(val, 'smooth');
                }}
                style={{ height: `${V_ITEM_HEIGHT}px` }}
                className={`w-full snap-center flex items-center justify-center font-mono tabular-nums transition-all cursor-pointer ${
                  active
                    ? 'text-[var(--fc-text)] text-3xl font-bold'
                    : dist === 1
                      ? 'text-[var(--fc-text-secondary)] text-lg font-medium'
                      : 'text-[var(--fc-text-secondary)]/55 text-sm font-normal'
                }`}
              >
                {val}
              </button>
            );
          })}
        </div>
      </div>

      {unitLabel && (
        <span className="ml-3 text-sm font-semibold text-[var(--fc-text)] shrink-0">
          {unitLabel}
        </span>
      )}
    </div>
  );
}
