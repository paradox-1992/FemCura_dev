import { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  AlertTriangle,
  ArrowLeft,
  Baby,
  BarChart3,
  Bell,
  CalendarDays,
  Check,
  Cloud,
  Droplet,
  Gem,
  Home,
  LogOut,
  MessageCircleHeart,
  Settings,
  Sparkles,
  Utensils,
  X,
} from 'lucide-react';
import {
  addDays,
  buildDefaultProfile,
  getCyclePhaseForDate,
  getPregnancyStage,
  isPlaceholderName,
  isValidIsoDate,
  parseIsoDate,
  SYMPTOM_OPTIONS,
  toIsoDate,
} from './lib/cycleMath';
import { auth, formatAuthError, signInWithGoogle, signOutUser } from './lib/firebase';
import { dispatchBackHandler } from './lib/backHandler';
import { initTouchDragScroll } from './lib/touchDragScroll';
import { useThemeMode } from './lib/themeMode';
import { FEMCURA_MEDIA } from './lib/femcuraMedia';
import {
  clearScopedAccountData,
  DEFAULT_REMINDERS,
  loadGuestHealthData,
  loadScopedAccountBundle,
  ONBOARDING_STORAGE_KEY,
  saveGuestDailyLogs,
  saveGuestKickSessions,
  saveGuestLunaMessages,
  saveGuestMeals,
  saveGuestProfile,
  saveScopedGoal,
  saveScopedNutritionPrefs,
  saveScopedPastCycles,
  saveScopedReminders,
  saveScopedReports,
} from './lib/localStore';
import {
  createKickSession,
  createLunaMessage,
  createMealEntry,
  deleteAllUserData,
  fetchDailyLogs,
  fetchKickSessions,
  fetchLunaMessages,
  fetchMeals,
  fetchUserProfile,
  removeKickSession,
  removeMealEntry,
  saveDailyLog,
  saveUserProfile,
} from './lib/firestoreService';
import { FemVerseLogo } from './components/FemVerseLogo';
import { GoogleSignInButton } from './components/GoogleSignInButton';
import { OnboardingFlow, type OnboardingResult } from './components/OnboardingFlow';
import { HomeDashboardView } from './components/HomeDashboardView';
import { PeriodsHomeView } from './components/PeriodsHomeView';
import { PeriodCalendarSheet } from './components/PeriodCalendarSheet';
import { CycleDetailOverlay } from './components/CycleAnalysisSection';
import { NutritionView } from './components/NutritionView';
import { LunaAssistantView } from './components/LunaAssistantView';
import { InsightsView } from './components/InsightsView';
import { PregnancyView } from './components/PregnancyView';
import { PregnancyGrowthExplorer } from './components/PregnancyGrowthExplorer';
import { SettingsView } from './components/SettingsView';
import { MyReportsView } from './components/MyReportsView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { calculateMacroTargets, DEFAULT_NUTRITION_PREFS } from './data/nutritionPrograms';
import type {
  DailyLog,
  KickSession,
  LunaMessage,
  MealEntry,
  MedicalReportRecord,
  NavTab,
  NutritionPreferences,
  NutritionProgram,
  PastCycleRecord,
  ReminderPrefs,
  UserGoal,
  UserProfile,
} from './types';

function extractGoogleFirstName(user: User | null): string | null {
  const raw = user?.displayName?.trim();
  if (!raw) return null;
  const first = raw.split(/\s+/)[0];
  return first && first.length > 0 ? first : null;
}

