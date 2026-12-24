import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Bell,
  Calendar,
  ChevronRight,
  Database,
  HardDrive,
  RefreshCw,
  RotateCcw,
  Save,
  Settings as SettingsIcon,
  ShieldCheck,
  UserCheck,
  Wrench,
} from 'lucide-react';
import PageHeader from '../../common/PageHeader';
import ThemedSelect from '../../ui/ThemedSelect';
import LoadingSpinner from '../../ui/LoadingSpinner';
import settingService from '../../../services/settingService';
import api from '../../../utils/api';
import useNotification from '../../../hooks/useNotification';

const ACADEMIC_YEAR_OPTIONS = [
  '2024-25',
  '2025-26',
  '2026-27',
  '2027-28',
  '2028-29',
].map((y) => ({ value: y, label: y, hint: `Academic session ${y}` }));

const SEMESTER_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({
  value: `Semester ${n}`,
  label: `Semester ${n}`,
}));

const DEFAULT_SYSTEM_SETTINGS = {
  academicYear: '2025-26',
  currentSemester: 'Semester 7',
  maintenanceMode: false,
  emailNotifications: true,
  fileUploadLimit: 25,
  allowedFileFormats: 'pdf, doc, docx, ppt, pptx, xls, xlsx, txt, zip, png, jpg, jpeg',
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
  const navigate = useNavigate();
  const [settings, setSettings] = useState(DEFAULT_SYSTEM_SETTINGS);
  const [initialSettings, setInitialSettings] = useState(DEFAULT_SYSTEM_SETTINGS);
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

      const merged = { ...DEFAULT_SYSTEM_SETTINGS };
      if (res.status === 'fulfilled' && res.value?.success && res.value?.data) {
        const data = res.value.data;
        if (Array.isArray(data)) {
          data.forEach((s) => {
            if (s.key && Object.prototype.hasOwnProperty.call(DEFAULT_SYSTEM_SETTINGS, s.key)) {
              merged[s.key] = s.value;
            }
          });
        } else if (typeof data === 'object') {
          Object.keys(DEFAULT_SYSTEM_SETTINGS).forEach((k) => {
            if (data[k] !== undefined) merged[k] = data[k];
          });
        }
      }

      setSettings(merged);
      setInitialSettings(merged);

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
    () => JSON.stringify(settings) !== JSON.stringify(initialSettings),
    [settings, initialSettings]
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
    const mb = Number(settings.fileUploadLimit);
    if (!Number.isFinite(mb) || mb < 1 || mb > 50) {
      showError('Max upload size must be between 1 and 50 MB.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        academicYear: settings.academicYear,
        currentSemester: settings.currentSemester,
        maintenanceMode: Boolean(settings.maintenanceMode),
        emailNotifications: Boolean(settings.emailNotifications),
        fileUploadLimit: Math.round(mb),
        allowedFileFormats: String(settings.allowedFileFormats || '').trim(),
      };
      const res = await settingService.bulkUpdate(payload);
      if (res?.success) {
        setSettings(payload);
        setInitialSettings(payload);
        showSuccess('System settings saved and applied.');
      } else {
        showError(res?.message || 'Failed to update system settings.');
      }
    } catch {
      showError('Error saving system settings.');
    } finally {
      setSaving(false);
    }
  };

  const toggleField = (key) => {
    setSettings((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const yearOptions = ACADEMIC_YEAR_OPTIONS.some((o) => o.value === settings.academicYear)
    ? ACADEMIC_YEAR_OPTIONS
    : [{ value: settings.academicYear, label: settings.academicYear }, ...ACADEMIC_YEAR_OPTIONS];

  const semOptions = SEMESTER_OPTIONS.some((o) => o.value === settings.currentSemester)
    ? SEMESTER_OPTIONS
    : [{ value: settings.currentSemester, label: settings.currentSemester }, ...SEMESTER_OPTIONS];

  if (loading) {
    return (
      <LoadingSpinner
        variant='settings'
        message='Loading system settings...'
      />
    );
  }

  return (
    <div className='space-y-4 md:space-y-6 pb-20 md:pb-12 animate-fade-in'>
      <PageHeader
        title='System Settings'
        subtitle='Configure active academic term, upload enforcement rules, maintenance mode, and alerts.'
        icon={SettingsIcon}
        badge={isDirty ? 'Unsaved Changes' : settings.maintenanceMode ? 'Maintenance' : 'Live Config'}
        badgeVariant={isDirty || settings.maintenanceMode ? 'warning' : 'success'}
        actions={
          <div className='flex items-center gap-2'>
            {isDirty && (
              <button
                type='button'
                onClick={() => setSettings(initialSettings)}
                className='no-touch-target inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              >
                <RotateCcw className='h-3.5 w-3.5' />
                <span>Reset</span>
              </button>
            )}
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
            {settings.currentSemester} • {settings.academicYear}
          </p>
        </div>

        <div className='rounded-2xl border border-slate-200/80 bg-white p-3 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-4'>
          <p className='text-[10.5px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400'>
            Upload Limit
          </p>
          <p className='mt-1 truncate text-sm font-extrabold text-indigo-600 dark:text-indigo-400 sm:text-base'>
            {settings.fileUploadLimit} MB
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSave}
        className='grid grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-6'
      >
        <div className='space-y-4 lg:col-span-2 lg:space-y-6'>
          {/* 1. Academic Term */}
          <section className='rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6'>
            <div className='mb-4 flex items-center gap-3 border-b border-slate-100 pb-3.5 dark:border-slate-800'>
              <div className='flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400'>
                <Calendar className='h-4.5 w-4.5' />
              </div>
              <div>
                <h2 className='text-sm font-bold text-slate-900 dark:text-white sm:text-base'>
                  Active Academic Term
                </h2>
                <p className='text-xs text-slate-500 dark:text-slate-400'>
                  Current academic year and semester exposed via public status.
                </p>
              </div>
            </div>

            <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
              <div>
                <label className='mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300'>
                  Academic Year
                </label>
                <ThemedSelect
                  name='academicYear'
                  ariaLabel='Academic Year'
                  value={settings.academicYear}
                  onChange={(e) =>
                    setSettings({ ...settings, academicYear: e.target.value })
                  }
                  options={yearOptions}
                />
              </div>
              <div>
                <label className='mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300'>
                  Current Semester
                </label>
                <ThemedSelect
                  name='currentSemester'
                  ariaLabel='Current Semester'
                  value={settings.currentSemester}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      currentSemester: e.target.value,
                    })
                  }
                  options={semOptions}
                />
              </div>
            </div>
          </section>

          {/* 2. Upload Enforcement Rules */}
          <section className='rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6'>
            <div className='mb-4 flex items-center gap-3 border-b border-slate-100 pb-3.5 dark:border-slate-800'>
              <div className='flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400'>
                <HardDrive className='h-4.5 w-4.5' />
              </div>
              <div>
                <h2 className='text-sm font-bold text-slate-900 dark:text-white sm:text-base'>
                  Upload &amp; Storage Enforcement
                </h2>
                <p className='text-xs text-slate-500 dark:text-slate-400'>
                  Enforced live on project attachments and resource library uploads.
                </p>
              </div>
            </div>

            <div className='space-y-4'>
              <div>
                <label className='mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300'>
                  Max File Upload Size (1–50 MB)
                </label>
                <input
                  type='number'
                  min={1}
                  max={50}
                  value={settings.fileUploadLimit}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      fileUploadLimit: e.target.value,
                    })
                  }
                  className='w-full max-w-xs rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800/80 dark:text-white dark:focus:border-indigo-400 dark:focus:bg-slate-900'
                />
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
                  placeholder='pdf, doc, docx, ppt, pptx, zip, png, jpg'
                  className='w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800/80 dark:text-white dark:focus:border-indigo-400 dark:focus:bg-slate-900'
                />
                {parsedFormats.length > 0 && (
                  <div className='mt-2.5 flex flex-wrap gap-1.5'>
                    {parsedFormats.map((ext) => (
                      <span
                        key={ext}
                        className='rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-[10.5px] font-bold uppercase text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
                      >
                        .{ext}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* 3. Security & Availability */}
          <section className='rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6'>
            <div className='mb-4 flex items-center gap-3 border-b border-slate-100 pb-3.5 dark:border-slate-800'>
              <div className='flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400'>
                <ShieldCheck className='h-4.5 w-4.5' />
              </div>
              <div>
                <h2 className='text-sm font-bold text-slate-900 dark:text-white sm:text-base'>
                  Security &amp; Availability
                </h2>
                <p className='text-xs text-slate-500 dark:text-slate-400'>
                  Control write access during maintenance and outbound alerts.
                </p>
              </div>
            </div>

            <div className='space-y-2.5'>
              <PolicyToggleRow
                icon={Wrench}
                tint='bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400'
                title='Maintenance Mode'
                description='Blocks non-admin write requests (503) while keeping read access and admin controls online.'
                checked={settings.maintenanceMode}
                onToggle={() => toggleField('maintenanceMode')}
                warning
              />
              <PolicyToggleRow
                icon={Bell}
                tint='bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400'
                title='Email Notifications'
                description='Allow automated email alerts for project, guide, and review updates.'
                checked={settings.emailNotifications}
                onToggle={() => toggleField('emailNotifications')}
              />
            </div>
          </section>
        </div>

        {/* Right Sidebar — Direct Links to Live Operational Tools */}
        <div className='space-y-4'>
          <section className='rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5'>
            <h2 className='mb-1 text-sm font-bold text-slate-900 dark:text-white'>
              Operational Tools
            </h2>
            <p className='mb-3.5 text-xs text-slate-500 dark:text-slate-400'>
              Manage snapshots and faculty assignments directly.
            </p>
            <div className='space-y-2'>
              <button
                type='button'
                onClick={() => navigate('/backup')}
                className='flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 text-left transition-colors hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/50 dark:hover:bg-slate-800'
              >
                <span className='flex items-center gap-2.5'>
                  <span className='flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-teal-600 dark:bg-teal-500/15 dark:text-teal-400'>
                    <Database className='h-4 w-4' />
                  </span>
                  <span>
                    <span className='block text-xs font-bold text-slate-900 dark:text-white'>
                      Database Backups
                    </span>
                    <span className='block text-[11px] text-slate-500 dark:text-slate-400'>
                      Capture or restore MongoDB snapshots
                    </span>
                  </span>
                </span>
                <ChevronRight className='h-4 w-4 text-slate-400' />
              </button>

              <button
                type='button'
                onClick={() => navigate('/guide-allocation')}
                className='flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 text-left transition-colors hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/50 dark:hover:bg-slate-800'
              >
                <span className='flex items-center gap-2.5'>
                  <span className='flex h-8 w-8 items-center justify-center rounded-lg bg-purple-50 text-purple-600 dark:bg-purple-500/15 dark:text-purple-400'>
                    <UserCheck className='h-4 w-4' />
                  </span>
                  <span>
                    <span className='block text-xs font-bold text-slate-900 dark:text-white'>
                      Guide Allocation
                    </span>
                    <span className='block text-[11px] text-slate-500 dark:text-slate-400'>
                      Assign faculty mentors to teams
                    </span>
                  </span>
                </span>
                <ChevronRight className='h-4 w-4 text-slate-400' />
              </button>

              <button
                type='button'
                onClick={() => navigate('/settings')}
                className='flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 text-left transition-colors hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/50 dark:hover:bg-slate-800'
              >
                <span className='flex items-center gap-2.5'>
                  <span className='flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400'>
                    <SettingsIcon className='h-4 w-4' />
                  </span>
                  <span>
                    <span className='block text-xs font-bold text-slate-900 dark:text-white'>
                      User Preferences
                    </span>
                    <span className='block text-[11px] text-slate-500 dark:text-slate-400'>
                      Appearance, display, alerts &amp; privacy
                    </span>
                  </span>
                </span>
                <ChevronRight className='h-4 w-4 text-slate-400' />
              </button>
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
              {saving ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default SystemSettings;
