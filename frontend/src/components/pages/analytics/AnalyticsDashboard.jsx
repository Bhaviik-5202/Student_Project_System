import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart2,
  GraduationCap,
  TrendingUp,
  Users,
  FolderKanban,
  RefreshCw,
  Download,
  ChevronRight,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import PageHeader from '../../common/PageHeader';
import StatisticsCard from '../../ui/StatisticsCard';
import Select from '../../ui/Select';
import Button from '../../ui/Button';
import LoadingSpinner from '../../ui/LoadingSpinner';
import ErrorState from '../../ui/ErrorState';
import EmptyState from '../../ui/EmptyState';
import analyticsService from '../../../services/analyticsService';
import useNotification from '../../../hooks/useNotification';
import { downloadExcel } from '../../../utils/exportUtils';

const COLORS = [
  '#6366f1',
  '#10b981',
  '#f59e0b',
  '#ef4444',
  '#8b5cf6',
  '#06b6d4',
];

const RANGE_OPTIONS = [
  { value: '6m', label: 'Last 6 Months' },
  { value: '3m', label: 'Last 3 Months' },
  { value: '1m', label: 'Latest Month' },
];

export const AnalyticsDashboard = () => {
  const navigate = useNavigate();
  const [dashboard, setDashboard] = useState({});
  const [projectSummary, setProjectSummary] = useState(null);
  const [timeRange, setTimeRange] = useState('6m');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const { showSuccess, showError } = useNotification();

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [dashRes, projRes] = await Promise.all([
        analyticsService.getDashboardStats(),
        analyticsService.getProjectAnalytics(),
      ]);

      if (!dashRes?.success && !projRes?.success) {
        setError(
          dashRes?.message ||
            projRes?.message ||
            'Failed to fetch real-time analytics. Please check server connections.'
        );
        return;
      }

      if (dashRes?.success || dashRes?.data) {
        setDashboard(dashRes.data || {});
      }
      if (projRes?.success || projRes?.data) {
        setProjectSummary(projRes.data || null);
      }
    } catch (err) {
      console.error('Failed to load analytics dashboard data:', err);
      setError(
        'Failed to fetch real-time analytics. Please check server connections.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchAnalytics();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchAnalytics]);

  const totalStudents =
    dashboard.totalStudents ?? dashboard.stats?.totalStudents ?? 0;
  const activeProjects =
    projectSummary?.inProgress ??
    dashboard.activeProjects ??
    dashboard.stats?.activeProjects ??
    0;
  const totalProjects = projectSummary?.total ?? dashboard.totalProjects ?? 0;
  const completedProjects = projectSummary?.completed ?? 0;
  const completionRate =
    projectSummary?.completionRate !== undefined
      ? Math.round(projectSummary.completionRate)
      : (dashboard.completionRate ?? dashboard.stats?.completionRate ?? 0);
  const activeFaculty =
    dashboard.activeFaculty ?? dashboard.stats?.activeFaculty ?? 0;

  // Chart Data Processing from live backend fields
  const statusPieData = useMemo(() => {
    if (Array.isArray(dashboard.activityData) && dashboard.activityData.length > 0) {
      return dashboard.activityData.map((item) => ({
        name: item.label || item.status || 'Other',
        value: Number(item.count ?? 0),
        percentage: Number(item.percentage ?? item.value ?? 0),
      }));
    }
    const items = [
      { name: 'Completed', value: Number(completedProjects || 0) },
      { name: 'Active', value: Number(activeProjects || 0) },
      { name: 'Pending', value: Number(dashboard.pendingApprovals || 0) },
    ];
    return items.filter((i) => i.value > 0);
  }, [dashboard, completedProjects, activeProjects]);

  const totalPieCount = useMemo(
    () => statusPieData.reduce((sum, item) => sum + item.value, 0),
    [statusPieData]
  );

  const timelineBarData = useMemo(() => {
    const rows = Array.isArray(dashboard.performanceData)
      ? dashboard.performanceData.map((item) => ({
          dept: item.month,
          total: Number(item.submissions ?? item.projects ?? 0),
          completed: Number(item.completions ?? 0),
        }))
      : [];

    if (timeRange === '1m') return rows.slice(-1);
    if (timeRange === '3m') return rows.slice(-3);
    return rows;
  }, [dashboard, timeRange]);

  const projectProgressList = useMemo(
    () => (Array.isArray(dashboard.projectProgress) ? dashboard.projectProgress : []),
    [dashboard]
  );

  const handleExport = () => {
    if (loading || error) return;
    try {
      downloadExcel(
        [
          {
            name: 'Summary',
            rows: [
              { Metric: 'Total Students', Value: totalStudents },
              { Metric: 'Total Projects', Value: totalProjects },
              { Metric: 'Active Projects', Value: activeProjects },
              { Metric: 'Completed Projects', Value: completedProjects },
              { Metric: 'Completion Rate (%)', Value: completionRate },
              { Metric: 'Active Faculty Guides', Value: activeFaculty },
              { Metric: 'Time Range', Value: timeRange.toUpperCase() },
            ],
          },
          {
            name: 'Status Distribution',
            rows: statusPieData.map((item) => ({
              Status: item.name,
              Count: item.value,
              Share:
                totalPieCount > 0
                  ? `${Math.round((item.value / totalPieCount) * 100)}%`
                  : '0%',
            })),
          },
          {
            name: 'Timeline',
            rows: timelineBarData.map((item) => ({
              Month: item.dept,
              Submissions: item.total,
              Completions: item.completed,
            })),
          },
        ],
        `analytics_dashboard_${timeRange}`
      );
      showSuccess('Analytics dashboard exported as Excel workbook.');
    } catch {
      showError('Failed to export analytics data.');
    }
  };

  return (
    <div className='space-y-4 md:space-y-6 pb-8 md:pb-12'>
      <PageHeader
        title='Analytics Dashboard'
        subtitle='Real-time academic performance intelligence, project completion velocity, and department trends.'
        icon={BarChart2}
        badge='Live Analytics'
        actions={
          <div className='hidden md:flex flex-wrap items-center gap-2'>
            <Select
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value)}
              options={RANGE_OPTIONS}
              placeholder=''
              className='w-44'
            />
            <Button
              variant='outline'
              size='sm'
              icon={RefreshCw}
              onClick={fetchAnalytics}
            >
              Refresh
            </Button>
            <Button
              variant='primary'
              size='sm'
              icon={Download}
              onClick={handleExport}
              disabled={loading || Boolean(error)}
            >
              Export Report
            </Button>
          </div>
        }
      />

      {/* Mobile Compact Action Bar */}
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
          onClick={fetchAnalytics}
          aria-label='Refresh analytics'
          className='no-touch-target flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 active:scale-95 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
        >
          <RefreshCw className='h-4 w-4' />
        </button>
        <button
          type='button'
          onClick={handleExport}
          disabled={loading || Boolean(error)}
          className='no-touch-target flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 text-xs font-bold text-white shadow-sm active:scale-95 disabled:opacity-50'
        >
          <Download className='h-3.5 w-3.5' />
          Export
        </button>
      </div>

      {loading ? (
        <LoadingSpinner message='Aggregating performance metrics...' />
      ) : error ? (
        <ErrorState
          title='Error Loading Analytics'
          message={error}
          onRetry={fetchAnalytics}
        />
      ) : (
        <>
          {/* Mobile Compact 2x2 KPI Grid */}
          <div className='grid grid-cols-2 gap-2.5 md:hidden'>
            {[
              {
                label: 'Students',
                value: totalStudents,
                hint: 'Enrolled',
                icon: GraduationCap,
                tone: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400',
              },
              {
                label: 'Active Projects',
                value: activeProjects,
                hint: `${totalProjects} total`,
                icon: FolderKanban,
                tone: 'bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400',
              },
              {
                label: 'Completion',
                value: `${completionRate}%`,
                hint: `${completedProjects} finished`,
                icon: TrendingUp,
                tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400',
              },
              {
                label: 'Faculty Guides',
                value: activeFaculty,
                hint: 'Active mentors',
                icon: Users,
                tone: 'bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400',
              },
            ].map((kpi) => {
              const Icon = kpi.icon;
              return (
                <div
                  key={kpi.label}
                  className='rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900'
                >
                  <div className='flex items-center justify-between gap-2'>
                    <span className='text-[11px] font-semibold text-slate-500 dark:text-slate-400'>
                      {kpi.label}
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
                  <div className='mt-0.5 text-[11px] text-slate-500 dark:text-slate-400'>
                    {kpi.hint}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Key Metric Cards */}
          <div className='hidden md:grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
            <StatisticsCard
              title='Total Students'
              value={totalStudents}
              icon={GraduationCap}
              color='indigo'
              description='Enrolled in project courses'
            />
            <StatisticsCard
              title='Active Projects'
              value={activeProjects}
              icon={FolderKanban}
              color='blue'
              description='Under active supervision'
            />
            <StatisticsCard
              title='Completion Rate'
              value={`${completionRate}%`}
              icon={TrendingUp}
              color='emerald'
              description='On-time milestone delivery'
            />
            <StatisticsCard
              title='Faculty Guides'
              value={activeFaculty}
              icon={Users}
              color='amber'
              description='Active project mentors'
            />
          </div>

          {/* Charts Row */}
          <div className='grid grid-cols-1 gap-4 md:gap-6 lg:grid-cols-2'>
            {/* Status Distribution Card */}
            <div className='rounded-2xl border border-slate-200 bg-white p-4 md:p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900'>
              <h3 className='text-[15px] md:text-base font-bold text-slate-900 dark:text-white'>
                Project Status Distribution
              </h3>
              <p className='mt-0.5 text-[11px] md:text-xs text-slate-500 dark:text-slate-400'>
                Breakdown of all registered student projects by current stage.
              </p>

              {statusPieData.length === 0 || totalPieCount === 0 ? (
                <EmptyState
                  title='No Project Data'
                  description='No registered projects are available to chart yet.'
                  icon={FolderKanban}
                  className='my-4 p-6'
                />
              ) : (
                <>
                  {/* Mobile Donut + Wrapped Pill Legend */}
                  <div className='mt-3 md:hidden'>
                    <div className='h-44 w-full'>
                      <ResponsiveContainer width='100%' height='100%'>
                        <PieChart>
                          <Pie
                            data={statusPieData}
                            cx='50%'
                            cy='50%'
                            innerRadius={44}
                            outerRadius={68}
                            paddingAngle={4}
                            dataKey='value'
                          >
                            {statusPieData.map((entry, index) => (
                              <Cell
                                key={`m-cell-${entry.name}`}
                                fill={COLORS[index % COLORS.length]}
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
                    <div className='mt-2 flex flex-wrap gap-2'>
                      {statusPieData.map((entry, index) => {
                        const pct =
                          totalPieCount > 0
                            ? Math.round((entry.value / totalPieCount) * 100)
                            : 0;
                        return (
                          <div
                            key={entry.name}
                            className='flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                          >
                            <span
                              className='h-2 w-2 rounded-full shrink-0'
                              style={{
                                backgroundColor: COLORS[index % COLORS.length],
                              }}
                            />
                            <span>{entry.name}</span>
                            <span className='font-extrabold text-slate-900 dark:text-white'>
                              {entry.value}
                            </span>
                            <span className='text-slate-400'>({pct}%)</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Desktop Donut Chart */}
                  <div className='mt-4 hidden md:block h-72 w-full'>
                    <ResponsiveContainer width='100%' height='100%'>
                      <PieChart>
                        <Pie
                          data={statusPieData}
                          cx='50%'
                          cy='50%'
                          innerRadius={60}
                          outerRadius={90}
                          paddingAngle={5}
                          dataKey='value'
                        >
                          {statusPieData.map((entry, index) => (
                            <Cell
                              key={`cell-${entry.name}`}
                              fill={COLORS[index % COLORS.length]}
                            />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0f172a',
                            borderColor: '#334155',
                            borderRadius: '12px',
                            color: '#ffffff',
                          }}
                        />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </>
              )}
            </div>

            {/* Submission vs Completion Timeline Chart */}
            <div className='rounded-2xl border border-slate-200 bg-white p-4 md:p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900'>
              <div className='flex items-start justify-between gap-2'>
                <div>
                  <h3 className='text-[15px] md:text-base font-bold text-slate-900 dark:text-white'>
                    Project Success Timeline
                  </h3>
                  <p className='mt-0.5 text-[11px] md:text-xs text-slate-500 dark:text-slate-400'>
                    Historical comparison of project submissions and completions.
                  </p>
                </div>
                <span className='md:hidden shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300'>
                  {RANGE_OPTIONS.find((o) => o.value === timeRange)?.label}
                </span>
              </div>

              {timelineBarData.length === 0 ? (
                <EmptyState
                  title='No Timeline Data'
                  description='Monthly submission telemetry will appear once projects are recorded.'
                  icon={BarChart2}
                  className='my-4 p-6'
                />
              ) : (
                <>
                  {/* Mobile Legend Pills */}
                  <div className='mt-2.5 flex items-center gap-3 md:hidden'>
                    <span className='inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300'>
                      <span className='h-2 w-2 rounded-sm bg-indigo-500' />
                      Submissions
                    </span>
                    <span className='inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300'>
                      <span className='h-2 w-2 rounded-sm bg-emerald-500' />
                      Completions
                    </span>
                  </div>

                  <div className='mt-3 md:mt-4 h-52 md:h-72 w-full'>
                    <ResponsiveContainer width='100%' height='100%'>
                      <BarChart
                        data={timelineBarData}
                        margin={{ top: 8, right: 6, left: -24, bottom: 0 }}
                      >
                        <CartesianGrid
                          strokeDasharray='3 3'
                          vertical={false}
                          stroke='#e2e8f0'
                        />
                        <XAxis dataKey='dept' tick={{ fontSize: 11 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0f172a',
                            borderColor: '#334155',
                            borderRadius: '12px',
                            color: '#ffffff',
                            fontSize: '12px',
                          }}
                        />
                        <Bar
                          dataKey='total'
                          name='Submissions'
                          fill='#6366f1'
                          radius={[6, 6, 0, 0]}
                          maxBarSize={28}
                        />
                        <Bar
                          dataKey='completed'
                          name='Completions'
                          fill='#10b981'
                          radius={[6, 6, 0, 0]}
                          maxBarSize={28}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Mobile Recent Project Progress Snapshot */}
          {projectProgressList.length > 0 && (
            <div className='rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 md:hidden'>
              <div className='mb-3 flex items-center justify-between'>
                <h3 className='text-[15px] font-bold text-slate-900 dark:text-white'>
                  Recent Project Progress
                </h3>
                <button
                  type='button'
                  onClick={() => navigate('/analytics/progress')}
                  className='no-touch-target inline-flex items-center gap-0.5 text-[11px] font-bold text-indigo-600 dark:text-indigo-400'
                >
                  View All
                  <ChevronRight className='h-3.5 w-3.5' />
                </button>
              </div>
              <div className='space-y-2.5'>
                {projectProgressList.slice(0, 4).map((proj) => (
                  <button
                    key={proj.id || proj.name}
                    type='button'
                    onClick={() =>
                      proj.id && navigate(`/projects/${proj.id}`)
                    }
                    className='no-touch-target w-full rounded-xl border border-slate-200/70 bg-slate-50/70 p-3 text-left active:scale-[0.99] dark:border-slate-800 dark:bg-slate-800/40'
                  >
                    <div className='flex items-center justify-between gap-2'>
                      <span className='min-w-0 truncate text-[13px] font-bold text-slate-900 dark:text-white'>
                        {proj.name}
                      </span>
                      <span className='shrink-0 text-[11px] font-extrabold text-indigo-600 dark:text-indigo-400'>
                        {proj.progress || 0}%
                      </span>
                    </div>
                    <div className='mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700'>
                      <div
                        className='h-full rounded-full bg-indigo-600'
                        style={{
                          width: `${Math.min(100, Math.max(0, proj.progress || 0))}%`,
                        }}
                      />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default AnalyticsDashboard;
