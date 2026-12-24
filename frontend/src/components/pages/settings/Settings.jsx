import { useCallback, useEffect, useMemo, useState, memo } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertTriangle,
  Bell,
  CalendarDays,
  Check,
  Clock,
  Download,
  Eye,
  EyeOff,
  FileBarChart,
  FolderKanban,
  Globe,
  Layout,
  Loader2,
  Lock,
  Mail,
  Monitor,
  Moon,
  Palette,
  RotateCcw,
  Save,
  Settings as SettingsIcon,
  Sliders,
  Smartphone,
  Sun,
  Trash2,
  Type,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import PageHeader from '../../common/PageHeader';
import ThemedSelect from '../../ui/ThemedSelect';
import { useTheme } from '../../../hooks/useTheme';
import { useAuth } from '../../../hooks/useAuth';
import authService from '../../../services/authService';
import { isAdminOrSuperAdmin } from '../../../config/roles';
import {
  DEFAULT_PREFERENCES,
  loadPreferences,
  savePreferences,
  applyPreferences,
} from '../../../utils/preferences';
import { toast } from 'react-hot-toast';

const DEFAULT_SETTINGS = {
  ...DEFAULT_PREFERENCES,
  emailNotifications: true,
  pushNotifications: true,
  meetingReminders: true,
  projectUpdates: true,
  weeklyReports: false,
  profileVisibility: 'public',
  showEmail: true,
  showPhone: false,
  theme: 'auto',
};

const LANGUAGE_OPTIONS = [
  { value: 'English', label: 'English', hint: 'Default interface language' },
  { value: 'Hindi', label: 'Hindi (हिन्दी)', hint: 'Regional preference' },
  { value: 'Gujarati', label: 'Gujarati (ગુજરાતી)', hint: 'Regional preference' },
  { value: 'Spanish', label: 'Spanish (Español)' },
  { value: 'French', label: 'French (Français)' },
  { value: 'German', label: 'German (Deutsch)' },
];

const TIMEZONE_OPTIONS = [
  { value: 'UTC+05:30 (India Standard Time)', label: 'UTC+05:30 (IST)', hint: 'India Standard Time' },
  { value: 'UTC+00:00 (GMT)', label: 'UTC+00:00 (GMT)', hint: 'Greenwich Mean Time' },
  { value: 'UTC-05:00 (Eastern Time)', label: 'UTC-05:00 (ET)', hint: 'Eastern Time' },
  { value: 'UTC-06:00 (Central Time)', label: 'UTC-06:00 (CT)', hint: 'Central Time' },
  { value: 'UTC-07:00 (Mountain Time)', label: 'UTC-07:00 (MT)', hint: 'Mountain Time' },
  { value: 'UTC-08:00 (Pacific Time)', label: 'UTC-08:00 (PT)', hint: 'Pacific Time' },
  { value: 'UTC+01:00 (Central European Time)', label: 'UTC+01:00 (CET)', hint: 'Central European Time' },
];

const DATE_FORMAT_OPTIONS = [
  { value: 'DD/MM/YYYY', label: 'DD/MM/YYYY', hint: 'Example: 22/12/2026' },
  { value: 'MM/DD/YYYY', label: 'MM/DD/YYYY', hint: 'Example: 12/22/2026' },
  { value: 'YYYY-MM-DD', label: 'YYYY-MM-DD', hint: 'Example: 2026-12-22' },
];

const FONT_SIZE_OPTIONS = [
  { value: 'small', label: 'Small', hint: 'Compact text scale (14.5px)' },
  { value: 'medium', label: 'Medium', hint: 'Default balanced scale (16px)' },
  { value: 'large', label: 'Large', hint: 'Comfortable larger text (17.5px)' },
];

const DENSITY_OPTIONS = [
  { value: 'compact', label: 'Compact', hint: 'Tighter spacing, more on screen' },
  { value: 'comfortable', label: 'Comfortable', hint: 'Balanced spacing (default)' },
  { value: 'spacious', label: 'Spacious', hint: 'Extra breathing room' },
];

const ToggleRow = ({
  icon: Icon,
  tint,
  label,
  description,
  checked,
  onToggle,
}) => (
  <div className='flex items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40 sm:px-6'>
    <div className='flex min-w-0 flex-1 items-center gap-3'>
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${tint}`}
      >
        <Icon className='h-4 w-4' aria-hidden='true' />
      </span>
      <div className='min-w-0 flex-1'>
        <p className='truncate text-[13.5px] font-semibold leading-tight text-slate-900 dark:text-white'>
          {label}
        </p>
        <p className='mt-0.5 text-[11.5px] leading-snug text-slate-500 dark:text-slate-400'>
          {description}
        </p>
      </div>
    </div>
    <button
      type='button'
      role='switch'
      aria-checked={Boolean(checked)}
      aria-label={label}
      onClick={onToggle}
      className={`no-touch-target relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 ${
        checked
          ? 'bg-indigo-600 dark:bg-indigo-500'
          : 'bg-slate-300 dark:bg-slate-700'
      }`}
    >
      <span
        className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${
          checked ? 'translate-x-[22px]' : 'translate-x-[3px]'
        }`}
      />
    </button>
  </div>
);

