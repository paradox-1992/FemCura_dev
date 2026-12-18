import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ArrowLeft, Check, ChevronRight, Plus, X } from 'lucide-react';
import {
  ACTIVITY_LEVEL_OPTIONS,
  ALLERGY_OPTIONS,
  calculateMacroTargets,
  CUISINE_OPTIONS,
  DIET_OPTIONS,
  MEALS_PER_DAY_OPTIONS,
  MEDICAL_CONDITION_OPTIONS,
  WELLNESS_GOAL_OPTIONS,
} from '../data/nutritionPrograms';
import { useBackHandler } from '../lib/backHandler';
import { useSmoothClose } from '../lib/useSmoothClose';
import { formatHeightImperial, HorizontalRulerPicker, kgToLbs } from './HorizontalRulerPicker';
import { NutritionPlanProgressScreen } from './NutritionPlanProgressScreen';
import type { NutritionPreferences } from '../types';

interface NutritionSettingsScreensProps {
  mode: 'general' | 'nutrition';
  prefs: NutritionPreferences;
  onApplyPrefs: (next: NutritionPreferences) => Promise<void>;
  onBack: () => void;
}

type EditorModal =
  | null
  | 'wellnessGoal'
  | 'dietType'
  | 'activityLevel'
  | 'weightKg'
  | 'heightCm'
  | 'allergies'
  | 'mealsPerDay'
  | 'cuisine'
  | 'medicalConditions';

