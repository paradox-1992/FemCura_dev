import { useEffect, useState } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { FEMCURA_MEDIA } from '../lib/femcuraMedia';

interface NutritionPlanProgressScreenProps {
  title?: string;
  subtitle?: string;
  onFinished: () => void;
}

const NUTRITION_MILESTONES = [
  'Personalized Goals',
  'Progress Tracking',
  'Expert Tips',
] as const;

export function NutritionPlanProgressScreen({
  title = 'Your Personalized Plan is in Progress',
  subtitle = 'Calibrating your daily calories, macro targets, and cycle-friendly recipes',
  onFinished,
}: NutritionPlanProgressScreenProps) {
  const [completedCount, setCompletedCount] = useState(0);

  useEffect(() => {
    const t1 = window.setTimeout(() => setCompletedCount(1), 650);
    const t2 = window.setTimeout(() => setCompletedCount(2), 1350);
    const t3 = window.setTimeout(() => setCompletedCount(3), 2050);
    const tDone = window.setTimeout(() => onFinished(), 2550);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(tDone);
    };
  }, [onFinished]);

  return (
    <div className="flex-1 flex flex-col items-center justify-center text-center px-5 py-10 space-y-8">
      {/* Editorial Nutrition Bowl Emblem */}
      <div className="relative w-32 h-32 flex items-center justify-center">
        <div
          className="absolute inset-0 rounded-full blur-2xl opacity-45"
          style={{
            background:
              'radial-gradient(circle, rgba(131,87,232,0.5) 0%, rgba(255,107,107,0.3) 65%, transparent 100%)',
          }}
        />
        <div className="relative w-28 h-28 rounded-full overflow-hidden border-2 border-[#8357E8]/40 shadow-lg bg-[var(--fc-surface)]">
          <img
            src={FEMCURA_MEDIA.nutritionBowl}
            alt="Personalized FemCura nutrition bowl"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      <div className="space-y-2 max-w-sm">
        <h1 className="font-display text-2xl sm:text-3xl font-medium text-[var(--fc-text)] leading-tight">
          {title}
        </h1>
        <p className="text-xs sm:text-sm text-[var(--fc-text-secondary)] leading-relaxed">
          {subtitle}
        </p>
      </div>

      {/* 3 Sequential Checkmark Cards */}
      <div className="w-full max-w-sm space-y-3 text-left">
        {NUTRITION_MILESTONES.map((label, idx) => {
          const isDone = completedCount > idx;
          const isActive = completedCount === idx;
          return (
            <div
              key={label}
              className={`rounded-2xl border px-4 py-3.5 flex items-center justify-between transition-all ${
                isDone
                  ? 'bg-[#2BB3A3]/12 border-[#2BB3A3]/45 text-[var(--fc-text)]'
                  : isActive
                    ? 'bg-[var(--fc-surface)] border-[#8357E8] text-[var(--fc-text)] shadow-sm'
                    : 'bg-[var(--fc-surface-muted)] border-[var(--fc-border)] text-[var(--fc-text-secondary)]'
              }`}
            >
              <span className="text-sm font-semibold">{label}</span>
              {isDone ? (
                <span className="w-6 h-6 rounded-full bg-[#2BB3A3] text-white flex items-center justify-center">
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                </span>
              ) : isActive ? (
                <Loader2 className="w-5 h-5 text-[#8357E8] animate-spin" />
              ) : (
                <span className="w-6 h-6 rounded-full border border-[var(--fc-border)]" />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
