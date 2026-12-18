import { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  Calendar,
  Check,
  ChevronRight,
  Cloud,
  Droplet,
  FileText,
  Info,
  LogOut,
  MessageSquare,
  Monitor,
  Moon,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  SunMoon,
  Trash2,
  User as UserIcon,
  UserCog,
  Utensils,
  X,
} from 'lucide-react';
import { addDays, isPlaceholderName, isValidIsoDate } from '../lib/cycleMath';
import { useBackHandler } from '../lib/backHandler';
import { loadStoredFeedback, saveStoredFeedback } from '../lib/localStore';
import { resolveIsDark, type ThemeMode } from '../lib/themeMode';
import { FemVerseLogo } from './FemVerseLogo';
import { GoogleSignInButton } from './GoogleSignInButton';
import { NutritionSettingsScreens } from './NutritionSettingsScreens';
import type { NutritionPreferences, ReminderPrefs, UserGoal, UserProfile } from '../types';

interface SettingsViewProps {
  user: User | null;
  loadingCloud: boolean;
  signingIn?: boolean;
  authError: string;
  profile: UserProfile;
  nutritionPrefs: NutritionPreferences;
  userGoal: UserGoal;
  todayIso: string;
  reportCount: number;
  reminders: ReminderPrefs;
  themeMode: ThemeMode;
  onChangeThemeMode: (mode: ThemeMode) => void;
  onUpdateReminders: (next: ReminderPrefs) => void;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onUpdateProfile: (patch: Partial<UserProfile>) => Promise<void>;
  onUpdateNutritionPrefs: (next: NutritionPreferences) => Promise<void>;
  onChangeGoal: (goal: UserGoal, dueDateIso?: string, lastCycleStart?: string) => Promise<void>;
  onOpenReports: () => void;
  onOpenFemCuraPlus: () => void;
  onReplayOnboarding: () => void;
  onDeleteAccountAndData: () => Promise<void>;
  onNotify: (message: string) => void;
  onClose: () => void;
  isClosing?: boolean;
}

type SettingsSubScreen =
  | 'main'
  | 'theme'
  | 'edit_profile'
  | 'periods_settings'
  | 'pregnancy_calc'
  | 'reminders'
  | 'info'
  | 'general_settings'
  | 'nutrition_settings';
type DueDateMethod = 'lmp' | 'conception' | 'ivf';

