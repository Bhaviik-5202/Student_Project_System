import { useState, useEffect, useCallback, useMemo, memo } from 'react';
import {
  Activity,
  ArrowRight,
  Download,
  Eye,
  GraduationCap,
  HardDrive,
  LayoutGrid,
  RefreshCw,
  Shield,
  TrendingDown,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import LoadingSpinner from '../../ui/LoadingSpinner';
import ErrorState from '../../ui/ErrorState';
import EmptyState from '../../ui/EmptyState';
import api from '../../../utils/api';
import analyticsService from '../../../services/analyticsService';
import { useAuth } from '../../../hooks/useAuth';
import { useMobileMenu } from '../../../context/MobileMenuContext';
import useNotification from '../../../hooks/useNotification';
import { downloadExcel } from '../../../utils/exportUtils';

const formatLabel = (str) =>
  str
    ? str.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase())
    : '';

const STAT_META = {
  activeUsers: {
    label: 'Active Users',
    icon: Users,
    tone: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300',
  },
  dailyLogins: {
    label: 'Daily Logins',
    icon: Activity,
    tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300',
  },
  pageViews: {
    label: 'Page Views',
    icon: Eye,
    tone: 'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300',
  },
  storageUsed: {
    label: 'Storage Used',
    icon: HardDrive,
    tone: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300',
  },
};

const ROLE_COLORS = ['#6366f1', '#0ea5e9', '#f59e0b'];

const getBarColor = (usage) => {
  if (usage >= 80) return '#10b981';
  if (usage >= 60) return '#3b82f6';
  return '#f59e0b';
};

