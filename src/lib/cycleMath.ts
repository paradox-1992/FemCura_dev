import type {
  CyclePhaseId,
  CyclePhaseInfo,
  DailyLog,
  PastCycleRecord,
  PregnancyStageInfo,
  UserProfile,
} from '../types';

export const SYMPTOM_OPTIONS = [
  { id: 'cramps', label: 'Cramps' },
  { id: 'bloating', label: 'Bloating' },
  { id: 'headache', label: 'Headache' },
  { id: 'fatigue', label: 'Fatigue' },
  { id: 'backache', label: 'Lower Back Pain' },
  { id: 'tender_breasts', label: 'Tender Breasts' },
  { id: 'cravings', label: 'Cravings' },
  { id: 'acne', label: 'Breakouts' },
  { id: 'nausea', label: 'Nausea' },
  { id: 'insomnia', label: 'Restless Sleep' },
  { id: 'hot_flashes', label: 'Warm Flushes' },
  { id: 'clear_skin', label: 'Clear Skin' },
] as const;

export const MOOD_OPTIONS = [
  { id: 'calm', label: 'Calm' },
  { id: 'happy', label: 'Happy' },
  { id: 'energetic', label: 'Energetic' },
  { id: 'sensitive', label: 'Sensitive' },
  { id: 'anxious', label: 'Anxious' },
  { id: 'irritable', label: 'Irritable' },
  { id: 'tired', label: 'Tired' },
] as const;

export const DIETARY_PREFERENCES = [
  'Balanced Whole Foods',
  'Mediterranean',
  'Vegetarian',
  'Plant-Based',
  'Pescatarian',
  'Gluten-Free',
  'High-Protein',
  'Low-Glycemic',
] as const;

export function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidIsoDate(iso: string | undefined | null): iso is string {
  if (!iso || !ISO_DATE_RE.test(iso)) return false;
  const [y, m, d] = iso.split('-').map(Number);
  if (y < 1900 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(y, m - 1, d, 12, 0, 0);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

export function isPlaceholderName(name: string | undefined | null): boolean {
  const normalized = (name || '').trim().toLowerCase();
  return (
    normalized === '' ||
    normalized === 'maya' ||
    normalized === 'friend' ||
    normalized === 'member' ||
    normalized === 'guest'
  );
}

export function parseIsoDate(iso: string): Date {
  if (!isValidIsoDate(iso)) {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0);
  }
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0);
}

export function addDays(iso: string, days: number): string {
  const dt = parseIsoDate(iso);
  dt.setDate(dt.getDate() + (Number.isFinite(days) ? days : 0));
  return toIsoDate(dt);
}

export function diffDays(fromIso: string, toIso: string): number {
  const a = parseIsoDate(fromIso);
  const b = parseIsoDate(toIso);
  return Math.round((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24));
}

