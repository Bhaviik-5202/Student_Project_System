import { useState, useEffect, useCallback, memo } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Globe,
  RefreshCw,
  Server,
  Shield,
  Wifi,
  WifiOff,
  XCircle,
} from 'lucide-react';
import PageHeader from '../../common/PageHeader';
import Mobile3DLoader from '../../common/Mobile3DLoader';
import { API_BASE_URL } from '../../../utils/constants';
import { formatDateWithPreferences } from '../../../utils/preferences';

const STATUS_META = {
  healthy: {
    label: 'Operational',
    banner:
      'border-emerald-200 bg-emerald-50/80 dark:border-emerald-900/60 dark:bg-emerald-950/30',
    iconBg: 'bg-emerald-600 text-white',
    pill: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300',
    dot: 'bg-emerald-500',
    title: 'All Live Checks Operational',
    Icon: CheckCircle2,
  },
  warning: {
    label: 'Degraded',
    banner:
      'border-amber-200 bg-amber-50/80 dark:border-amber-900/60 dark:bg-amber-950/30',
    iconBg: 'bg-amber-500 text-white',
    pill: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300',
    dot: 'bg-amber-500',
    title: 'Elevated Response Latency',
    Icon: AlertTriangle,
  },
  critical: {
    label: 'Unavailable',
    banner:
      'border-rose-200 bg-rose-50/80 dark:border-rose-900/60 dark:bg-rose-950/30',
    iconBg: 'bg-rose-600 text-white',
    pill: 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300',
    dot: 'bg-rose-500',
    title: 'Service Connectivity Issue',
    Icon: XCircle,
  },
};

