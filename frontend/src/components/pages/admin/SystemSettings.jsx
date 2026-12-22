import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  AlertTriangle,
  Bell,
  Clock,
  Database,
  Globe,
  HardDrive,
  RefreshCw,
  Save,
  Settings as SettingsIcon,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react';
import PageHeader from '../../common/PageHeader';
import ThemedSelect from '../../ui/ThemedSelect';
import LoadingSpinner from '../../ui/LoadingSpinner';
import settingService from '../../../services/settingService';
import api from '../../../utils/api';
import useNotification from '../../../hooks/useNotification';

const BACKUP_OPTIONS = [
  { value: 'hourly', label: 'Hourly', hint: 'Continuous snapshot protection' },
  { value: 'daily', label: 'Daily (2:00 AM)', hint: 'Recommended production schedule' },
  { value: 'weekly', label: 'Weekly (Sundays)', hint: 'Low-storage archival cadence' },
  { value: 'disabled', label: 'Disabled', hint: 'Manual backups only' },
];

const DEFAULT_SYSTEM_SETTINGS = {
  systemName: 'Student Project Management System',
  academicYear: '2025-2026',
  currentSemester: 'Fall 2026',
  maintenanceMode: false,
  emailNotifications: true,
  fileUploadLimit: 25,
  allowedFileFormats: 'pdf, docx, pptx, zip',
  sessionTimeout: 60,
  backupFrequency: 'daily',
  autoAssignGuides: false,
};

const PolicyToggleRow = ({
  icon: Icon,
  tint,
  title,
  description,
  checked,
  onToggle,
  warning,
}) => (
  <div className='flex items-start justify-between gap-3 rounded-xl border border-slate-200/75 bg-slate-50/60 p-3.5 transition-colors hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-800/40 dark:hover:bg-slate-800/70 sm:items-center sm:p-4'>
    <div className='flex min-w-0 flex-1 items-start gap-3 sm:items-center'>
      <div
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${tint}`}
      >
        <Icon className='h-4 w-4' aria-hidden='true' />
      </div>
      <div className='min-w-0 flex-1'>
        <div className='flex flex-wrap items-center gap-1.5'>
          <p className='text-[13.5px] font-bold text-slate-900 dark:text-white'>
            {title}
          </p>
          {warning && checked && (
            <span className='inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'>
              <AlertTriangle className='h-2.5 w-2.5' />
              Active
            </span>
          )}
        </div>
        <p className='mt-0.5 text-xs text-slate-500 dark:text-slate-400'>
          {description}
        </p>
      </div>
    </div>

    <button
      type='button'
      role='switch'
      aria-checked={Boolean(checked)}
      aria-label={title}
      onClick={onToggle}
      className={`no-touch-target relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
        checked
          ? warning
            ? 'bg-amber-500'
            : 'bg-indigo-600 dark:bg-indigo-500'
          : 'bg-slate-300 dark:bg-slate-700'
      }`}
    >
      <span
        className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-xs transition-transform ${
          checked ? 'translate-x-[22px]' : 'translate-x-[3px]'
        }`}
      />
    </button>
  </div>
);