const DELETE_REASONS = [
  'Graduated / Completed Course',
  'Transferred to Another Institution',
  'No Longer Using System',
  'Privacy Concerns',
  'Duplicate Account',
  'Other',
];

const Settings = memo(() => {
  const { themeMode, setThemeMode, THEME_MODES } = useTheme();
  const { user, updateSettings } = useAuth();
  const isAdmin = isAdminOrSuperAdmin(user);
  const [activeTab, setActiveTab] = useState(() => {
    if (typeof window !== 'undefined') {
      const requested = new URLSearchParams(window.location.search).get('tab');
      if (requested && ['general', 'notifications', 'privacy', 'account'].includes(requested)) {
        return requested;
      }
    }
    return 'general';
  });
  const [loading, setLoading] = useState(false);

  const [draftSettings, setDraftSettings] = useState(null);
  const [deletionStatus, setDeletionStatus] = useState(null);
  const [deletionLoading, setDeletionLoading] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [showDeletePassword, setShowDeletePassword] = useState(false);
  const [deletePwStatus, setDeletePwStatus] = useState('idle'); // 'idle' | 'checking' | 'valid' | 'invalid'
  const [deletePwError, setDeletePwError] = useState('');
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleteReasonCategory, setDeleteReasonCategory] = useState('');
  const [deleteReason, setDeleteReason] = useState('');
  const [deleteAck, setDeleteAck] = useState(false);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  // Debounced backend verification of current password inside deletion modal
  useEffect(() => {
    if (!showDeleteModal || isAdmin) return undefined;
    if (!deletePassword) {
      setDeletePwStatus('idle');
      setDeletePwError('');
      return undefined;
    }
    setDeletePwStatus('checking');
    setDeletePwError('');
    const timer = setTimeout(async () => {
      const res = await authService.verifyPassword(deletePassword);
      if (res.success && res.data?.valid) {
        setDeletePwStatus('valid');
        setDeletePwError('');
      } else {
        setDeletePwStatus('invalid');
        setDeletePwError(res.message || 'Current password is incorrect.');
      }
    }, 450);
    return () => clearTimeout(timer);
  }, [deletePassword, isAdmin, showDeleteModal]);

  const canSubmitDeletion =
    deletePwStatus === 'valid' &&
    Boolean(deleteReasonCategory) &&
    deleteConfirmText === 'DELETE' &&
    deleteAck &&
    !deleteSubmitting;

  const fetchDeletionStatus = useCallback(async () => {
    if (!user || isAdmin) return;
    setDeletionLoading(true);
    const res = await authService.getDeletionRequestStatus();
    if (res.success && res.data) {
      setDeletionStatus(res.data);
    }
    setDeletionLoading(false);
  }, [user, isAdmin]);

  useEffect(() => {
    if (activeTab !== 'account' || !user || isAdmin) return undefined;
    const timer = setTimeout(() => {
      void fetchDeletionStatus();
    }, 0);
    return () => clearTimeout(timer);
  }, [activeTab, fetchDeletionStatus, isAdmin, user]);

  useEffect(() => {
    if (!showDeleteModal) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setShowDeleteModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [showDeleteModal]);

  const handleSubmitDeletion = useCallback(async (e) => {
    e.preventDefault();
    setDeleteError('');
    if (deletePwStatus !== 'valid') {
      setDeleteError('Please verify your current password first.');
      return;
    }
    if (!deleteReasonCategory) {
      setDeleteError('Please select a reason for account deletion.');
      return;
    }
    if (!deleteAck) {
      setDeleteError('Please acknowledge that permanent deletion cannot be undone.');
      return;
    }
    if (deleteConfirmText !== 'DELETE') {
      setDeleteError('Type DELETE exactly (uppercase) to confirm.');
      return;
    }
    setDeleteSubmitting(true);
    const res = await authService.submitDeletionRequest({
      password: deletePassword,
      confirmationText: deleteConfirmText,
      reasonCategory: deleteReasonCategory,
      reason: deleteReason.trim(),
      source: 'in_app',
    });
    setDeleteSubmitting(false);
    if (res.success) {
      setShowDeleteModal(false);
      setDeletePassword('');
      setDeletePwStatus('idle');
      setDeletePwError('');
      setDeleteConfirmText('');
      setDeleteReasonCategory('');
      setDeleteReason('');
      setDeleteAck(false);
      toast.success('Account deletion request submitted for admin review.');
      await fetchDeletionStatus();
    } else {
      setDeleteError(res.message || 'Could not submit deletion request.');
    }
  }, [deleteAck, deleteConfirmText, deletePassword, deletePwStatus, deleteReason, deleteReasonCategory, fetchDeletionStatus]);

  const handleCancelDeletion = useCallback(async () => {
    setDeletionLoading(true);
    const res = await authService.cancelDeletionRequest();
    setDeletionLoading(false);
    if (res.success) {
      toast.success('Deletion request cancelled. Your account remains active.');
      await fetchDeletionStatus();
    } else {
      toast.error(res.message || 'Could not cancel deletion request.');
    }
  }, [fetchDeletionStatus]);

  const settings = useMemo(() => {
    const persisted = loadPreferences(user?.settings || {});
    return draftSettings ?? { ...DEFAULT_SETTINGS, ...(user?.settings || {}), ...persisted };
  }, [draftSettings, user?.settings]);

  // Keep global document attributes synced with saved settings on mount/login
  useEffect(() => {
    applyPreferences(settings);
  }, [settings]);

  const updateField = useCallback(
    (name, value) => {
      setDraftSettings((prev) => {
        const base =
          prev ?? {
            ...DEFAULT_SETTINGS,
            ...(user?.settings || {}),
            ...loadPreferences(user?.settings || {}),
          };
        const next = { ...base, [name]: value };
        // Live-preview display prefs immediately
        if (['language', 'timezone', 'dateFormat', 'fontSize', 'density'].includes(name)) {
          applyPreferences(next);
        }
        return next;
      });
    },
    [user?.settings]
  );

  const handleSelectChange = useCallback(
    (e) => {
      const { name, value } = e.target;
      updateField(name, value);
    },
    [updateField]
  );

  const handleToggle = useCallback(
    (name) => {
      setDraftSettings((prev) => {
        const base =
          prev ?? {
            ...DEFAULT_SETTINGS,
            ...(user?.settings || {}),
            ...loadPreferences(user?.settings || {}),
          };
        return { ...base, [name]: !base[name] };
      });
    },
    [user?.settings]
  );

  const handleThemeSelect = useCallback(
    (value) => {
      setThemeMode(value);
      updateField('theme', value);
    },
    [setThemeMode, updateField]
  );

  const handleSave = useCallback(async () => {
    setLoading(true);
    try {
      savePreferences({
        language: settings.language,
        timezone: settings.timezone,
        dateFormat: settings.dateFormat,
        fontSize: settings.fontSize,
        density: settings.density,
      });
      const res = await updateSettings(settings);
      if (res?.success !== false) {
        setDraftSettings(null);
      }
    } finally {
      setLoading(false);
    }
  }, [settings, updateSettings]);

  const handleCancel = useCallback(() => {
    const reverted = loadPreferences(user?.settings || {});
    applyPreferences(reverted);
    setDraftSettings(null);
    toast('Unsaved changes discarded', { icon: '↩️' });
  }, [user?.settings]);

  const handleExportData = useCallback(() => {
    const json = JSON.stringify(
      { user, settings, exportDate: new Date().toISOString() },
      null,
      2
    );
    const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `account_data_${(user?.name || 'user').replace(/\s+/g, '_').toLowerCase()}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.success('Your data has been exported successfully.');
  }, [user, settings]);

  const handleReset = useCallback(() => {
    if (window.confirm('Are you sure you want to reset all settings to default?')) {
      const defaults = {
        ...DEFAULT_SETTINGS,
        theme: THEME_MODES.AUTO,
      };
      setDraftSettings(defaults);
      savePreferences(DEFAULT_PREFERENCES);
      setThemeMode(THEME_MODES.AUTO);
      updateSettings(defaults);
      toast.success('Settings reset to defaults');
    }
  }, [setThemeMode, THEME_MODES, updateSettings]);

  const tabs = useMemo(
    () => [
      { id: 'general', label: 'General', icon: SettingsIcon },
      { id: 'appearance', label: 'Appearance', icon: Palette },
      { id: 'notifications', label: 'Alerts', icon: Bell },
      { id: 'privacy', label: 'Privacy', icon: Lock },
      { id: 'account', label: 'Account', icon: UserCog },
    ],
    []
  );

  const notificationItems = useMemo(
    () => [
      {
        name: 'emailNotifications',
        label: 'Email Notifications',
        description: 'Receive account and system updates via email',
        icon: Mail,
        tint: 'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400',
      },
      {
        name: 'pushNotifications',
        label: 'Push Notifications',
        description: 'Instant browser and mobile alerts',
        icon: Smartphone,
        tint: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400',
      },
      {
        name: 'meetingReminders',
        label: 'Meeting Reminders',
        description: 'Alerts before scheduled review meetings',
        icon: CalendarDays,
        tint: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400',
      },
      {
        name: 'projectUpdates',
        label: 'Project Updates',
        description: 'Status, milestone, and guide change alerts',
        icon: FolderKanban,
        tint: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400',
      },
      {
        name: 'weeklyReports',
        label: 'Weekly Reports',
        description: 'Digest summary delivered each week',
        icon: FileBarChart,
        tint: 'bg-purple-50 text-purple-600 dark:bg-purple-500/15 dark:text-purple-400',
      },
    ],
    []
  );

  const privacyOptions = useMemo(
    () => [
      {
        value: 'public',
        label: 'Public',
        description: 'Anyone on the platform can view your profile',
        icon: Globe,
      },
      {
        value: 'community',
        label: 'Community Only',
        description: 'Visible only to authenticated institution users',
        icon: Users,
      },
      {
        value: 'private',
        label: 'Private',
        description: 'Only you and authorized admins can view details',
        icon: EyeOff,
      },
    ],
    []
  );

  const themes = useMemo(
    () => [
      {
        value: 'light',
        label: 'Light',
        desc: 'Clean & bright',
        icon: Sun,
        preview: 'bg-gradient-to-br from-slate-50 to-blue-100 border-slate-200',
        iconColor: 'text-amber-500',
      },
      {
        value: 'dark',
        label: 'Dark',
        desc: 'Easy on eyes',
        icon: Moon,
        preview:
          'bg-gradient-to-br from-slate-900 to-indigo-950 border-slate-700',
        iconColor: 'text-indigo-300',
      },
      {
        value: 'auto',
        label: 'Auto',
        desc: 'Match device',
        icon: Monitor,
        preview:
          'bg-gradient-to-br from-white via-slate-200 to-slate-800 border-slate-300',
        iconColor: 'text-slate-700 dark:text-slate-200',
      },
    ],
    []
  );

  const hasChanges = draftSettings !== null;

  return (
    <div className='sps-settings-page space-y-4 sm:space-y-6 animate-fade-in pt-0 pb-8'>
      <style>{`
        .sps-settings-page label.sps-inline-label {
          display: flex !important;
          flex-direction: row !important;
          flex-wrap: nowrap !important;
          align-items: center !important;
          gap: 6px !important;
          white-space: nowrap !important;
          margin-bottom: 6px !important;
        }
        .sps-settings-page label.sps-inline-label svg {
          flex-shrink: 0 !important;
        }
      `}</style>

      <PageHeader
        title='Application Settings'
        subtitle='Customize language, timezone, display preferences, alerts, and privacy'
        icon={Sliders}
        badge={hasChanges ? 'Unsaved Changes' : undefined}
      />

      {/* Responsive Tab Navigation */}
      <div className='no-scrollbar flex items-center gap-1.5 overflow-x-auto rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-xs dark:border-slate-800 dark:bg-slate-900'>
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type='button'
              onClick={() => setActiveTab(tab.id)}
              className={`no-touch-target flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors sm:flex-1 sm:justify-center sm:py-2.5 sm:text-[13px] ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-xs dark:bg-indigo-500'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className='h-3.5 w-3.5 sm:h-4 sm:w-4' aria-hidden='true' />
              <span className='whitespace-nowrap'>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Settings Content Card (allow dropdown popovers to overflow cleanly) */}
      <div className='rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900'>
        <AnimatePresence mode='wait'>
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
          >
            {activeTab === 'general' && (
              <div className='space-y-5 p-4 sm:p-6'>
                <div className='border-b border-slate-100 pb-3 dark:border-slate-800'>
                  <h3 className='text-sm font-bold text-slate-900 dark:text-white sm:text-base'>
                    Language &amp; Region
                  </h3>
                  <p className='mt-0.5 text-xs text-slate-500 dark:text-slate-400'>
                    These preferences persist after refresh and login across the app.
                  </p>
                </div>

                <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'>
                  <div className='space-y-1.5'>
                    <label className='sps-inline-label text-xs font-semibold text-slate-600 dark:text-slate-300'>
                      <Globe className='h-3.5 w-3.5 text-indigo-500' aria-hidden='true' />
                      <span>Language</span>
                    </label>
                    <ThemedSelect
                      name='language'
                      ariaLabel='Language'
                      value={settings.language}
                      onChange={handleSelectChange}
                      options={LANGUAGE_OPTIONS}
                    />
                  </div>

                  <div className='space-y-1.5'>
                    <label className='sps-inline-label text-xs font-semibold text-slate-600 dark:text-slate-300'>
                      <Clock className='h-3.5 w-3.5 text-indigo-500' aria-hidden='true' />
                      <span>Time Zone</span>
                    </label>
                    <ThemedSelect
                      name='timezone'
                      ariaLabel='Time Zone'
                      value={settings.timezone}
                      onChange={handleSelectChange}
                      options={TIMEZONE_OPTIONS}
                    />
                  </div>

                  <div className='space-y-1.5'>
                    <label className='sps-inline-label text-xs font-semibold text-slate-600 dark:text-slate-300'>
                      <CalendarDays
                        className='h-3.5 w-3.5 text-indigo-500'
                        aria-hidden='true'
                      />
                      <span>Date Format</span>
                    </label>
                    <ThemedSelect
                      name='dateFormat'
                      ariaLabel='Date Format'
                      value={settings.dateFormat}
                      onChange={handleSelectChange}
                      options={DATE_FORMAT_OPTIONS}
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'appearance' && (
              <div className='space-y-6 p-4 sm:p-6'>
                <div>
                  <h3 className='text-sm font-bold text-slate-900 dark:text-white sm:text-base'>
                    Theme Preference
                  </h3>
                  <p className='mt-0.5 text-xs text-slate-500 dark:text-slate-400'>
                    Auto mode automatically follows your device theme.
                  </p>

                  <div className='mt-3.5 grid grid-cols-3 gap-2.5 sm:gap-4'>
                    {themes.map((theme) => {
                      const Icon = theme.icon;
                      const selected = themeMode === theme.value;
                      return (
                        <button
                          key={theme.value}
                          type='button'
                          onClick={() => handleThemeSelect(theme.value)}
                          className={`no-touch-target flex flex-col items-center gap-2 rounded-2xl border p-2.5 text-center transition-colors sm:p-4 ${
                            selected
                              ? 'border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-500/30 dark:border-indigo-400 dark:bg-indigo-500/15'
                              : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800/50'
                          }`}
                        >
                          <div
                            className={`flex h-11 w-full items-center justify-center rounded-xl border ${theme.preview}`}
                          >
                            <Icon
                              className={`h-5 w-5 ${theme.iconColor}`}
                              aria-hidden='true'
                            />
                          </div>
                          <div>
                            <p className='text-xs font-bold text-slate-900 dark:text-white sm:text-sm'>
                              {theme.label}
                            </p>
                            <p className='hidden text-[11px] text-slate-500 dark:text-slate-400 sm:block'>
                              {theme.desc}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className='grid grid-cols-1 gap-4 border-t border-slate-100 pt-5 dark:border-slate-800 sm:grid-cols-2'>
                  <div className='space-y-1.5'>
                    <label className='sps-inline-label text-xs font-semibold text-slate-600 dark:text-slate-300'>
                      <Type className='h-3.5 w-3.5 text-indigo-500' aria-hidden='true' />
                      <span>Font Size</span>
                    </label>
                    <ThemedSelect
                      name='fontSize'
                      ariaLabel='Font Size'
                      value={settings.fontSize}
                      onChange={handleSelectChange}
                      options={FONT_SIZE_OPTIONS}
                    />
                  </div>

                  <div className='space-y-1.5'>
                    <label className='sps-inline-label text-xs font-semibold text-slate-600 dark:text-slate-300'>
                      <Layout className='h-3.5 w-3.5 text-indigo-500' aria-hidden='true' />
                      <span>Display Density</span>
                    </label>
                    <ThemedSelect
                      name='density'
                      ariaLabel='Display Density'
                      value={settings.density}
                      onChange={handleSelectChange}
                      options={DENSITY_OPTIONS}
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'notifications' && (
              <div>
                <div className='border-b border-slate-100 px-4 py-3.5 dark:border-slate-800 sm:px-6'>
                  <h3 className='text-sm font-bold text-slate-900 dark:text-white sm:text-base'>
                    Notification Preferences
                  </h3>
                  <p className='mt-0.5 text-xs text-slate-500 dark:text-slate-400'>
                    Control which real-time alerts and summaries you receive.
                  </p>
                </div>
                <div className='divide-y divide-slate-100 dark:divide-slate-800'>
                  {notificationItems.map((item) => (
                    <ToggleRow
                      key={item.name}
                      icon={item.icon}
                      tint={item.tint}
                      label={item.label}
                      description={item.description}
                      checked={settings[item.name]}
                      onToggle={() => handleToggle(item.name)}
                    />
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'privacy' && (
              <div className='space-y-5 p-4 sm:p-6'>
                <div>
                  <h3 className='text-sm font-bold text-slate-900 dark:text-white sm:text-base'>
                    Profile Visibility
                  </h3>
                  <p className='mt-0.5 text-xs text-slate-500 dark:text-slate-400'>
                    Choose who can see your profile inside the system.
                  </p>
                  <div className='mt-3 space-y-2'>
                    {privacyOptions.map((option) => {
                      const Icon = option.icon;
                      const selected =
                        settings.profileVisibility === option.value;
                      return (
                        <button
                          key={option.value}
                          type='button'
                          onClick={() => updateField('profileVisibility', option.value)}
                          className={`no-touch-target flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left transition-colors ${
                            selected
                              ? 'border-indigo-500 bg-indigo-50/70 dark:border-indigo-400 dark:bg-indigo-500/15'
                              : 'border-slate-200 bg-slate-50/60 hover:bg-slate-100/70 dark:border-slate-800 dark:bg-slate-800/40'
                          }`}
                        >
                          <span
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                              selected
                                ? 'bg-indigo-600 text-white'
                                : 'bg-white text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                            }`}
                          >
                            <Icon className='h-4 w-4' aria-hidden='true' />
                          </span>
                          <div className='min-w-0 flex-1'>
                            <p className='text-[13.5px] font-bold leading-tight text-slate-900 dark:text-white'>
                              {option.label}
                            </p>
                            <p className='mt-0.5 text-[11.5px] text-slate-500 dark:text-slate-400'>
                              {option.description}
                            </p>
                          </div>
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                              selected
                                ? 'border-indigo-600 bg-indigo-600 text-white'
                                : 'border-slate-300 dark:border-slate-600'
                            }`}
                          >
                            {selected && <Check className='h-3 w-3 stroke-[3]' />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className='overflow-hidden rounded-2xl border border-slate-200/80 dark:border-slate-800'>
                  <div className='border-b border-slate-100 bg-slate-50/70 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-800/40'>
                    <p className='text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500 dark:text-slate-400'>
                      Contact Visibility
                    </p>
                  </div>
                  <div className='divide-y divide-slate-100 dark:divide-slate-800'>
                    <ToggleRow
                      icon={Eye}
                      tint='bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400'
                      label='Show Email Address'
                      description='Display email on your profile card'
                      checked={settings.showEmail}
                      onToggle={() => handleToggle('showEmail')}
                    />
                    <ToggleRow
                      icon={Smartphone}
                      tint='bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400'
                      label='Show Phone Number'
                      description='Allow colleagues to view your phone'
                      checked={settings.showPhone}
                      onToggle={() => handleToggle('showPhone')}
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'account' && (
              <div className='space-y-4 p-4 sm:p-6'>
                <div className='flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-800/40 sm:flex-row sm:items-center'>
                  <div>
                    <h4 className='text-sm font-bold text-slate-900 dark:text-white'>
                      Export Account Data
                    </h4>
                    <p className='mt-0.5 text-xs text-slate-500 dark:text-slate-400'>
                      Download a JSON snapshot of your profile and settings
                    </p>
                  </div>
                  <button
                    type='button'
                    onClick={handleExportData}
                    className='no-touch-target inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-50 px-4 py-2.5 text-xs font-bold text-blue-700 transition-colors hover:bg-blue-100 dark:bg-blue-500/15 dark:text-blue-300 sm:w-auto'
                  >
                    <Download className='h-4 w-4' aria-hidden='true' />
                    Export Data
                  </button>
                </div>

                {/* Account Management — Permanent Delete Account */}
                <div className='rounded-2xl border border-rose-200 bg-rose-50/60 p-4 dark:border-rose-500/30 dark:bg-rose-950/20'>
                  <div className='flex flex-col justify-between gap-3 sm:flex-row sm:items-start'>
                    <div className='space-y-1'>
                      <h4 className='flex items-center gap-2 text-sm font-bold text-rose-800 dark:text-rose-200'>
                        <Trash2 className='h-4 w-4' aria-hidden='true' />
                        Delete Account
                      </h4>
                      <p className='text-xs leading-relaxed text-rose-900/80 dark:text-rose-100/80'>
                        Permanently remove your account, login credentials, active sessions, profile
                        records, notifications, and personal drafts. Shared academic records are
                        anonymized and unlinked. Requests are reviewed by an Admin and{' '}
                        <strong>auto-completed after {deletionStatus?.graceDays || 7} days</strong>{' '}
                        if not processed earlier.
                      </p>
                    </div>

                    {!isAdmin && !deletionStatus?.pendingRequest && (
                      <button
                        type='button'
                        onClick={() => {
                          setDeleteError('');
                          setShowDeleteModal(true);
                        }}
                        disabled={deletionLoading}
                        className='no-touch-target inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-rose-700 disabled:opacity-60 sm:w-auto'
                      >
                        <Trash2 className='h-4 w-4' aria-hidden='true' />
                        Delete Account
                      </button>
                    )}
                  </div>

                  {isAdmin && (
                    <p className='mt-3 rounded-xl border border-rose-200/80 bg-white/70 px-3 py-2 text-xs font-medium text-rose-800 dark:border-rose-500/25 dark:bg-slate-900/50 dark:text-rose-200'>
                      Super Admin accounts cannot be deleted through self-service to preserve
                      system administration continuity.
                    </p>
                  )}

                  {!isAdmin && deletionLoading && (
                    <div className='mt-3 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300'>
                      <Loader2 className='h-3.5 w-3.5 animate-spin' />
                      Checking deletion request status...
                    </div>
                  )}

                  {!isAdmin && deletionStatus?.pendingRequest && (
                    <div className='mt-3 rounded-xl border border-amber-300 bg-amber-50 p-3.5 dark:border-amber-500/40 dark:bg-amber-950/30'>
                      <div className='flex flex-col justify-between gap-3 sm:flex-row sm:items-center'>
                        <div className='space-y-0.5 text-xs text-amber-900 dark:text-amber-100'>
                          <p className='font-bold'>
                            Deletion Request Pending Review
                          </p>
                          <p>
                            Requested:{' '}
                            {new Date(
                              deletionStatus.pendingRequest.requestedAt
                            ).toLocaleString()}
                          </p>
                          <p className='font-semibold text-rose-700 dark:text-rose-300'>
                            Scheduled auto-deletion deadline:{' '}
                            {new Date(
                              deletionStatus.pendingRequest.scheduledDeletionAt
                            ).toLocaleString()}
                          </p>
                        </div>
                        <button
                          type='button'
                          onClick={handleCancelDeletion}
                          disabled={deletionLoading}
                          className='no-touch-target inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                        >
                          Cancel Request
                        </button>
                      </div>
                    </div>
                  )}

                  {!isAdmin &&
                    !deletionStatus?.pendingRequest &&
                    deletionStatus?.latestRequest?.status === 'rejected' && (
                      <div className='mt-3 rounded-xl border border-rose-200 bg-white/80 p-3 text-xs text-rose-800 dark:border-rose-500/30 dark:bg-slate-900/50 dark:text-rose-200'>
                        <p className='font-bold'>Status: Rejected</p>
                        <p className='mt-0.5 text-[11.5px]'>
                          Your previous deletion request was rejected
                          {deletionStatus.latestRequest.rejectedAt
                            ? ` on ${new Date(deletionStatus.latestRequest.rejectedAt).toLocaleString()}`
                            : ''}.
                          {deletionStatus.latestRequest.adminNotes
                            ? ` Note: ${deletionStatus.latestRequest.adminNotes}`
                            : ''}
                        </p>
                      </div>
                    )}

                  {!isAdmin &&
                    !deletionStatus?.pendingRequest &&
                    deletionStatus?.latestRequest?.status === 'completed' && (
                      <div className='mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950/30 dark:text-emerald-200'>
                        Status: Approved
                      </div>
                    )}

                  {!isAdmin &&
                    !deletionStatus?.pendingRequest &&
                    deletionStatus?.latestRequest?.status === 'cancelled' && (
                      <p className='mt-3 text-[11.5px] font-medium text-slate-600 dark:text-slate-300'>
                        Your previous deletion request was cancelled on{' '}
                        {new Date(
                          deletionStatus.latestRequest.cancelledAt ||
                            deletionStatus.latestRequest.updatedAt
                        ).toLocaleString()}
                        .
                      </p>
                    )}
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Action Footer */}
        <div className='flex flex-col-reverse gap-2.5 rounded-b-2xl border-t border-slate-100 bg-slate-50/70 px-4 py-3.5 dark:border-slate-800 dark:bg-slate-900/60 sm:flex-row sm:items-center sm:justify-between sm:px-6'>
          <button
            type='button'
            onClick={handleReset}
            className='no-touch-target inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-600 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 sm:w-auto'
          >
            <RotateCcw className='h-3.5 w-3.5' aria-hidden='true' />
            Reset to Default
          </button>

          <div className='flex items-center gap-2 sm:gap-2.5'>
            <button
              type='button'
              onClick={handleCancel}
              disabled={!hasChanges}
              className='no-touch-target flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 sm:flex-none'
            >
              Cancel
            </button>
            <button
              type='button'
              onClick={handleSave}
              disabled={loading}
              className='no-touch-target flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-indigo-700 disabled:opacity-60 dark:bg-indigo-500 dark:hover:bg-indigo-400 sm:flex-none'
            >
              {loading ? (
                <Loader2 className='h-4 w-4 animate-spin' />
              ) : (
                <Save className='h-4 w-4' />
              )}
              {loading ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </div>

      {/* Permanent Account Deletion Modal (portaled to body to escape PageTransition transform stacking context) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {showDeleteModal && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={(e) => {
                  if (e.target === e.currentTarget && !deleteSubmitting) {
                    setShowDeleteModal(false);
                  }
                }}
                className='fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm'
                role='dialog'
                aria-modal='true'
                aria-label='Confirm Permanent Account Deletion'
              >
                <motion.form
                  initial={{ opacity: 0, scale: 0.96, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 8 }}
                  onSubmit={handleSubmitDeletion}
                  className='max-h-[90dvh] w-full max-w-md space-y-4 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-slate-900'
                >
                  <div className='flex items-start justify-between gap-3'>
                    <div className='flex items-center gap-2.5'>
                      <span className='flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400'>
                        <AlertTriangle className='h-5 w-5' />
                      </span>
                      <div>
                        <h3 className='text-sm font-bold text-slate-900 dark:text-white'>
                          Permanently Delete Account
                        </h3>
                        <p className='text-[11.5px] text-slate-500 dark:text-slate-400'>
                          This action cannot be undone after completion.
                        </p>
                      </div>
                    </div>
                    <button
                      type='button'
                      onClick={() => setShowDeleteModal(false)}
                      aria-label='Close modal'
                      className='no-touch-target rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    >
                      <X className='h-4 w-4' />
                    </button>
                  </div>

                  {deleteError && (
                    <p className='rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-300'>
                      {deleteError}
                    </p>
                  )}

                  <div className='space-y-1.5'>
                    <label className='block text-xs font-semibold text-slate-700 dark:text-slate-300'>
                      Current Password (Identity Verification) <span className='text-rose-500'>*</span>
                    </label>
                    <div className='relative'>
                      <input
                        type={showDeletePassword ? 'text' : 'password'}
                        value={deletePassword}
                        onChange={(e) => setDeletePassword(e.target.value)}
                        placeholder='Enter your current password'
                        className={`w-full rounded-xl border px-3.5 py-2.5 pr-10 text-sm text-slate-900 outline-none dark:bg-slate-800 dark:text-white ${
                          deletePwStatus === 'valid'
                            ? 'border-emerald-500 bg-emerald-50/30 dark:border-emerald-500'
                            : deletePwStatus === 'invalid'
                              ? 'border-rose-500 bg-rose-50/30 dark:border-rose-500'
                              : 'border-slate-200 bg-slate-50 focus:border-rose-500 dark:border-slate-700'
                        }`}
                      />
                      <button
                        type='button'
                        onClick={() => setShowDeletePassword((v) => !v)}
                        aria-label={showDeletePassword ? 'Hide password' : 'Show password'}
                        className='no-touch-target absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
                      >
                        {showDeletePassword ? <EyeOff className='h-4 w-4' /> : <Eye className='h-4 w-4' />}
                      </button>
                    </div>
                    {deletePwStatus === 'checking' && (
                      <p className='flex items-center gap-1.5 text-[11px] font-medium text-slate-500'>
                        <Loader2 className='h-3 w-3 animate-spin' /> Verifying password...
                      </p>
                    )}
                    {deletePwStatus === 'valid' && (
                      <p className='flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400'>
                        <Check className='h-3.5 w-3.5' /> Password verified
                      </p>
                    )}
                    {deletePwStatus === 'invalid' && (
                      <p className='text-[11px] font-semibold text-rose-600 dark:text-rose-400'>
                        {deletePwError}
                      </p>
                    )}
                  </div>

                  <div className='space-y-1.5'>
                    <label className='block text-xs font-semibold text-slate-700 dark:text-slate-300'>
                      Reason for Deletion <span className='text-rose-500'>*</span>
                    </label>
                    <select
                      value={deleteReasonCategory}
                      onChange={(e) => setDeleteReasonCategory(e.target.value)}
                      className='w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-rose-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white'
                    >
                      <option value=''>Select a reason...</option>
                      {DELETE_REASONS.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className='space-y-1.5'>
                    <label className='block text-xs font-semibold text-slate-700 dark:text-slate-300'>
                      Additional Explanation (optional)
                    </label>
                    <textarea
                      rows={2}
                      maxLength={500}
                      value={deleteReason}
                      onChange={(e) => setDeleteReason(e.target.value)}
                      placeholder='Share any extra context if you wish'
                      className='w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white'
                    />
                  </div>

                  <label
                    className='flex cursor-pointer items-start gap-2.5 text-xs leading-snug text-slate-700 dark:text-slate-300'
                    style={{ display: 'flex' }}
                  >
                    <input
                      type='checkbox'
                      checked={deleteAck}
                      onChange={(e) => setDeleteAck(e.target.checked)}
                      className='mt-0.5 shrink-0 rounded border-slate-300 text-rose-600'
                      style={{ width: 16, height: 16, minHeight: 16 }}
                    />
                    <span>
                      I understand my account will be queued for Admin review and automatically
                      deleted within 7 days unless I cancel first.
                    </span>
                  </label>

                  <div className='space-y-1.5'>
                    <label className='block text-xs font-semibold text-slate-700 dark:text-slate-300'>
                      Type <span className='font-mono font-bold text-rose-600'>DELETE</span> to confirm
                    </label>
                    <input
                      type='text'
                      value={deleteConfirmText}
                      onChange={(e) => setDeleteConfirmText(e.target.value)}
                      placeholder='DELETE'
                      className='w-full rounded-xl border border-rose-200 bg-rose-50/40 px-3.5 py-2.5 font-mono text-sm text-slate-900 outline-none focus:border-rose-500 dark:border-rose-500/40 dark:bg-rose-950/20 dark:text-white'
                    />
                    {deleteConfirmText && deleteConfirmText !== 'DELETE' && (
                      <p className='text-[11px] font-semibold text-rose-600 dark:text-rose-400'>
                        Type DELETE exactly in uppercase letters.
                      </p>
                    )}
                  </div>

                  <div className='flex items-center justify-end gap-2 pt-1'>
                    <button
                      type='button'
                      onClick={() => setShowDeleteModal(false)}
                      disabled={deleteSubmitting}
                      className='no-touch-target rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                    >
                      Cancel
                    </button>
                    <button
                      type='submit'
                      disabled={!canSubmitDeletion}
                      className='no-touch-target inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50'
                    >
                      {deleteSubmitting && <Loader2 className='h-3.5 w-3.5 animate-spin' />}
                      Submit Deletion Request
                    </button>
                  </div>
                </motion.form>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
});

Settings.displayName = 'Settings';

export default Settings;
