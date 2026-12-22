import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  TrendingUp,
  CheckCircle,
  Clock,
  Target,
  Users,
  RefreshCw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import PageHeader from '../../common/PageHeader';
import StatisticsCard from '../../ui/StatisticsCard';
import Select from '../../ui/Select';
import Button from '../../ui/Button';
import LoadingSpinner from '../../ui/LoadingSpinner';
import ErrorState from '../../ui/ErrorState';
import analyticsService from '../../../services/analyticsService';
import api from '../../../utils/api';

const RANGE_OPTIONS = [
  { value: '5m', label: 'Last 5 Months' },
  { value: '3m', label: 'Last 3 Months' },
];

const getTimelineBadge = (timeline) => {
  if (timeline === 'On Track' || timeline === 'Ahead') {
    return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400';
  }
  if (timeline === 'Behind Schedule') {
    return 'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400';
  }
  return 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400';
};

export const PerformanceMetrics = () => {
  const navigate = useNavigate();
  const [perfData, setPerfData] = useState({});
  const [projectStats, setProjectStats] = useState({});
  const [userStats, setUserStats] = useState({});
  const [progressData, setProgressData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [timeRange, setTimeRange] = useState('5m');

  const fetchPerformance = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [perfRes, projRes, userRes, progRes] = await Promise.all([
        analyticsService.getPerformanceMetrics(),
        analyticsService.getProjectAnalytics(),
        analyticsService.getUserAnalytics(),
        api.get('/analytics/progress').catch(() => ({ success: false, data: [] })),
      ]);

      if (!perfRes?.success && !projRes?.success) {
        setError(
          perfRes?.message ||
            projRes?.message ||
            'Failed to fetch performance metrics.'
        );
        return;
      }

      if (perfRes?.success || perfRes?.data) {
        setPerfData(perfRes.data || {});
      }
      if (projRes?.success || projRes?.data) {
        setProjectStats(projRes.data || {});
      }
      if (userRes?.success || userRes?.data) {
        setUserStats(userRes.data || {});
      }
      if (progRes?.success && Array.isArray(progRes.data)) {
        setProgressData(progRes.data);
      } else {
        setProgressData([]);
      }
    } catch {
      setError('Error connecting to performance service.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchPerformance();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchPerformance]);

  const completionPct =
    projectStats.completionRate !== undefined
      ? Math.round(projectStats.completionRate)
      : (perfData.projects?.current ?? 0);

  const avgProgress = useMemo(() => {
    if (progressData.length === 0) return 0;
    return Math.round(
      progressData.reduce((sum, p) => sum + (Number(p.progress) || 0), 0) /
        progressData.length
    );
  }, [progressData]);

  const totalProjects = projectStats.total ?? progressData.length ?? 0;
  const inProgressProjects = projectStats.inProgress ?? 0;
  const facultyCount = userStats.roles?.faculty ?? 0;

  const trendSeries = useMemo(() => {
    const raw = Array.isArray(perfData.trends) ? perfData.trends : [];
    const mapped = raw.map((item) => ({
      month: item.month,
      completion: Number(item.assignments ?? item.projects ?? 0),
    }));
    return timeRange === '3m' ? mapped.slice(-3) : mapped;
  }, [perfData, timeRange]);

  const kpis = [
    {
      title: 'Project Completion Rate',
      mobileLabel: 'Completion',
      value: `${completionPct}%`,
      target: `${projectStats.completed ?? 0} of ${totalProjects} done`,
      icon: CheckCircle,
      color: 'emerald',
      tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400',
    },
    {
      title: 'Average Progress',
      mobileLabel: 'Avg Progress',
      value: `${avgProgress}%`,
      target: `${progressData.length} tracked`,
      icon: Clock,
      color: 'indigo',
      tone: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400',
    },
    {
      title: 'Total Projects',
      mobileLabel: 'Projects',
      value: totalProjects,
      target: `${inProgressProjects} in progress`,
      icon: Target,
      color: 'blue',
      tone: 'bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400',
    },
    {
      title: 'Faculty Guides',
      mobileLabel: 'Faculty',
      value: facultyCount,
      target: 'Registered mentors',
      icon: Users,
      color: 'amber',
      tone: 'bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400',
    },
  ];

  return (
    <div className='space-y-4 md:space-y-6 pb-8 md:pb-12'>
      <PageHeader
        title='Performance Metrics'
        subtitle='Quantitative key performance indicators (KPIs), milestone adherence, and evaluation scores.'
        icon={TrendingUp}
        badge='Academic Quality'
        actions={
          <div className='hidden md:flex items-center gap-2'>
            <Select
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value)}
              options={RANGE_OPTIONS}
              placeholder=''
              className='w-40'
            />
            <Button
              variant='outline'
              size='sm'
              icon={RefreshCw}
              onClick={fetchPerformance}
            >
              Refresh
            </Button>
          </div>
        }
      />

      {/* Mobile Compact Toolbar */}
      <div className='flex items-center gap-2 md:hidden'>
        <div className='flex-1 min-w-0'>
          <Select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            options={RANGE_OPTIONS}
            placeholder=''
            className='w-full'
          />
        </div>
        <button
          type='button'
          onClick={fetchPerformance}
          aria-label='Refresh performance metrics'
          className='no-touch-target flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 active:scale-95 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
        >
          <RefreshCw className='h-4 w-4' />
        </button>
      </div>

      {loading ? (
        <LoadingSpinner message='Calculating performance indicators...' />
      ) : error ? (
        <ErrorState
          title='Failed to Load Performance Metrics'
          message={error}
          onRetry={fetchPerformance}
        />
      ) : (
        <>
          {/* Mobile Compact 2x2 KPI Grid */}
          <div className='grid grid-cols-2 gap-2.5 md:hidden'>
            {kpis.map((kpi) => {
              const Icon = kpi.icon;
              return (
                <div
                  key={kpi.title}
                  className='rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900'
                >
                  <div className='flex items-center justify-between gap-2'>
                    <span className='text-[11px] font-semibold text-slate-500 dark:text-slate-400'>
                      {kpi.mobileLabel}
                    </span>
                    <div
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${kpi.tone}`}
                    >
                      <Icon className='h-3.5 w-3.5' />
                    </div>
                  </div>
                  <div className='mt-2 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white'>
                    {kpi.value}
                  </div>
                  <div className='mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400'>
                    {kpi.target}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Top KPI Cards */}
          <div className='hidden md:grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
            {kpis.map((kpi) => (
              <StatisticsCard
                key={kpi.title}
                title={kpi.title}
                value={kpi.value}
                icon={kpi.icon}
                color={kpi.color}
                description={kpi.target}
              />
            ))}
          </div>

          {/* Mobile Completion Trend Chart */}
          {trendSeries.length > 0 && (
            <div className='rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 md:hidden'>
              <div className='flex items-center justify-between gap-2'>
                <div>
                  <h3 className='text-[15px] font-bold text-slate-900 dark:text-white'>
                    Completion Rate Trend
                  </h3>
                  <p className='text-[11px] text-slate-500 dark:text-slate-400'>
                    Cumulative project completion percentage by month.
                  </p>
                </div>
                <span className='shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400'>
                  {RANGE_OPTIONS.find((o) => o.value === timeRange)?.label}
                </span>
              </div>
              <div className='mt-3 h-44 w-full'>
                <ResponsiveContainer width='100%' height='100%'>
                  <AreaChart
                    data={trendSeries}
                    margin={{ top: 8, right: 8, left: -24, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id='perfFill' x1='0' y1='0' x2='0' y2='1'>
                        <stop offset='5%' stopColor='#10b981' stopOpacity={0.25} />
                        <stop offset='95%' stopColor='#10b981' stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray='3 3'
                      vertical={false}
                      stroke='#e2e8f0'
                    />
                    <XAxis dataKey='month' tick={{ fontSize: 11 }} />
                    <YAxis
                      domain={[0, 100]}
                      tickFormatter={(v) => `${v}%`}
                      tick={{ fontSize: 10 }}
                    />
                    <Tooltip
                      formatter={(val) => [`${val}%`, 'Completion']}
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#334155',
                        borderRadius: '10px',
                        color: '#ffffff',
                        fontSize: '12px',
                      }}
                    />
                    <Area
                      type='monotone'
                      dataKey='completion'
                      stroke='#10b981'
                      strokeWidth={2}
                      fill='url(#perfFill)'
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Project Progress Trackers */}
          <div className='rounded-2xl border border-slate-200 bg-white p-4 md:p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900'>
            <div className='mb-3 md:mb-4 flex items-center justify-between'>
              <div>
                <h3 className='text-[15px] md:text-base font-bold text-slate-900 dark:text-white'>
                  Active Project Progress Trackers
                </h3>
                <p className='text-[11px] md:text-xs text-slate-500 dark:text-slate-400'>
                  Real-time health check of ongoing student projects and
                  completion timelines.
                </p>
              </div>
              <span className='md:hidden shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300'>
                {progressData.length}
              </span>
            </div>

            {/* Desktop Table View */}
            <div className='hidden md:block overflow-x-auto'>
              <table className='w-full text-left text-sm text-slate-600 dark:text-slate-400'>
                <thead className='border-b border-slate-200 bg-slate-50 dark:bg-slate-800 text-xs uppercase text-slate-500 dark:text-slate-400 dark:border-slate-800'>
                  <tr>
                    <th className='px-6 py-3.5 font-semibold'>Project Title</th>
                    <th className='px-6 py-3.5 font-semibold'>Team Size</th>
                    <th className='px-6 py-3.5 font-semibold'>Completion %</th>
                    <th className='px-6 py-3.5 font-semibold'>
                      Timeline Status
                    </th>
                  </tr>
                </thead>
                <tbody className='divide-y divide-slate-100 dark:divide-slate-800'>
                  {progressData.length === 0 ? (
                    <tr>
                      <td
                        colSpan='4'
                        className='px-6 py-8 text-center text-slate-500 dark:text-slate-400'
                      >
                        No active project data available.
                      </td>
                    </tr>
                  ) : (
                    progressData.map((project, idx) => (
                      <tr
                        key={project.id || idx}
                        className='hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      >
                        <td className='px-6 py-4 font-bold text-slate-900 dark:text-white'>
                          {project.title}
                        </td>
                        <td className='px-6 py-4 font-semibold text-slate-700 dark:text-slate-300'>
                          {project.teamSize} Member(s)
                        </td>
                        <td className='px-6 py-4 font-semibold text-indigo-600 dark:text-indigo-400'>
                          <div className='flex items-center gap-2'>
                            <div className='w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2 max-w-[100px]'>
                              <div
                                className='bg-indigo-600 h-2 rounded-full'
                                style={{
                                  width: `${Math.min(100, Math.max(0, project.progress || 0))}%`,
                                }}
                              />
                            </div>
                            <span>{project.progress || 0}%</span>
                          </div>
                        </td>
                        <td className='px-6 py-4'>
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${getTimelineBadge(project.timeline)}`}
                          >
                            {project.timeline}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards View */}
            <div className='block md:hidden space-y-2.5'>
              {progressData.length === 0 ? (
                <div className='py-8 text-center text-xs text-slate-500 dark:text-slate-400'>
                  No active project data available.
                </div>
              ) : (
                progressData.map((project, idx) => (
                  <button
                    key={project.id || idx}
                    type='button'
                    onClick={() =>
                      project.id && navigate(`/projects/${project.id}`)
                    }
                    className='no-touch-target w-full flex flex-col gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 text-left active:scale-[0.99] dark:border-slate-800 dark:bg-slate-800/40'
                  >
                    <div className='flex items-start justify-between gap-2'>
                      <div className='min-w-0 font-bold text-[13.5px] text-slate-900 dark:text-white leading-snug'>
                        {project.title}
                      </div>
                      <span
                        className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${getTimelineBadge(project.timeline)}`}
                      >
                        {project.timeline}
                      </span>
                    </div>

                    <div className='flex items-center justify-between text-[11px]'>
                      <span className='font-semibold text-slate-600 dark:text-slate-300'>
                        {project.teamSize} Member(s)
                      </span>
                      <span className='font-extrabold text-indigo-600 dark:text-indigo-400'>
                        {project.progress || 0}%
                      </span>
                    </div>

                    <div className='h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700'>
                      <div
                        className='h-full rounded-full bg-indigo-600'
                        style={{
                          width: `${Math.min(100, Math.max(0, project.progress || 0))}%`,
                        }}
                      />
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default PerformanceMetrics;
