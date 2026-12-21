import { useCallback, useMemo, useState, memo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertTriangle,
  Bell,
  CalendarDays,
  Check,
  Download,
  Globe,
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
  Eye,
  EyeOff,
  FileBarChart,
  FolderKanban,
  Clock,
  Layout,
  Loader2,
} from 'lucide-react';
import PageHeader from '../../common/PageHeader';
import { useTheme } from '../../../hooks/useTheme';
import { useAuth } from '../../../hooks/useAuth';
import { toast } from 'react-hot-toast';

const DEFAULT_SETTINGS = {
  language: 'English',
  timezone: 'UTC-05:00 (Eastern Time)',
  dateFormat: 'MM/DD/YYYY',
  emailNotifications: true,
  pushNotifications: true,
  meetingReminders: true,
  projectUpdates: true,
  weeklyReports: false,
  profileVisibility: 'public',
  showEmail: true,
  showPhone: false,
  fontSize: 'medium',
  density: 'comfortable',
  theme: 'auto',
};

const ToggleRow = ({
  icon: Icon,
  tint,
  label,
  description,
  checked,
  onToggle,
}) => (
  <div className='flex items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40'>
    <div className='flex min-w-0 flex-1 items-center gap-3'>
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${tint}`}
      >
        <Icon className='h-4 w-4' aria-hidden='true' />
      </span>
      <div className='min-w-0 flex-1'>
        <p className='truncate text-[13.5px] font-semibold text-slate-900 dark:text-white leading-tight'>
          {label}
        </p>
        <p className='mt-0.5 text-[11.5px] text-slate-500 dark:text-slate-400 leading-snug'>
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
          ? 'bg-gradient-to-r from-blue-600 to-indigo-600'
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

/**
 * Settings Component (Application Settings)
 * Completely rewritten native mobile-app styled Settings hub featuring:
 * - Subtle architectural horizontal & vertical grid background on mobile
 * - Horizontal scrollable pill tab navigation (no clunky mobile dropdown)
 * - Grouped iOS/Android-style preference rows & crisp toggle switches
 * - Visual 3-card Theme selector (Light / Dark / Auto)
 * Preserves 100% of existing settings state, theme context, export, reset & delete.
 */
const Settings = memo(() => {
  const { themeMode, setThemeMode, THEME_MODES } = useTheme();
  const { user, updateSettings, deleteAccount } = useAuth();
  const [activeTab, setActiveTab] = useState('general');
  const [loading, setLoading] = useState(false);
  const [draftSettings, setDraftSettings] = useState(null);

  const settings = useMemo(
    () => draftSettings ?? { ...DEFAULT_SETTINGS, ...(user?.settings || {}) },
    [draftSettings, user?.settings]
  );

  const handleChange = useCallback(
    (e) => {
      const { name, value, type, checked } = e.target;
      setDraftSettings((prev) => ({
        ...(prev ?? { ...DEFAULT_SETTINGS, ...(user?.settings || {}) }),
        [name]: type === 'checkbox' ? checked : value,
      }));
    },
    [user?.settings]
  );

  const handleToggle = useCallback(
    (name) => {
      setDraftSettings((prev) => {
        const base = prev ?? { ...DEFAULT_SETTINGS, ...(user?.settings || {}) };
        return { ...base, [name]: !base[name] };
      });
    },
    [user?.settings]
  );

  const handleThemeSelect = useCallback(
    (value) => {
      setThemeMode(value);
      setDraftSettings((prev) => ({
        ...(prev ?? { ...DEFAULT_SETTINGS, ...(user?.settings || {}) }),
        theme: value,
      }));
    },
    [setThemeMode, user?.settings]
  );

  const handleSave = useCallback(async () => {
    setLoading(true);
    try {
      await updateSettings(settings);
    } finally {
      setLoading(false);
    }
  }, [settings, updateSettings]);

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
    const dataStr =
      'data:text/json;charset=utf-8,' +
      encodeURIComponent(
        JSON.stringify({ user, exportDate: new Date().toISOString() })
      );
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute('href', dataStr);
    downloadAnchorNode.setAttribute(
      'download',
      `account_data_${user?.name || 'user'}.json`
    );
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
    toast.success('Your data has been exported successfully.');
  }, [user]);

  const handleReset = useCallback(() => {
    if (window.confirm('Are you sure you want to reset all settings?')) {
      const defaults = {
        ...DEFAULT_SETTINGS,
        theme: THEME_MODES.AUTO,
      };
      setDraftSettings(defaults);
      setThemeMode(THEME_MODES.AUTO);
      updateSettings(defaults);
    }
  }, [setThemeMode, THEME_MODES, updateSettings]);

  const tabs = useMemo(
    () => [
      { id: 'general', label: 'General', icon: SettingsIcon },
      { id: 'notifications', label: 'Alerts', icon: Bell },
      { id: 'privacy', label: 'Privacy', icon: Lock },
      { id: 'appearance', label: 'Theme', icon: Palette },
      { id: 'account', label: 'Account', icon: UserCog },
    ],
    []
  );

  const notificationItems = useMemo(
    () => [
      {
        name: 'emailNotifications',
        label: 'Email Notifications',
        description: 'Receive account & system updates via email',
        icon: Mail,
        tint: 'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400',
      },
      {
        name: 'pushNotifications',
        label: 'Push Notifications',
        description: 'Instant browser & mobile alerts',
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
        description: 'Status, milestone & guide change alerts',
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
        preview: 'bg-gradient-to-br from-white via-slate-200 to-slate-800 border-slate-300',
        iconColor: 'text-slate-600 dark:text-slate-300',
      },
    ],
    []
  );

  const selectClass =
    'w-full rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none transition-all focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/15 dark:border-slate-700 dark:bg-slate-800/70 dark:text-white dark:focus:border-indigo-400';

  return (
    <div className='sps-settings-page relative space-y-4 sm:space-y-6 animate-fade-in pt-0 pb-6'>
      {/* Force icon + label text on one crisp line (overrides mobile.css label block rule) */}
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

      {/* Soft Aurora Mesh Background (mobile only — zero grid lines) */}
      <div
        aria-hidden='true'
        className='pointer-events-none fixed inset-0 z-0 overflow-hidden md:hidden'
      >
        <div className='absolute -left-24 -top-20 h-72 w-72 rounded-full bg-blue-400/18 blur-[90px] dark:bg-blue-600/18' />
        <div className='absolute -right-24 top-32 h-80 w-80 rounded-full bg-indigo-400/18 blur-[100px] dark:bg-indigo-600/18' />
        <div className='absolute -bottom-24 left-1/4 h-72 w-72 rounded-full bg-cyan-300/16 blur-[95px] dark:bg-cyan-600/14' />
      </div>

      <div className='relative z-10'>
        <PageHeader
          title='Application Settings'
          subtitle='Customize language, alerts, privacy, appearance, and account controls'
          icon={Sliders}
        />
      </div>

      {/* Scrollable Pill Tab Bar (native mobile feel + clean desktop bar) */}
      <div className='relative z-10'>
        <div className='no-scrollbar flex items-center gap-2 overflow-x-auto rounded-2xl border border-white/80 bg-white/80 p-1.5 shadow-[0_6px_20px_-12px_rgba(15,23,42,0.12)] backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80'>
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type='button'
                onClick={() => setActiveTab(tab.id)}
                className={`no-touch-target relative flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-all sm:flex-1 sm:justify-center sm:py-2.5 sm:text-[13px] ${
                  isActive
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100/80 dark:text-slate-300 dark:hover:bg-slate-800/70'
                }`}
              >
                <Icon className='h-3.5 w-3.5 sm:h-4 sm:w-4' aria-hidden='true' />
                <span className='whitespace-nowrap'>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Settings Section Card */}
      <div className='relative z-10 overflow-hidden rounded-2xl border border-white/80 bg-white/85 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.1)] backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80'>
        <AnimatePresence mode='wait'>
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          >
            {activeTab === 'general' && (
              <div className='p-4 sm:p-6 space-y-4'>
                <div>
                  <h3 className='text-sm font-bold text-slate-900 dark:text-white sm:text-base'>
                    Language & Region
                  </h3>
                  <p className='mt-0.5 text-xs text-slate-500 dark:text-slate-400'>
                    Configure default display formats across your workspace
                  </p>
                </div>

                <div className='grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3'>
                  <div className='space-y-1.5'>
                    <label className='sps-inline-label text-xs font-semibold text-slate-600 dark:text-slate-300'>
                      <Globe className='h-3.5 w-3.5 shrink-0 text-indigo-500' aria-hidden='true' />
                      <span>Language</span>
                    </label>
                    <select
                      name='language'
                      value={settings.language}
                      onChange={handleChange}
                      className={selectClass}
                    >
                      <option>English</option>
                      <option>Spanish</option>
                      <option>French</option>
                      <option>German</option>
                    </select>
                  </div>

                  <div className='space-y-1.5'>
                    <label className='sps-inline-label text-xs font-semibold text-slate-600 dark:text-slate-300'>
                      <Clock className='h-3.5 w-3.5 shrink-0 text-indigo-500' aria-hidden='true' />
                      <span>Timezone</span>
                    </label>
                    <select
                      name='timezone'
                      value={settings.timezone}
                      onChange={handleChange}
                      className={selectClass}
                    >
                      <option>UTC-05:00 (Eastern Time)</option>
                      <option>UTC-06:00 (Central Time)</option>
                      <option>UTC-07:00 (Mountain Time)</option>
                      <option>UTC-08:00 (Pacific Time)</option>
                      <option>UTC+00:00 (GMT)</option>
                    </select>
                  </div>

                  <div className='space-y-1.5'>
                    <label className='sps-inline-label text-xs font-semibold text-slate-600 dark:text-slate-300'>
                      <CalendarDays
                        className='h-3.5 w-3.5 shrink-0 text-indigo-500'
                        aria-hidden='true'
                      />
                      <span>Date Format</span>
                    </label>
                    <select
                      name='dateFormat'
                      value={settings.dateFormat}
                      onChange={handleChange}
                      className={selectClass}
                    >
                      <option>MM/DD/YYYY</option>
                      <option>DD/MM/YYYY</option>
                      <option>YYYY-MM-DD</option>
                    </select>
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
                    Control which real-time alerts and summaries you receive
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
                    Choose who can see your profile inside the system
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
                          onClick={() =>
                            setDraftSettings((prev) => ({
                              ...(prev ?? {
                                ...DEFAULT_SETTINGS,
                                ...(user?.settings || {}),
                              }),
                              profileVisibility: option.value,
                            }))
                          }
                          className={`no-touch-target flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left transition-all active:scale-[0.99] ${
                            selected
                              ? 'border-indigo-400 bg-indigo-50/70 ring-1 ring-indigo-300/60 dark:border-indigo-500/50 dark:bg-indigo-500/15 dark:ring-indigo-500/30'
                              : 'border-slate-200 bg-slate-50/50 hover:bg-slate-100/70 dark:border-slate-800 dark:bg-slate-800/40'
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
                            <p className='text-[13.5px] font-bold text-slate-900 dark:text-white leading-tight'>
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

            {activeTab === 'appearance' && (
              <div className='space-y-5 p-4 sm:p-6'>
                <div>
                  <h3 className='text-sm font-bold text-slate-900 dark:text-white sm:text-base'>
                    Theme Preference
                  </h3>
                  <p className='mt-0.5 text-xs text-slate-500 dark:text-slate-400'>
                    Auto mode automatically follows your device theme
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
                          className={`no-touch-target flex flex-col items-center gap-2 rounded-2xl border-2 p-2.5 text-center transition-all active:scale-95 sm:p-4 ${
                            selected
                              ? 'border-indigo-600 bg-indigo-50/60 shadow-sm dark:border-indigo-400 dark:bg-indigo-500/15'
                              : 'border-slate-200 bg-white/70 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800/40'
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

                <div className='grid grid-cols-1 gap-3.5 sm:grid-cols-2'>
                  <div className='space-y-1.5'>
                    <label className='sps-inline-label text-xs font-semibold text-slate-600 dark:text-slate-300'>
                      <Type className='h-3.5 w-3.5 shrink-0 text-indigo-500' aria-hidden='true' />
                      <span>Font Size</span>
                    </label>
                    <select
                      name='fontSize'
                      value={settings.fontSize}
                      onChange={handleChange}
                      className={selectClass}
                    >
                      <option value='small'>Small</option>
                      <option value='medium'>Medium</option>
                      <option value='large'>Large</option>
                    </select>
                  </div>

                  <div className='space-y-1.5'>
                    <label className='sps-inline-label text-xs font-semibold text-slate-600 dark:text-slate-300'>
                      <Layout className='h-3.5 w-3.5 shrink-0 text-indigo-500' aria-hidden='true' />
                      <span>Display Density</span>
                    </label>
                    <select
                      name='density'
                      value={settings.density}
                      onChange={handleChange}
                      className={selectClass}
                    >
                      <option value='compact'>Compact</option>
                      <option value='comfortable'>Comfortable</option>
                      <option value='spacious'>Spacious</option>
                    </select>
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
                      Account Data & Deletion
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
                      Download a JSON snapshot of your profile & settings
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
        <div className='flex flex-col-reverse gap-2.5 border-t border-slate-100 bg-slate-50/70 px-4 py-3.5 dark:border-slate-800 dark:bg-slate-900/60 sm:flex-row sm:items-center sm:justify-between sm:px-6'>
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
              onClick={() => setActiveTab('general')}
              className='no-touch-target flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 sm:flex-none'
            >
              Cancel
            </button>
            <button
              type='button'
              onClick={handleSave}
              disabled={loading}
              className='no-touch-target flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition-transform active:scale-[0.98] disabled:opacity-60 sm:flex-none'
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