function FemVerseWorkspace() {
  const [todayIso, setTodayIso] = useState<string>(() => toIsoDate(new Date()));
  const prevTodayRef = useRef(todayIso);
  const [showOnboarding, setShowOnboarding] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(ONBOARDING_STORAGE_KEY) !== 'true';
    } catch {
      return true;
    }
  });
  const [showCompanionTip, setShowCompanionTip] = useState<boolean>(false);

  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [previousTab, setPreviousTab] = useState<NavTab>('home');
  const [navDirection, setNavDirection] = useState<'forward' | 'backward' | 'rise'>('rise');
  const [selectedDate, setSelectedDate] = useState<string>(todayIso);
  const [openCheckInOnPeriods, setOpenCheckInOnPeriods] = useState(false);

  // Overlays & Full-Screen Flows matching the Android reference app
  const [calendarSheetState, setCalendarSheetState] = useState<{
    open: boolean;
    focusDate: string;
    editMode: boolean;
  }>({ open: false, focusDate: todayIso, editMode: false });
  const { themeMode, setThemeMode } = useThemeMode();
  const [showFemCuraPlus, setShowFemCuraPlus] = useState(false);
  const [selectedPlusPlan, setSelectedPlusPlan] = useState<'yearly' | 'six_month' | 'monthly'>('yearly');

  const [showCycleDetail, setShowCycleDetail] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [closingSettings, setClosingSettings] = useState(false);
  const settingsCloseTimerRef = useRef<number | null>(null);
  const [showReports, setShowReports] = useState(false);
  const [growthExplorerWeek, setGrowthExplorerWeek] = useState<number | null>(null);
  const [showRemindersSheet, setShowRemindersSheet] = useState(false);
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(null);
  const [pendingLunaPrompt, setPendingLunaPrompt] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [calorieExceededModal, setCalorieExceededModal] = useState<{
    open: boolean;
    exceededBy: number;
  }>({ open: false, exceededBy: 0 });
  const [nutritionInitialScreen, setNutritionInitialScreen] = useState<'logged' | 'report' | null>(
    null,
  );
  const [pregnancySetupOpen, setPregnancySetupOpen] = useState(false);
  const [pregnancySetupBasis, setPregnancySetupBasis] = useState<'dueDate' | 'lmp'>('dueDate');
  const [pregnancySetupDate, setPregnancySetupDate] = useState<string>(() => addDays(todayIso, 140));
  const [pregnancySetupError, setPregnancySetupError] = useState('');

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profileExistsInDb, setProfileExistsInDb] = useState(false);
  const [loadingCloud, setLoadingCloud] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState('');

  const initialGuestData = useMemo(() => loadGuestHealthData(), []);
  const initialGuestBundle = useMemo(() => loadScopedAccountBundle('guest'), []);

  const [profile, setProfile] = useState<UserProfile>(() => initialGuestData.profile);
  const [nutritionPrefs, setNutritionPrefs] = useState<NutritionPreferences>(
    () => initialGuestBundle.nutritionPrefs,
  );
  const [userGoal, setUserGoal] = useState<UserGoal>(() => initialGuestBundle.userGoal);
  const [reminders, setReminders] = useState<ReminderPrefs>(() => initialGuestBundle.reminders);
  const [pastCycles, setPastCycles] = useState<PastCycleRecord[]>(
    () => initialGuestBundle.pastCycles,
  );
  const [reports, setReports] = useState<MedicalReportRecord[]>(() => initialGuestBundle.reports);

  const [dailyLogs, setDailyLogs] = useState<Record<string, DailyLog>>(
    () => initialGuestData.dailyLogs,
  );
  const [meals, setMeals] = useState<MealEntry[]>(() => initialGuestData.meals);
  const [kickSessions, setKickSessions] = useState<KickSession[]>(
    () => initialGuestData.kickSessions,
  );
  const [lunaMessages, setLunaMessages] = useState<LunaMessage[]>(
    () => initialGuestData.lunaMessages,
  );
  const [savingLog, setSavingLog] = useState(false);

  const storageScope = user?.uid ?? 'guest';

  function showToast(message: string) {
    setToastMessage(message);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === message ? null : prev));
    }, 2800);
  }

  // Reactive midnight rollover so dates never go stale overnight
  useEffect(() => {
    const syncToday = () => {
      const nextToday = toIsoDate(new Date());
      if (nextToday !== prevTodayRef.current) {
        const previousToday = prevTodayRef.current;
        prevTodayRef.current = nextToday;
        setTodayIso(nextToday);
        setSelectedDate((current) => (current === previousToday ? nextToday : current));
      }
    };
    const interval = window.setInterval(syncToday, 60_000);
    window.addEventListener('focus', syncToday);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') syncToday();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', syncToday);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (firebaseUser) {
        const googleFirst = extractGoogleFirstName(firebaseUser);
        if (googleFirst) {
          setProfile((prev) =>
            isPlaceholderName(prev.displayName)
              ? { ...prev, userId: firebaseUser.uid, displayName: googleFirst }
              : { ...prev, userId: firebaseUser.uid },
          );
        }
      }
    });
    return unsubscribe;
  }, []);

  // Load account-scoped local preferences/reports/past cycles whenever auth scope changes
  useEffect(() => {
    if (!authReady) return;
    const bundle = loadScopedAccountBundle(storageScope);
    setNutritionPrefs(bundle.nutritionPrefs);
    setUserGoal(bundle.userGoal);
    setReminders(bundle.reminders);
    setPastCycles(bundle.pastCycles);
    setReports(bundle.reports);
  }, [authReady, storageScope]);

  useEffect(() => {
    return initTouchDragScroll();
  }, []);

  useEffect(() => {
    if (!authReady || !user) return;
    let cancelled = false;

    async function hydrateUserData(uid: string, googleFirstName: string | null) {
      setLoadingCloud(true);
      setAuthError('');
      try {
        let loadedProfile = await fetchUserProfile(uid);
        const preferredName =
          googleFirstName ||
          (!isPlaceholderName(profile.displayName) ? profile.displayName : 'Friend');

        if (!loadedProfile) {
          const fresh: UserProfile = {
            ...profile,
            userId: uid,
            displayName: preferredName,
          };
          await saveUserProfile(uid, fresh, false);
          loadedProfile = fresh;
        } else if (googleFirstName && isPlaceholderName(loadedProfile.displayName)) {
          // Migrate legacy placeholder 'Maya'/'Friend' profiles to the user's real Google name
          const patched: UserProfile = { ...loadedProfile, displayName: googleFirstName };
          await saveUserProfile(uid, patched, true);
          loadedProfile = patched;
        }

        if (cancelled) return;
        setProfile(loadedProfile);
        setProfileExistsInDb(true);
        if (loadedProfile.trackingMode === 'pregnancy') {
          setUserGoal('track_pregnancy');
          saveScopedGoal(uid, 'track_pregnancy');
        }

        const [logsMap, mealList, kicksList, chatList] = await Promise.all([
          fetchDailyLogs(uid),
          fetchMeals(uid),
          fetchKickSessions(uid),
          fetchLunaMessages(uid),
        ]);
        if (cancelled) return;
        setDailyLogs(logsMap);
        setMeals(mealList);
        setKickSessions(kicksList);
        setLunaMessages(chatList);
      } catch (err) {
        if (!cancelled) {
          if (googleFirstName) {
            setProfile((prev) =>
              isPlaceholderName(prev.displayName)
                ? { ...prev, userId: uid, displayName: googleFirstName }
                : prev,
            );
          }
          setAuthError(
            err instanceof Error
              ? 'Unable to sync with cloud storage right now. Please try refreshing.'
              : 'Sync error.',
          );
        }
      } finally {
        if (!cancelled) setLoadingCloud(false);
      }
    }

    const googleFirst = extractGoogleFirstName(user);
    void hydrateUserData(user.uid, googleFirst);

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, user]);

  const TAB_ORDER: Record<NavTab, number> = {
    home: 0,
    periods: 1,
    pregnancy: 1,
    nutrition: 2,
    chat: 3,
    insights: 4,
  };

  function navigateTo(next: NavTab) {
    if (next !== activeTab) {
      if (next === 'chat') {
        setNavDirection('rise');
      } else if (TAB_ORDER[next] > TAB_ORDER[activeTab]) {
        setNavDirection('forward');
      } else if (TAB_ORDER[next] < TAB_ORDER[activeTab]) {
        setNavDirection('backward');
      } else {
        setNavDirection('rise');
      }
      setPreviousTab(activeTab);
      setActiveTab(next);
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    if (next !== 'periods') {
      setOpenCheckInOnPeriods(false);
    }
    if (next !== 'insights') {
      setSelectedArticleId(null);
    }
  }

  function openSettingsSmoothly() {
    if (settingsCloseTimerRef.current) {
      window.clearTimeout(settingsCloseTimerRef.current);
      settingsCloseTimerRef.current = null;
    }
    setClosingSettings(false);
    setShowSettings(true);
  }

  function closeSettingsSmoothly() {
    if (closingSettings) return;
    setClosingSettings(true);
    if (settingsCloseTimerRef.current) {
      window.clearTimeout(settingsCloseTimerRef.current);
    }
    settingsCloseTimerRef.current = window.setTimeout(() => {
      settingsCloseTimerRef.current = null;
      setShowSettings(false);
      setClosingSettings(false);
    }, 205);
  }

  useEffect(() => {
    return () => {
      if (settingsCloseTimerRef.current) {
        window.clearTimeout(settingsCloseTimerRef.current);
      }
    };
  }, []);

  const googleFirstName = extractGoogleFirstName(user);
  const resolvedDisplayName = !isPlaceholderName(profile.displayName)
    ? profile.displayName.trim()
    : googleFirstName || '';

  const effectiveProfile = useMemo<UserProfile>(
    () => ({
      ...profile,
      displayName: resolvedDisplayName || 'Friend',
    }),
    [profile, resolvedDisplayName],
  );

  // Selected-date metrics (used by Periods, Pregnancy, Nutrition, Aria context)
  const cyclePhase = useMemo(
    () =>
      getCyclePhaseForDate(
        selectedDate,
        profile.lastPeriodStart,
        profile.cycleLength,
        profile.periodLength,
      ),
    [selectedDate, profile.lastPeriodStart, profile.cycleLength, profile.periodLength],
  );

  const pregnancyStage = useMemo(
    () => getPregnancyStage(selectedDate, profile.dueDate, profile.lastPeriodStart),
    [selectedDate, profile.dueDate, profile.lastPeriodStart],
  );

  // Always-today metrics for Home Dashboard so Home always matches todayDateLabel
  const todayCyclePhase = useMemo(
    () =>
      getCyclePhaseForDate(
        todayIso,
        profile.lastPeriodStart,
        profile.cycleLength,
        profile.periodLength,
      ),
    [todayIso, profile.lastPeriodStart, profile.cycleLength, profile.periodLength],
  );

  const todayPregnancyStage = useMemo(
    () => getPregnancyStage(todayIso, profile.dueDate, profile.lastPeriodStart),
    [todayIso, profile.dueDate, profile.lastPeriodStart],
  );

  const todayNutrition = useMemo(() => {
    return meals
      .filter((m) => m.date === todayIso)
      .reduce(
        (acc, m) => ({
          calories: acc.calories + m.calories,
          ironMg: Math.round((acc.ironMg + m.ironMg) * 10) / 10,
          folateMcg: acc.folateMcg + m.folateMcg,
          magnesiumMg: acc.magnesiumMg + m.magnesiumMg,
        }),
        { calories: 0, ironMg: 0, folateMcg: 0, magnesiumMg: 0 },
      );
  }, [meals, todayIso]);

  const selectedLog = dailyLogs[selectedDate];
  const dayMeals = useMemo(
    () => meals.filter((m) => m.date === selectedDate),
    [meals, selectedDate],
  );

  const dayNutrition = useMemo(() => {
    return dayMeals.reduce(
      (acc, m) => ({
        calories: acc.calories + m.calories,
        ironMg: Math.round((acc.ironMg + m.ironMg) * 10) / 10,
        folateMcg: acc.folateMcg + m.folateMcg,
        magnesiumMg: acc.magnesiumMg + m.magnesiumMg,
      }),
      { calories: 0, ironMg: 0, folateMcg: 0, magnesiumMg: 0 },
    );
  }, [dayMeals]);

  const monthHeading = useMemo(() => {
    return parseIsoDate(selectedDate).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
  }, [selectedDate]);

  const todayDateLabel = useMemo(() => {
    return parseIsoDate(todayIso).toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    });
  }, [todayIso]);

  const lunaContextSummary = useMemo(() => {
    const symptomLabels = (selectedLog?.symptoms ?? []).map(
      (id) => SYMPTOM_OPTIONS.find((s) => s.id === id)?.label ?? id,
    );
    const stageInfo =
      profile.trackingMode === 'pregnancy'
        ? `Mode: Pregnancy · Trimester ${pregnancyStage.trimester}, Week ${pregnancyStage.gestationalWeek}+${pregnancyStage.gestationalDay} (Due ${pregnancyStage.dueDateFormatted})`
        : `Mode: Menstrual Cycle (${userGoal === 'get_pregnant' ? 'Trying to Conceive' : 'Cycle Tracking'}) · ${cyclePhase.name}, Cycle Day ${cyclePhase.dayInCycle} of ${profile.cycleLength}, Fertility: ${cyclePhase.fertilityLabel}, Next period in ${cyclePhase.daysUntilNextPeriod} days`;

    return [
      stageInfo,
      `Date: ${selectedDate}`,
      `Logged Flow: ${selectedLog?.flow ?? 'none'}, Mood: ${selectedLog?.mood ?? 'none'}, Energy: ${selectedLog?.energy ?? 3}/5, Sleep: ${selectedLog?.sleepHours ?? 0}h`,
      `Symptoms: ${symptomLabels.length > 0 ? symptomLabels.join(', ') : 'none logged'}`,
      `Today Nutrition: ${dayNutrition.calories}/${profile.calorieGoal} kcal, Iron ${dayNutrition.ironMg}/${profile.ironGoalMg} mg, Folate ${dayNutrition.folateMcg}/${profile.folateGoalMcg} mcg, Magnesium ${dayNutrition.magnesiumMg}/${profile.magnesiumGoalMg} mg, Water ${selectedLog?.waterMl ?? 0}/${profile.waterGoalMl} ml`,
      `Dietary Preference: ${profile.dietaryPreference}`,
    ].join('\n');
  }, [profile, userGoal, cyclePhase, pregnancyStage, selectedDate, selectedLog, dayNutrition]);

  async function handleSignIn() {
    if (signingIn) return;
    setSigningIn(true);
    setAuthError('');
    try {
      const cred = await signInWithGoogle();
      const firstName = cred.user.displayName?.split(' ')[0] || 'there';
      showToast(`Signed in as ${firstName} · Cloud backup active`);
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setSigningIn(false);
    }
  }

  async function handleLoginExisting() {
    if (signingIn) return;
    setSigningIn(true);
    setAuthError('');
    try {
      const cred = await signInWithGoogle();
      try {
        window.localStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');
      } catch {
        // ignore
      }
      setShowOnboarding(false);
      const firstName = cred.user.displayName?.split(' ')[0] || 'back';
      showToast(`Welcome ${firstName} to FemCura!`);
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setSigningIn(false);
    }
  }

  async function handleSignOut() {
    await signOutUser();
    setProfileExistsInDb(false);
    const guestData = loadGuestHealthData();
    const guestBundle = loadScopedAccountBundle('guest');
    setProfile(guestData.profile);
    setDailyLogs(guestData.dailyLogs);
    setMeals(guestData.meals);
    setKickSessions(guestData.kickSessions);
    setLunaMessages(guestData.lunaMessages);
    setNutritionPrefs(guestBundle.nutritionPrefs);
    setUserGoal(guestBundle.userGoal);
    setReminders(guestBundle.reminders);
    setPastCycles(guestBundle.pastCycles);
    setReports(guestBundle.reports);
    setSelectedDate(todayIso);
    showToast('Signed out');
  }

  async function handleDeleteAccountAndData() {
    const scopeToClear = storageScope;
    if (user) {
      try {
        await deleteAllUserData(user.uid);
      } catch {
        // Proceed with local cleanup and sign-out even if remote doc was already empty
      }
      await signOutUser();
    }

    try {
      window.localStorage.removeItem(ONBOARDING_STORAGE_KEY);
    } catch {
      // ignore
    }
    clearScopedAccountData(scopeToClear);
    clearScopedAccountData('guest');

    setProfileExistsInDb(false);
    setProfile(buildDefaultProfile('local_preview', 'Friend'));
    setNutritionPrefs(DEFAULT_NUTRITION_PREFS);
    setUserGoal('track_periods');
    setReminders(DEFAULT_REMINDERS);
    setPastCycles([]);
    setReports([]);
    setDailyLogs({});
    setMeals([]);
    setKickSessions([]);
    setLunaMessages([]);
    setShowSettings(false);
    setActiveTab('home');
    showToast('Account & personal data cleared');
  }

  async function handleUpdateProfile(patch: Partial<UserProfile>) {
    const updated: UserProfile = { ...profile, ...patch };
    setProfile(updated);
    if (user) {
      await saveUserProfile(user.uid, updated, profileExistsInDb);
      setProfileExistsInDb(true);
    } else {
      saveGuestProfile(updated);
    }
  }

  function persistNutritionPrefs(next: NutritionPreferences) {
    setNutritionPrefs(next);
    saveScopedNutritionPrefs(storageScope, next);
  }

  async function handleUpdateNutritionPrefs(next: NutritionPreferences) {
    persistNutritionPrefs(next);
    const targets = calculateMacroTargets(next);
    await handleUpdateProfile({
      calorieGoal: targets.calories,
      dietaryPreference: next.dietType,
    });
  }

  function handleSelectProgram(program: NutritionProgram) {
    const nextPrefs: NutritionPreferences = {
      ...nutritionPrefs,
      activeProgramId: program.id,
      nutritionEnabled: true,
    };
    persistNutritionPrefs(nextPrefs);
    const targets = calculateMacroTargets(nextPrefs);
    void handleUpdateProfile({ calorieGoal: targets.calories });
  }

  function handleStopProgram() {
    const nextPrefs: NutritionPreferences = {
      ...nutritionPrefs,
      activeProgramId: null,
    };
    persistNutritionPrefs(nextPrefs);
    const targets = calculateMacroTargets(nextPrefs);
    void handleUpdateProfile({ calorieGoal: targets.calories });
  }

  async function handleChangeGoal(goal: UserGoal, dueDateIso?: string, lastCycleStart?: string) {
    setUserGoal(goal);
    if (!nutritionPrefs.healthEnabled) {
      persistNutritionPrefs({ ...nutritionPrefs, healthEnabled: true });
    }
    saveScopedGoal(storageScope, goal);

    const isPregnancy = goal === 'track_pregnancy';
    await handleUpdateProfile({
      trackingMode: isPregnancy ? 'pregnancy' : 'cycle',
      dueDate: dueDateIso ?? profile.dueDate,
      lastPeriodStart: lastCycleStart ?? profile.lastPeriodStart,
      ironGoalMg: isPregnancy ? 27 : 18,
      folateGoalMcg: isPregnancy ? 600 : 400,
    });

    if (isPregnancy) {
      setSelectedDate(todayIso);
      navigateTo('pregnancy');
    } else if (activeTab === 'pregnancy') {
      navigateTo('periods');
    }
  }

  function openPregnancyDueDateSetup() {
    setPregnancySetupError('');
    setPregnancySetupBasis('dueDate');
    const existingDue =
      isValidIsoDate(profile.dueDate) && profile.trackingMode === 'pregnancy'
        ? profile.dueDate
        : addDays(todayIso, 140);
    setPregnancySetupDate(existingDue);
    setPregnancySetupOpen(true);
  }

  async function handleConfirmPregnancySetup() {
    if (!isValidIsoDate(pregnancySetupDate)) {
      setPregnancySetupError('Please choose a valid date first.');
      return;
    }
    const computedDue =
      pregnancySetupBasis === 'dueDate'
        ? pregnancySetupDate
        : addDays(pregnancySetupDate, 280);
    const computedLmp =
      pregnancySetupBasis === 'lmp' ? pregnancySetupDate : addDays(computedDue, -280);
    setPregnancySetupOpen(false);
    setPregnancySetupError('');
    await handleChangeGoal('track_pregnancy', computedDue, computedLmp);
    showToast('Pregnancy tracking activated');
  }

  function handleUpdateReminders(next: ReminderPrefs) {
    setReminders(next);
    saveScopedReminders(storageScope, next);
  }

  async function handleSaveDailyLog(entry: DailyLog) {
    setSavingLog(true);
    const existed = Boolean(dailyLogs[entry.date]);
    const normalized: DailyLog = { ...entry, userId: user?.uid ?? 'local_preview' };
    const nextLogs = { ...dailyLogs, [entry.date]: normalized };
    setDailyLogs(nextLogs);
    try {
      if (user) {
        await saveDailyLog(user.uid, normalized, existed);
      } else {
        saveGuestDailyLogs(nextLogs);
      }
    } finally {
      setSavingLog(false);
    }
  }

  async function handleMarkPeriodStart(iso: string) {
    if (iso > todayIso) {
      showToast('Period start date cannot be in the future');
      return;
    }
    await handleUpdateProfile({ lastPeriodStart: iso, trackingMode: 'cycle' });
    const existing = dailyLogs[iso];
    await handleSaveDailyLog({
      id: iso,
      userId: user?.uid ?? 'local_preview',
      date: iso,
      flow: existing?.flow && existing.flow !== 'none' ? existing.flow : 'medium',
      symptoms: existing?.symptoms ?? [],
      mood: existing?.mood ?? 'none',
      energy: existing?.energy ?? 3,
      sleepHours: existing?.sleepHours ?? 0,
      waterMl: existing?.waterMl ?? 0,
      notes: existing?.notes ?? '',
    });
  }

  async function handleTogglePeriodDay(iso: string, isCurrentlyPeriod: boolean) {
    const existing = dailyLogs[iso];
    const nextFlow = isCurrentlyPeriod ? 'none' : 'medium';
    await handleSaveDailyLog({
      id: iso,
      userId: user?.uid ?? 'local_preview',
      date: iso,
      flow: nextFlow,
      symptoms: existing?.symptoms ?? [],
      mood: existing?.mood ?? 'none',
      energy: existing?.energy ?? 3,
      sleepHours: existing?.sleepHours ?? 0,
      waterMl: existing?.waterMl ?? 0,
      notes: existing?.notes ?? '',
    });
  }

  function handleAddPastCycle(record: PastCycleRecord) {
    setPastCycles((prev) => {
      const next = [record, ...prev].sort((a, b) => b.startDate.localeCompare(a.startDate));
      saveScopedPastCycles(storageScope, next);
      return next;
    });
  }

  function handleAddReport(record: MedicalReportRecord) {
    setReports((prev) => {
      const next = [record, ...prev].sort((a, b) => b.date.localeCompare(a.date));
      saveScopedReports(storageScope, next);
      return next;
    });
    showToast('Report saved');
  }

  function handleUpdateReport(record: MedicalReportRecord) {
    setReports((prev) => {
      const next = prev
        .map((item) => (item.id === record.id ? record : item))
        .sort((a, b) => b.date.localeCompare(a.date));
      saveScopedReports(storageScope, next);
      return next;
    });
    showToast('Report updated');
  }

  function handleDeleteReport(id: string) {
    setReports((prev) => {
      const next = prev.filter((r) => r.id !== id);
      saveScopedReports(storageScope, next);
      return next;
    });
  }

  async function handleAddMeal(meal: MealEntry) {
    const normalized: MealEntry = { ...meal, userId: user?.uid ?? 'local_preview' };
    const prevDayCals = meals
      .filter((m) => m.date === normalized.date)
      .reduce((sum, m) => sum + m.calories, 0);
    const nextDayCals = prevDayCals + normalized.calories;
    const nextMeals = [normalized, ...meals];

    setMeals(nextMeals);
    if (
      normalized.date === todayIso &&
      prevDayCals <= profile.calorieGoal &&
      nextDayCals > profile.calorieGoal
    ) {
      setCalorieExceededModal({
        open: true,
        exceededBy: nextDayCals - profile.calorieGoal,
      });
    }
    if (user) {
      await createMealEntry(user.uid, normalized);
    } else {
      saveGuestMeals(nextMeals);
    }
  }

  async function handleDeleteMeal(id: string) {
    const nextMeals = meals.filter((m) => m.id !== id);
    setMeals(nextMeals);
    if (user) {
      await removeMealEntry(user.uid, id);
    } else {
      saveGuestMeals(nextMeals);
    }
  }

  async function handleAddKickSession(session: KickSession) {
    const normalized: KickSession = { ...session, userId: user?.uid ?? 'local_preview' };
    const nextSessions = [normalized, ...kickSessions];
    setKickSessions(nextSessions);
    if (user) {
      await createKickSession(user.uid, normalized);
    } else {
      saveGuestKickSessions(nextSessions);
    }
  }

  async function handleDeleteKickSession(id: string) {
    const nextSessions = kickSessions.filter((k) => k.id !== id);
    setKickSessions(nextSessions);
    if (user) {
      await removeKickSession(user.uid, id);
    } else {
      saveGuestKickSessions(nextSessions);
    }
  }

  async function handleSaveLunaTurn(userMsg: LunaMessage, assistantMsg: LunaMessage) {
    const uid = user?.uid ?? 'local_preview';
    const u = { ...userMsg, userId: uid };
    const a = { ...assistantMsg, userId: uid };
    setLunaMessages((prev) => {
      const next = [...prev, u, a];
      if (!user) {
        saveGuestLunaMessages(next);
      }
      return next;
    });
    if (user) {
      try {
        await Promise.all([createLunaMessage(user.uid, u), createLunaMessage(user.uid, a)]);
      } catch (err) {
        console.warn('Could not sync Aria chat turn to Firestore:', err);
      }
    }
  }

  function handleOnboardingComplete(result: OnboardingResult) {
    const mappedGoal: UserGoal =
      result.trackingMode === 'pregnancy'
        ? 'track_pregnancy'
        : result.goal === 'conceive'
          ? 'get_pregnant'
          : 'track_periods';
    setUserGoal(mappedGoal);

    const nextNutritionPrefs: NutritionPreferences = result.nutritionPrefs
      ? result.nutritionPrefs
      : {
          ...nutritionPrefs,
          age: result.age,
          healthEnabled: true,
          nutritionEnabled: true,
        };
    persistNutritionPrefs(nextNutritionPrefs);
    saveScopedGoal(storageScope, mappedGoal);

    try {
      window.localStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');
    } catch {
      // ignore
    }

    if (typeof result.notificationsAllowed === 'boolean') {
      handleUpdateReminders({
        periodReminder: result.notificationsAllowed,
        ovulationAlert: result.notificationsAllowed,
        dailyCheckIn: result.notificationsAllowed,
        prenatalVitamin: result.notificationsAllowed,
      });
    }

    const enteredName = result.displayName?.trim();
    void handleUpdateProfile({
      ...(enteredName ? { displayName: enteredName } : {}),
      trackingMode: result.trackingMode,
      lastPeriodStart: result.lastPeriodStart,
      dueDate:
        result.dueDate !== undefined
          ? result.dueDate
          : result.trackingMode === 'pregnancy'
            ? profile.dueDate
            : '',
      periodLength: result.periodLength,
      cycleLength: result.cycleLength,
      calorieGoal: result.calorieGoal ?? profile.calorieGoal,
      dietaryPreference: nextNutritionPrefs.dietType,
      ironGoalMg: result.trackingMode === 'pregnancy' ? 27 : 18,
      folateGoalMcg: result.trackingMode === 'pregnancy' || result.goal === 'conceive' ? 600 : 400,
    });
    setShowOnboarding(false);
    setActiveTab(
      result.goal === 'nutrition'
        ? 'nutrition'
        : result.trackingMode === 'pregnancy'
          ? 'pregnancy'
          : 'home',
    );
    setShowCompanionTip(true);
  }

  function handleSkipOnboarding() {
    try {
      window.localStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');
    } catch {
      // ignore
    }
    setShowOnboarding(false);
  }

  // Handle Escape key & Android Capacitor hardware Back button cleanly
  useEffect(() => {
    const closeTopLayer = (): boolean => {
      if (dispatchBackHandler()) {
        return true;
      }
      if (calorieExceededModal.open) {
        setCalorieExceededModal({ open: false, exceededBy: 0 });
        return true;
      }
      if (pregnancySetupOpen) {
        setPregnancySetupOpen(false);
        return true;
      }
      if (showCompanionTip) {
        setShowCompanionTip(false);
        return true;
      }
      if (showFemCuraPlus) {
        setShowFemCuraPlus(false);
        return true;
      }
      if (showRemindersSheet) {
        setShowRemindersSheet(false);
        return true;
      }
      if (calendarSheetState.open) {
        setCalendarSheetState((s) => ({ ...s, open: false }));
        return true;
      }
      if (showCycleDetail) {
        setShowCycleDetail(false);
        return true;
      }
      if (growthExplorerWeek !== null) {
        setGrowthExplorerWeek(null);
        return true;
      }
      if (showReports) {
        setShowReports(false);
        return true;
      }
      if (showSettings) {
        closeSettingsSmoothly();
        return true;
      }
      if (activeTab === 'insights' && selectedArticleId) {
        setSelectedArticleId(null);
        return true;
      }
      if (activeTab !== 'home') {
        navigateTo('home');
        return true;
      }
      return false;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeTopLayer();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    // Capacitor Android hardware Back button support (if running inside Capacitor)
    const capApp = (
      window as unknown as {
        Capacitor?: {
          Plugins?: {
            App?: {
              addListener?: (
                event: string,
                cb: () => void,
              ) => Promise<{ remove: () => void }> | { remove: () => void };
              exitApp?: () => void;
            };
          };
        };
      }
    ).Capacitor?.Plugins?.App;

    let capRemove: (() => void) | null = null;
    if (capApp?.addListener) {
      const maybePromise = capApp.addListener('backButton', () => {
        const handled = closeTopLayer();
        if (!handled) {
          capApp.exitApp?.();
        }
      });
      if (maybePromise && typeof (maybePromise as Promise<{ remove: () => void }>).then === 'function') {
        void (maybePromise as Promise<{ remove: () => void }>).then((handle) => {
          capRemove = handle.remove;
        });
      } else if (maybePromise && 'remove' in maybePromise) {
        capRemove = maybePromise.remove;
      }
    }

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      capRemove?.();
    };
  }, [
    calorieExceededModal.open,
    pregnancySetupOpen,
    showCompanionTip,
    showFemCuraPlus,
    showRemindersSheet,
    calendarSheetState.open,
    showCycleDetail,
    growthExplorerWeek,
    showReports,
    showSettings,
    activeTab,
    selectedArticleId,
  ]);

  if (showOnboarding) {
    return (
      <OnboardingFlow
        initialLastPeriodStart={profile.lastPeriodStart}
        initialPeriodLength={profile.periodLength}
        initialCycleLength={profile.cycleLength}
        onComplete={handleOnboardingComplete}
        onLoginExisting={handleLoginExisting}
        loginPending={signingIn}
        authError={authError}
        onSkip={handleSkipOnboarding}
      />
    );
  }

  const isPregnancyMode = profile.trackingMode === 'pregnancy';

  const desktopNavItems: Array<{ id: NavTab; label: string; icon: typeof Home }> = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'periods', label: 'Periods', icon: Droplet },
    { id: 'pregnancy', label: 'Pregnancy', icon: Baby },
    { id: 'nutrition', label: 'Nutrition', icon: Utensils },
    { id: 'chat', label: 'Chat AI', icon: MessageCircleHeart },
    { id: 'insights', label: 'Insights', icon: BarChart3 },
  ];

  // Dynamic 4-tab or 5-tab Mobile Bottom Navigation matching video 05:41, 08:25 & 09:09
  const mobileBottomItems: Array<{ id: NavTab; label: string; icon: typeof Home }> =
    nutritionPrefs.healthEnabled
      ? [
          { id: 'home', label: 'Home', icon: Home },
          isPregnancyMode
            ? { id: 'pregnancy', label: 'Pregnancy', icon: Baby }
            : { id: 'periods', label: 'Periods', icon: Droplet },
          { id: 'nutrition', label: 'Nutrition', icon: Utensils },
          { id: 'chat', label: 'Chat AI', icon: MessageCircleHeart },
          { id: 'insights', label: 'Insights', icon: BarChart3 },
        ]
      : [
          { id: 'home', label: 'Home', icon: Home },
          { id: 'nutrition', label: 'Nutrition', icon: Utensils },
          { id: 'chat', label: 'Chat AI', icon: MessageCircleHeart },
          { id: 'insights', label: 'Insights', icon: BarChart3 },
        ];

  const isSubView = activeTab === 'pregnancy' && !isPregnancyMode;

  return (
    <div className="min-h-dvh bg-[var(--fc-bg)] text-[var(--fc-text)] flex flex-col lg:flex-row overflow-x-clip">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-[var(--fc-surface)] border-r border-[var(--fc-border)] px-5 py-6 justify-between">
        <div className="space-y-6">
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className="flex items-center gap-3 text-left whitespace-nowrap cursor-pointer"
          >
            <FemVerseLogo size={36} />
            <div>
              <span className="font-display text-2xl font-normal tracking-tight text-[var(--fc-text)] block leading-none">
                FemCura
              </span>
              <span className="text-[11px] text-[var(--fc-text-secondary)]">
                Care for every cycle.
              </span>
            </div>
          </button>

          <nav className="space-y-1.5" aria-label="Main navigation">
            {desktopNavItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-full flex items-center gap-3 text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
                    active
                      ? 'fc-gradient text-white shadow-md shadow-[#8357E8]/25'
                      : 'text-[var(--fc-text-secondary)] hover:text-[var(--fc-text)] hover:bg-[var(--fc-surface-muted)]'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px] shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="space-y-2 pt-3 border-t border-[var(--fc-border)]">
            <button
              type="button"
              onClick={() =>
                setCalendarSheetState({ open: true, focusDate: selectedDate, editMode: false })
              }
              className="w-full min-h-[42px] px-3.5 rounded-2xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] hover:border-[#8357E8]/50 text-xs font-semibold text-[var(--fc-text)] inline-flex items-center gap-2.5 cursor-pointer transition-colors"
            >
              <CalendarDays className="w-4 h-4 text-[#8357E8]" />
              Open Full Calendar
            </button>

            <button
              type="button"
              onClick={openSettingsSmoothly}
              className="w-full min-h-[42px] px-3.5 rounded-2xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] hover:border-[#8357E8]/50 text-xs font-semibold text-[var(--fc-text)] inline-flex items-center gap-2.5 cursor-pointer transition-colors"
            >
              <Settings className="w-4 h-4 text-[#C44B8F]" />
              Settings & Theme
            </button>
          </div>
        </div>

        <div className="pt-4 border-t border-[var(--fc-border)] space-y-2.5">
          {user ? (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2.5">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || profile.displayName}
                    referrerPolicy="no-referrer"
                    className="w-9 h-9 rounded-full object-cover ring-2 ring-[#8357E8]/30 shrink-0"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-full fc-gradient text-white font-display text-base flex items-center justify-center shrink-0">
                    {(user.displayName?.[0] || profile.displayName[0] || 'F').toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[var(--fc-text)] truncate">
                    {user.displayName || profile.displayName}
                  </div>
                  <div className="text-[11px] text-[#2EAB66] inline-flex items-center gap-1 font-medium">
                    <Cloud className="w-3 h-3 shrink-0" />
                    <span className="truncate">{loadingCloud ? 'Syncing records...' : 'Cloud sync active'}</span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="w-full min-h-[38px] px-3 text-xs font-semibold border border-[var(--fc-border)] text-[var(--fc-text-secondary)] hover:text-[var(--fc-text)] hover:bg-[var(--fc-surface-muted)] rounded-full inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          ) : (
            <GoogleSignInButton
              variant="compact"
              loading={signingIn}
              label="Sign in with Google"
              onClick={() => void handleSignIn()}
            />
          )}
          {authError && <p className="text-[11px] text-[#E63946] leading-snug">{authError}</p>}
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Designer FemCura Top Header */}
        {activeTab !== 'chat' && (
          <header className="sticky top-0 z-30 fc-header-bar-lg pb-2.5 bg-[var(--fc-bg)]/92 backdrop-blur-md border-b border-[var(--fc-border)]/70 px-4 lg:px-8 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              {isSubView ? (
                <button
                  type="button"
                  onClick={() => navigateTo(previousTab === activeTab ? 'home' : previousTab)}
                  aria-label="Go back"
                  className="lg:hidden min-h-[40px] min-w-[40px] -ml-1.5 flex items-center justify-center text-[var(--fc-text)] rounded-full hover:bg-[var(--fc-surface-muted)] cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
              ) : null}

              {activeTab === 'home' ? (
                <div className="flex items-center gap-2.5 min-w-0">
                  <FemVerseLogo size={34} className="lg:hidden shrink-0" />
                  <div className="min-w-0">
                    <div className="font-display text-xl sm:text-2xl text-[var(--fc-text)] tracking-tight leading-tight truncate">
                      {resolvedDisplayName ? `Hello, ${resolvedDisplayName}` : 'Hello there'}
                    </div>
                    <p className="text-xs text-[var(--fc-text-secondary)] truncate">
                      {todayDateLabel}
                    </p>
                  </div>
                </div>
              ) : activeTab === 'periods' || activeTab === 'pregnancy' ? (
                <button
                  type="button"
                  onClick={() =>
                    setCalendarSheetState({ open: true, focusDate: selectedDate, editMode: false })
                  }
                  className="flex items-center gap-2 text-left cursor-pointer min-w-0"
                >
                  <span className="font-display text-xl sm:text-2xl text-[var(--fc-text)] whitespace-nowrap truncate">
                    {monthHeading}
                  </span>
                  <span className="w-8 h-8 rounded-full bg-[var(--fc-surface)] border border-[var(--fc-border)] flex items-center justify-center text-[#8357E8] shrink-0">
                    <CalendarDays className="w-4 h-4" />
                  </span>
                </button>
              ) : (
                <span className="font-display text-xl sm:text-2xl text-[var(--fc-text)] whitespace-nowrap truncate">
                  {activeTab === 'insights' && 'Insights'}
                  {activeTab === 'nutrition' && 'Nutrition'}
                </span>
              )}
            </div>

            {/* Right Header Circular Icon Buttons (FemCura+ Diamond, Bell, Settings) */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowFemCuraPlus(true)}
                aria-label="FemCura+ Wellness"
                className="w-10 h-10 rounded-full fc-gradient-soft border border-[#8357E8]/25 text-[#8357E8] dark:text-[#C4B5FD] hover:scale-105 transition-transform flex items-center justify-center cursor-pointer"
              >
                <Gem className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setShowRemindersSheet(true)}
                aria-label="Upcoming alerts"
                className="w-10 h-10 rounded-full bg-[var(--fc-surface)] border border-[var(--fc-border)] text-[var(--fc-text)] hover:bg-[var(--fc-surface-muted)] flex items-center justify-center cursor-pointer transition-colors"
              >
                <Bell className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={openSettingsSmoothly}
                aria-label="Open Settings"
                className="w-10 h-10 rounded-full bg-[var(--fc-surface)] border border-[var(--fc-border)] text-[var(--fc-text)] hover:bg-[var(--fc-surface-muted)] flex items-center justify-center cursor-pointer transition-colors"
              >
                <Settings className="w-4 h-4" />
              </button>
            </div>
          </header>
        )}

        {/* Scrollable Workspace */}
        <main
          className={`flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 overflow-x-clip ${
            activeTab === 'chat'
              ? 'pt-[calc(8px+var(--fc-safe-top))] pb-0 lg:pt-3 lg:pb-4 flex flex-col'
              : 'pt-4 pb-[calc(88px+var(--fc-safe-bottom))] lg:pb-12'
          }`}
        >
          <div
            key={activeTab}
            className={`${
              navDirection === 'forward'
                ? 'fc-page-forward'
                : navDirection === 'backward'
                  ? 'fc-page-backward'
                  : 'fc-page-rise'
            } ${activeTab === 'chat' ? 'flex-1 flex flex-col min-h-0' : ''}`}
          >
          {activeTab === 'home' && (
            <HomeDashboardView
              profile={effectiveProfile}
              nutritionPrefs={nutritionPrefs}
              cyclePhase={todayCyclePhase}
              pregnancyStage={todayPregnancyStage}
              dayNutrition={todayNutrition}
              onOpenPeriods={(openCheckIn) => {
                setSelectedDate(todayIso);
                setOpenCheckInOnPeriods(Boolean(openCheckIn));
                navigateTo('periods');
              }}
              onOpenCalendarEditor={() =>
                setCalendarSheetState({ open: true, focusDate: todayIso, editMode: true })
              }
              onOpenGrowthExplorer={(week) => setGrowthExplorerWeek(week)}
              onOpenNutrition={() => navigateTo('nutrition')}
              onOpenInsights={(articleId) => {
                setSelectedArticleId(articleId ?? null);
                navigateTo('insights');
              }}
              onOpenPregnancy={() => navigateTo('pregnancy')}
              onUnlockHealthGoal={(goal) => {
                if (goal === 'track_pregnancy') {
                  openPregnancyDueDateSetup();
                } else {
                  void handleChangeGoal(goal);
                  showToast('Health tracking unlocked!');
                }
              }}
            />
          )}

          {activeTab === 'periods' && (
            <PeriodsHomeView
              selectedDate={selectedDate}
              todayIso={todayIso}
              initialOpenCheckIn={openCheckInOnPeriods}
              profile={effectiveProfile}
              cyclePhase={cyclePhase}
              pregnancyStage={pregnancyStage}
              selectedLog={selectedLog}
              pastCycles={pastCycles}
              dayNutrition={dayNutrition}
              savingLog={savingLog}
              onSelectDate={setSelectedDate}
              onSaveDailyLog={handleSaveDailyLog}
              onMarkPeriodStart={handleMarkPeriodStart}
              onUpdateProfile={handleUpdateProfile}
              onRequestPregnancyMode={openPregnancyDueDateSetup}
              onAddPastCycle={handleAddPastCycle}
              onOpenNutrition={() => navigateTo('nutrition')}
              onOpenLuna={() => navigateTo('chat')}
              onOpenCalendarOverlay={(focusIso) =>
                setCalendarSheetState({
                  open: true,
                  focusDate: focusIso || selectedDate,
                  editMode: false,
                })
              }
              onOpenCycleDetail={() => setShowCycleDetail(true)}
              onOpenInsightArticle={(articleId) => {
                setSelectedArticleId(articleId);
                navigateTo('insights');
              }}
            />
          )}

          {activeTab === 'pregnancy' && (
            <PregnancyView
              selectedDate={selectedDate}
              todayIso={todayIso}
              profile={effectiveProfile}
              selectedLog={selectedLog}
              savingLog={savingLog}
              kickSessions={kickSessions}
              reportCount={reports.length}
              onSelectDate={setSelectedDate}
              onSaveDailyLog={handleSaveDailyLog}
              onAddKickSession={handleAddKickSession}
              onDeleteKickSession={handleDeleteKickSession}
              onOpenGrowthExplorer={(week) => setGrowthExplorerWeek(week)}
              onOpenNutrition={() => navigateTo('nutrition')}
              onOpenReports={() => setShowReports(true)}
              onOpenInsightArticle={(articleId) => {
                setSelectedArticleId(articleId);
                navigateTo('insights');
              }}
              onOpenAllInsights={() => {
                setSelectedArticleId(null);
                navigateTo('insights');
              }}
              onAskLunaWithPrompt={(prompt) => {
                setPendingLunaPrompt(prompt);
                navigateTo('chat');
              }}
            />
          )}

          {activeTab === 'nutrition' && (
            <NutritionView
              selectedDate={selectedDate}
              todayIso={todayIso}
              profile={effectiveProfile}
              nutritionPrefs={nutritionPrefs}
              cyclePhase={cyclePhase}
              pregnancy={pregnancyStage}
              loggedSymptoms={selectedLog?.symptoms ?? []}
              meals={meals}
              initialScreen={nutritionInitialScreen}
              onConsumeInitialScreen={() => setNutritionInitialScreen(null)}
              onSelectDate={setSelectedDate}
              onAddMeal={handleAddMeal}
              onDeleteMeal={handleDeleteMeal}
              onUpdateProfile={handleUpdateProfile}
              onSelectProgram={handleSelectProgram}
              onStopProgram={handleStopProgram}
              onOpenPeriodsPromo={() => {
                if (!nutritionPrefs.healthEnabled) {
                  persistNutritionPrefs({ ...nutritionPrefs, healthEnabled: true });
                }
                navigateTo('periods');
              }}
              onOpenPregnancyPromo={openPregnancyDueDateSetup}
              onNotify={showToast}
            />
          )}

          {activeTab === 'chat' && (
            <LunaAssistantView
              profile={effectiveProfile}
              displayName={resolvedDisplayName}
              cyclePhase={cyclePhase}
              pregnancy={pregnancyStage}
              contextSummary={lunaContextSummary}
              messages={lunaMessages}
              initialPrompt={pendingLunaPrompt}
              onConsumeInitialPrompt={() => setPendingLunaPrompt(null)}
              onBack={() => navigateTo(previousTab === 'chat' ? 'home' : previousTab)}
              onSaveTurn={handleSaveLunaTurn}
            />
          )}

          {activeTab === 'insights' && (
            <InsightsView
              trackingMode={profile.trackingMode}
              selectedArticleId={selectedArticleId}
              onSelectArticle={setSelectedArticleId}
              onAskLunaWithPrompt={(prompt) => {
                setPendingLunaPrompt(prompt);
                navigateTo('chat');
              }}
            />
          )}
          </div>
        </main>
      </div>

      {/* Floating Aria Companion Orb (Desktop only — mobile already has Chat AI in bottom pill bar) */}
      {(activeTab === 'home' || activeTab === 'periods' || activeTab === 'pregnancy') && (
        <button
          type="button"
          onClick={() => {
            setShowCompanionTip(false);
            navigateTo('chat');
          }}
          aria-label="Talk to Aria AI Companion"
          className="hidden lg:flex fixed bottom-8 right-8 z-30 w-13 h-13 rounded-full fc-aria-orb p-0.5 shadow-lg hover:scale-105 active:scale-95 transition-transform cursor-pointer ring-4 ring-[#8357E8]/20 overflow-hidden"
        >
          <img
            src={FEMCURA_MEDIA.ariaPortrait}
            alt="Aria"
            className="w-full h-full rounded-full object-cover"
          />
        </button>
      )}

      {/* Full-Screen Settings Screen */}
      {showSettings && (
        <SettingsView
          isClosing={closingSettings}
          user={user}
          loadingCloud={loadingCloud}
          signingIn={signingIn}
          authError={authError}
          profile={effectiveProfile}
          nutritionPrefs={nutritionPrefs}
          userGoal={userGoal}
          todayIso={todayIso}
          reportCount={reports.length}
          reminders={reminders}
          themeMode={themeMode}
          onChangeThemeMode={setThemeMode}
          onUpdateReminders={handleUpdateReminders}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
          onUpdateProfile={handleUpdateProfile}
          onUpdateNutritionPrefs={handleUpdateNutritionPrefs}
          onChangeGoal={handleChangeGoal}
          onOpenReports={() => setShowReports(true)}
          onOpenFemCuraPlus={() => {
            setClosingSettings(false);
            setShowSettings(false);
            setShowFemCuraPlus(true);
          }}
          onReplayOnboarding={() => setShowOnboarding(true)}
          onDeleteAccountAndData={handleDeleteAccountAndData}
          onNotify={showToast}
          onClose={closeSettingsSmoothly}
        />
      )}

      {/* Full-Screen My Reports Organizer */}
      {showReports && (
        <MyReportsView
          reports={reports}
          defaultDate={todayIso}
          onAddReport={handleAddReport}
          onUpdateReport={handleUpdateReport}
          onDeleteReport={handleDeleteReport}
          onClose={() => setShowReports(false)}
        />
      )}

      {/* Full-Screen Pregnancy Growth Week 1–42 Explorer */}
      {growthExplorerWeek !== null && (
        <PregnancyGrowthExplorer
          initialWeek={growthExplorerWeek}
          onAskLuna={(prompt) => {
            setPendingLunaPrompt(prompt);
            navigateTo('chat');
          }}
          onClose={() => setGrowthExplorerWeek(null)}
        />
      )}

      {/* Full-Screen Period Calendar Sheet Overlay */}
      {calendarSheetState.open && (
        <PeriodCalendarSheet
          initialDate={calendarSheetState.focusDate}
          todayIso={todayIso}
          startInEditMode={calendarSheetState.editMode}
          profile={profile}
          dailyLogs={dailyLogs}
          onSelectDate={setSelectedDate}
          onMarkPeriodStart={handleMarkPeriodStart}
          onTogglePeriodDay={handleTogglePeriodDay}
          onOpenSymptomLog={(iso) => {
            setSelectedDate(iso);
            setCalendarSheetState((s) => ({ ...s, open: false }));
            setOpenCheckInOnPeriods(true);
            navigateTo('periods');
          }}
          onClose={() => setCalendarSheetState((s) => ({ ...s, open: false }))}
        />
      )}

      {/* Full-Screen Cycle Detail Analysis Overlay */}
      {showCycleDetail && (
        <CycleDetailOverlay
          profile={profile}
          currentDayInCycle={cyclePhase.dayInCycle}
          pastCycles={pastCycles}
          onClose={() => setShowCycleDetail(false)}
          onAddPastCycle={handleAddPastCycle}
        />
      )}

      {/* Upcoming Cycle / Pregnancy Alerts Sheet */}
      {showRemindersSheet && (
        <div
          onClick={() => setShowRemindersSheet(false)}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center fc-backdrop-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-[var(--fc-surface)] border-t sm:border border-[var(--fc-border)] p-5 pb-[calc(24px+var(--fc-safe-bottom))] sm:p-6 space-y-4 shadow-2xl fc-sheet-up"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl text-[var(--fc-text)]">
                {isPregnancyMode ? 'Pregnancy Highlights' : 'Upcoming Cycle Alerts'}
              </h2>
              <button
                type="button"
                onClick={() => setShowRemindersSheet(false)}
                aria-label="Close alerts"
                className="w-9 h-9 rounded-full bg-[var(--fc-surface-muted)] text-[var(--fc-text-secondary)] hover:text-[var(--fc-text)] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              {isPregnancyMode ? (
                <>
                  <div className="rounded-2xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] p-3.5">
                    <div className="text-xs font-semibold text-[#C44B8F]">Current Stage</div>
                    <div className="text-sm font-medium text-[var(--fc-text)] mt-0.5">
                      Trimester {todayPregnancyStage.trimester} · Week {todayPregnancyStage.gestationalWeek}, Day{' '}
                      {todayPregnancyStage.gestationalDay}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] p-3.5">
                    <div className="text-xs font-semibold text-[#2EAB66]">Prenatal Nutrition</div>
                    <div className="text-xs text-[var(--fc-text-secondary)] mt-0.5 leading-relaxed">
                      {todayPregnancyStage.nutritionFocus}
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="rounded-2xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] p-3.5">
                    <div className="text-xs font-semibold text-[#8357E8]">Current Phase</div>
                    <div className="text-sm font-medium text-[var(--fc-text)] mt-0.5">
                      {todayCyclePhase.name} · Cycle Day {todayCyclePhase.dayInCycle} of {profile.cycleLength}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] p-3.5">
                    <div className="text-xs font-semibold text-[#2BB3A3]">Fertility Forecast</div>
                    <div className="text-sm font-medium text-[var(--fc-text)] mt-0.5">
                      {todayCyclePhase.pregnancyChanceText}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] p-3.5">
                    <div className="text-xs font-semibold text-[#EA5C36]">Daily Nutrition Focus</div>
                    <div className="text-xs text-[var(--fc-text-secondary)] mt-0.5 leading-relaxed">
                      {todayCyclePhase.nutritionFocus}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Pregnancy Due-Date Setup Sheet (triggered from Periods/Nutrition/Home shortcuts) */}
      {pregnancySetupOpen && (
        <div
          onClick={() => setPregnancySetupOpen(false)}
          className="fixed inset-0 z-[62] bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 fc-backdrop-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-[var(--fc-surface)] border-t sm:border border-[var(--fc-border)] p-5 pb-[calc(24px+var(--fc-safe-bottom))] sm:p-6 space-y-4 shadow-2xl fc-sheet-up"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-xl text-[var(--fc-text)]">
                  Set Up Pregnancy Tracking
                </h2>
                <p className="text-xs text-[var(--fc-text-secondary)] mt-0.5">
                  Personalize your week-by-week timeline and prenatal targets.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPregnancySetupOpen(false)}
                aria-label="Close pregnancy setup"
                className="w-9 h-9 rounded-full bg-[var(--fc-surface-muted)] text-[var(--fc-text-secondary)] hover:text-[var(--fc-text)] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-1 rounded-full bg-[var(--fc-surface-muted)] border border-[var(--fc-border)]">
              <div className="relative grid grid-cols-2">
                <div
                  aria-hidden="true"
                  className="absolute inset-y-0 left-0 w-1/2 rounded-full fc-gradient shadow-sm pointer-events-none will-change-transform transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  style={{
                    transform: `translate3d(${pregnancySetupBasis === 'dueDate' ? '0%' : '100%'}, 0, 0)`,
                  }}
                />
                <button
                  type="button"
                  onClick={() => {
                    setPregnancySetupBasis('dueDate');
                    setPregnancySetupDate(addDays(todayIso, 140));
                    setPregnancySetupError('');
                  }}
                  className={`relative z-10 min-h-[40px] rounded-full text-xs font-semibold cursor-pointer transition-colors duration-200 ${
                    pregnancySetupBasis === 'dueDate'
                      ? 'text-white'
                      : 'text-[var(--fc-text-secondary)] hover:text-[var(--fc-text)]'
                  }`}
                >
                  Expected Due Date
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPregnancySetupBasis('lmp');
                    setPregnancySetupDate(profile.lastPeriodStart || addDays(todayIso, -56));
                    setPregnancySetupError('');
                  }}
                  className={`relative z-10 min-h-[40px] rounded-full text-xs font-semibold cursor-pointer transition-colors duration-200 ${
                    pregnancySetupBasis === 'lmp'
                      ? 'text-white'
                      : 'text-[var(--fc-text-secondary)] hover:text-[var(--fc-text)]'
                  }`}
                >
                  Last Period Start
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="pregnancy-setup-date"
                className="block text-xs font-semibold text-[var(--fc-text)]"
              >
                {pregnancySetupBasis === 'dueDate'
                  ? 'Estimated due date'
                  : 'First day of last menstrual period'}
              </label>
              <input
                id="pregnancy-setup-date"
                type="date"
                value={pregnancySetupDate}
                onChange={(e) => {
                  setPregnancySetupDate(e.target.value);
                  setPregnancySetupError('');
                }}
                className="w-full min-h-[48px] px-4 rounded-2xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] text-sm text-[var(--fc-text)]"
              />
              {pregnancySetupError && (
                <p className="text-xs text-[#E63946]">{pregnancySetupError}</p>
              )}
            </div>

            <button
              type="button"
              onClick={() => void handleConfirmPregnancySetup()}
              className="w-full min-h-[48px] fc-btn-primary text-sm cursor-pointer"
            >
              Start Pregnancy Tracking
            </button>
          </div>
        </div>
      )}

      {/* Optional Dismissible FemCura+ Preview Sheet */}
      {showFemCuraPlus && (
        <div
          onClick={() => setShowFemCuraPlus(false)}
          className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 fc-backdrop-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md max-h-[90dvh] overflow-y-auto rounded-t-[28px] sm:rounded-[28px] bg-[var(--fc-surface)] border-t sm:border border-[var(--fc-border)] shadow-2xl fc-sheet-up"
          >
            <div className="fc-gradient p-6 text-white relative overflow-hidden">
              <button
                type="button"
                onClick={() => setShowFemCuraPlus(false)}
                aria-label="Close FemCura+"
                className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-3">
                <FemVerseLogo size={44} className="ring-2 ring-white/40" />
                <div>
                  <div className="text-xs uppercase tracking-wider font-semibold text-white/85">
                    FemCura+ Wellness
                  </div>
                  <h2 className="font-display text-2xl leading-tight">Care without limits</h2>
                </div>
              </div>
              <p className="text-xs text-white/90 mt-3 leading-relaxed">
                All FemCura+ features are already unlocked for you right now—preview upcoming membership options below.
              </p>
            </div>

            <div className="p-5 pb-[calc(24px+var(--fc-safe-bottom))] sm:pb-6 space-y-4">
              <ul className="space-y-2">
                {[
                  'Unlimited Aria AI health companion & voice mode',
                  'Photo meal nutrition scanner & micronutrient goals',
                  'Full 42-week pregnancy tracker & cycle analysis',
                  'Private cloud sync across devices with Google',
                ].map((perk) => (
                  <li key={perk} className="flex items-center gap-2.5 text-xs text-[var(--fc-text)]">
                    <span className="w-5 h-5 rounded-full bg-[#2EAB66]/15 text-[#2EAB66] flex items-center justify-center shrink-0">
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    </span>
                    <span>{perk}</span>
                  </li>
                ))}
              </ul>

              <div className="space-y-2">
                {(
                  [
                    {
                      id: 'yearly' as const,
                      title: 'Yearly Plan',
                      price: '₹458/mo',
                      sub: 'Billed ₹5,500/year',
                      badge: 'Best Value',
                    },
                    {
                      id: 'six_month' as const,
                      title: '6 Months',
                      price: '₹650/mo',
                      sub: 'Billed ₹3,900 every 6 months',
                    },
                    {
                      id: 'monthly' as const,
                      title: 'Monthly',
                      price: '₹1,400/mo',
                      sub: 'Flexible monthly access',
                    },
                  ]
                ).map((plan) => {
                  const active = selectedPlusPlan === plan.id;
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => setSelectedPlusPlan(plan.id)}
                      className={`w-full p-3.5 rounded-2xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                        active
                          ? 'border-[#8357E8] bg-[#8357E8]/8 ring-2 ring-[#8357E8]/20'
                          : 'border-[var(--fc-border)] bg-[var(--fc-surface-muted)]/50'
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-[var(--fc-text)]">
                            {plan.title}
                          </span>
                          {plan.badge && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold fc-gradient text-white">
                              {plan.badge}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[var(--fc-text-secondary)] mt-0.5">
                          {plan.sub}
                        </div>
                      </div>
                      <div className="font-mono text-sm font-bold text-[var(--fc-text)]">
                        {plan.price}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowFemCuraPlus(false);
                    showToast('All FemCura+ features are already active!');
                  }}
                  className="w-full min-h-[52px] fc-btn-primary text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  Continue with Full Access
                </button>
                <button
                  type="button"
                  onClick={() => setShowFemCuraPlus(false)}
                  className="w-full min-h-[42px] text-xs font-medium text-[var(--fc-text-secondary)] hover:text-[var(--fc-text)] cursor-pointer"
                >
                  Maybe later
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* AI Companion Coachmark Overlay */}
      {showCompanionTip && (
        <div
          onClick={() => setShowCompanionTip(false)}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end justify-end p-5 sm:p-10 fc-backdrop-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-sm w-full fc-card p-5 space-y-4 mb-24 lg:mb-16 fc-sheet-up"
          >
            <div className="flex items-center gap-3">
              <img
                src={FEMCURA_MEDIA.ariaPortrait}
                alt="Aria"
                className="w-11 h-11 rounded-full object-cover ring-2 ring-[#8357E8]/40"
              />
              <div>
                <h2 className="font-display text-xl text-[var(--fc-text)]">Meet Aria</h2>
                <p className="text-xs text-[var(--fc-text-secondary)]">Your FemCura companion</p>
              </div>
            </div>
            <p className="text-sm text-[var(--fc-text-secondary)] leading-relaxed">
              {isPregnancyMode
                ? 'Take a few minutes to talk about your pregnancy, your concerns, and what’s normal.'
                : userGoal === 'get_pregnant'
                  ? 'Take a few minutes to talk about your fertile window, ovulation signs, and preconception wellness.'
                  : 'Take a few minutes to have a real conversation about your cycle, symptoms, and how to feel better.'}
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowCompanionTip(false)}
                className="min-h-[44px] px-5 text-sm fc-btn-secondary cursor-pointer"
              >
                Got it
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowCompanionTip(false);
                  navigateTo('chat');
                }}
                className="flex-1 min-h-[44px] px-5 text-sm fc-btn-primary cursor-pointer"
              >
                Talk to Aria
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Calorie Exceeded Modal Alert */}
      {calorieExceededModal.open && (
        <div
          onClick={() => setCalorieExceededModal({ open: false, exceededBy: 0 })}
          className="fixed inset-0 z-[65] bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-4 pb-[calc(16px+var(--fc-safe-bottom))] fc-backdrop-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-[var(--fc-surface)] border border-[#E63946]/35 p-6 text-center space-y-4 shadow-2xl fc-sheet-up"
          >
            <div className="w-14 h-14 rounded-full bg-[#E63946]/12 border border-[#E63946]/30 text-[#E63946] flex items-center justify-center mx-auto">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-display text-xl text-[var(--fc-text)]">
                Daily Calorie Target Exceeded
              </h2>
              <p className="text-xs sm:text-sm text-[var(--fc-text-secondary)] leading-relaxed">
                You are <strong className="font-mono text-[#E63946]">{calorieExceededModal.exceededBy} kcal</strong> over your daily target of{' '}
                <strong className="font-mono text-[var(--fc-text)]">{profile.calorieGoal} kcal</strong>. Consider lighter, fiber-rich choices for the rest of today.
              </p>
            </div>
            <div className="flex flex-col gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setCalorieExceededModal({ open: false, exceededBy: 0 });
                  setNutritionInitialScreen('report');
                  navigateTo('nutrition');
                }}
                className="w-full min-h-[48px] fc-btn-primary text-sm cursor-pointer"
              >
                View Report
              </button>
              <button
                type="button"
                onClick={() => {
                  setCalorieExceededModal({ open: false, exceededBy: 0 });
                  setNutritionInitialScreen('logged');
                  navigateTo('nutrition');
                }}
                className="w-full min-h-[44px] fc-btn-secondary text-sm cursor-pointer"
              >
                Update Meal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sleek Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          className={`fixed left-1/2 -translate-x-1/2 z-[75] max-w-[calc(100vw-24px)] px-4 py-2.5 rounded-2xl sm:rounded-full bg-[var(--fc-surface)] border border-[var(--fc-border)] shadow-xl inline-flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[var(--fc-text)] text-center leading-snug ${
            activeTab === 'chat'
              ? 'top-[calc(14px+var(--fc-safe-top))]'
              : 'bottom-[calc(74px+var(--fc-safe-bottom))] lg:bottom-8'
          }`}
        >
          <FemVerseLogo size={20} className="shrink-0" />
          <span className="break-words">{toastMessage}</span>
        </div>
      )}

      {/* Designer FloatingPillTabBar (hidden on mobile Chat tab so keyboard & composer get full screen) */}
      {activeTab !== 'chat' && (() => {
        const activeMobileIdx = mobileBottomItems.findIndex((item) => item.id === activeTab);
        const activeFlex = 1.65;
        const totalFlex = Math.max(1, mobileBottomItems.length - 1 + activeFlex);
        const pillWidthPct = (activeFlex / totalFlex) * 100;
        const pillTranslatePct = activeMobileIdx >= 0 ? (activeMobileIdx / activeFlex) * 100 : 0;

        return (
          <nav
            aria-label="Mobile navigation"
            className="lg:hidden fixed bottom-[max(8px,calc(var(--fc-safe-bottom)+2px))] left-3 right-3 z-40 pointer-events-none flex justify-center"
          >
            <div
              className="pointer-events-auto w-full max-w-md rounded-full bg-[var(--fc-surface)]/95 backdrop-blur-md border border-[var(--fc-border)] p-1.5"
              style={{ boxShadow: 'var(--fc-shadow-elevated)' }}
            >
              <div className="relative flex items-center w-full">
                {/* GPU-accelerated sliding active pill */}
                <div
                  aria-hidden="true"
                  className={`absolute inset-y-0 left-0 rounded-full fc-gradient shadow-sm pointer-events-none will-change-transform transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    activeMobileIdx >= 0 ? 'opacity-100' : 'opacity-0'
                  }`}
                  style={{
                    width: `${pillWidthPct}%`,
                    transform: `translate3d(${pillTranslatePct}%, 0, 0)`,
                  }}
                />

                {mobileBottomItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigateTo(item.id)}
                      aria-label={item.label}
                      aria-current={active ? 'page' : undefined}
                      style={{
                        flexGrow: activeMobileIdx >= 0 && active ? activeFlex : 1,
                      }}
                      className={`relative z-10 basis-0 min-w-0 min-h-[46px] px-2 rounded-full flex items-center justify-center cursor-pointer select-none transition-[flex-grow,color,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-95 ${
                        active
                          ? 'text-white'
                          : 'text-[var(--fc-text-secondary)] hover:text-[var(--fc-text)]'
                      }`}
                    >
                      <Icon
                        className={`w-[19px] h-[19px] shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          active ? 'scale-105' : 'scale-100'
                        }`}
                      />
                      <span
                        className={`text-xs font-bold tracking-tight whitespace-nowrap overflow-hidden transition-[max-width,opacity,margin] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          active ? 'max-w-[74px] opacity-100 ml-1.5' : 'max-w-0 opacity-0 ml-0'
                        }`}
                      >
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </nav>
        );
      })()}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <FemVerseWorkspace />
    </ErrorBoundary>
  );
}