export function NutritionSettingsScreens({
  mode,
  prefs,
  onApplyPrefs,
  onBack,
}: NutritionSettingsScreensProps) {
  const [draft, setDraft] = useState<NutritionPreferences>(prefs);
  const [activeEditor, setActiveEditor] = useState<EditorModal>(null);
  const [heightUnit, setHeightUnit] = useState<'metric' | 'imperial'>('imperial');
  const [weightUnit, setWeightUnit] = useState<'metric' | 'imperial'>('metric');
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customConditionInput, setCustomConditionInput] = useState('');
  const [rebuildingPlan, setRebuildingPlan] = useState(false);
  const [showUnsavedPrompt, setShowUnsavedPrompt] = useState(false);

  const { isClosing, triggerClose } = useSmoothClose(onBack, 185);

  useEffect(() => {
    setDraft(prefs);
  }, [prefs]);

  const hasChanges = useMemo(() => {
    return JSON.stringify(draft) !== JSON.stringify(prefs);
  }, [draft, prefs]);

  const previewTargets = useMemo(() => calculateMacroTargets(draft), [draft]);

  const requestBack = useCallback(() => {
    if (rebuildingPlan) return;
    if (hasChanges) {
      setShowUnsavedPrompt(true);
      return;
    }
    triggerClose();
  }, [hasChanges, rebuildingPlan, triggerClose]);

  useBackHandler(!rebuildingPlan, () => {
    if (showCustomModal) {
      setShowCustomModal(false);
      return true;
    }
    if (showUnsavedPrompt) {
      setShowUnsavedPrompt(false);
      return true;
    }
    if (activeEditor) {
      setActiveEditor(null);
      return true;
    }
    requestBack();
    return true;
  });

  const finishPlanUpdate = useCallback(() => {
    void onApplyPrefs(draft).then(() => {
      setRebuildingPlan(false);
      triggerClose();
    });
  }, [draft, onApplyPrefs, triggerClose]);

  function toggleMulti(
    value: string,
    list: string[],
    field: 'allergies' | 'medicalConditions',
    exclusives: string[],
  ) {
    if (exclusives.includes(value)) {
      setDraft((d) => ({ ...d, [field]: [value] }));
      return;
    }
    const filtered = list.filter((v) => !exclusives.includes(v));
    const next = filtered.includes(value)
      ? filtered.filter((v) => v !== value)
      : [...filtered, value];
    setDraft((d) => ({ ...d, [field]: next.length > 0 ? next : [exclusives[0]] }));
  }

  if (rebuildingPlan) {
    return (
      <div className="fixed inset-0 z-[60] bg-[var(--fc-bg)] flex flex-col">
        <NutritionPlanProgressScreen
          title="Updating Your Personalized Plan"
          subtitle="Recalculating daily calorie targets, macros, and meal recipes"
          onFinished={finishPlanUpdate}
        />
      </div>
    );
  }

  const activityLabel =
    ACTIVITY_LEVEL_OPTIONS.find((a) => a.id === draft.activityLevel)?.label ?? 'Lightly active';
  const heightImp = formatHeightImperial(draft.heightCm);

  const medicalSummary = [
    ...draft.medicalConditions.filter((c) => c !== 'None'),
    ...draft.customMedicalConditions,
  ];

  return (
    <div
      className={`fixed inset-0 z-50 bg-[var(--fc-bg)] flex flex-col ${
        isClosing ? 'fc-page-exit-right pointer-events-none' : 'fc-page-forward'
      }`}
    >
      <header className="fc-header-bar px-4 border-b border-[var(--fc-border)] flex items-center gap-2 shrink-0 bg-[var(--fc-surface)]">
        <button
          type="button"
          onClick={requestBack}
          aria-label="Back to settings"
          className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center text-[var(--fc-text)] rounded-full hover:bg-[var(--fc-surface-muted)] cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="font-display text-lg font-medium text-[var(--fc-text)]">
          {mode === 'general' ? 'General Setting' : 'Nutrition Setting'}
        </h1>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-5 max-w-lg w-full mx-auto space-y-4 pb-32">
        {/* Amber Unsaved Changes Banner */}
        {hasChanges && (
          <div className="rounded-2xl bg-[#FF9E6D]/15 border border-[#FF9E6D]/45 p-4 space-y-3">
            <div className="flex items-start gap-2.5 text-xs text-[var(--fc-text)] leading-relaxed">
              <AlertTriangle className="w-4 h-4 text-[#D96B38] dark:text-[#FF9E6D] shrink-0 mt-0.5" />
              <span>
                You’ve made changes to your settings. Apply them to update your meal plan
                accordingly (New daily target:{' '}
                <strong className="font-mono">{previewTargets.calories} cal</strong>).
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setRebuildingPlan(true)}
                className="fc-btn-primary flex-1 min-h-[40px] text-xs font-semibold cursor-pointer"
              >
                Update My Plan
              </button>
              <button
                type="button"
                onClick={() => setDraft(prefs)}
                className="fc-btn-secondary min-h-[40px] px-4 text-xs font-semibold cursor-pointer"
              >
                Discard Changes
              </button>
            </div>
          </div>
        )}

        {mode === 'general' ? (
          <div className="fc-card rounded-[22px] divide-y divide-[var(--fc-border)] overflow-hidden">
            {[
              { key: 'wellnessGoal' as const, label: 'Wellness Goal', value: draft.wellnessGoal },
              { key: 'dietType' as const, label: 'Diet Preferences', value: draft.dietType },
              { key: 'activityLevel' as const, label: 'Daily Activity Level', value: activityLabel },
              {
                key: 'weightKg' as const,
                label: 'Current weight',
                value: `${draft.weightKg} kg (${kgToLbs(draft.weightKg)} lbs)`,
              },
              {
                key: 'heightCm' as const,
                label: 'Height',
                value: `${heightImp.label} (${draft.heightCm} cm)`,
              },
            ].map((row) => (
              <button
                key={row.key}
                type="button"
                onClick={() => setActiveEditor(row.key)}
                className="w-full px-4 py-4 flex items-center justify-between gap-3 hover:bg-[var(--fc-surface-muted)] transition-colors cursor-pointer"
              >
                <div className="text-left space-y-0.5">
                  <div className="text-sm font-semibold text-[var(--fc-text)]">{row.label}</div>
                  <div className="text-xs text-[var(--fc-text-secondary)]">{row.value}</div>
                </div>
                <ChevronRight className="w-4 h-4 text-[var(--fc-text-secondary)] shrink-0" />
              </button>
            ))}
          </div>
        ) : (
          <div className="fc-card rounded-[22px] divide-y divide-[var(--fc-border)] overflow-hidden">
            {[
              {
                key: 'allergies' as const,
                label: 'Allergies',
                value: draft.allergies.join(', '),
              },
              {
                key: 'mealsPerDay' as const,
                label: 'Meals in a day',
                value: `${draft.mealsPerDay} meals`,
              },
              {
                key: 'cuisine' as const,
                label: 'Cuisine',
                value: draft.cuisine,
              },
              {
                key: 'medicalConditions' as const,
                label: 'Medical condition',
                value: medicalSummary.length > 0 ? medicalSummary.join(', ') : 'None',
              },
            ].map((row) => (
              <button
                key={row.key}
                type="button"
                onClick={() => setActiveEditor(row.key)}
                className="w-full px-4 py-4 flex items-center justify-between gap-3 hover:bg-[var(--fc-surface-muted)] transition-colors cursor-pointer"
              >
                <div className="text-left space-y-0.5 min-w-0">
                  <div className="text-sm font-semibold text-[var(--fc-text)]">{row.label}</div>
                  <div className="text-xs text-[var(--fc-text-secondary)] truncate">
                    {row.value}
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[var(--fc-text-secondary)] shrink-0" />
              </button>
            ))}
          </div>
        )}

        {/* Calculated Target Preview Card */}
        <div className="fc-card rounded-[22px] p-4 space-y-2.5 border-[#2BB3A3]/35">
          <div className="text-xs font-bold text-[#1E9E6A] dark:text-[#2BB3A3]">
            Estimated Daily Targets
          </div>
          <div className="grid grid-cols-4 gap-2 text-center">
            {[
              { label: 'Calories', val: `${previewTargets.calories}` },
              { label: 'Carbs', val: `${previewTargets.carbsG}g` },
              { label: 'Fats', val: `${previewTargets.fatG}g` },
              { label: 'Protein', val: `${previewTargets.proteinG}g` },
            ].map((m) => (
              <div
                key={m.label}
                className="rounded-xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] py-2.5 px-1"
              >
                <div className="text-xs font-mono font-bold text-[var(--fc-text)] tabular-nums">
                  {m.val}
                </div>
                <div className="text-[10px] font-medium text-[var(--fc-text-secondary)]">
                  {m.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Sheet Editor Modal */}
      {activeEditor && (
        <div
          onClick={() => setActiveEditor(null)}
          className="fixed inset-0 z-[55] bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center fc-backdrop-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md rounded-t-[28px] sm:rounded-[28px] fc-card p-5 pb-[calc(24px+var(--fc-safe-bottom))] sm:pb-6 max-h-[85dvh] flex flex-col space-y-4 shadow-2xl fc-sheet-up"
          >
            <div className="flex items-center justify-between shrink-0">
              <h2 className="font-display text-lg font-medium text-[var(--fc-text)]">
                {activeEditor === 'wellnessGoal' && 'Wellness Goal'}
                {activeEditor === 'dietType' && 'Diet Preferences'}
                {activeEditor === 'activityLevel' && 'Daily Activity Level'}
                {activeEditor === 'weightKg' && 'Current Weight'}
                {activeEditor === 'heightCm' && 'Height'}
                {activeEditor === 'allergies' && 'Food Allergies'}
                {activeEditor === 'mealsPerDay' && 'Meals in a Day'}
                {activeEditor === 'cuisine' && 'Preferred Cuisine'}
                {activeEditor === 'medicalConditions' && 'Medical Conditions'}
              </h2>
              <button
                type="button"
                onClick={() => setActiveEditor(null)}
                aria-label="Close editor"
                className="w-9 h-9 rounded-full bg-[var(--fc-surface-muted)] text-[var(--fc-text-secondary)] hover:text-[var(--fc-text)] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto no-scrollbar space-y-2 pr-0.5">
              {activeEditor === 'wellnessGoal' &&
                WELLNESS_GOAL_OPTIONS.map((opt) => {
                  const active = draft.wellnessGoal === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        setDraft((d) => ({ ...d, wellnessGoal: opt }));
                        setActiveEditor(null);
                      }}
                      className={`w-full min-h-[48px] px-4 rounded-2xl border text-left text-sm font-semibold flex items-center justify-between cursor-pointer ${
                        active
                          ? 'bg-[#8357E8]/12 border-[#8357E8] text-[var(--fc-text)]'
                          : 'bg-[var(--fc-surface-muted)] border-[var(--fc-border)] text-[var(--fc-text)]'
                      }`}
                    >
                      <span>{opt}</span>
                      {active && <Check className="w-4 h-4 text-[#8357E8]" />}
                    </button>
                  );
                })}

              {activeEditor === 'dietType' &&
                DIET_OPTIONS.map((opt) => {
                  const active = draft.dietType === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        setDraft((d) => ({ ...d, dietType: opt }));
                        setActiveEditor(null);
                      }}
                      className={`w-full min-h-[48px] px-4 rounded-2xl border text-left text-sm font-semibold flex items-center justify-between cursor-pointer ${
                        active
                          ? 'bg-[#8357E8]/12 border-[#8357E8] text-[var(--fc-text)]'
                          : 'bg-[var(--fc-surface-muted)] border-[var(--fc-border)] text-[var(--fc-text)]'
                      }`}
                    >
                      <span>{opt}</span>
                      {active && <Check className="w-4 h-4 text-[#8357E8]" />}
                    </button>
                  );
                })}

              {activeEditor === 'activityLevel' &&
                ACTIVITY_LEVEL_OPTIONS.map((opt) => {
                  const active = draft.activityLevel === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setDraft((d) => ({ ...d, activityLevel: opt.id }));
                        setActiveEditor(null);
                      }}
                      className={`w-full px-4 py-3.5 rounded-2xl border text-left flex items-center justify-between gap-3 cursor-pointer ${
                        active
                          ? 'bg-[#8357E8]/12 border-[#8357E8]'
                          : 'bg-[var(--fc-surface-muted)] border-[var(--fc-border)]'
                      }`}
                    >
                      <div>
                        <div className="text-sm font-semibold text-[var(--fc-text)]">
                          {opt.label}
                        </div>
                        <div className="text-xs text-[var(--fc-text-secondary)]">
                          {opt.description}
                        </div>
                      </div>
                      {active && <Check className="w-4 h-4 text-[#8357E8] shrink-0" />}
                    </button>
                  );
                })}

              {activeEditor === 'weightKg' && (
                <div className="py-2">
                  <HorizontalRulerPicker
                    mode="weight"
                    valueMetric={draft.weightKg}
                    unit={weightUnit}
                    onUnitChange={setWeightUnit}
                    onChangeMetric={(val) => setDraft((d) => ({ ...d, weightKg: val }))}
                  />
                </div>
              )}

              {activeEditor === 'heightCm' && (
                <div className="py-2">
                  <HorizontalRulerPicker
                    mode="height"
                    valueMetric={draft.heightCm}
                    unit={heightUnit}
                    onUnitChange={setHeightUnit}
                    onChangeMetric={(val) => setDraft((d) => ({ ...d, heightCm: val }))}
                  />
                </div>
              )}

              {activeEditor === 'allergies' &&
                ALLERGY_OPTIONS.map((opt) => {
                  const active = draft.allergies.includes(opt);
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => toggleMulti(opt, draft.allergies, 'allergies', ['None'])}
                      className={`w-full min-h-[46px] px-4 rounded-2xl border text-left text-sm font-semibold flex items-center justify-between cursor-pointer ${
                        active
                          ? 'bg-[#8357E8]/12 border-[#8357E8] text-[var(--fc-text)]'
                          : 'bg-[var(--fc-surface-muted)] border-[var(--fc-border)] text-[var(--fc-text)]'
                      }`}
                    >
                      <span>{opt}</span>
                      <span
                        className={`w-5 h-5 rounded-md border flex items-center justify-center ${
                          active
                            ? 'bg-[#8357E8] border-[#8357E8] text-white'
                            : 'border-[var(--fc-border)] text-transparent'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </span>
                    </button>
                  );
                })}

              {activeEditor === 'mealsPerDay' &&
                MEALS_PER_DAY_OPTIONS.map((opt) => {
                  const active = draft.mealsPerDay === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setDraft((d) => ({ ...d, mealsPerDay: opt.value }));
                        setActiveEditor(null);
                      }}
                      className={`w-full min-h-[50px] px-4 rounded-2xl border text-left text-sm font-semibold flex items-center justify-between cursor-pointer ${
                        active
                          ? 'bg-[#8357E8]/12 border-[#8357E8] text-[var(--fc-text)]'
                          : 'bg-[var(--fc-surface-muted)] border-[var(--fc-border)] text-[var(--fc-text)]'
                      }`}
                    >
                      <span>{opt.label}</span>
                      {active && <Check className="w-4 h-4 text-[#8357E8]" />}
                    </button>
                  );
                })}

              {activeEditor === 'cuisine' &&
                CUISINE_OPTIONS.map((opt) => {
                  const active = draft.cuisine === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        setDraft((d) => ({ ...d, cuisine: opt }));
                        setActiveEditor(null);
                      }}
                      className={`w-full min-h-[46px] px-4 rounded-2xl border text-left text-sm font-semibold flex items-center justify-between cursor-pointer ${
                        active
                          ? 'bg-[#8357E8]/12 border-[#8357E8] text-[var(--fc-text)]'
                          : 'bg-[var(--fc-surface-muted)] border-[var(--fc-border)] text-[var(--fc-text)]'
                      }`}
                    >
                      <span>{opt}</span>
                      {active && <Check className="w-4 h-4 text-[#8357E8]" />}
                    </button>
                  );
                })}

              {activeEditor === 'medicalConditions' && (
                <>
                  {draft.customMedicalConditions.length > 0 && (
                    <div className="flex flex-wrap gap-2 pb-1">
                      {draft.customMedicalConditions.map((c) => (
                        <span
                          key={c}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#8357E8]/14 border border-[#8357E8]/50 text-xs font-semibold text-[var(--fc-text)]"
                        >
                          <span>{c}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setDraft((d) => ({
                                ...d,
                                customMedicalConditions: d.customMedicalConditions.filter(
                                  (item) => item !== c,
                                ),
                              }))
                            }
                            aria-label={`Remove ${c}`}
                            className="text-[#8357E8] hover:text-[var(--fc-text)] cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}

                  {MEDICAL_CONDITION_OPTIONS.map((opt) => {
                    const active = draft.medicalConditions.includes(opt);
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() =>
                          toggleMulti(opt, draft.medicalConditions, 'medicalConditions', [
                            'None',
                            'Prefer not to say',
                          ])
                        }
                        className={`w-full min-h-[46px] px-4 rounded-2xl border text-left text-sm font-semibold flex items-center justify-between cursor-pointer ${
                          active
                            ? 'bg-[#8357E8]/12 border-[#8357E8] text-[var(--fc-text)]'
                            : 'bg-[var(--fc-surface-muted)] border-[var(--fc-border)] text-[var(--fc-text)]'
                        }`}
                      >
                        <span>{opt}</span>
                        <span
                          className={`w-5 h-5 rounded-md border flex items-center justify-center ${
                            active
                              ? 'bg-[#8357E8] border-[#8357E8] text-white'
                              : 'border-[var(--fc-border)] text-transparent'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </span>
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => setShowCustomModal(true)}
                    className="w-full min-h-[46px] px-4 rounded-2xl border border-dashed border-[#8357E8]/50 bg-[var(--fc-surface-muted)] hover:border-[#8357E8] text-left text-sm font-semibold text-[#8357E8] dark:text-[#C4B5FD] flex items-center justify-between cursor-pointer"
                  >
                    <span>Add custom medical conditions</span>
                    <Plus className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setActiveEditor(null)}
              className="fc-btn-primary w-full min-h-[46px] text-sm font-semibold shrink-0 cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* Custom Medical Condition Sub-Modal */}
      {showCustomModal && (
        <div
          onClick={() => setShowCustomModal(false)}
          className="fixed inset-0 z-[65] bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-4 pb-[calc(16px+var(--fc-safe-bottom))] sm:pb-4 fc-backdrop-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm fc-card rounded-[28px] p-5 space-y-4 shadow-2xl fc-sheet-up"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-medium text-[var(--fc-text)]">
                Add Custom Medical Condition
              </h3>
              <button
                type="button"
                onClick={() => setShowCustomModal(false)}
                aria-label="Close"
                className="w-8 h-8 rounded-full bg-[var(--fc-surface-muted)] text-[var(--fc-text-secondary)] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              maxLength={60}
              value={customConditionInput}
              onChange={(e) => setCustomConditionInput(e.target.value)}
              placeholder="e.g. Endometriosis, Acid Reflux..."
              className="w-full min-h-[46px] px-3.5 rounded-xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] text-sm text-[var(--fc-text)] placeholder:text-[var(--fc-text-secondary)]/70 focus:outline-none focus:border-[#8357E8]"
            />
            <button
              type="button"
              disabled={!customConditionInput.trim()}
              onClick={() => {
                const trimmed = customConditionInput.trim();
                if (!trimmed) return;
                setDraft((d) => ({
                  ...d,
                  customMedicalConditions: d.customMedicalConditions.includes(trimmed)
                    ? d.customMedicalConditions
                    : [...d.customMedicalConditions, trimmed],
                  medicalConditions: d.medicalConditions.filter(
                    (c) => c !== 'None' && c !== 'Prefer not to say',
                  ),
                }));
                setCustomConditionInput('');
                setShowCustomModal(false);
              }}
              className="fc-btn-primary w-full min-h-[46px] disabled:opacity-40 text-sm font-semibold cursor-pointer"
            >
              Add Condition
            </button>
          </div>
        </div>
      )}

      {/* Unsaved Changes Confirmation Dialog */}
      {showUnsavedPrompt && (
        <div
          onClick={() => setShowUnsavedPrompt(false)}
          className="fixed inset-0 z-[70] bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-4 pb-[calc(16px+var(--fc-safe-bottom))] sm:pb-4 fc-backdrop-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm fc-card rounded-[28px] p-6 space-y-4 text-center shadow-2xl fc-sheet-up"
          >
            <div className="w-12 h-12 rounded-full bg-[#FF9E6D]/18 text-[#D96B38] dark:text-[#FF9E6D] flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h3 className="font-display text-xl text-[var(--fc-text)]">Unsaved Plan Changes</h3>
              <p className="text-xs text-[var(--fc-text-secondary)] leading-relaxed">
                Apply your updates so your daily targets ({previewTargets.calories} cal) and meal plan stay in sync?
              </p>
            </div>
            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setShowUnsavedPrompt(false);
                  setRebuildingPlan(true);
                }}
                className="fc-btn-primary w-full min-h-[46px] text-sm font-semibold cursor-pointer"
              >
                Update My Plan
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowUnsavedPrompt(false);
                  setDraft(prefs);
                  triggerClose();
                }}
                className="w-full min-h-[44px] rounded-full bg-[#E63946]/12 text-[#E63946] hover:bg-[#E63946]/18 text-xs font-semibold cursor-pointer"
              >
                Discard &amp; Leave
              </button>
              <button
                type="button"
                onClick={() => setShowUnsavedPrompt(false)}
                className="w-full min-h-[40px] text-xs font-semibold text-[var(--fc-text-secondary)] hover:text-[var(--fc-text)] cursor-pointer"
              >
                Keep Editing
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
