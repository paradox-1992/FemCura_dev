export type TrackingMode = 'cycle' | 'pregnancy';
export type UserGoal = 'track_periods' | 'get_pregnant' | 'track_pregnancy';
export type CyclePhaseId = 'menstrual' | 'follicular' | 'ovulation' | 'luteal';
export type FlowLevel = 'none' | 'spotting' | 'light' | 'medium' | 'heavy';
export type MoodLevel =
  | 'none'
  | 'calm'
  | 'happy'
  | 'energetic'
  | 'sensitive'
  | 'anxious'
  | 'irritable'
  | 'tired';
export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';
export type NavTab = 'home' | 'periods' | 'chat' | 'insights' | 'nutrition' | 'pregnancy';

export interface PastCycleRecord {
  id: string;
  startDate: string; // YYYY-MM-DD
  periodLength: number; // 2-12
  cycleLength: number; // 20-55
}

export interface MedicalReportRecord {
  id: string;
  title: string;
  category: 'Ultrasound' | 'Blood Panel' | 'Ob-Gyn Visit' | 'Hormone Lab' | 'Other';
  date: string; // YYYY-MM-DD
  notes: string;
}

export interface ReminderPrefs {
  periodReminder: boolean;
  ovulationAlert: boolean;
  dailyCheckIn: boolean;
  prenatalVitamin: boolean;
}

export interface UserProfile {
  userId: string;
  displayName: string;
  trackingMode: TrackingMode;
  lastPeriodStart: string; // YYYY-MM-DD
  cycleLength: number; // 20-45
  periodLength: number; // 2-10
  dueDate: string; // YYYY-MM-DD or ''
  calorieGoal: number;
  ironGoalMg: number;
  folateGoalMcg: number;
  magnesiumGoalMg: number;
  waterGoalMl: number;
  dietaryPreference: string;
}

export interface DailyLog {
  id?: string;
  userId: string;
  date: string; // YYYY-MM-DD
  flow: FlowLevel;
  symptoms: string[];
  mood: MoodLevel;
  energy: number; // 1-5
  sleepHours: number; // 0-24
  waterMl: number; // 0-6000
  notes: string;
}

export interface MealEntry {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD
  mealType: MealType;
  name: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  ironMg: number;
  folateMcg: number;
  magnesiumMg: number;
  calciumMg: number;
  cycleNote: string;
}

export interface KickSession {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD
  gestationalWeek: number;
  kickCount: number;
  durationMinutes: number;
  notes: string;
  createdAtLabel?: string;
}

export interface LunaMessage {
  id: string;
  userId: string;
  role: 'user' | 'assistant';
  content: string;
  phaseContext: string;
  createdAtMs?: number;
}

export interface GeneratedMealPlanItem {
  mealType: MealType;
  name: string;
  ingredients: string[];
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  ironMg: number;
  folateMcg: number;
  magnesiumMg: number;
  calciumMg: number;
  cycleNote: string;
}

export interface GeneratedMealPlan {
  focusSummary: string;
  keyNutrients: string[];
  meals: GeneratedMealPlanItem[];
}

export interface CyclePhaseInfo {
  id: CyclePhaseId;
  name: string;
  shortName: string;
  color: string;
  softBg: string;
  borderTint: string;
  dayInCycle: number;
  daysUntilNextPeriod: number;
  ovulationDay: number;
  fertileWindowStart: number;
  fertileWindowEnd: number;
  fertilityLabel: 'Low' | 'Medium' | 'Peak';
  pregnancyChanceText: string;
  headline: string;
  nutritionFocus: string;
  recommendedFoods: string[];
  movementTip: string;
}

export interface PregnancyStageInfo {
  gestationalWeek: number;
  gestationalDay: number;
  trimester: 1 | 2 | 3;
  daysRemaining: number;
  dueDateFormatted: string;
  babySize: string;
  babyLengthCm: string;
  milestone: string;
  nutritionFocus: string;
  recommendedFoods: string[];
}

export interface InsightArticle {
  id: string;
  title: string;
  category: string;
  tab: 'forYou' | 'periods' | 'pregnancy' | 'nutrition' | 'both';
  readMinutes: number;
  summary: string;
  artStyle: 'lotus' | 'waves' | 'botanical' | 'orbit' | 'harmony' | 'crest' | 'bloom' | 'pulse';
  palette: {
    bgFrom: string;
    bgTo: string;
    accent: string;
    secondary: string;
  };
  sections: Array<{
    heading: string;
    paragraphs: string[];
    bullets?: string[];
  }>;
  lunaPrompt: string;
}

export type ActivityLevelId =
  | 'sedentary'
  | 'lightly_active'
  | 'moderately_active'
  | 'very_active'
  | 'not_sure';

export interface NutritionPreferences {
  nutritionEnabled: boolean;
  healthEnabled: boolean;
  wellnessGoal: string;
  dietType: string;
  activityLevel: ActivityLevelId;
  allergies: string[];
  medicalConditions: string[];
  customMedicalConditions: string[];
  heightCm: number;
  weightKg: number;
  mealsPerDay: 2 | 3 | 4 | 5;
  cuisine: string;
  activeProgramId: string | null;
  age: number;
}

export interface MacroTargets {
  calories: number;
  carbsG: number;
  fatG: number;
  proteinG: number;
}

export interface PlannedMealRecipe {
  id: string;
  slotLabel: string; // e.g. Breakfast, Lunch, Snack, Dinner, Evening Snack
  mealType: MealType;
  name: string;
  calories: number;
  carbsG: number;
  proteinG: number;
  fatG: number;
  ironMg: number;
  folateMcg: number;
  magnesiumMg: number;
  calciumMg: number;
  ingredients: string[];
  recipeSteps: string[];
  cycleNote: string;
  imageTone: 'emerald' | 'amber' | 'rose' | 'violet' | 'sky';
}

export interface NutritionProgram {
  id: string;
  title: string;
  shortTitle: string;
  durationLabel: string;
  focusTag: string;
  description: string;
  whatYouGet: string[];
  quote: string;
  dos: string[];
  donts: string[];
  palette: {
    from: string;
    to: string;
    accent: string;
  };
  artKind: 'bowl' | 'leaf' | 'berries' | 'citrus' | 'herbs' | 'grain';
}

