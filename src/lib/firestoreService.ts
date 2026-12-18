import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import type {
  DailyLog,
  FlowLevel,
  KickSession,
  LunaMessage,
  MealEntry,
  MealType,
  MoodLevel,
  UserProfile,
} from '../types';

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const VALID_FLOWS: FlowLevel[] = ['none', 'spotting', 'light', 'medium', 'heavy'];
const VALID_MOODS: MoodLevel[] = [
  'none',
  'calm',
  'happy',
  'energetic',
  'sensitive',
  'anxious',
  'irritable',
  'tired',
];
const VALID_MEAL_TYPES: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack'];

function clampNumber(val: number, min: number, max: number, round = false): number {
  const num = Number.isFinite(val) ? val : min;
  const clamped = Math.min(max, Math.max(min, num));
  return round ? Math.round(clamped) : Math.round(clamped * 10) / 10;
}

function sanitizeIsoDate(dateStr: string, fallback = '2026-01-01'): string {
  const trimmed = (dateStr || '').trim().slice(0, 10);
  return ISO_DATE_REGEX.test(trimmed) ? trimmed : fallback;
}

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      userId: String(d.userId || uid),
      displayName: String(d.displayName || 'Friend').slice(0, 100),
      trackingMode: d.trackingMode === 'pregnancy' ? 'pregnancy' : 'cycle',
      lastPeriodStart: sanitizeIsoDate(String(d.lastPeriodStart || '')),
      cycleLength: clampNumber(Number(d.cycleLength ?? 28), 20, 45, true),
      periodLength: clampNumber(Number(d.periodLength ?? 5), 2, 10, true),
      dueDate: typeof d.dueDate === 'string' && ISO_DATE_REGEX.test(d.dueDate) ? d.dueDate : '',
      calorieGoal: clampNumber(Number(d.calorieGoal ?? 2050), 1000, 4500, true),
      ironGoalMg: clampNumber(Number(d.ironGoalMg ?? 18), 5, 60),
      folateGoalMcg: clampNumber(Number(d.folateGoalMcg ?? 400), 100, 1200, true),
      magnesiumGoalMg: clampNumber(Number(d.magnesiumGoalMg ?? 320), 100, 800, true),
      waterGoalMl: clampNumber(Number(d.waterGoalMl ?? 2200), 500, 5000, true),
      dietaryPreference: String(d.dietaryPreference || 'Balanced Whole Foods').slice(0, 60),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserProfile(
  uid: string,
  profile: UserProfile,
  existsAlready: boolean,
): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  const coreFields = {
    displayName: (profile.displayName || 'Friend').trim().slice(0, 100),
    trackingMode: profile.trackingMode === 'pregnancy' ? 'pregnancy' : 'cycle',
    lastPeriodStart: sanitizeIsoDate(profile.lastPeriodStart),
    cycleLength: clampNumber(profile.cycleLength, 20, 45, true),
    periodLength: clampNumber(profile.periodLength, 2, 10, true),
    dueDate:
      profile.dueDate && ISO_DATE_REGEX.test(profile.dueDate) ? profile.dueDate.slice(0, 10) : '',
    calorieGoal: clampNumber(profile.calorieGoal, 1000, 4500, true),
    ironGoalMg: clampNumber(profile.ironGoalMg, 5, 60),
    folateGoalMcg: clampNumber(profile.folateGoalMcg, 100, 1200, true),
    magnesiumGoalMg: clampNumber(profile.magnesiumGoalMg, 100, 800, true),
    waterGoalMl: clampNumber(profile.waterGoalMl, 500, 5000, true),
    dietaryPreference: (profile.dietaryPreference || 'Balanced Whole Foods').trim().slice(0, 60),
    updatedAt: serverTimestamp(),
  };

  try {
    if (existsAlready) {
      await updateDoc(ref, coreFields);
    } else {
      await setDoc(ref, {
        userId: uid,
        ...coreFields,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, existsAlready ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function fetchDailyLogs(uid: string): Promise<Record<string, DailyLog>> {
  const path = `users/${uid}/dailyLogs`;
  try {
    const q = query(
      collection(db, 'users', uid, 'dailyLogs'),
      where('userId', '==', uid),
      limit(60),
    );
    const snap = await getDocs(q);
    const result: Record<string, DailyLog> = {};
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      const date = sanitizeIsoDate(String(d.date || docSnap.id));
      result[date] = {
        id: docSnap.id,
        userId: String(d.userId || uid),
        date,
        flow: VALID_FLOWS.includes(d.flow) ? d.flow : 'none',
        symptoms: Array.isArray(d.symptoms)
          ? d.symptoms.filter((s): s is string => typeof s === 'string').slice(0, 12)
          : [],
        mood: VALID_MOODS.includes(d.mood) ? d.mood : 'none',
        energy: clampNumber(Number(d.energy ?? 3), 1, 5, true),
        sleepHours: clampNumber(Number(d.sleepHours ?? 7.5), 0, 24),
        waterMl: clampNumber(Number(d.waterMl ?? 0), 0, 6000, true),
        notes: String(d.notes || '').slice(0, 600),
      };
    });
    return result;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveDailyLog(
  uid: string,
  entry: DailyLog,
  existsAlready: boolean,
): Promise<void> {
  const dateId = sanitizeIsoDate(entry.date);
  const path = `users/${uid}/dailyLogs/${dateId}`;
  const ref = doc(db, 'users', uid, 'dailyLogs', dateId);

  const sanitizedSymptoms = Array.from(
    new Set(
      (entry.symptoms || [])
        .map((s) => String(s).trim().slice(0, 40))
        .filter((s) => s.length > 0),
    ),
  ).slice(0, 12);

  const mutableFields = {
    flow: VALID_FLOWS.includes(entry.flow) ? entry.flow : 'none',
    symptoms: sanitizedSymptoms,
    mood: VALID_MOODS.includes(entry.mood) ? entry.mood : 'none',
    energy: clampNumber(entry.energy, 1, 5, true),
    sleepHours: clampNumber(entry.sleepHours, 0, 24),
    waterMl: clampNumber(entry.waterMl, 0, 6000, true),
    notes: (entry.notes || '').trim().slice(0, 600),
    updatedAt: serverTimestamp(),
  };

  try {
    if (existsAlready) {
      await updateDoc(ref, mutableFields);
    } else {
      await setDoc(ref, {
        userId: uid,
        date: dateId,
        ...mutableFields,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, existsAlready ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function fetchMeals(uid: string): Promise<MealEntry[]> {
  const path = `users/${uid}/meals`;
  try {
    const q = query(
      collection(db, 'users', uid, 'meals'),
      where('userId', '==', uid),
      limit(60),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          userId: String(d.userId || uid),
          date: sanitizeIsoDate(String(d.date || '')),
          mealType: VALID_MEAL_TYPES.includes(d.mealType) ? d.mealType : 'lunch',
          name: String(d.name || 'Meal').slice(0, 120),
          calories: clampNumber(Number(d.calories ?? 0), 0, 4000, true),
          proteinG: clampNumber(Number(d.proteinG ?? 0), 0, 300),
          carbsG: clampNumber(Number(d.carbsG ?? 0), 0, 500),
          fatG: clampNumber(Number(d.fatG ?? 0), 0, 250),
          ironMg: clampNumber(Number(d.ironMg ?? 0), 0, 100),
          folateMcg: clampNumber(Number(d.folateMcg ?? 0), 0, 2000, true),
          magnesiumMg: clampNumber(Number(d.magnesiumMg ?? 0), 0, 1000, true),
          calciumMg: clampNumber(Number(d.calciumMg ?? 0), 0, 2000, true),
          cycleNote: String(d.cycleNote || '').slice(0, 300),
        };
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createMealEntry(uid: string, meal: MealEntry): Promise<void> {
  const safeId = meal.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || `meal_${Date.now()}`;
  const path = `users/${uid}/meals/${safeId}`;
  const ref = doc(db, 'users', uid, 'meals', safeId);

  try {
    await setDoc(ref, {
      userId: uid,
      date: sanitizeIsoDate(meal.date),
      mealType: VALID_MEAL_TYPES.includes(meal.mealType) ? meal.mealType : 'lunch',
      name: (meal.name || 'Meal').trim().slice(0, 120),
      calories: clampNumber(meal.calories, 0, 4000, true),
      proteinG: clampNumber(meal.proteinG, 0, 300),
      carbsG: clampNumber(meal.carbsG, 0, 500),
      fatG: clampNumber(meal.fatG, 0, 250),
      ironMg: clampNumber(meal.ironMg, 0, 100),
      folateMcg: clampNumber(meal.folateMcg, 0, 2000, true),
      magnesiumMg: clampNumber(meal.magnesiumMg, 0, 1000, true),
      calciumMg: clampNumber(meal.calciumMg, 0, 2000, true),
      cycleNote: (meal.cycleNote || '').trim().slice(0, 300),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeMealEntry(uid: string, mealId: string): Promise<void> {
  const safeId = mealId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  const path = `users/${uid}/meals/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'meals', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchKickSessions(uid: string): Promise<KickSession[]> {
  const path = `users/${uid}/kickSessions`;
  try {
    const q = query(
      collection(db, 'users', uid, 'kickSessions'),
      where('userId', '==', uid),
      limit(30),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          userId: String(d.userId || uid),
          date: sanitizeIsoDate(String(d.date || '')),
          gestationalWeek: clampNumber(Number(d.gestationalWeek ?? 20), 1, 42, true),
          kickCount: clampNumber(Number(d.kickCount ?? 10), 1, 100, true),
          durationMinutes: clampNumber(Number(d.durationMinutes ?? 15), 0, 180, true),
          notes: String(d.notes || '').slice(0, 300),
        };
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createKickSession(uid: string, session: KickSession): Promise<void> {
  const safeId = session.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || `kick_${Date.now()}`;
  const path = `users/${uid}/kickSessions/${safeId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'kickSessions', safeId), {
      userId: uid,
      date: sanitizeIsoDate(session.date),
      gestationalWeek: clampNumber(session.gestationalWeek, 1, 42, true),
      kickCount: clampNumber(session.kickCount, 1, 100, true),
      durationMinutes: clampNumber(session.durationMinutes, 0, 180, true),
      notes: (session.notes || '').trim().slice(0, 300),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeKickSession(uid: string, sessionId: string): Promise<void> {
  const safeId = sessionId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  const path = `users/${uid}/kickSessions/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'kickSessions', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchLunaMessages(uid: string): Promise<LunaMessage[]> {
  const path = `users/${uid}/lunaMessages`;
  try {
    const q = query(
      collection(db, 'users', uid, 'lunaMessages'),
      where('userId', '==', uid),
      limit(40),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => {
        const d = docSnap.data();
        const tsMs =
          d.createdAt && typeof d.createdAt.toMillis === 'function'
            ? d.createdAt.toMillis()
            : 0;
        return {
          id: docSnap.id,
          userId: String(d.userId || uid),
          role: d.role === 'user' ? ('user' as const) : ('assistant' as const),
          content: String(d.content || '').slice(0, 4000),
          phaseContext: String(d.phaseContext || '').slice(0, 80),
          createdAtMs: tsMs,
        };
      })
      .sort((a, b) => (a.createdAtMs ?? 0) - (b.createdAtMs ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createLunaMessage(uid: string, msg: LunaMessage): Promise<void> {
  const safeId = msg.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || `msg_${Date.now()}`;
  const path = `users/${uid}/lunaMessages/${safeId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'lunaMessages', safeId), {
      userId: uid,
      role: msg.role === 'user' ? 'user' : 'assistant',
      content: (msg.content || '').trim().slice(0, 4000) || '...',
      phaseContext: (msg.phaseContext || 'Cycle').trim().slice(0, 80),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteAllUserData(uid: string): Promise<void> {
  const subcollections = ['dailyLogs', 'meals', 'kickSessions', 'lunaMessages'] as const;
  for (const sub of subcollections) {
    const path = `users/${uid}/${sub}`;
    try {
      const q = query(
        collection(db, 'users', uid, sub),
        where('userId', '==', uid),
        limit(500),
      );
      const snap = await getDocs(q);
      await Promise.all(snap.docs.map((docSnap) => deleteDoc(docSnap.ref)));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }

  const profilePath = `users/${uid}`;
  try {
    await deleteDoc(doc(db, 'users', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, profilePath);
  }
}

