/**
 * Security Rules Specification Tests (Dirty Dozen Verification Matrix)
 * Verifies every adversarial payload defined in security_spec.md against
 * FemVerse's Firestore Security Rules invariants.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Profile Read',
    operation: 'get',
    path: '/users/alice',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified Email Profile Create',
    operation: 'create',
    path: '/users/alice',
    auth: { uid: 'alice', email_verified: false },
    payload: { userId: 'alice', displayName: 'Alice' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-User Profile Read',
    operation: 'get',
    path: '/users/alice',
    auth: { uid: 'bob', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow Field Injection on Create',
    operation: 'create',
    path: '/users/alice',
    auth: { uid: 'alice', email_verified: true },
    payload: { userId: 'alice', displayName: 'Alice', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Identity Spoofing in Meal Create',
    operation: 'create',
    path: '/users/alice/meals/meal_1',
    auth: { uid: 'alice', email_verified: true },
    payload: { userId: 'bob', date: '2026-12-16', mealType: 'lunch', name: 'Salad' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Orphaned DailyLog Write Without Parent User',
    operation: 'create',
    path: '/users/charlie/dailyLogs/2026-12-16',
    auth: { uid: 'charlie', email_verified: true },
    payload: { userId: 'charlie', date: '2026-12-16', flow: 'none', symptoms: [] },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Document ID Poisoning',
    operation: 'create',
    path: '/users/alice/meals/invalid id with spaces$$$',
    auth: { uid: 'alice', email_verified: true },
    payload: { userId: 'alice', date: '2026-12-16', mealType: 'snack', name: 'Apple' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Client-Forged CreatedAt Timestamp',
    operation: 'create',
    path: '/users/alice/meals/meal_2',
    auth: { uid: 'alice', email_verified: true },
    payload: { userId: 'alice', date: '2026-12-16', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Immutable Date Field Mutation on DailyLog Update',
    operation: 'update',
    path: '/users/alice/dailyLogs/2026-12-16',
    auth: { uid: 'alice', email_verified: true },
    payload: { date: '2026-12-17' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Symptom Array Exceeding Max 12 Items',
    operation: 'update',
    path: '/users/alice/dailyLogs/2026-12-16',
    auth: { uid: 'alice', email_verified: true },
    payload: {
      symptoms: Array.from({ length: 15 }, (_, i) => `symptom_${i}`),
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Value Poisoning on Calorie Goal Type',
    operation: 'update',
    path: '/users/alice',
    auth: { uid: 'alice', email_verified: true },
    payload: { calorieGoal: 'unlimited' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Blanket Directory List on Users Collection',
    operation: 'list',
    path: '/users',
    auth: { uid: 'alice', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
];