export const SystemSettings = () => {
  const [settings, setSettings] = useState(DEFAULT_SYSTEM_SETTINGS);
  const [initialSnapshot, setInitialSnapshot] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [apiHealth, setApiHealth] = useState('checking');
  const { showSuccess, showError } = useNotification();

  const fetchSettings = useCallback(async () => {
    setLoading(true);
    try {
      const [res, healthRes] = await Promise.allSettled([
        settingService.getAll(),
        api.get('/health'),
      ]);

      let merged = { ...DEFAULT_SYSTEM_SETTINGS };
      if (res.status === 'fulfilled' && res.value?.success && res.value?.data) {
        const data = res.value.data;
        if (Array.isArray(data)) {
          data.forEach((s) => {
            merged[s.key] = s.value;
          });
        } else if (typeof data === 'object') {
          merged = { ...merged, ...data };
        }
      }

      setSettings(merged);
      setInitialSnapshot(JSON.stringify(merged));

      if (healthRes.status === 'fulfilled' && healthRes.value?.success) {
        setApiHealth('online');
      } else {
        setApiHealth('offline');
      }
    } catch (err) {
      console.error('Fetch settings error:', err);
      setApiHealth('offline');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchSettings();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchSettings]);

  const isDirty = useMemo(
    () => Boolean(initialSnapshot) && JSON.stringify(settings) !== initialSnapshot,
    [settings, initialSnapshot]
  );

  const parsedFormats = useMemo(
    () =>
      String(settings.allowedFileFormats || '')
        .split(',')
        .map((ext) => ext.trim().replace(/^\./, '').toLowerCase())
        .filter(Boolean),
    [settings.allowedFileFormats]
  );

  const handleSave = async (e) => {
    if (e) e.preventDefault();
    setSaving(true);
    try {
      const res = await settingService.bulkUpdate(settings);
      if (res?.success || !res?.error) {
        setInitialSnapshot(JSON.stringify(settings));
        showSuccess('System configuration saved successfully.');
      } else {
        showError(res?.message || 'Failed to update system configuration.');
      }
    } catch {
      showError('Error saving system configuration.');
    } finally {
      setSaving(false);
    }
  };

  const toggleField = (key) => {
    setSettings((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  if (loading) {
    return (
      <LoadingSpinner
        variant='settings'
        message='Loading system configuration...'
      />
    );
  }

  return (
    <div className='space-y-4 md:space-y-6 pb-20 md:pb-12 animate-fade-in'>
      <PageHeader
        title='System Configuration'
        subtitle='Global platform identity, term settings, upload limits, policies, and automated backups.'
        icon={SettingsIcon}
        badge={isDirty ? 'Unsaved Changes' : 'Admin Controls'}
        actions={
          <div className='flex items-center gap-2'>
            <button
              type='button'
              onClick={fetchSettings}
              className='no-touch-target inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
            >
              <RefreshCw className='h-3.5 w-3.5' />
              <span>Reload</span>
            </button>
            <button
              type='button'
              onClick={handleSave}
              disabled={saving}
              className='no-touch-target inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-60 dark:bg-indigo-500 dark:hover:bg-indigo-400'
            >
              <Save className='h-3.5 w-3.5' />
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        }
      />

      {/* Live Snapshot Strip */}
      <div className='grid grid-cols-3 gap-2.5 sm:gap-4'>
        <div className='rounded-2xl border border-slate-200/80 bg-white p-3 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-4'>
          <p className='text-[10.5px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400'>
            API Status
          </p>
          <p
            className={`mt-1 flex items-center gap-1.5 text-sm font-extrabold sm:text-base ${
              apiHealth === 'online'
                ? 'text-emerald-600 dark:text-emerald-400'
                : apiHealth === 'offline'
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-slate-500'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                apiHealth === 'online'
                  ? 'bg-emerald-500'
                  : apiHealth === 'offline'
                    ? 'bg-rose-500'
                    : 'bg-slate-400'
              }`}
            />
            {apiHealth === 'online'
              ? 'Online'
              : apiHealth === 'offline'
                ? 'Offline'
                : 'Checking'}
          </p>
        </div>

        <div className='rounded-2xl border border-slate-200/80 bg-white p-3 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-4'>
          <p className='text-[10.5px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400'>
            Active Term
          </p>
          <p className='mt-1 truncate text-sm font-extrabold text-slate-900 dark:text-white sm:text-base'>
            {settings.currentSemester || '—'}
          </p>
        </div>

        <div className='rounded-2xl border border-slate-200/80 bg-white p-3 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-4'>
          <p className='text-[10.5px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400'>
            Max Upload
          </p>
          <p className='mt-1 truncate text-sm font-extrabold text-indigo-600 dark:text-indigo-400 sm:text-base'>
            {settings.fileUploadLimit || 0} MB
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSave}
        className='grid grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-6'
      >
        {/* Main Column */}
        <div className='space-y-4 lg:col-span-2 lg:space-y-6'>
          {/* 1. Platform Identity & Academic Term */}
          <section className='rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6'>
            <div className='mb-4 flex items-center gap-3 border-b border-slate-100 pb-3.5 dark:border-slate-800'>
              <div className='flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400'>
                <Globe className='h-4.5 w-4.5' />
              </div>
              <div>
                <h2 className='text-sm font-bold text-slate-900 dark:text-white sm:text-base'>
                  Platform Identity &amp; Academic Term
                </h2>
                <p className='text-xs text-slate-500 dark:text-slate-400'>
                  Naming and current academic period displayed across the system.
                </p>
              </div>
            </div>

            <div className='space-y-4'>
              <div>
                <label className='mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300'>
                  System Title
                </label>
                <input
                  type='text'
                  value={settings.systemName}
                  onChange={(e) =>
                    setSettings({ ...settings, systemName: e.target.value })
                  }
                  className='w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800/80 dark:text-white dark:focus:border-indigo-400 dark:focus:bg-slate-900'
                />
              </div>

              <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
                <div>
                  <label className='mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300'>
                    Academic Year
                  </label>
                  <input
                    type='text'
                    value={settings.academicYear}
                    onChange={(e) =>
                      setSettings({ ...settings, academicYear: e.target.value })
                    }
                    className='w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800/80 dark:text-white dark:focus:border-indigo-400 dark:focus:bg-slate-900'
                  />
                </div>
                <div>
                  <label className='mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300'>
                    Current Semester / Term
                  </label>
                  <input
                    type='text'
                    value={settings.currentSemester}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        currentSemester: e.target.value,
                      })
                    }
                    className='w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800/80 dark:text-white dark:focus:border-indigo-400 dark:focus:bg-slate-900'
                  />
                </div>
              </div>
            </div>
          </section>

          {/* 2. Storage & Session Security */}
          <section className='rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6'>
            <div className='mb-4 flex items-center gap-3 border-b border-slate-100 pb-3.5 dark:border-slate-800'>
              <div className='flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400'>
                <HardDrive className='h-4.5 w-4.5' />
              </div>
              <div>
                <h2 className='text-sm font-bold text-slate-900 dark:text-white sm:text-base'>
                  Storage &amp; Session Security
                </h2>
                <p className='text-xs text-slate-500 dark:text-slate-400'>
                  Control file attachment constraints and idle session expiration.
                </p>
              </div>
            </div>

            <div className='space-y-4'>
              <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
                <div>
                  <label className='mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300'>
                    Max File Upload Size (MB)
                  </label>
                  <input
                    type='number'
                    min={1}
                    max={500}
                    value={settings.fileUploadLimit}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        fileUploadLimit: Number(e.target.value),
                      })
                    }
                    className='w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800/80 dark:text-white dark:focus:border-indigo-400 dark:focus:bg-slate-900'
                  />
                </div>
                <div>
                  <label className='mb-1.5 flex items-center gap-1.5 sps-inline-label text-xs font-semibold text-slate-700 dark:text-slate-300'>
                    <Clock className='h-3.5 w-3.5 text-slate-400' />
                    Session Timeout (Minutes)
                  </label>
                  <input
                    type='number'
                    min={5}
                    max={1440}
                    value={settings.sessionTimeout}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        sessionTimeout: Number(e.target.value),
                      })
                    }
                    className='w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800/80 dark:text-white dark:focus:border-indigo-400 dark:focus:bg-slate-900'
                  />
                </div>
              </div>

              <div>
                <label className='mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300'>
                  Allowed File Extensions (comma-separated)
                </label>
                <input
                  type='text'
                  value={settings.allowedFileFormats}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      allowedFileFormats: e.target.value,
                    })
                  }
                  placeholder='pdf, docx, pptx, zip'
                  className='w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800/80 dark:text-white dark:focus:border-indigo-400 dark:focus:bg-slate-900'
                />
                {parsedFormats.length > 0 && (
                  <div className='mt-2.5 flex flex-wrap gap-1.5'>
                    {parsedFormats.map((ext) => (
                      <span
                        key={ext}
                        className='rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[10.5px] font-bold uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                      >
                        .{ext}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* 3. System Policies & Automation */}
          <section className='rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6'>
            <div className='mb-4 flex items-center gap-3 border-b border-slate-100 pb-3.5 dark:border-slate-800'>
              <div className='flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400'>
                <ShieldCheck className='h-4.5 w-4.5' />
              </div>
              <div>
                <h2 className='text-sm font-bold text-slate-900 dark:text-white sm:text-base'>
                  Policies &amp; Automation
                </h2>
                <p className='text-xs text-slate-500 dark:text-slate-400'>
                  Manage maintenance windows, alerts, and automated assignments.
                </p>
              </div>
            </div>

            <div className='space-y-2.5'>
              <PolicyToggleRow
                icon={Wrench}
                tint='bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400'
                title='Maintenance Mode'
                description='Temporarily restrict non-admin access for scheduled maintenance.'
                checked={settings.maintenanceMode}
                onToggle={() => toggleField('maintenanceMode')}
                warning
              />
              <PolicyToggleRow
                icon={Bell}
                tint='bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400'
                title='Email Notifications'
                description='Send automated status updates, meeting reminders, and submission alerts.'
                checked={settings.emailNotifications}
                onToggle={() => toggleField('emailNotifications')}
              />
              <PolicyToggleRow
                icon={Sparkles}
                tint='bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400'
                title='Auto-Assign Faculty Guides'
                description='Automatically match incoming proposals with guides based on topic tags.'
                checked={settings.autoAssignGuides}
                onToggle={() => toggleField('autoAssignGuides')}
              />
            </div>
          </section>
        </div>

        {/* Right Sidebar — Automated Backups */}
        <div className='space-y-4 lg:space-y-6'>
          <section className='rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6'>
            <div className='mb-4 flex items-center gap-3 border-b border-slate-100 pb-3.5 dark:border-slate-800'>
              <div className='flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-purple-600 dark:bg-purple-500/15 dark:text-purple-400'>
                <Database className='h-4.5 w-4.5' />
              </div>
              <div>
                <h2 className='text-sm font-bold text-slate-900 dark:text-white sm:text-base'>
                  Automated Backups
                </h2>
                <p className='text-xs text-slate-500 dark:text-slate-400'>
                  Database snapshot schedule.
                </p>
              </div>
            </div>

            <div className='space-y-4'>
              <div>
                <label className='mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300'>
                  Backup Frequency
                </label>
                <ThemedSelect
                  name='backupFrequency'
                  ariaLabel='Backup Frequency'
                  value={settings.backupFrequency}
                  onChange={(e) =>
                    setSettings({ ...settings, backupFrequency: e.target.value })
                  }
                  options={BACKUP_OPTIONS}
                />
              </div>

              <div className='rounded-xl border border-indigo-100 bg-indigo-50/70 p-3.5 text-xs dark:border-indigo-900/40 dark:bg-indigo-950/30'>
                <p className='font-semibold text-indigo-800 dark:text-indigo-300'>
                  Active Schedule
                </p>
                <p className='mt-1 text-slate-600 dark:text-slate-300'>
                  Snapshots are configured to run{' '}
                  <strong className='capitalize'>
                    {settings.backupFrequency}
                  </strong>
                  .
                </p>
              </div>
            </div>
          </section>
        </div>

        {/* Sticky Mobile Save Bar */}
        <div className='fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200/80 bg-white/95 px-4 py-3 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/95 md:hidden'>
          <div className='flex items-center gap-2'>
            <button
              type='button'
              onClick={fetchSettings}
              className='no-touch-target flex h-11 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 text-xs font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
            >
              <RefreshCw className='h-3.5 w-3.5' />
              Reload
            </button>
            <button
              type='submit'
              disabled={saving}
              className='no-touch-target flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-5 text-xs font-bold text-white shadow-xs disabled:opacity-60'
            >
              <Save className='h-4 w-4' />
              {saving ? 'Saving...' : 'Save Configuration'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default SystemSettings;
