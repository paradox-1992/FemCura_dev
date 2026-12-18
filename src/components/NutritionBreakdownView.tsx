import { useState } from 'react';
import { ArrowLeft, Check, Flame, Leaf, Plus, Sparkles, Utensils } from 'lucide-react';
import { useBackHandler } from '../lib/backHandler';
import { FEMCURA_MEDIA } from '../lib/femcuraMedia';
import { useSmoothClose } from '../lib/useSmoothClose';
import type { PlannedMealRecipe } from '../types';

interface NutritionBreakdownViewProps {
  meal: PlannedMealRecipe;
  isLogged: boolean;
  onLogMeal: (meal: PlannedMealRecipe) => Promise<void>;
  onClose: () => void;
}

export function NutritionBreakdownView({
  meal,
  isLogged,
  onLogMeal,
  onClose,
}: NutritionBreakdownViewProps) {
  const [tab, setTab] = useState<'ingredients' | 'recipe'>('ingredients');
  const [tabDir, setTabDir] = useState<'forward' | 'backward' | 'rise'>('rise');
  const [saving, setSaving] = useState(false);

  const { isClosing, triggerClose } = useSmoothClose(onClose, 190);
  useBackHandler(true, triggerClose);

  const heroImage =
    meal.mealType === 'breakfast' || meal.mealType === 'snack'
      ? FEMCURA_MEDIA.berryBreakfast
      : FEMCURA_MEDIA.nutritionBowl;

  async function handleAdd() {
    setSaving(true);
    try {
      await onLogMeal(meal);
      triggerClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className={`fixed inset-0 z-50 bg-[var(--fc-bg)] flex flex-col ${
        isClosing ? 'fc-page-exit-right pointer-events-none' : 'fc-page-forward'
      }`}
    >
      <header className="fc-header-bar px-4 border-b border-[var(--fc-border)] flex items-center justify-between gap-2 shrink-0 bg-[var(--fc-surface)]">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={triggerClose}
            aria-label="Back to meal plan"
            className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center text-[var(--fc-text)] rounded-full hover:bg-[var(--fc-surface-muted)] cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="font-display text-lg font-medium text-[var(--fc-text)] truncate">
            Nutrition Breakdown
          </h1>
        </div>
        {isLogged && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#2BB3A3]/14 border border-[#2BB3A3]/40 text-[11px] font-bold text-[#1E9E6A] dark:text-[#2BB3A3] shrink-0">
            <Check className="w-3 h-3 stroke-[3]" />
            Logged
          </span>
        )}
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-5 max-w-lg w-full mx-auto space-y-5 pb-28">
        {/* Editorial Dish Hero Card */}
        <div className="rounded-[26px] overflow-hidden relative min-h-[170px] flex flex-col justify-end p-5 shadow-md bg-[#241A40]">
          <img
            src={heroImage}
            alt={meal.name}
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(23,16,43,0.18) 0%, rgba(23,16,43,0.86) 72%, rgba(23,16,43,0.96) 100%)',
            }}
          />

          <div className="relative z-10 space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#FF9E6D]">
              <Utensils className="w-3.5 h-3.5" />
              <span>{meal.slotLabel}</span>
            </div>
            <h2 className="font-display text-2xl font-medium text-white leading-snug">
              {meal.name}
            </h2>
            <p className="text-xs text-[#E5DCF8] leading-relaxed">{meal.cycleNote}</p>
          </div>
        </div>

        {/* 4 Macro Stat Tiles */}
        <div className="grid grid-cols-4 gap-2">
          {[
            { label: 'Calories', value: `${meal.calories}`, unit: 'cal', color: '#E63946' },
            { label: 'Carbs', value: `${meal.carbsG}`, unit: 'g', color: '#2BB3A3' },
            { label: 'Proteins', value: `${meal.proteinG}`, unit: 'g', color: '#FF9E6D' },
            { label: 'Fats', value: `${meal.fatG}`, unit: 'g', color: '#8357E8' },
          ].map((stat) => (
            <div key={stat.label} className="fc-card rounded-2xl p-3 text-center space-y-1">
              <span
                className="w-2 h-2 rounded-full mx-auto block"
                style={{ backgroundColor: stat.color }}
              />
              <div className="text-sm sm:text-base font-mono font-bold text-[var(--fc-text)] tabular-nums">
                {stat.value}
                <span className="text-[10px] text-[var(--fc-text-secondary)] ml-0.5">
                  {stat.unit}
                </span>
              </div>
              <div className="text-[10px] text-[var(--fc-text-secondary)] font-semibold">
                {stat.label}
              </div>
            </div>
          ))}
        </div>

        {/* Micronutrient Highlight Strip */}
        <div className="fc-card rounded-2xl px-4 py-3 flex items-center justify-between text-xs font-mono tabular-nums text-[var(--fc-text-secondary)]">
          <span className="inline-flex items-center gap-1 font-semibold text-[#C44B8F] dark:text-[#F472B6]">
            <Flame className="w-3.5 h-3.5" />
            Iron {meal.ironMg}mg
          </span>
          <span>Folate {meal.folateMcg}mcg</span>
          <span>Mg {meal.magnesiumMg}mg</span>
        </div>

        {/* Ingredients | Recipe Segmented Switch with smooth sliding pill */}
        <div className="space-y-4">
          <div className="p-1 rounded-full bg-[var(--fc-surface)] border border-[var(--fc-border)] shadow-xs">
            <div className="relative grid grid-cols-2">
              <div
                aria-hidden="true"
                className="absolute inset-y-0 left-0 w-1/2 rounded-full fc-gradient shadow-sm pointer-events-none will-change-transform transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{
                  transform: `translate3d(${tab === 'ingredients' ? '0%' : '100%'}, 0, 0)`,
                }}
              />
              <button
                type="button"
                onClick={() => {
                  if (tab === 'ingredients') return;
                  setTabDir('backward');
                  setTab('ingredients');
                }}
                className={`relative z-10 min-h-[40px] rounded-full text-sm font-semibold transition-colors duration-200 cursor-pointer select-none ${
                  tab === 'ingredients'
                    ? 'text-white'
                    : 'text-[var(--fc-text-secondary)] hover:text-[var(--fc-text)]'
                }`}
              >
                Ingredients
              </button>
              <button
                type="button"
                onClick={() => {
                  if (tab === 'recipe') return;
                  setTabDir('forward');
                  setTab('recipe');
                }}
                className={`relative z-10 min-h-[40px] rounded-full text-sm font-semibold transition-colors duration-200 cursor-pointer select-none ${
                  tab === 'recipe'
                    ? 'text-white'
                    : 'text-[var(--fc-text-secondary)] hover:text-[var(--fc-text)]'
                }`}
              >
                Recipe
              </button>
            </div>
          </div>

          <div
            key={tab}
            className={
              tabDir === 'forward'
                ? 'fc-page-forward'
                : tabDir === 'backward'
                  ? 'fc-page-backward'
                  : 'fc-page-rise'
            }
          >
            {tab === 'ingredients' ? (
              <div className="fc-card rounded-2xl p-4 space-y-2.5">
                <div className="text-xs font-bold uppercase tracking-wider text-[#1E9E6A] dark:text-[#2BB3A3] inline-flex items-center gap-1.5">
                  <Leaf className="w-3.5 h-3.5" />
                  What you will need
                </div>
                <ul className="divide-y divide-[var(--fc-border)]">
                  {meal.ingredients.map((item) => (
                    <li
                      key={item}
                      className="py-2.5 text-sm text-[var(--fc-text)] flex items-start gap-2.5 leading-snug"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-[#2BB3A3] mt-2 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <div className="fc-card rounded-2xl p-4 space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-[#8357E8] dark:text-[#C4B5FD] inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  Step-by-step preparation
                </div>
                <ol className="space-y-3">
                  {meal.recipeSteps.map((stepText, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-3 text-sm text-[var(--fc-text)] leading-relaxed"
                    >
                      <span className="w-6 h-6 rounded-full bg-[#8357E8]/14 border border-[#8357E8]/40 text-[#8357E8] dark:text-[#C4B5FD] text-xs font-mono font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <span>{stepText}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Sticky Add Meal CTA */}
      <div className="p-4 pb-[calc(20px+var(--fc-safe-bottom))] bg-[var(--fc-surface)] border-t border-[var(--fc-border)] max-w-lg w-full mx-auto space-y-2">
        {isLogged ? (
          <div className="flex items-center gap-2.5">
            <div className="flex-1 min-h-[48px] rounded-full bg-[#2BB3A3]/14 border border-[#2BB3A3]/40 text-[#1E9E6A] dark:text-[#2BB3A3] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 px-3">
              <Check className="w-4 h-4 stroke-[3]" />
              Already logged today
            </div>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleAdd()}
              className="min-h-[48px] px-4 fc-btn-secondary text-xs font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              +1 Serving
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleAdd()}
            className="w-full min-h-[50px] fc-btn-primary text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            Add to {meal.slotLabel} ({meal.calories} Cal)
          </button>
        )}
      </div>
    </div>
  );
}
