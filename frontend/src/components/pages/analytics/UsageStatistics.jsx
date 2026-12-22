import { useState, useEffect, useCallback, memo } from 'react';
import {
  LineChart as LineChartIcon,
  Download,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  ArrowRight,
  Users,
  Activity,
  Eye,
  HardDrive,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import PageHeader from '../../common/PageHeader';
import LoadingSpinner from '../../ui/LoadingSpinner';
import ErrorState from '../../ui/ErrorState';
import EmptyState from '../../ui/EmptyState';
import api from '../../../utils/api';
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
    tone: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400',
  },
  dailyLogins: {
    label: 'Daily Logins',
    icon: Activity,
    tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400',
  },
  pageViews: {
    label: 'Page Views',
    icon: Eye,
    tone: 'bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400',
  },
  storageUsed: {
    label: 'Storage Used',
    icon: HardDrive,
    tone: 'bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400',
  },
};

const getBarColor = (usage) => {
  if (usage >= 80) return '#10b981';
  if (usage >= 60) return '#3b82f6';
  return '#f59e0b';
};

const UsageStatistics = memo(() => {
  const [stats, setStats] = useState({});
  const [usageData, setUsageData] = useState([]);
  const [dailyUsers, setDailyUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { showSuccess, showError } = useNotification();

  const fetchUsage = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/analytics/usage');
      if (response?.success === false) {
        setError(response?.message || 'Failed to fetch usage statistics.');
        return;
      }
      const data = response?.data || {};
      setStats({
        activeUsers: data.activeUsers || { current: 0, change: '0%' },
        dailyLogins: data.dailyLogins || { current: 0, change: '0%' },
        pageViews: data.pageViews || { current: 'N/A', change: '0%' },
        storageUsed: data.storageUsed || { current: '0 MB', change: '0%' },
      });
      setUsageData(Array.isArray(data.usageData) ? data.usageData : []);
      setDailyUsers(Array.isArray(data.dailyUsers) ? data.dailyUsers : []);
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
        'system_usage_statistics'
      );
      showSuccess('Usage statistics report downloaded.');
    } catch {
      showError('Failed to export usage report.');
    }
  };

  return (
    <div className='space-y-4 md:space-y-6 animate-fade-in pt-0 pb-8 md:pb-6'>
      <PageHeader
        title='Usage Statistics'
        subtitle='System usage, feature adoption, and daily user activity metrics'
        icon={LineChartIcon}
        actions={
          <div className='hidden md:flex items-center gap-2'>
            <button
              type='button'
              onClick={fetchUsage}
              className='flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
            >
              <RefreshCw size={14} />
              Refresh
            </button>
            <button
              type='button'
              onClick={handleDownloadReport}
              disabled={loading || Boolean(error)}
              className='flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-indigo-100 hover:bg-indigo-700 transition-all disabled:opacity-50 dark:shadow-none'
            >
              <Download size={16} />
              Download Report
            </button>
          </div>
        }
      />

      {/* Mobile Compact Action Bar */}
      <div className='flex items-center justify-end gap-2 md:hidden'>
        <button
          type='button'
          onClick={fetchUsage}
          aria-label='Refresh usage statistics'
          className='no-touch-target flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 active:scale-95 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
        >
          <RefreshCw className='h-4 w-4' />
        </button>
        <button
          type='button'
          onClick={handleDownloadReport}
          disabled={loading || Boolean(error)}
          className='no-touch-target flex h-10 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 text-xs font-bold text-white shadow-sm active:scale-95 disabled:opacity-50'
        >
          <Download className='h-3.5 w-3.5' />
          Download Report
        </button>
      </div>

      {loading ? (
        <LoadingSpinner message='Loading usage statistics...' />
      ) : error ? (
        <ErrorState
          title='Error Loading Usage Statistics'
          message={error}
          onRetry={fetchUsage}
        />
      ) : (
        <>
          {/* Mobile Compact 2x2 KPI Grid */}
          <div className='grid grid-cols-2 gap-2.5 md:hidden'>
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
                  className='rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900'
                >
                  <div className='flex items-center justify-between gap-2'>
                    <span className='text-[11px] font-semibold text-slate-500 dark:text-slate-400'>
                      {meta.label}
                    </span>
                    <div
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${meta.tone}`}
                    >
                      <Icon className='h-3.5 w-3.5' />
                    </div>
                  </div>
                  <div className='mt-2 truncate text-xl font-extrabold tracking-tight text-slate-900 dark:text-white'>
                    {metric.current}
                  </div>
                  <div className='mt-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400'>
                    {metric.change}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop KPI Cards */}
          <div className='mb-8 hidden md:grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4'>
            {Object.entries(stats).map(([key, metric]) => (
              <div
                key={key}
                className='rounded-lg border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800'
              >
                <div className='mb-2 text-sm uppercase tracking-wider text-slate-500 dark:text-slate-300'>
                  {formatLabel(key)}
                </div>
                <div className='flex items-center justify-between'>
                  <div className='text-2xl font-bold text-slate-900 dark:text-white'>
                    {metric.current}
                  </div>
                  <div className='flex items-center text-sm text-emerald-600 dark:text-emerald-400'>
                    <span>{metric.change}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Feature Usage Distribution */}
          <div className='rounded-2xl md:rounded-lg border border-slate-200 bg-white p-4 md:p-6 shadow-xs md:shadow-none dark:border-slate-800 md:dark:border-slate-700 dark:bg-slate-900 md:dark:bg-slate-800'>
            <h3 className='mb-3 md:mb-6 text-[15px] md:text-lg font-bold md:font-semibold text-slate-900 dark:text-white'>
              Feature Usage Distribution
            </h3>
            {usageData.length === 0 ? (
              <EmptyState
                title='No Feature Usage Recorded'
                description='Usage breakdowns will appear as users interact with the platform.'
                icon={Activity}
                className='p-6'
              />
            ) : (
              <div className='space-y-3.5 md:space-y-4'>
                {usageData.map((feature, index) => {
                  const pct = Math.min(100, Math.max(0, Number(feature.usage) || 0));
                  return (
                    <div key={feature.feature || index}>
                      <div className='mb-1 flex items-center justify-between gap-2 text-[12px] md:text-sm text-slate-600 dark:text-slate-400'>
                        <span className='min-w-0 truncate font-semibold text-slate-900 dark:text-white'>
                          {feature.feature}
                        </span>
                        <span className='shrink-0 text-[11px] md:text-sm'>
                          {pct}% ({feature.users} users)
                        </span>
                      </div>
                      <div className='h-2.5 md:h-3 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700'>
                        <div
                          className={`h-full rounded-full ${
                            pct >= 80
                              ? 'bg-emerald-500'
                              : pct >= 60
                                ? 'bg-blue-500'
                                : 'bg-amber-500'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Daily Active Users */}
          <div className='rounded-2xl md:rounded-lg border border-slate-200 bg-white p-4 md:p-6 shadow-xs md:shadow-none dark:border-slate-800 md:dark:border-slate-700 dark:bg-slate-900 md:dark:bg-slate-800'>
            <h3 className='mb-3 md:mb-4 text-[15px] md:text-lg font-bold md:font-semibold text-slate-900 dark:text-white'>
              Daily Active Users
            </h3>
            {dailyUsers.length === 0 ? (
              <EmptyState
                title='No Daily Activity Data'
                description='Daily active user trends are not available yet.'
                icon={Users}
                className='p-6'
              />
            ) : (
              <>
                {/* Mobile Responsive BarChart + Rows */}
                <div className='md:hidden'>
                  <div className='h-44 w-full'>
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
                        <Bar dataKey='users' name='Users' radius={[6, 6, 0, 0]} maxBarSize={32}>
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
                  <div className='mt-3 divide-y divide-slate-100 rounded-xl border border-slate-200/70 bg-slate-50/50 dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-800/30'>
                    {dailyUsers.map((day, idx) => (
                      <div
                        key={day.day || idx}
                        className='flex items-center justify-between px-3 py-2 text-[12px]'
                      >
                        <span className='font-semibold text-slate-800 dark:text-slate-200'>
                          {day.day}
                        </span>
                        <div className='flex items-center gap-2'>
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
                              <TrendingUp size={14} />
                            ) : day.trend === 'down' ? (
                              <TrendingDown size={14} />
                            ) : (
                              <ArrowRight size={14} />
                            )}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Desktop Daily Active Users List */}
                <div className='hidden md:grid grid-cols-1 gap-6 lg:grid-cols-2'>
                  <div className='space-y-4'>
                    {dailyUsers.map((day, index) => (
                      <div
                        key={day.day || index}
                        className='flex items-center justify-between border-b border-slate-100 pb-3 last:border-0 last:pb-0 dark:border-slate-700/60'
                      >
                        <div className='font-medium text-slate-900 dark:text-white'>
                          {day.day}
                        </div>
                        <div className='flex items-center'>
                          <div className='mr-3 font-semibold text-slate-900 dark:text-white'>
                            {day.users}
                          </div>
                          <div
                            className={`text-sm ${
                              day.trend === 'up'
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : day.trend === 'down'
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : 'text-slate-600 dark:text-slate-400'
                            }`}
                          >
                            {day.trend === 'up' ? (
                              <TrendingUp size={16} />
                            ) : day.trend === 'down' ? (
                              <TrendingDown size={16} />
                            ) : (
                              <ArrowRight size={16} />
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className='h-56 w-full'>
                    <ResponsiveContainer width='100%' height='100%'>
                      <BarChart
                        data={usageData.map((u) => ({
                          name: u.feature,
                          usage: Number(u.usage) || 0,
                        }))}
                        margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                      >
                        <CartesianGrid
                          strokeDasharray='3 3'
                          vertical={false}
                          stroke='#e2e8f0'
                        />
                        <XAxis dataKey='name' tick={{ fontSize: 10 }} />
                        <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                        <Tooltip
                          formatter={(v) => [`${v}%`, 'Adoption']}
                          contentStyle={{
                            backgroundColor: '#0f172a',
                            borderColor: '#334155',
                            borderRadius: '12px',
                            color: '#ffffff',
                          }}
                        />
                        <Bar dataKey='usage' radius={[6, 6, 0, 0]} maxBarSize={40}>
                          {usageData.map((entry, idx) => (
                            <Cell
                              key={entry.feature || idx}
                              fill={getBarColor(Number(entry.usage) || 0)}
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
});

UsageStatistics.displayName = 'UsageStatistics';

export default UsageStatistics;