const SystemStatus = memo(() => {
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');
  const [checks, setChecks] = useState([]);
  const [overallStatus, setOverallStatus] = useState('healthy');
  const [lastCheckedAt, setLastCheckedAt] = useState(null);
  const [apiLatency, setApiLatency] = useState(null);

  const runHealthChecks = useCallback(async (isRefresh = false) => {
    if (isRefresh) setChecking(true);
    else setLoading(true);
    setError('');

    const healthUrl = `${API_BASE_URL.replace(/\/$/, '')}/health`;
    const isBrowserOnline =
      typeof navigator !== 'undefined' ? navigator.onLine : true;
    const isSecure =
      typeof window !== 'undefined' &&
      (window.location.protocol === 'https:' ||
        window.location.hostname === 'localhost' ||
        window.location.hostname === '127.0.0.1');

    let apiStatus = 'critical';
    let apiMessage = 'Unable to reach API health endpoint.';
    let measuredMs = null;

    try {
      const started = performance.now();
      const response = await fetch(`${healthUrl}?_t=${Date.now()}`, {
        method: 'GET',
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      });
      measuredMs = Math.round(performance.now() - started);

      let payload = null;
      try {
        payload = await response.json();
      } catch {
        payload = null;
      }

      if (response.ok && payload?.success !== false) {
        apiStatus = measuredMs > 800 ? 'warning' : 'healthy';
        apiMessage = payload?.message || 'Health OK';
      } else {
        apiStatus = 'warning';
        apiMessage = payload?.message || `HTTP ${response.status} response`;
      }
    } catch (err) {
      apiStatus = 'critical';
      apiMessage = err?.message || 'Network request failed';
      setError('Unable to reach the backend health endpoint. Please check your connection and retry.');
    }

    const networkStatus = isBrowserOnline ? 'healthy' : 'critical';
    const securityStatus = isSecure ? 'healthy' : 'warning';
    const authTokenPresent =
      typeof localStorage !== 'undefined' &&
      Boolean(localStorage.getItem('authToken'));

    const liveChecks = [
      {
        id: 'api',
        name: 'Core API Gateway',
        status: apiStatus,
        detail: apiMessage,
        metricLabel: 'Response Time',
        metricValue: measuredMs !== null ? `${measuredMs} ms` : 'Unreachable',
        meta: healthUrl,
        icon: Server,
      },
      {
        id: 'network',
        name: 'Client Network Connectivity',
        status: networkStatus,
        detail: isBrowserOnline
          ? 'Browser reports active network link'
          : 'Browser reports offline mode',
        metricLabel: 'Link State',
        metricValue: isBrowserOnline ? 'Online' : 'Offline',
        meta:
          typeof navigator !== 'undefined' && navigator.connection?.effectiveType
            ? `Connection: ${navigator.connection.effectiveType.toUpperCase()}`
            : 'Standard browser connectivity check',
        icon: isBrowserOnline ? Wifi : WifiOff,
      },
      {
        id: 'security',
        name: 'Transport & Session Context',
        status: securityStatus,
        detail: isSecure
          ? 'Running inside a secure browser context'
          : 'Non-HTTPS context detected',
        metricLabel: 'Protocol',
        metricValue:
          typeof window !== 'undefined'
            ? window.location.protocol.replace(':', '').toUpperCase()
            : '—',
        meta: authTokenPresent ? 'Authenticated session token present' : 'Public / guest session',
        icon: Shield,
      },
      {
        id: 'client',
        name: 'Web Application Runtime',
        status: 'healthy',
        detail: 'Frontend bundle loaded and responsive',
        metricLabel: 'Viewport',
        metricValue:
          typeof window !== 'undefined'
            ? `${window.innerWidth} × ${window.innerHeight}`
            : '—',
        meta:
          typeof navigator !== 'undefined'
            ? navigator.onLine
              ? 'Live telemetry refresh ready'
              : 'Waiting for reconnect'
            : 'Active',
        icon: Globe,
      },
    ];

    const computedOverall = liveChecks.some((c) => c.status === 'critical')
      ? 'critical'
      : liveChecks.some((c) => c.status === 'warning')
        ? 'warning'
        : 'healthy';

    setChecks(liveChecks);
    setApiLatency(measuredMs);
    setOverallStatus(computedOverall);
    setLastCheckedAt(new Date());
    setLoading(false);
    setChecking(false);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      runHealthChecks(false);
    }, 0);
    return () => clearTimeout(timer);
  }, [runHealthChecks]);

  const bannerMeta = STATUS_META[overallStatus] || STATUS_META.healthy;
  const BannerIcon = bannerMeta.Icon;

  const healthyCount = checks.filter((c) => c.status === 'healthy').length;
  const warningCount = checks.filter((c) => c.status === 'warning').length;
  const criticalCount = checks.filter((c) => c.status === 'critical').length;

  return (
    <div className='sps-public-page mx-auto max-w-6xl space-y-4 md:space-y-6 px-3 sm:px-6 lg:px-8 pt-0 pb-10 animate-fade-in'>
      <PageHeader
        title='System Health & Status'
        subtitle='Live API gateway reachability, measured response latency, and browser connectivity diagnostics.'
        icon={Activity}
        actions={
          <button
            type='button'
            onClick={() => runHealthChecks(true)}
            disabled={loading || checking}
            className='no-touch-target inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs transition-colors hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
          >
            <RefreshCw className={`h-3.5 w-3.5 ${checking ? 'animate-spin' : ''}`} />
            <span>{checking ? 'Checking...' : 'Re-check'}</span>
          </button>
        }
      />

      {loading ? (
        <>
          <Mobile3DLoader
            variant='progress'
            message='Running live health checks...'
          />
          <div className='hidden md:flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-14 text-center dark:border-slate-800 dark:bg-slate-900'>
            <RefreshCw className='h-6 w-6 animate-spin text-indigo-600 mb-3' />
            <p className='text-sm font-medium text-slate-500 dark:text-slate-400'>
              Running live health checks...
            </p>
          </div>
        </>
      ) : (
        <>
          {/* Overall Status Banner */}
          <div
            className={`flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5 ${bannerMeta.banner}`}
          >
            <div className='flex items-center gap-3.5'>
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${bannerMeta.iconBg}`}
              >
                <BannerIcon className='h-5 w-5' aria-hidden='true' />
              </div>
              <div className='min-w-0'>
                <h2 className='text-base font-bold text-slate-900 dark:text-white sm:text-lg'>
                  {bannerMeta.title}
                </h2>
                <p className='text-xs text-slate-600 dark:text-slate-300'>
                  {error ||
                    `${healthyCount} operational, ${warningCount} degraded, ${criticalCount} unavailable.`}
                </p>
              </div>
            </div>

            <div className='inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-slate-200/80 bg-white/90 px-3 py-1.5 text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-300 sm:self-auto'>
              <Clock className='h-3.5 w-3.5 text-indigo-500' aria-hidden='true' />
              <span>
                {lastCheckedAt
                  ? `Checked ${formatDateWithPreferences(lastCheckedAt)} · ${lastCheckedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`
                  : 'Not checked'}
              </span>
            </div>
          </div>

          {/* Summary KPI Strip */}
          <div className='grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-4'>
            <div className='rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900'>
              <p className='text-[11px] font-semibold text-slate-500 dark:text-slate-400'>
                Healthy
              </p>
              <p className='mt-1 text-2xl font-extrabold text-emerald-600 dark:text-emerald-400'>
                {healthyCount}
              </p>
            </div>
            <div className='rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900'>
              <p className='text-[11px] font-semibold text-slate-500 dark:text-slate-400'>
                Degraded
              </p>
              <p className='mt-1 text-2xl font-extrabold text-amber-600 dark:text-amber-400'>
                {warningCount}
              </p>
            </div>
            <div className='rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900'>
              <p className='text-[11px] font-semibold text-slate-500 dark:text-slate-400'>
                Unavailable
              </p>
              <p className='mt-1 text-2xl font-extrabold text-rose-600 dark:text-rose-400'>
                {criticalCount}
              </p>
            </div>
            <div className='rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900'>
              <p className='text-[11px] font-semibold text-slate-500 dark:text-slate-400'>
                API Latency
              </p>
              <p className='mt-1 text-2xl font-extrabold text-slate-900 dark:text-white'>
                {apiLatency !== null ? `${apiLatency}ms` : '—'}
              </p>
            </div>
          </div>

          {/* Live Check Cards */}
          <div className='grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4'>
            {checks.map((svc) => {
              const Icon = svc.icon;
              const meta = STATUS_META[svc.status] || STATUS_META.healthy;
              return (
                <div
                  key={svc.id}
                  className='rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5'
                >
                  <div className='flex items-start justify-between gap-3'>
                    <div className='flex min-w-0 items-center gap-3'>
                      <div className='flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200'>
                        <Icon className='h-5 w-5' aria-hidden='true' />
                      </div>
                      <div className='min-w-0'>
                        <h3 className='truncate text-sm font-bold text-slate-900 dark:text-white'>
                          {svc.name}
                        </h3>
                        <p className='mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400'>
                          {svc.detail}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${meta.pill}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
                      {meta.label}
                    </span>
                  </div>

                  <div className='mt-3.5 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-800'>
                    <span className='min-w-0 truncate text-slate-500 dark:text-slate-400'>
                      {svc.meta}
                    </span>
                    <span className='shrink-0 font-mono font-bold text-slate-900 dark:text-white'>
                      {svc.metricValue}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
});

SystemStatus.displayName = 'SystemStatus';

export default SystemStatus;