export function formatReadableDate(iso: string): string {
  return parseIsoDate(iso).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function getCycleVariationInfo(
  cycleLength: number,
  pastCycles: PastCycleRecord[],
): {
  variationDays: number;
  label: string;
  isNormal: boolean;
} {
  const lengths = [cycleLength, ...pastCycles.map((c) => c.cycleLength)].filter(
    (n) => Number.isFinite(n) && n >= 15 && n <= 65,
  );
  if (lengths.length < 2) {
    return { variationDays: 0, label: '0 days', isNormal: true };
  }
  const min = Math.min(...lengths);
  const max = Math.max(...lengths);
  const spread = max - min;
  return {
    variationDays: spread,
    label: spread === 0 ? '0 days' : `±${Math.max(1, Math.round(spread / 2))} days`,
    isNormal: spread <= 7,
  };
}

export function getLatePeriodInfo(
  lastPeriodStart: string,
  cycleLength: number,
  todayIso: string,
  dailyLogs: Record<string, DailyLog>,
): {
  isLate: boolean;
  lateDays: number;
  expectedStartIso: string;
} {
  const safeCycle = Math.min(45, Math.max(20, Math.round(cycleLength || 28)));
  const expectedStartIso = addDays(lastPeriodStart, safeCycle);
  const daysPastExpected = diffDays(expectedStartIso, todayIso);
  if (daysPastExpected < 0) {
    return { isLate: false, lateDays: 0, expectedStartIso };
  }
  // Check if any flow was logged on or after expectedStartIso up to todayIso
  for (let i = 0; i <= Math.min(daysPastExpected, 60); i++) {
    const checkIso = addDays(expectedStartIso, i);
    const log = dailyLogs[checkIso];
    if (log && log.flow !== 'none') {
      return { isLate: false, lateDays: 0, expectedStartIso };
    }
  }
  const lateDays = daysPastExpected + 1;
  return { isLate: lateDays >= 1 && lateDays <= 45, lateDays, expectedStartIso };
}

export function getCyclePhaseForDate(
  targetIso: string,
  lastPeriodStart: string,
  cycleLength: number,
  periodLength: number,
): CyclePhaseInfo {
  const safeCycle = Math.min(45, Math.max(20, Math.round(cycleLength || 28)));
  const safePeriod = Math.min(10, Math.max(2, Math.round(periodLength || 5)));

  const delta = diffDays(lastPeriodStart, targetIso);
  const zeroIndexed = ((delta % safeCycle) + safeCycle) % safeCycle;
  const dayInCycle = zeroIndexed + 1;
  const daysUntilNextPeriod = dayInCycle === 1 ? 0 : safeCycle - dayInCycle + 1;

  const ovulationDay = Math.max(safePeriod + 2, safeCycle - 14);
  const fertileWindowStart = Math.max(safePeriod + 1, ovulationDay - 4);
  const fertileWindowEnd = Math.min(safeCycle - 2, ovulationDay + 1);

  let id: CyclePhaseId;
  if (dayInCycle <= safePeriod) {
    id = 'menstrual';
  } else if (dayInCycle < ovulationDay - 1) {
    id = 'follicular';
  } else if (dayInCycle <= ovulationDay + 1) {
    id = 'ovulation';
  } else {
    id = 'luteal';
  }

  let fertilityLabel: 'Low' | 'Medium' | 'Peak' = 'Low';
  let pregnancyChanceText = 'Very Low (Less than 1%) - Not a fertile phase';

  if (dayInCycle === ovulationDay || dayInCycle === ovulationDay - 1) {
    fertilityLabel = 'Peak';
    pregnancyChanceText = 'Peak (~75-80%) - Most fertile day of the cycle!';
  } else if (dayInCycle >= fertileWindowStart && dayInCycle < ovulationDay - 1) {
    fertilityLabel = 'Medium';
    pregnancyChanceText = 'High (~35-40%) - Peak fertility approaching!';
  } else if (dayInCycle === ovulationDay + 1) {
    fertilityLabel = 'Medium';
    pregnancyChanceText = 'Moderate (~20-25%) - Ovulation window closing';
  } else if (dayInCycle > safePeriod && dayInCycle < fertileWindowStart) {
    fertilityLabel = 'Low';
    pregnancyChanceText = 'Low (~5-10%) - Building up to fertile window';
  }

  const phaseDetails: Record<
    CyclePhaseId,
    {
      name: string;
      shortName: string;
      color: string;
      softBg: string;
      borderTint: string;
      headline: string;
      nutritionFocus: string;
      recommendedFoods: string[];
      movementTip: string;
    }
  > = {
    menstrual: {
      name: 'Menstrual Phase',
      shortName: 'Menstrual',
      color: '#B8336A',
      softBg: '#FDF2F6',
      borderTint: '#F2CAD9',
      headline: 'Restorative recovery & iron replenishment',
      nutritionFocus:
        'Emphasize bioavailable iron paired with vitamin C, omega-3 fatty acids, and warming mineral-rich meals.',
      recommendedFoods: ['Red lentils & spinach', 'Wild salmon', 'Dark cacao', 'Roasted beets & ginger'],
      movementTip: 'Gentle walking, restorative stretching, and low-impact mobility.',
    },
    follicular: {
      name: 'Follicular Phase',
      shortName: 'Follicular',
      color: '#2E7D6F',
      softBg: '#F0F8F6',
      borderTint: '#C4E4DD',
      headline: 'Rising estrogen & fresh daily stamina',
      nutritionFocus:
        'Focus on folate-rich greens, quality protein, fermented foods, and sprouted grains as energy climbs.',
      recommendedFoods: ['Asparagus & edamame', 'Avocado & eggs', 'Pumpkin seeds', 'Kefir & greens'],
      movementTip: 'Strength training, brisk cardio, and skill-building sessions.',
    },
    ovulation: {
      name: 'Ovulation Window',
      shortName: 'Ovulation',
      color: '#B87324',
      softBg: '#FDF7EE',
      borderTint: '#EED7B4',
      headline: 'Peak hormone surge & highest vitality',
      nutritionFocus:
        'Include fiber-rich cruciferous vegetables, zinc, antioxidant berries, and consistent electrolyte hydration.',
      recommendedFoods: ['Quinoa & chickpeas', 'Broccoli & greens', 'Fresh berries', 'Almonds & sesame'],
      movementTip: 'Higher-intensity intervals, endurance workouts, or active outdoor sessions.',
    },
    luteal: {
      name: 'Luteal Phase',
      shortName: 'Luteal',
      color: '#6B5CA5',
      softBg: '#F5F3FA',
      borderTint: '#D8D1EE',
      headline: 'Progesterone balance & steady blood sugar',
      nutritionFocus:
        'Support comfort and reduce cravings with magnesium, vitamin B6, and slow-release complex carbohydrates.',
      recommendedFoods: ['Sweet potato', 'Sunflower seeds', 'Lean poultry or legumes', 'Leafy greens'],
      movementTip: 'Pilates, moderate resistance work, and earlier evening wind-down.',
    },
  };

  return {
    id,
    ...phaseDetails[id],
    dayInCycle,
    daysUntilNextPeriod,
    ovulationDay,
    fertileWindowStart,
    fertileWindowEnd,
    fertilityLabel,
    pregnancyChanceText,
  };
}

const GESTATION_STAGES: Array<{
  maxWeek: number;
  stageLabel: string;
  lengthCm: string;
  milestone: string;
  nutritionFocus: string;
  foods: string[];
}> = [
  {
    maxWeek: 8,
    stageLabel: 'Early Embryonic',
    lengthCm: '1.6 cm',
    milestone: 'Early neural tube closure, limb buds, and rhythmic cardiac activity develop rapidly.',
    nutritionFocus: 'Target 600 mcg daily folate and smaller vitamin B6-rich meals for digestive comfort.',
    foods: ['Lentils & spinach', 'Oats & bananas', 'Ginger infusion', 'Whole grains'],
  },
  {
    maxWeek: 13,
    stageLabel: 'Late First Trimester',
    lengthCm: '7.4 cm',
    milestone: 'Primary organ structures are formed and subtle reflex movements begin.',
    nutritionFocus: 'Keep folate, choline, and steady fluid intake consistent as placental circulation matures.',
    foods: ['Eggs & avocado', 'Asparagus', 'Plain yogurt', 'Citrus fruits'],
  },
  {
    maxWeek: 20,
    stageLabel: 'Mid Second Trimester',
    lengthCm: '25.6 cm',
    milestone: 'Auditory structures respond to sound and early fetal movements may become noticeable.',
    nutritionFocus: 'Step up iron (27 mg/day) and calcium (1,000 mg/day) to support growing blood volume.',
    foods: ['White beans & greens', 'Wild salmon', 'Tofu or yogurt', 'Bell peppers'],
  },
  {
    maxWeek: 27,
    stageLabel: 'Late Second Trimester',
    lengthCm: '36.6 cm',
    milestone: 'Lung maturation progresses and sleep-wake movement patterns become more regular.',
    nutritionFocus: 'Pair iron sources with vitamin C and include DHA omega-3 fats for neural development.',
    foods: ['Salmon & walnuts', 'Red lentil bowls', 'Pumpkin seeds', 'Berries'],
  },
  {
    maxWeek: 34,
    stageLabel: 'Early Third Trimester',
    lengthCm: '45.0 cm',
    milestone: 'Steady weight gain, rhythmic breathing practice, and coordinated movement cycles continue.',
    nutritionFocus: 'Choose protein-dense smaller meals paired with magnesium and dietary fiber for comfort.',
    foods: ['Quinoa & black beans', 'Nut butter & apples', 'Sweet potatoes', 'Spinach'],
  },
  {
    maxWeek: 42,
    stageLabel: 'Full-Term Window',
    lengthCm: '50.5 cm',
    milestone: 'Respiratory maturity is complete as the baby prepares for arrival.',
    nutritionFocus: 'Maintain steady hydration, iron stores, and gentle slow-release energy foods.',
    foods: ['Dates & walnuts', 'Warm broths', 'Oats & hemp seeds', 'Citrus salads'],
  },
];

export function getPregnancyStage(targetIso: string, dueDateIso: string, lastPeriodStart: string): PregnancyStageInfo {
  const effectiveDueDate =
    dueDateIso && /^\d{4}-\d{2}-\d{2}$/.test(dueDateIso) ? dueDateIso : addDays(lastPeriodStart, 280);
  const daysRemaining = diffDays(targetIso, effectiveDueDate);
  const elapsedDays = Math.min(294, Math.max(7, 280 - daysRemaining));
  const gestationalWeek = Math.min(42, Math.max(1, Math.floor(elapsedDays / 7)));
  const gestationalDay = elapsedDays % 7;

  const trimester: 1 | 2 | 3 = gestationalWeek <= 13 ? 1 : gestationalWeek <= 27 ? 2 : 3;
  const stage =
    GESTATION_STAGES.find((s) => gestationalWeek <= s.maxWeek) ??
    GESTATION_STAGES[GESTATION_STAGES.length - 1];

  return {
    gestationalWeek,
    gestationalDay,
    trimester,
    daysRemaining: Math.max(0, daysRemaining),
    dueDateFormatted: parseIsoDate(effectiveDueDate).toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }),
    babySize: stage.stageLabel,
    babyLengthCm: stage.lengthCm,
    milestone: stage.milestone,
    nutritionFocus: stage.nutritionFocus,
    recommendedFoods: stage.foods,
  };
}

export function buildDefaultProfile(userId: string, displayName: string): UserProfile {
  const today = toIsoDate(new Date());
  const defaultPeriodStart = addDays(today, -11);
  const defaultDueDate = addDays(today, 126);
  return {
    userId,
    displayName: displayName || 'Friend',
    trackingMode: 'cycle',
    lastPeriodStart: defaultPeriodStart,
    cycleLength: 28,
    periodLength: 5,
    dueDate: defaultDueDate,
    calorieGoal: 2050,
    ironGoalMg: 18,
    folateGoalMcg: 400,
    magnesiumGoalMg: 320,
    waterGoalMl: 2200,
    dietaryPreference: 'Balanced Whole Foods',
  };
}