export function SettingsView({
  user,
  loadingCloud,
  signingIn = false,
  authError,
  profile,
  nutritionPrefs,
  userGoal,
  todayIso,
  reportCount,
  reminders,
  themeMode,
  onChangeThemeMode,
  onUpdateReminders,
  onSignIn,
  onSignOut,
  onUpdateProfile,
  onUpdateNutritionPrefs,
  onChangeGoal,
  onOpenReports,
  onOpenFemCuraPlus,
  onReplayOnboarding,
  onDeleteAccountAndData,
  onNotify,
  onClose,
  isClosing = false,
}: SettingsViewProps) {
  const [subScreen, setSubScreen] = useState<SettingsSubScreen>('main');
  const [closingSubScreen, setClosingSubScreen] = useState(false);
  const [returningToMain, setReturningToMain] = useState(false);
  const subCloseTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (subCloseTimerRef.current) {
        window.clearTimeout(subCloseTimerRef.current);
      }
    };
  }, []);

  function openSubScreen(next: SettingsSubScreen) {
    if (subCloseTimerRef.current) {
      window.clearTimeout(subCloseTimerRef.current);
      subCloseTimerRef.current = null;
    }
    setClosingSubScreen(false);
    setReturningToMain(false);
    setSubScreen(next);
  }

  function handleBackToMain() {
    if (closingSubScreen) return;
    setClosingSubScreen(true);
    if (subCloseTimerRef.current) {
      window.clearTimeout(subCloseTimerRef.current);
    }
    subCloseTimerRef.current = window.setTimeout(() => {
      subCloseTimerRef.current = null;
      setFeedbackSent(false);
      setClosingSubScreen(false);
      setReturningToMain(true);
      setSubScreen('main');
    }, 185);
  }

  const subScreenAnimClass = isClosing
    ? 'fc-page-exit-down pointer-events-none'
    : closingSubScreen
      ? 'fc-page-exit-right pointer-events-none'
      : 'fc-page-forward';
  const [infoTopic, setInfoTopic] = useState<'privacy' | 'terms' | 'medical' | 'about' | 'feedback'>('privacy');
  const [pendingGoalModal, setPendingGoalModal] = useState<UserGoal | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  // Rate Us modal & persisted feedback
  const [showRateModal, setShowRateModal] = useState(false);
  const [ratingStars, setRatingStars] = useState<number>(() => loadStoredFeedback()?.stars ?? 5);

  useBackHandler(showRateModal, () => {
    setShowRateModal(false);
  });

  useBackHandler(Boolean(pendingGoalModal), () => {
    setPendingGoalModal(null);
  });

  useBackHandler(showDeleteConfirm, () => {
    if (!deletingAccount) setShowDeleteConfirm(false);
  });

  useBackHandler(
    subScreen !== 'main' && subScreen !== 'general_settings' && subScreen !== 'nutrition_settings',
    () => {
      handleBackToMain();
    },
  );

  const resolvedProfileName = !isPlaceholderName(profile.displayName)
    ? profile.displayName.trim()
    : user?.displayName?.trim() || 'Guest';

  const editableInitialName = !isPlaceholderName(profile.displayName)
    ? profile.displayName.trim()
    : user?.displayName?.trim() || '';

  // Edit Profile draft
  const [nameDraft, setNameDraft] = useState(editableInitialName);
  const [savingProfile, setSavingProfile] = useState(false);

  // Periods Settings draft
  const [cycleLenDraft, setCycleLenDraft] = useState(profile.cycleLength);
  const [periodLenDraft, setPeriodLenDraft] = useState(profile.periodLength);
  const [savingPeriods, setSavingPeriods] = useState(false);

  // Switch to Pregnancy Mode calculator state
  const [calcMethod, setCalcMethod] = useState<DueDateMethod>('lmp');
  const [calcDate, setCalcDate] = useState<string>(
    isValidIsoDate(profile.lastPeriodStart) ? profile.lastPeriodStart : todayIso
  );
  const [savingPregnancy, setSavingPregnancy] = useState(false);

  // Feedback form state
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackSent, setFeedbackSent] = useState(false);

  useEffect(() => {
    setNameDraft(editableInitialName);
  }, [editableInitialName]);

  useEffect(() => {
    setCycleLenDraft(profile.cycleLength);
    setPeriodLenDraft(profile.periodLength);
  }, [profile.cycleLength, profile.periodLength]);

  const isDarkActive = resolveIsDark(themeMode);
  const themeModeLabel =
    themeMode === 'light' ? 'Light' : themeMode === 'dark' ? 'Dark' : 'System Default';

  function handleToggleDarkMode() {
    const nextMode: ThemeMode = isDarkActive ? 'light' : 'dark';
    onChangeThemeMode(nextMode);
    onNotify(nextMode === 'dark' ? 'Switched to Dark Mode' : 'Switched to Light Mode');
  }

  async function handleSavePeriodsSettings() {
    setSavingPeriods(true);
    try {
      await onUpdateProfile({
        cycleLength: Math.min(45, Math.max(20, cycleLenDraft)),
        periodLength: Math.min(10, Math.max(2, periodLenDraft)),
      });
      onNotify('Periods Details Updated');
      handleBackToMain();
    } finally {
      setSavingPeriods(false);
    }
  }

  async function handleSaveProfile() {
    const cleaned = nameDraft.trim();
    if (!cleaned) return;
    setSavingProfile(true);
    try {
      await onUpdateProfile({ displayName: cleaned.slice(0, 40) });
      onNotify('Profile updated');
      handleBackToMain();
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleConfirmGoalModal(target: UserGoal) {
    setPendingGoalModal(null);
    if (target === 'track_pregnancy') {
      setCalcMethod('lmp');
      setCalcDate(isValidIsoDate(profile.lastPeriodStart) ? profile.lastPeriodStart : addDays(todayIso, -7));
      openSubScreen('pregnancy_calc');
      return;
    }
    await onChangeGoal(target);
    onNotify('Goal changed!');
  }

  async function handleSavePregnancySwitch() {
    if (!isValidIsoDate(calcDate)) return;
    setSavingPregnancy(true);
    try {
      let computedDueDate = addDays(calcDate, 280);
      let lmpStart = calcDate;
      if (calcMethod === 'conception') {
        computedDueDate = addDays(calcDate, 266);
        lmpStart = addDays(calcDate, -14);
      } else if (calcMethod === 'ivf') {
        computedDueDate = addDays(calcDate, 261);
        lmpStart = addDays(calcDate, -19);
      }
      await onChangeGoal('track_pregnancy', computedDueDate, lmpStart);
      onNotify('Goal changed!');
      onClose();
    } finally {
      setSavingPregnancy(false);
    }
  }

  // SUB-SCREEN 0: General Setting & Nutrition Setting
  if (subScreen === 'general_settings' || subScreen === 'nutrition_settings') {
    return (
      <NutritionSettingsScreens
        mode={subScreen === 'general_settings' ? 'general' : 'nutrition'}
        prefs={nutritionPrefs}
        onApplyPrefs={async (next) => {
          await onUpdateNutritionPrefs(next);
          onNotify('Meal plan & targets updated!');
        }}
        onBack={() => {
          setReturningToMain(true);
          setSubScreen('main');
        }}
      />
    );
  }

  // SUB-SCREEN: App Theme Switcher (Light / Dark / System Default — Matching SettingsScreens.kt)
  if (subScreen === 'theme') {
    const options: Array<{
      id: ThemeMode;
      title: string;
      desc: string;
      icon: typeof Sun;
      previewBg: string;
      previewCard: string;
    }> = [
      {
        id: 'light',
        title: 'Light',
        desc: 'Soft lavender-white canvas with crisp plum typography',
        icon: Sun,
        previewBg: '#F7F4FF',
        previewCard: '#FFFFFF',
      },
      {
        id: 'dark',
        title: 'Dark',
        desc: 'Deep plum-navy canvas designed for calm evening check-ins',
        icon: Moon,
        previewBg: '#17102B',
        previewCard: '#241A40',
      },
      {
        id: 'system',
        title: 'System Default',
        desc: 'Automatically matches your device appearance setting (Default)',
        icon: Monitor,
        previewBg: 'linear-gradient(135deg, #F7F4FF 50%, #17102B 50%)',
        previewCard: '#8357E8',
      },
    ];

    return (
      <div className={`fixed inset-0 z-50 bg-[var(--fc-bg)] flex flex-col ${subScreenAnimClass}`}>
        <header className="fc-header-bar px-4 border-b border-[var(--fc-border)] flex items-center gap-2 shrink-0 bg-[var(--fc-surface)]">
          <button
            type="button"
            onClick={handleBackToMain}
            aria-label="Back to settings"
            className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center text-[var(--fc-text)] rounded-full hover:bg-[var(--fc-surface-muted)] cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="font-display text-xl text-[var(--fc-text)]">App Theme</h1>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-6 max-w-lg w-full mx-auto space-y-3">
          <p className="text-xs text-[var(--fc-text-secondary)]">
            Choose how FemCura looks across every screen. Changes apply immediately.
          </p>

          {options.map((opt) => {
            const Icon = opt.icon;
            const active = themeMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  onChangeThemeMode(opt.id);
                  onNotify(`Theme set to ${opt.title}`);
                }}
                className={`w-full text-left p-4 rounded-[22px] border flex items-center justify-between gap-4 transition-all cursor-pointer ${
                  active
                    ? 'bg-[var(--fc-surface)] border-[#8357E8] ring-2 ring-[#8357E8]/20'
                    : 'bg-[var(--fc-surface)] border-[var(--fc-border)] hover:border-[#8357E8]/45'
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className="w-12 h-12 rounded-2xl border border-[var(--fc-border)] flex items-center justify-center shrink-0"
                    style={{ background: opt.previewBg }}
                  >
                    <Icon
                      className={`w-5 h-5 ${
                        opt.id === 'dark'
                          ? 'text-white'
                          : opt.id === 'light'
                            ? 'text-[#8357E8]'
                            : 'text-[#C44B8F]'
                      }`}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[var(--fc-text)]">{opt.title}</div>
                    <p className="text-xs text-[var(--fc-text-secondary)] leading-snug mt-0.5">
                      {opt.desc}
                    </p>
                  </div>
                </div>

                <span
                  className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 ${
                    active ? 'fc-gradient border-transparent text-white' : 'border-[var(--fc-border)]'
                  }`}
                >
                  {active && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // SUB-SCREEN: Edit Profile
  if (subScreen === 'edit_profile') {
    return (
      <div className={`fixed inset-0 z-50 bg-[var(--fc-bg)] flex flex-col ${subScreenAnimClass}`}>
        <header className="fc-header-bar px-4 border-b border-[var(--fc-border)] flex items-center gap-2 shrink-0 bg-[var(--fc-surface)]">
          <button
            type="button"
            onClick={handleBackToMain}
            aria-label="Back to settings"
            className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center text-[var(--fc-text)] rounded-full hover:bg-[var(--fc-surface-muted)] cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="font-display text-xl text-[var(--fc-text)]">Edit Profile</h1>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-6 max-w-lg w-full mx-auto space-y-5">
          <div className="flex flex-col items-center gap-2.5 py-2">
            {user?.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName || nameDraft || 'Profile'}
                referrerPolicy="no-referrer"
                className="w-20 h-20 rounded-full object-cover ring-4 ring-[#8357E8]/25 shadow-md"
              />
            ) : (
              <div className="w-20 h-20 rounded-full fc-gradient text-white font-display text-3xl flex items-center justify-center shadow-md">
                {(nameDraft.trim()[0] || 'F').toUpperCase()}
              </div>
            )}
            <div className="text-xs text-[var(--fc-text-secondary)]">
              {user?.email || 'Local FemCura Profile'}
            </div>
          </div>

          <div className="fc-card p-4 space-y-2">
            <label htmlFor="profile-name" className="block text-xs font-bold text-[var(--fc-text-secondary)] uppercase tracking-wider">
              First Name / Display Name
            </label>
            <input
              id="profile-name"
              type="text"
              maxLength={40}
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              placeholder="Your name"
              className="w-full min-h-[48px] px-4 rounded-2xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] text-sm font-medium text-[var(--fc-text)] focus:outline-none focus:border-[#8357E8]"
            />
          </div>
        </div>

        <div className="p-4 pb-[calc(24px+var(--fc-safe-bottom))] bg-[var(--fc-bg)] border-t border-[var(--fc-border)] max-w-lg w-full mx-auto">
          <button
            type="button"
            disabled={savingProfile || !nameDraft.trim()}
            onClick={() => void handleSaveProfile()}
            className="w-full min-h-[52px] fc-btn-primary text-sm disabled:opacity-50 cursor-pointer"
          >
            {savingProfile ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </div>
    );
  }

  // SUB-SCREEN 1: Periods Settings
  if (subScreen === 'periods_settings') {
    return (
      <div className={`fixed inset-0 z-50 bg-[var(--fc-bg)] flex flex-col ${subScreenAnimClass}`}>
        <header className="fc-header-bar px-4 border-b border-[var(--fc-border)] flex items-center gap-2 shrink-0 bg-[var(--fc-surface)]">
          <button
            type="button"
            onClick={handleBackToMain}
            aria-label="Back to settings"
            className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center text-[var(--fc-text)] rounded-full hover:bg-[var(--fc-surface-muted)] cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="font-display text-xl text-[var(--fc-text)]">Periods Settings</h1>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-6 pb-28 max-w-lg w-full mx-auto space-y-4">
          <div className="fc-card px-4 py-4 flex items-center justify-between gap-4">
            <label htmlFor="settings-cycle-len" className="text-sm font-semibold text-[var(--fc-text)]">
              Cycle Length
            </label>
            <select
              id="settings-cycle-len"
              value={cycleLenDraft}
              onChange={(e) => setCycleLenDraft(Number(e.target.value))}
              className="min-h-[42px] px-3.5 rounded-xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] text-sm font-mono font-bold text-[var(--fc-text)] cursor-pointer"
            >
              {Array.from({ length: 26 }, (_, i) => i + 20).map((d) => (
                <option key={d} value={d}>
                  {d} days
                </option>
              ))}
            </select>
          </div>

          <div className="fc-card p-4 space-y-3">
            <div className="flex items-center justify-between gap-4">
              <label htmlFor="settings-period-len" className="text-sm font-semibold text-[var(--fc-text)]">
                Period Length
              </label>
              <select
                id="settings-period-len"
                value={periodLenDraft}
                onChange={(e) => setPeriodLenDraft(Number(e.target.value))}
                className="min-h-[42px] px-3.5 rounded-xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] text-sm font-mono font-bold text-[var(--fc-text)] cursor-pointer"
              >
                {Array.from({ length: 9 }, (_, i) => i + 2).map((d) => (
                  <option key={d} value={d}>
                    {d} days
                  </option>
                ))}
              </select>
            </div>
            <p className="text-xs text-[var(--fc-text-secondary)] leading-relaxed pt-2 border-t border-[var(--fc-border)]">
              FemCura makes predictions based on your cycle and period length settings. As you log periods regularly, predictions refine automatically.
            </p>
          </div>
        </div>

        <div className="p-4 pb-[calc(24px+var(--fc-safe-bottom))] bg-[var(--fc-bg)] border-t border-[var(--fc-border)] max-w-lg w-full mx-auto">
          <button
            type="button"
            disabled={savingPeriods}
            onClick={() => void handleSavePeriodsSettings()}
            className="w-full min-h-[52px] fc-btn-primary disabled:opacity-50 text-sm cursor-pointer"
          >
            {savingPeriods ? 'Updating...' : 'Update Settings'}
          </button>
        </div>
      </div>
    );
  }

  // SUB-SCREEN 2: Switch to Pregnancy Mode Due Date Calculator
  if (subScreen === 'pregnancy_calc') {
    const datePromptLabel =
      calcMethod === 'lmp'
        ? 'Select first day of your last cycle'
        : calcMethod === 'conception'
          ? 'Select estimated conception date'
          : 'Select IVF embryo transfer date';

    return (
      <div className={`fixed inset-0 z-50 bg-[var(--fc-bg)] flex flex-col ${subScreenAnimClass}`}>
        <header className="fc-header-bar px-4 border-b border-[var(--fc-border)] flex items-center gap-2 shrink-0 bg-[var(--fc-surface)]">
          <button
            type="button"
            onClick={handleBackToMain}
            aria-label="Back to settings"
            className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center text-[var(--fc-text)] rounded-full hover:bg-[var(--fc-surface-muted)] cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="font-display text-xl text-[var(--fc-text)]">Switch to Pregnancy Mode</h1>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-6 pb-28 max-w-lg w-full mx-auto space-y-6">
          <p className="text-sm text-[var(--fc-text-secondary)]">
            Choose the method for calculating your estimated due date.
          </p>

          <div className="flex flex-wrap gap-2.5">
            {[
              { id: 'lmp' as const, label: 'First day of last cycle' },
              { id: 'conception' as const, label: 'Conception date' },
              { id: 'ivf' as const, label: 'IVF Date' },
            ].map((opt) => {
              const active = calcMethod === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setCalcMethod(opt.id)}
                  className={`min-h-[46px] px-4 rounded-2xl border inline-flex items-center gap-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#8357E8]/12 border-[#8357E8] text-[var(--fc-text)]'
                      : 'bg-[var(--fc-surface)] border-[var(--fc-border)] text-[var(--fc-text-secondary)] hover:border-[#8357E8]/40'
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                      active ? 'border-[#8357E8]' : 'border-[var(--fc-border)]'
                    }`}
                  >
                    {active && <span className="w-2 h-2 rounded-full bg-[#8357E8]" />}
                  </span>
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>

          <div className="fc-card p-4 space-y-3">
            <label htmlFor="preg-calc-date" className="block text-sm font-semibold text-[var(--fc-text)]">
              {datePromptLabel}
            </label>
            <input
              id="preg-calc-date"
              type="date"
              max={todayIso}
              value={calcDate}
              onChange={(e) => setCalcDate(e.target.value)}
              className="w-full min-h-[48px] px-4 rounded-xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] text-sm font-mono text-[var(--fc-text)]"
            />
            <p className="text-xs text-[var(--fc-text-secondary)] inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#C44B8F]" />
              Estimated Due Date:{' '}
              <span className="font-mono text-[var(--fc-text)] font-bold">
                {isValidIsoDate(calcDate)
                  ? calcMethod === 'lmp'
                    ? addDays(calcDate, 280)
                    : calcMethod === 'conception'
                      ? addDays(calcDate, 266)
                      : addDays(calcDate, 261)
                  : 'Select a valid date'}
              </span>
            </p>
          </div>
        </div>

        <div className="p-4 pb-[calc(24px+var(--fc-safe-bottom))] bg-[var(--fc-bg)] border-t border-[var(--fc-border)] max-w-lg w-full mx-auto">
          <button
            type="button"
            disabled={savingPregnancy || !isValidIsoDate(calcDate)}
            onClick={() => void handleSavePregnancySwitch()}
            className="w-full min-h-[52px] fc-btn-primary disabled:opacity-50 text-sm cursor-pointer"
          >
            {savingPregnancy ? 'Saving...' : 'Save & Switch Mode'}
          </button>
        </div>
      </div>
    );
  }

  // SUB-SCREEN 3: Reminders Preferences
  if (subScreen === 'reminders') {
    const toggleRows: Array<{ key: keyof ReminderPrefs; label: string; desc: string }> = [
      {
        key: 'periodReminder',
        label: 'Upcoming Period Reminder',
        desc: 'Get a heads-up 2 days before your predicted cycle start.',
      },
      {
        key: 'ovulationAlert',
        label: 'Fertile Window & Ovulation',
        desc: 'Highlight when your peak fertility days begin.',
      },
      {
        key: 'dailyCheckIn',
        label: 'Daily Symptom Check-In',
        desc: 'Gentle evening nudge to log mood, energy, and hydration.',
      },
      {
        key: 'prenatalVitamin',
        label: 'Iron & Folate / Prenatal Reminder',
        desc: 'Daily reminder for your key micronutrients.',
      },
    ];

    return (
      <div className={`fixed inset-0 z-50 bg-[var(--fc-bg)] flex flex-col ${subScreenAnimClass}`}>
        <header className="fc-header-bar px-4 border-b border-[var(--fc-border)] flex items-center gap-2 shrink-0 bg-[var(--fc-surface)]">
          <button
            type="button"
            onClick={handleBackToMain}
            aria-label="Back to settings"
            className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center text-[var(--fc-text)] rounded-full hover:bg-[var(--fc-surface-muted)] cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="font-display text-xl text-[var(--fc-text)]">Reminders</h1>
        </header>

        <div className="flex-1 overflow-y-auto px-4 py-5 max-w-lg w-full mx-auto space-y-3">
          {toggleRows.map((row) => {
            const on = reminders[row.key];
            return (
              <button
                key={row.key}
                type="button"
                onClick={() =>
                  onUpdateReminders({ ...reminders, [row.key]: !reminders[row.key] })
                }
                className="w-full text-left fc-card p-4 flex items-center justify-between gap-4 cursor-pointer"
              >
                <div className="space-y-0.5">
                  <div className="text-sm font-semibold text-[var(--fc-text)]">{row.label}</div>
                  <p className="text-xs text-[var(--fc-text-secondary)]">{row.desc}</p>
                </div>
                <span
                  className={`w-12 h-7 rounded-full p-1 transition-all shrink-0 flex items-center ${
                    on ? 'fc-gradient justify-end' : 'bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] justify-start'
                  }`}
                >
                  <span className="w-5 h-5 rounded-full bg-white shadow-xs" />
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // SUB-SCREEN 4: Policy / Medical Disclaimer / About FemCura / Feedback
  if (subScreen === 'info') {
    return (
      <div className={`fixed inset-0 z-50 bg-[var(--fc-bg)] flex flex-col ${subScreenAnimClass}`}>
        <header className="fc-header-bar px-4 border-b border-[var(--fc-border)] flex items-center gap-2 shrink-0 bg-[var(--fc-surface)]">
          <button
            type="button"
            onClick={handleBackToMain}
            aria-label="Back to settings"
            className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center text-[var(--fc-text)] rounded-full hover:bg-[var(--fc-surface-muted)] cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="font-display text-xl text-[var(--fc-text)]">
            {infoTopic === 'privacy' && 'Privacy Policy'}
            {infoTopic === 'terms' && 'Terms & Conditions'}
            {infoTopic === 'medical' && 'Medical Disclaimer'}
            {infoTopic === 'about' && 'About FemCura'}
            {infoTopic === 'feedback' && 'Send Us Feedback'}
          </h1>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-6 max-w-lg w-full mx-auto space-y-4 text-sm text-[var(--fc-text-secondary)] leading-relaxed">
          {infoTopic === 'privacy' && (
            <div className="fc-card p-5 space-y-3">
              <p>
                Your cycle dates, symptoms, meals, medical reports, and conversations with Aria belong exclusively to you. When signed in with Google, records are stored in your private Firestore user space protected by per-user access rules.
              </p>
              <p>
                You can sign out at any time, use local preview mode without cloud sync, or permanently delete your account data directly from Settings.
              </p>
            </div>
          )}
          {infoTopic === 'terms' && (
            <div className="fc-card p-5">
              <p>
                FemCura provides personal cycle tracking, pregnancy milestone guides, nutrition logging, and AI wellness conversations for educational self-care. Predictions are estimates based on your logged dates and cycle length settings.
              </p>
            </div>
          )}
          {infoTopic === 'medical' && (
            <div className="fc-card p-5">
              <p>
                FemCura is not a medical device and does not provide medical diagnosis, contraception guarantees, or clinical treatment. Always consult a qualified physician, midwife, or Ob-Gyn regarding symptoms, severe pain, bleeding, or pregnancy care.
              </p>
            </div>
          )}
          {infoTopic === 'about' && (
            <div className="fc-card p-6 text-center space-y-3">
              <div className="flex justify-center">
                <FemVerseLogo size={68} />
              </div>
              <h2 className="font-display text-2xl text-[var(--fc-text)]">FemCura</h2>
              <p className="text-xs font-semibold fc-gradient-text">Care for every cycle.</p>
              <p className="text-xs text-[var(--fc-text-secondary)] leading-relaxed">
                Designed to bring cycle tracking, fertility clarity, week-by-week pregnancy guidance, cycle-synced nutrition, and Aria AI support together in one calm, private space.
              </p>
              <div className="pt-2 text-[11px] font-mono text-[var(--fc-text-secondary)]">
                Version 2.0 · FemCura Wellness
              </div>
            </div>
          )}
          {infoTopic === 'feedback' && (
            <div className="space-y-4">
              {feedbackSent ? (
                <div className="fc-card p-6 text-center space-y-2">
                  <div className="w-12 h-12 rounded-full bg-[#2EAB66]/14 text-[#2EAB66] flex items-center justify-center mx-auto">
                    <Check className="w-6 h-6" />
                  </div>
                  <div className="font-bold text-[var(--fc-text)]">Thank you for your feedback!</div>
                  <p className="text-xs text-[var(--fc-text-secondary)]">
                    Your note has been saved on this device to keep track of what you want to see in FemCura.
                  </p>
                </div>
              ) : (
                <div className="fc-card p-5 space-y-4">
                  <p className="text-xs text-[var(--fc-text-secondary)]">
                    Tell us which tracking tool, insight topic, or nutrition feature you want to see next.
                  </p>
                  <textarea
                    rows={4}
                    maxLength={500}
                    value={feedbackText}
                    onChange={(e) => setFeedbackText(e.target.value)}
                    placeholder="Share your idea or report an issue..."
                    className="w-full p-3.5 rounded-2xl bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] text-sm text-[var(--fc-text)] placeholder:text-[var(--fc-text-secondary)] focus:outline-none focus:border-[#8357E8]"
                  />
                  <button
                    type="button"
                    disabled={!feedbackText.trim()}
                    onClick={() => {
                      const trimmed = feedbackText.trim();
                      if (!trimmed) return;
                      saveStoredFeedback({
                        stars: ratingStars,
                        text: trimmed,
                        savedAt: new Date().toISOString(),
                      });
                      setFeedbackText('');
                      setFeedbackSent(true);
                      onNotify('Feedback saved on this device — thank you!');
                    }}
                    className="w-full min-h-[48px] fc-btn-primary disabled:opacity-40 text-sm cursor-pointer"
                  >
                    Submit Feedback
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  // MAIN SETTINGS SCREEN (Matching SettingsScreens.kt)
  return (
    <div
      className={`fixed inset-0 z-50 bg-[var(--fc-bg)] flex flex-col ${
        isClosing
          ? 'fc-page-exit-down pointer-events-none'
          : returningToMain
            ? 'fc-page-backward'
            : 'fc-page-rise'
      }`}
    >
      <header className="fc-header-bar px-4 border-b border-[var(--fc-border)] flex items-center gap-2 shrink-0 bg-[var(--fc-surface)]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close settings"
          className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center text-[var(--fc-text)] rounded-full hover:bg-[var(--fc-surface-muted)] cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="font-display text-xl text-[var(--fc-text)]">Settings</h1>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-5 pb-[calc(48px+var(--fc-safe-bottom))] max-w-lg w-full mx-auto space-y-5">
        {/* Profile & Cloud Sync Card */}
        <section className="fc-card p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              {user?.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={resolvedProfileName}
                  referrerPolicy="no-referrer"
                  className="w-13 h-13 rounded-full object-cover ring-2 ring-[#8357E8]/30 shrink-0"
                />
              ) : (
                <div className="w-13 h-13 rounded-full fc-gradient text-white font-display text-2xl flex items-center justify-center shrink-0">
                  {(resolvedProfileName[0] || 'F').toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <h2 className="text-base font-bold text-[var(--fc-text)] truncate">
                  {resolvedProfileName}
                </h2>
                {user ? (
                  <div className="space-y-0.5">
                    {user.email && (
                      <p className="text-[11px] text-[var(--fc-text-secondary)] truncate">{user.email}</p>
                    )}
                    <p className="text-xs text-[#2EAB66] inline-flex items-center gap-1 font-medium">
                      <Cloud className="w-3.5 h-3.5" />
                      {loadingCloud ? 'Syncing...' : 'Cloud backup active'}
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-[var(--fc-text-secondary)]">
                    Sign in with Google to back up & sync across devices
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setNameDraft(editableInitialName);
                openSubScreen('edit_profile');
              }}
              className="min-h-[36px] px-3.5 rounded-full bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] text-xs font-semibold text-[var(--fc-text)] hover:border-[#8357E8]/50 shrink-0 cursor-pointer"
            >
              Edit
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            {user ? (
              <button
                type="button"
                onClick={() => void onSignOut()}
                className="min-h-[42px] px-5 fc-btn-secondary text-xs inline-flex items-center gap-2 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            ) : (
              <GoogleSignInButton
                loading={signingIn}
                label="Continue with Google"
                onClick={() => void onSignIn()}
              />
            )}
          </div>
          {authError && (
            <p className="text-xs text-[#E63946] font-medium leading-relaxed">{authError}</p>
          )}
        </section>

        {/* Quick Dark / Light Mode Theme Toggle */}
        <div className="fc-card px-4 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                isDarkActive
                  ? 'bg-[#8357E8]/20 text-[#C4B5FD]'
                  : 'bg-[#F2A93B]/15 text-[#D98218]'
              }`}
            >
              {isDarkActive ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
            </span>
            <div className="min-w-0">
              <div className="text-sm font-bold text-[var(--fc-text)]">Dark Mode</div>
              <div className="text-[11px] text-[var(--fc-text-secondary)]">
                {themeMode === 'system'
                  ? `Following system (${isDarkActive ? 'Dark' : 'Light'})`
                  : isDarkActive
                    ? 'Dark theme active'
                    : 'Light theme active'}
              </div>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={isDarkActive}
            aria-label="Toggle dark mode"
            onClick={handleToggleDarkMode}
            className={`w-14 h-8 rounded-full p-1 transition-all shrink-0 flex items-center cursor-pointer ${
              isDarkActive
                ? 'fc-gradient justify-end shadow-sm shadow-[#8357E8]/35'
                : 'bg-[var(--fc-surface-muted)] border border-[var(--fc-border)] justify-start'
            }`}
          >
            <span className="w-6 h-6 rounded-full bg-white shadow-sm flex items-center justify-center">
              {isDarkActive ? (
                <Moon className="w-3.5 h-3.5 text-[#8357E8]" />
              ) : (
                <Sun className="w-3.5 h-3.5 text-[#D98218]" />
              )}
            </span>
          </button>
        </div>

        {/* FemCura+ BrandGradient Upgrade Banner */}
        <button
          type="button"
          onClick={onOpenFemCuraPlus}
          className="w-full text-left rounded-[22px] p-4 fc-gradient text-white flex items-center justify-between gap-3 shadow-md shadow-[#8357E8]/20 cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <FemVerseLogo size={40} className="ring-2 ring-white/35 shrink-0" />
            <div className="min-w-0">
              <div className="text-sm font-bold text-white">FemCura+ Wellness</div>
              <p className="text-xs text-white/88 truncate">
                Aria voice companion, meal scanner & 42-week guide
              </p>
            </div>
          </div>
          <span className="min-h-[34px] px-3.5 rounded-full bg-white text-[#2A1745] text-xs font-bold inline-flex items-center gap-1 shrink-0">
            Explore
            <ChevronRight className="w-3.5 h-3.5" />
          </span>
        </button>

        {/* My Reports Row */}
        <button
          type="button"
          onClick={onOpenReports}
          className="w-full fc-card hover:border-[#8357E8]/45 px-4 py-4 flex items-center justify-between gap-3 cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-[#8357E8]/12 text-[#8357E8] dark:text-[#C4B5FD] flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </span>
            <div className="text-left">
              <div className="text-sm font-bold text-[var(--fc-text)]">My Reports</div>
              <div className="text-[11px] text-[var(--fc-text-secondary)]">
                {reportCount > 0
                  ? `${reportCount} saved medical ${reportCount === 1 ? 'record' : 'records'}`
                  : 'Store ultrasounds, lab panels & checkup notes'}
              </div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[var(--fc-text-secondary)]" />
        </button>

        {/* My Goal 3-Card Switcher */}
        <section className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--fc-text-secondary)] px-1">
            My Goal
          </h2>
          <div className="grid grid-cols-3 gap-2.5">
            {[
              { id: 'track_periods' as const, label: 'Track Periods' },
              { id: 'get_pregnant' as const, label: 'Get Pregnant' },
              { id: 'track_pregnancy' as const, label: 'Track Pregnancy' },
            ].map((item) => {
              const active = userGoal === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (active) return;
                    setPendingGoalModal(item.id);
                  }}
                  className={`relative min-h-[86px] p-3.5 rounded-[20px] border text-left flex flex-col justify-end transition-all cursor-pointer ${
                    active
                      ? 'fc-gradient border-transparent text-white shadow-md shadow-[#8357E8]/25'
                      : 'bg-[var(--fc-surface)] border-[var(--fc-border)] text-[var(--fc-text)] hover:border-[#8357E8]/50'
                  }`}
                >
                  {active && (
                    <span className="absolute top-2.5 right-2.5 w-5 h-5 rounded-full bg-white text-[#8357E8] flex items-center justify-center">
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </span>
                  )}
                  <span className="text-xs sm:text-[13px] font-bold leading-snug">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              setCycleLenDraft(profile.cycleLength);
              setPeriodLenDraft(profile.periodLength);
              openSubScreen('periods_settings');
            }}
            className="w-full fc-card hover:border-[#8357E8]/45 px-4 py-4 flex items-center justify-between gap-3 cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-[#E63946]/12 text-[#E63946] flex items-center justify-center shrink-0">
                <Droplet className="w-5 h-5" />
              </span>
              <div className="text-left">
                <div className="text-sm font-bold text-[var(--fc-text)]">Periods Settings</div>
                <div className="text-[11px] text-[var(--fc-text-secondary)] font-mono tabular-nums">
                  {profile.cycleLength}d cycle · {profile.periodLength}d period
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[var(--fc-text-secondary)]" />
          </button>
        </section>

        {/* Personal & Nutrition Settings */}
        <section className="space-y-2.5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--fc-text-secondary)] px-1">
            Personal & Nutrition
          </h2>
          <div className="fc-card divide-y divide-[var(--fc-border)] overflow-hidden">
            <button
              type="button"
              onClick={() => openSubScreen('general_settings')}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[var(--fc-surface-muted)]/60 cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <UserCog className="w-4 h-4 text-[#8357E8] shrink-0" />
                <div className="text-left min-w-0">
                  <div className="text-sm font-semibold text-[var(--fc-text)]">General Setting</div>
                  <div className="text-[11px] text-[var(--fc-text-secondary)] truncate">
                    {nutritionPrefs.wellnessGoal} · {nutritionPrefs.dietType} · {nutritionPrefs.weightKg} kg
                  </div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[var(--fc-text-secondary)] shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => openSubScreen('nutrition_settings')}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[var(--fc-surface-muted)]/60 cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Utensils className="w-4 h-4 text-[#2EAB66] shrink-0" />
                <div className="text-left min-w-0">
                  <div className="text-sm font-semibold text-[var(--fc-text)]">Nutrition Setting</div>
                  <div className="text-[11px] text-[var(--fc-text-secondary)] truncate">
                    {nutritionPrefs.mealsPerDay} meals/day · {nutritionPrefs.cuisine} · Allergies
                  </div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[var(--fc-text-secondary)] shrink-0" />
            </button>
          </div>
        </section>

        {/* App Settings Section (Including Interactive Light / Dark / System Theme Switcher!) */}
        <section className="space-y-2.5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--fc-text-secondary)] px-1">
            App Settings
          </h2>
          <div className="fc-card divide-y divide-[var(--fc-border)] overflow-hidden">
            <button
              type="button"
              onClick={() => openSubScreen('theme')}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[var(--fc-surface-muted)]/60 cursor-pointer"
            >
              <div className="flex items-center gap-3 text-sm font-semibold text-[var(--fc-text)]">
                <SunMoon className="w-4 h-4 text-[#8357E8]" />
                <span>App Theme</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#8357E8] dark:text-[#C4B5FD]">
                <span>{themeModeLabel}</span>
                <ChevronRight className="w-4 h-4 text-[var(--fc-text-secondary)]" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => openSubScreen('reminders')}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[var(--fc-surface-muted)]/60 cursor-pointer"
            >
              <div className="flex items-center gap-3 text-sm font-semibold text-[var(--fc-text)]">
                <Bell className="w-4 h-4 text-[#C44B8F]" />
                <span>Reminders</span>
              </div>
              <ChevronRight className="w-4 h-4 text-[var(--fc-text-secondary)]" />
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onReplayOnboarding();
              }}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[var(--fc-surface-muted)]/60 cursor-pointer"
            >
              <div className="flex items-center gap-3 text-sm font-semibold text-[var(--fc-text)]">
                <RotateCcw className="w-4 h-4 text-[#2BB3A3]" />
                <span>Replay Setup Wizard</span>
              </div>
              <ChevronRight className="w-4 h-4 text-[var(--fc-text-secondary)]" />
            </button>
          </div>
        </section>

        {/* More & Store Policy Compliance Section */}
        <section className="space-y-2.5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--fc-text-secondary)] px-1">
            More
          </h2>
          <div className="fc-card divide-y divide-[var(--fc-border)] overflow-hidden">
            <button
              type="button"
              onClick={() => setShowRateModal(true)}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[var(--fc-surface-muted)]/60 cursor-pointer"
            >
              <div className="flex items-center gap-3 text-sm font-semibold text-[var(--fc-text)]">
                <Star className="w-4 h-4 text-[#F2A93B]" />
                <span>Rate FemCura</span>
              </div>
              <ChevronRight className="w-4 h-4 text-[var(--fc-text-secondary)]" />
            </button>

            {[
              { id: 'feedback' as const, label: 'Send us feedback', icon: MessageSquare },
              { id: 'privacy' as const, label: 'Privacy Policy', icon: ShieldCheck },
              { id: 'terms' as const, label: 'Terms & Conditions', icon: FileText },
              { id: 'medical' as const, label: 'Medical Disclaimer', icon: Info },
              { id: 'about' as const, label: 'About FemCura', icon: UserIcon },
            ].map((row) => {
              const Icon = row.icon;
              return (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => {
                    setInfoTopic(row.id);
                    openSubScreen('info');
                  }}
                  className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[var(--fc-surface-muted)]/60 cursor-pointer"
                >
                  <div className="flex items-center gap-3 text-sm font-semibold text-[var(--fc-text)]">
                    <Icon className="w-4 h-4 text-[var(--fc-text-secondary)]" />
                    <span>{row.label}</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[var(--fc-text-secondary)]" />
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setShowDeleteConfirm(true)}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[#E63946]/8 cursor-pointer"
            >
              <div className="flex items-center gap-3 text-sm font-semibold text-[#E63946]">
                <Trash2 className="w-4 h-4 text-[#E63946]" />
                <span>Delete Account &amp; Data</span>
              </div>
              <ChevronRight className="w-4 h-4 text-[var(--fc-text-secondary)]" />
            </button>
          </div>
        </section>
      </div>

      {/* Rate FemCura Modal */}
      {showRateModal && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowRateModal(false);
          }}
          className="fixed inset-0 z-[65] bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-4 pb-[calc(16px+var(--fc-safe-bottom))] sm:pb-4 fc-backdrop-in"
        >
          <div className="w-full max-w-sm rounded-3xl bg-[var(--fc-surface)] border border-[var(--fc-border)] p-6 text-center space-y-4 shadow-2xl fc-sheet-up">
            <div className="flex justify-center">
              <FemVerseLogo size={48} />
            </div>
            <div className="space-y-1">
              <h3 className="font-display text-xl text-[var(--fc-text)]">Enjoying FemCura?</h3>
              <p className="text-xs text-[var(--fc-text-secondary)]">
                Tap a star to share your experience.
              </p>
            </div>
            <div className="flex items-center justify-center gap-2 py-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRatingStars(star)}
                  aria-label={`Rate ${star} stars`}
                  className="p-1 cursor-pointer transition-transform hover:scale-110"
                >
                  <Star
                    className={`w-8 h-8 ${
                      star <= ratingStars
                        ? 'fill-[#F2A93B] text-[#F2A93B]'
                        : 'text-[var(--fc-border)]'
                    }`}
                  />
                </button>
              ))}
            </div>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  const existing = loadStoredFeedback();
                  saveStoredFeedback({
                    stars: ratingStars,
                    text: existing?.text ?? '',
                    savedAt: new Date().toISOString(),
                  });
                  setShowRateModal(false);
                  onNotify(`Saved your ${ratingStars}-star rating on this device — thank you!`);
                }}
                className="w-full min-h-[48px] fc-btn-primary text-sm cursor-pointer"
              >
                Submit Rating
              </button>
              <button
                type="button"
                onClick={() => setShowRateModal(false)}
                className="w-full min-h-[42px] text-xs font-semibold text-[var(--fc-text-secondary)] cursor-pointer"
              >
                Not now
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Goal Switch Bottom Sheet Modal */}
      {pendingGoalModal && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setPendingGoalModal(null);
          }}
          className="fixed inset-0 z-[60] bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center fc-backdrop-in"
        >
          <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-[var(--fc-surface)] border-t sm:border border-[var(--fc-border)] overflow-hidden shadow-2xl fc-sheet-up">
            <div className="p-6 pb-5 fc-gradient text-white relative text-center space-y-3">
              <button
                type="button"
                onClick={() => setPendingGoalModal(null)}
                aria-label="Cancel switch"
                className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/20 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-xs flex items-center justify-center mx-auto">
                {pendingGoalModal === 'track_pregnancy' ? (
                  <Sparkles className="w-7 h-7 text-white" />
                ) : (
                  <FemVerseLogo size={40} />
                )}
              </div>

              <div className="space-y-1">
                <h3 className="font-display text-2xl">
                  {pendingGoalModal === 'track_pregnancy'
                    ? 'Discover Pregnancy Mode'
                    : pendingGoalModal === 'get_pregnant'
                      ? 'Optimize Your Fertility Window'
                      : 'Take Control of Your Cycle'}
                </h3>
                <p className="text-xs sm:text-sm text-white/90">
                  {pendingGoalModal === 'track_pregnancy'
                    ? 'A calm, week-by-week guide for your pregnancy journey.'
                    : pendingGoalModal === 'get_pregnant'
                      ? 'Clear daily conception forecasts & ovulation tracking.'
                      : 'Smarter tracking for every phase of you.'}
                </p>
              </div>
            </div>

            <div className="p-6 pb-[calc(24px+var(--fc-safe-bottom))] sm:pb-6 space-y-5">
              <ul className="space-y-2.5">
                {(pendingGoalModal === 'track_pregnancy'
                  ? [
                      "Track your baby's weekly growth (Weeks 1–42)",
                      'Understand trimester body changes & milestones',
                      'Log and monitor pregnancy symptoms & kicks',
                    ]
                  : pendingGoalModal === 'get_pregnant'
                    ? [
                        'Highlight peak 6-day fertile window & ovulation',
                        'Daily pregnancy probability forecast on calendar',
                        'Preconception folate & iron nutrition targets',
                      ]
                    : [
                        'Accurate period & ovulation predictions',
                        'Log symptoms, moods & cravings',
                        'Create personalized daily health insights',
                        'Access expert-backed wellness guides',
                      ]
                ).map((point) => (
                  <li key={point} className="flex items-start gap-2.5 text-xs sm:text-sm text-[var(--fc-text)]">
                    <span className="w-5 h-5 rounded-full bg-[#2EAB66]/14 text-[#2EAB66] flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    </span>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                onClick={() => void handleConfirmGoalModal(pendingGoalModal)}
                className="w-full min-h-[52px] fc-btn-primary text-sm cursor-pointer"
              >
                Switch Mode
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Account & Data Confirmation Modal (Play Store & App Store Policy Compliance) */}
      {showDeleteConfirm && (
        <div
          onClick={(e) => {
            if (!deletingAccount && e.target === e.currentTarget) setShowDeleteConfirm(false);
          }}
          className="fixed inset-0 z-[65] bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-4 pb-[calc(16px+var(--fc-safe-bottom))] sm:pb-4 fc-backdrop-in"
        >
          <div className="w-full max-w-sm rounded-3xl bg-[var(--fc-surface)] border border-[#E63946]/35 p-6 space-y-4 shadow-2xl fc-sheet-up">
            <div className="w-12 h-12 rounded-full bg-[#E63946]/12 border border-[#E63946]/30 text-[#E63946] flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1.5">
              <h3 className="font-display text-xl text-[var(--fc-text)]">
                Delete Account &amp; Data?
              </h3>
              <p className="text-xs text-[var(--fc-text-secondary)] leading-relaxed">
                This permanently clears your cycle &amp; pregnancy logs, meal diary, medical reports, and Aria AI chat history from this device
                {user ? ' and your signed-in FemCura cloud account' : ''}. This action cannot be undone.
              </p>
            </div>

            <div className="flex flex-col gap-2.5 pt-1">
              <button
                type="button"
                disabled={deletingAccount}
                onClick={async () => {
                  setDeletingAccount(true);
                  try {
                    await onDeleteAccountAndData();
                    setShowDeleteConfirm(false);
                  } finally {
                    setDeletingAccount(false);
                  }
                }}
                className="w-full min-h-[48px] rounded-full bg-[#E63946] hover:bg-[#D12B38] disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
              >
                {deletingAccount ? 'Deleting data...' : 'Delete Permanently'}
              </button>
              <button
                type="button"
                disabled={deletingAccount}
                onClick={() => setShowDeleteConfirm(false)}
                className="w-full min-h-[46px] fc-btn-secondary text-sm cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
