import { useCallback, useEffect, useMemo, useState, memo } from 'react';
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
} from 'lucide-react';
import PageHeader from '../../common/PageHeader';
import ThemedSelect from '../../ui/ThemedSelect';
import { useTheme } from '../../../hooks/useTheme';
import { useAuth } from '../../../hooks/useAuth';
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

const Settings = memo(() => {
  const { themeMode, setThemeMode, THEME_MODES } = useTheme();
  const { user, updateSettings, deleteAccount } = useAuth();
  const [activeTab, setActiveTab] = useState('general');
  const [loading, setLoading] = useState(false);

  const [draftSettings, setDraftSettings] = useState(null);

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

  const handleDeleteAccount = useCallback(async () => {
    if (
      window.confirm(
        'CRITICAL: Are you sure you want to PERMANENTLY delete your account? This action cannot be undone.'
      )
    ) {
      await deleteAccount();
    }
  }, [deleteAccount]);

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
              <div className='space-y-3.5 p-4 sm:p-6'>
                <div className='flex items-start gap-3 rounded-2xl border border-amber-200/80 bg-amber-50/75 p-3.5 dark:border-amber-900/40 dark:bg-amber-950/25'>
                  <AlertTriangle
                    className='mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400'
                    aria-hidden='true'
                  />
                  <div>
                    <p className='text-xs font-bold text-amber-900 dark:text-amber-200'>
                      Account Data &amp; Deletion
                    </p>
                    <p className='mt-0.5 text-[11.5px] leading-snug text-amber-800/85 dark:text-amber-300/85'>
                      Export a backup before making irreversible changes.
                    </p>
                  </div>
                </div>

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

                <div className='flex flex-col justify-between gap-3 rounded-2xl border border-rose-200/80 bg-rose-50/50 p-4 dark:border-rose-900/40 dark:bg-rose-950/20 sm:flex-row sm:items-center'>
                  <div>
                    <h4 className='text-sm font-bold text-rose-800 dark:text-rose-200'>
                      Delete Account
                    </h4>
                    <p className='mt-0.5 text-xs text-rose-600 dark:text-rose-300/90'>
                      Permanently remove your account and associated data
                    </p>
                  </div>
                  <button
                    type='button'
                    onClick={handleDeleteAccount}
                    className='no-touch-target inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-100/80 px-4 py-2.5 text-xs font-bold text-rose-700 transition-colors hover:bg-rose-200/70 dark:border-rose-900/50 dark:bg-rose-950/60 dark:text-rose-300 sm:w-auto'
                  >
                    <Trash2 className='h-4 w-4' aria-hidden='true' />
                    Delete Account
                  </button>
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
    </div>
  );
});

Settings.displayName = 'Settings';

export default Settings;
