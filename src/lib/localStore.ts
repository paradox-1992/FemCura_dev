import { DEFAULT_NUTRITION_PREFS } from '../data/nutritionPrograms';
import { buildDefaultProfile } from './cycleMath';
import type {
  DailyLog,
  KickSession,
  LunaMessage,
  MealEntry,
  MedicalReportRecord,
  NutritionPreferences,
  PastCycleRecord,
  ReminderPrefs,
  UserGoal,
  UserProfile,
} from '../types';

export const ONBOARDING_STORAGE_KEY = 'femverse_onboarding_complete_v1';
export const FITNESS_NOTIFY_KEY = 'femcura_fitness_notify_v1';
export const FEEDBACK_STORAGE_KEY = 'femcura_app_feedback_v1';

const LEGACY_KEYS = {
  pastCycles: 'femverse_past_cycles_v1',
  reports: 'femverse_medical_reports_v1',
  goal: 'femverse_user_goal_v1',
  reminders: 'femverse_reminders_v1',
  nutritionPrefs: 'femverse_nutrition_prefs_v1',
} as const;

export const DEFAULT_REMINDERS: ReminderPrefs = {
  periodReminder: true,
  ovulationAlert: true,
  dailyCheckIn: false,
  prenatalVitamin: true,
};

function scopedKey(scope: string, name: string): string {
  return `femcura_${scope}_${name}_v1`;
}

function readJson<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota / private mode failures
  }
}

function removeKey(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // ignore
  }
}

export interface ScopedAccountBundle {
  nutritionPrefs: NutritionPreferences;
  userGoal: UserGoal;
  reminders: ReminderPrefs;
  pastCycles: PastCycleRecord[];
  reports: MedicalReportRecord[];
}

export function loadScopedAccountBundle(scope: string): ScopedAccountBundle {
  const isGuest = scope === 'guest';

  const savedNutrition =
    readJson<Partial<NutritionPreferences>>(scopedKey(scope, 'nutrition_prefs')) ??
    (isGuest ? readJson<Partial<NutritionPreferences>>(LEGACY_KEYS.nutritionPrefs) : null);

  const savedGoalRaw =
    readJson<string>(scopedKey(scope, 'goal')) ??
    (isGuest ? window.localStorage.getItem(LEGACY_KEYS.goal) : null);

  const userGoal: UserGoal =
    savedGoalRaw === 'track_periods' ||
    savedGoalRaw === 'get_pregnant' ||
    savedGoalRaw === 'track_pregnancy'
      ? savedGoalRaw
      : 'track_periods';

  const savedReminders =
    readJson<Partial<ReminderPrefs>>(scopedKey(scope, 'reminders')) ??
    (isGuest ? readJson<Partial<ReminderPrefs>>(LEGACY_KEYS.reminders) : null);

  const savedPastCycles =
    readJson<PastCycleRecord[]>(scopedKey(scope, 'past_cycles')) ??
    (isGuest ? readJson<PastCycleRecord[]>(LEGACY_KEYS.pastCycles) : null);

  const savedReports =
    readJson<MedicalReportRecord[]>(scopedKey(scope, 'reports')) ??
    (isGuest ? readJson<MedicalReportRecord[]>(LEGACY_KEYS.reports) : null);

  return {
    nutritionPrefs: savedNutrition
      ? { ...DEFAULT_NUTRITION_PREFS, ...savedNutrition }
      : { ...DEFAULT_NUTRITION_PREFS },
    userGoal,
    reminders: savedReminders
      ? { ...DEFAULT_REMINDERS, ...savedReminders }
      : { ...DEFAULT_REMINDERS },
    pastCycles: Array.isArray(savedPastCycles) ? savedPastCycles : [],
    reports: Array.isArray(savedReports) ? savedReports : [],
  };
}

export function saveScopedNutritionPrefs(scope: string, prefs: NutritionPreferences): void {
  writeJson(scopedKey(scope, 'nutrition_prefs'), prefs);
}

export function saveScopedGoal(scope: string, goal: UserGoal): void {
  writeJson(scopedKey(scope, 'goal'), goal);
}

export function saveScopedReminders(scope: string, reminders: ReminderPrefs): void {
  writeJson(scopedKey(scope, 'reminders'), reminders);
}

export function saveScopedPastCycles(scope: string, records: PastCycleRecord[]): void {
  writeJson(scopedKey(scope, 'past_cycles'), records);
}

export function saveScopedReports(scope: string, records: MedicalReportRecord[]): void {
  writeJson(scopedKey(scope, 'reports'), records);
}

export interface GuestHealthData {
  profile: UserProfile;
  dailyLogs: Record<string, DailyLog>;
  meals: MealEntry[];
  kickSessions: KickSession[];
  lunaMessages: LunaMessage[];
}

export function loadGuestHealthData(): GuestHealthData {
  const defaultProfile = buildDefaultProfile('local_preview', 'Friend');
  const savedProfile = readJson<Partial<UserProfile>>(scopedKey('guest', 'profile'));
  const savedLogs = readJson<Record<string, DailyLog>>(scopedKey('guest', 'daily_logs'));
  const savedMeals = readJson<MealEntry[]>(scopedKey('guest', 'meals'));
  const savedKicks = readJson<KickSession[]>(scopedKey('guest', 'kick_sessions'));
  const savedChat = readJson<LunaMessage[]>(scopedKey('guest', 'luna_messages'));

  return {
    profile: savedProfile ? { ...defaultProfile, ...savedProfile } : defaultProfile,
    dailyLogs: savedLogs && typeof savedLogs === 'object' ? savedLogs : {},
    meals: Array.isArray(savedMeals) ? savedMeals : [],
    kickSessions: Array.isArray(savedKicks) ? savedKicks : [],
    lunaMessages: Array.isArray(savedChat) ? savedChat : [],
  };
}

export function saveGuestProfile(profile: UserProfile): void {
  writeJson(scopedKey('guest', 'profile'), profile);
}

export function saveGuestDailyLogs(logs: Record<string, DailyLog>): void {
  writeJson(scopedKey('guest', 'daily_logs'), logs);
}

export function saveGuestMeals(meals: MealEntry[]): void {
  writeJson(scopedKey('guest', 'meals'), meals);
}

export function saveGuestKickSessions(sessions: KickSession[]): void {
  writeJson(scopedKey('guest', 'kick_sessions'), sessions);
}

export function saveGuestLunaMessages(messages: LunaMessage[]): void {
  writeJson(scopedKey('guest', 'luna_messages'), messages);
}

export function clearScopedAccountData(scope: string): void {
  const suffixes = [
    'nutrition_prefs',
    'goal',
    'reminders',
    'past_cycles',
    'reports',
    'profile',
    'daily_logs',
    'meals',
    'kick_sessions',
    'luna_messages',
  ];
  for (const suffix of suffixes) {
    removeKey(scopedKey(scope, suffix));
  }
  if (scope === 'guest') {
    for (const legacyKey of Object.values(LEGACY_KEYS)) {
      removeKey(legacyKey);
    }
  }
}

export interface StoredAppFeedback {
  stars: number;
  text: string;
  savedAt: string;
}

export function loadStoredFeedback(): StoredAppFeedback | null {
  return readJson<StoredAppFeedback>(FEEDBACK_STORAGE_KEY);
}

export function saveStoredFeedback(feedback: StoredAppFeedback): void {
  writeJson(FEEDBACK_STORAGE_KEY, feedback);
}