const UsageStatistics = memo(() => {
  const [stats, setStats] = useState({});
  const [usageData, setUsageData] = useState([]);
  const [dailyUsers, setDailyUsers] = useState([]);
  const [userBreakdown, setUserBreakdown] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { showSuccess, showError } = useNotification();
  const { user } = useAuth();
  const {
    isOpen: isAllMenusOpen,
    openAllMenus,
    isProfileDrawerOpen,
    openProfileDrawer,
  } = useMobileMenu();
  const [failedAvatarUrl, setFailedAvatarUrl] = useState(null);

  const userInitials = useMemo(() => {
    if (!user?.name) return 'U';
    const parts = user.name.trim().split(/\s+/);
    return (parts[0][0] + (parts[1] ? parts[1][0] : ''))
      .toUpperCase()
      .slice(0, 2);
  }, [user?.name]);

  const fetchUsage = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [usageRes, userRes] = await Promise.all([
        api.get('/analytics/usage'),
        analyticsService.getUserAnalytics(),
      ]);

      if (usageRes?.success === false && !userRes?.success) {
        setError(usageRes?.message || 'Failed to fetch usage statistics.');
        return;
      }

      const data = usageRes?.data || {};
      setStats({
        activeUsers: data.activeUsers || { current: 0, change: '0%' },
        dailyLogins: data.dailyLogins || { current: 0, change: '0%' },
        pageViews: data.pageViews || { current: 'N/A', change: '0%' },
        storageUsed: data.storageUsed || { current: '0 MB', change: '0%' },
      });
      setUsageData(Array.isArray(data.usageData) ? data.usageData : []);
      setDailyUsers(Array.isArray(data.dailyUsers) ? data.dailyUsers : []);

      if (userRes?.success && userRes?.data) {
        setUserBreakdown(userRes.data);
      }
    } catch (err) {
      console.error('Failed to fetch usage statistics', err);
      setError('Failed to fetch usage statistics. Please verify server connection.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchUsage();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchUsage]);

  const roleChartData = useMemo(() => {
    const roles = userBreakdown?.roles;
    if (!roles) return [];
    return [
      { name: 'Students', value: Number(roles.students || 0), icon: GraduationCap },
      { name: 'Faculty', value: Number(roles.faculty || 0), icon: UserCheck },
      { name: 'Admins', value: Number(roles.admins || 0), icon: Shield },
    ];
  }, [userBreakdown]);

  const totalRolesCount = useMemo(
    () => roleChartData.reduce((sum, r) => sum + r.value, 0),
    [roleChartData]
  );

  const handleDownloadReport = () => {
    if (loading || error || Object.keys(stats).length === 0) return;
    try {
      downloadExcel(
        [
          {
            name: 'Usage Summary',
            rows: Object.entries(stats).map(([key, metric]) => ({
              Metric: formatLabel(key),
              Value: metric.current,
              Change: metric.change,
            })),
          },
          {
            name: 'User Roles',
            rows: roleChartData.map((r) => ({
              Role: r.name,
              Count: r.value,
              Share:
                totalRolesCount > 0
                  ? `${Math.round((r.value / totalRolesCount) * 100)}%`
                  : '0%',
            })),
          },
          {
            name: 'Feature Usage',
            rows: usageData.map((item) => ({
              Feature: item.feature,
              'Usage (%)': item.usage,
              Users: item.users,
            })),
          },
          {
            name: 'Daily Active Users',
            rows: dailyUsers.map((item) => ({
              Day: item.day,
              'Active Users': item.users,
              Trend: item.trend,
            })),
          },
        ],
        'user_analytics_and_usage'
      );
      showSuccess('Usage & user analytics report downloaded.');
    } catch {
      showError('Failed to export usage report.');
    }
  };

  return (
    <div className='space-y-4 md:space-y-6 animate-fade-in pt-0 pb-8'>
      {/* Unified Inline Header (no separate card-like wrapper or split button row) */}
      <div className='flex flex-col gap-3 border-b border-slate-200/80 pb-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between'>
        <div className='flex items-start justify-between gap-3 md:block min-w-0'>
          <div className='min-w-0'>
            <h1 className='text-xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-2xl'>
              Usage Statistics &amp; User Analytics
            </h1>
            <p className='mt-0.5 text-xs text-slate-500 dark:text-slate-400 sm:text-sm'>
              User role distribution, feature adoption, and daily activity telemetry.
            </p>
          </div>

          {user && (
            <div className='flex md:hidden items-center gap-1.5 shrink-0 pt-0.5'>
              <button
                type='button'
                onClick={() => openAllMenus()}
                aria-label='Open All Menus'
                aria-expanded={isAllMenusOpen}
                className='no-touch-target flex h-8 w-8 items-center justify-center rounded-lg border border-indigo-100/90 bg-indigo-50 text-indigo-600 transition-transform active:scale-90 dark:border-indigo-500/25 dark:bg-indigo-500/15 dark:text-indigo-300'
              >
                <LayoutGrid className='h-4 w-4 stroke-[2.2]' aria-hidden='true' />
              </button>
              <button
                type='button'
                onClick={openProfileDrawer}
                aria-label='Open Profile Menu'
                aria-expanded={isProfileDrawerOpen}
                className='no-touch-target flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full ring-1 ring-slate-200 transition-transform active:scale-90 dark:ring-slate-700'
              >
                {user?.avatar && failedAvatarUrl !== user.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user?.name || 'User avatar'}
                    onError={() => setFailedAvatarUrl(user.avatar)}
                    className='h-full w-full object-cover'
                  />
                ) : (
                  <span className='flex h-full w-full items-center justify-center bg-gradient-to-br from-blue-600 to-indigo-600 text-[11px] font-extrabold text-white'>
                    {userInitials}
                  </span>
                )}
              </button>
            </div>
          )}
        </div>

        <div className='flex shrink-0 items-center gap-2'>
          <button
            type='button'
            onClick={fetchUsage}
            disabled={loading}
            aria-label='Refresh usage statistics'
            className='no-touch-target inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type='button'
            onClick={handleDownloadReport}
            disabled={loading || Boolean(error)}
            className='no-touch-target inline-flex h-10 flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-bold text-white shadow-xs transition-colors hover:bg-indigo-700 disabled:opacity-50 dark:bg-indigo-500 dark:hover:bg-indigo-400'
          >
            <Download className='h-3.5 w-3.5' />
            <span>Download Report</span>
          </button>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner variant='analytics' message='Loading usage & user analytics...' />
      ) : error ? (
        <ErrorState
          title='Error Loading Usage Statistics'
          message={error}
          onRetry={fetchUsage}
        />
      ) : (
        <>
          {/* KPI Cards Grid (2x2 on mobile, 4-col on desktop) */}
          <div className='grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4'>
            {Object.entries(stats).map(([key, metric]) => {
              const meta = STAT_META[key] || {
                label: formatLabel(key),
                icon: Activity,
                tone: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
              };
              const Icon = meta.icon;
              return (
                <div
                  key={key}
                  className='rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5'
                >
                  <div className='flex items-center justify-between gap-2'>
                    <span className='truncate text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400'>
                      {meta.label}
                    </span>
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${meta.tone}`}
                    >
                      <Icon className='h-4 w-4' aria-hidden='true' />
                    </div>
                  </div>
                  <div className='mt-2.5 truncate text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white'>
                    {metric.current}
                  </div>
                  <div className='mt-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400'>
                    {metric.change}
                  </div>
                </div>
              );
            })}
          </div>

          {/* User Analytics Breakdown + Feature Usage */}
          <div className='grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-6'>
            {/* User Role Distribution */}
            <div className='rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6'>
              <div className='mb-3 flex items-center justify-between gap-2'>
                <div>
                  <h2 className='text-[15px] font-bold text-slate-900 dark:text-white sm:text-base'>
                    User Role Distribution
                  </h2>
                  <p className='text-xs text-slate-500 dark:text-slate-400'>
                    Registered accounts grouped by role ({userBreakdown?.total ?? totalRolesCount} total).
                  </p>
                </div>
              </div>

              {totalRolesCount === 0 ? (
                <EmptyState
                  title='No User Breakdown Available'
                  description='Role distribution metrics will appear once user records exist.'
                  icon={Users}
                  className='p-6'
                />
              ) : (
                <div className='grid grid-cols-1 items-center gap-4 sm:grid-cols-2'>
                  <div className='h-44 w-full'>
                    <ResponsiveContainer width='100%' height='100%'>
                      <PieChart>
                        <Pie
                          data={roleChartData.filter((r) => r.value > 0)}
                          dataKey='value'
                          nameKey='name'
                          cx='50%'
                          cy='50%'
                          innerRadius={44}
                          outerRadius={68}
                          paddingAngle={4}
                        >
                          {roleChartData
                            .filter((r) => r.value > 0)
                            .map((entry, idx) => (
                              <Cell
                                key={entry.name}
                                fill={ROLE_COLORS[idx % ROLE_COLORS.length]}
                              />
                            ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0f172a',
                            borderColor: '#334155',
                            borderRadius: '10px',
                            color: '#ffffff',
                            fontSize: '12px',
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  <div className='space-y-2.5'>
                    {roleChartData.map((role, idx) => {
                      const pct =
                        totalRolesCount > 0
                          ? Math.round((role.value / totalRolesCount) * 100)
                          : 0;
                      return (
                        <div
                          key={role.name}
                          className='flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-800/40'
                        >
                          <span className='flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200'>
                            <span
                              className='h-2.5 w-2.5 shrink-0 rounded-full'
                              style={{ backgroundColor: ROLE_COLORS[idx] }}
                            />
                            {role.name}
                          </span>
                          <span className='text-xs font-extrabold text-slate-900 dark:text-white'>
                            {role.value}{' '}
                            <span className='font-medium text-slate-400'>
                              ({pct}%)
                            </span>
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Feature Usage Distribution */}
            <div className='rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6'>
              <h2 className='mb-1 text-[15px] font-bold text-slate-900 dark:text-white sm:text-base'>
                Feature Usage Distribution
              </h2>
              <p className='mb-4 text-xs text-slate-500 dark:text-slate-400'>
                Relative adoption across core platform workflows.
              </p>

              {usageData.length === 0 ? (
                <EmptyState
                  title='No Feature Usage Recorded'
                  description='Usage breakdowns will appear as users interact with the platform.'
                  icon={Activity}
                  className='p-6'
                />
              ) : (
                <div className='space-y-4'>
                  {usageData.map((feature, index) => {
                    const pct = Math.min(
                      100,
                      Math.max(0, Number(feature.usage) || 0)
                    );
                    return (
                      <div key={feature.feature || index}>
                        <div className='mb-1.5 flex items-center justify-between gap-2 text-xs'>
                          <span className='min-w-0 truncate font-semibold text-slate-900 dark:text-white'>
                            {feature.feature}
                          </span>
                          <span className='shrink-0 text-slate-500 dark:text-slate-400'>
                            {pct}% ({feature.users} users)
                          </span>
                        </div>
                        <div className='h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700'>
                          <div
                            className='h-full rounded-full transition-all'
                            style={{
                              width: `${pct}%`,
                              backgroundColor: getBarColor(pct),
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Daily Active Users */}
          <div className='rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6'>
            <div className='mb-4'>
              <h2 className='text-[15px] font-bold text-slate-900 dark:text-white sm:text-base'>
                Daily Active Users
              </h2>
              <p className='text-xs text-slate-500 dark:text-slate-400'>
                Weekday activity summary and trend direction.
              </p>
            </div>

            {dailyUsers.length === 0 ? (
              <EmptyState
                title='No Daily Activity Data'
                description='Daily active user trends are not available yet.'
                icon={Users}
                className='p-6'
              />
            ) : (
              <div className='grid grid-cols-1 gap-5 lg:grid-cols-2'>
                <div className='h-52 w-full'>
                  <ResponsiveContainer width='100%' height='100%'>
                    <BarChart
                      data={dailyUsers}
                      margin={{ top: 8, right: 6, left: -24, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray='3 3'
                        vertical={false}
                        stroke='#e2e8f0'
                      />
                      <XAxis dataKey='day' tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0f172a',
                          borderColor: '#334155',
                          borderRadius: '10px',
                          color: '#ffffff',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey='users' name='Users' radius={[6, 6, 0, 0]} maxBarSize={36}>
                        {dailyUsers.map((entry, idx) => (
                          <Cell
                            key={entry.day || idx}
                            fill={
                              entry.trend === 'up'
                                ? '#10b981'
                                : entry.trend === 'down'
                                  ? '#f43f5e'
                                  : '#6366f1'
                            }
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className='divide-y divide-slate-100 rounded-xl border border-slate-200/70 bg-slate-50/60 dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-800/30'>
                  {dailyUsers.map((day, idx) => (
                    <div
                      key={day.day || idx}
                      className='flex items-center justify-between px-4 py-2.5 text-sm'
                    >
                      <span className='font-semibold text-slate-800 dark:text-slate-200'>
                        {day.day}
                      </span>
                      <div className='flex items-center gap-2.5'>
                        <span className='font-extrabold text-slate-900 dark:text-white'>
                          {day.users}
                        </span>
                        <span
                          className={
                            day.trend === 'up'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : day.trend === 'down'
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-slate-500 dark:text-slate-400'
                          }
                        >
                          {day.trend === 'up' ? (
                            <TrendingUp size={15} />
                          ) : day.trend === 'down' ? (
                            <TrendingDown size={15} />
                          ) : (
                            <ArrowRight size={15} />
                          )}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
});

UsageStatistics.displayName = 'UsageStatistics';

export default UsageStatistics;
