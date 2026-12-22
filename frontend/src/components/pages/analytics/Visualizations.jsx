import { useState, useEffect, useCallback, memo } from 'react';
import { BarChart2, RefreshCw } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import PageHeader from '../../common/PageHeader';
import LoadingSpinner from '../../ui/LoadingSpinner';
import ErrorState from '../../ui/ErrorState';
import EmptyState from '../../ui/EmptyState';
import api from '../../../utils/api';

const CHART_COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#6366f1', '#ec4899'];
const CHART_TYPES = ['bar', 'line', 'pie', 'radar'];

const tooltipStyle = {
  backgroundColor: '#0f172a',
  borderColor: '#334155',
  borderRadius: '12px',
  color: '#ffffff',
  fontSize: '12px',
};

const Visualizations = memo(() => {
  const [chartType, setChartType] = useState('bar');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activityData, setActivityData] = useState([]);
  const [performanceMonths, setPerformanceMonths] = useState([]);
  const [projectProgress, setProjectProgress] = useState([]);

  const fetchVisuals = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/analytics/dashboard');
      if (response?.success === false) {
        setError(response?.message || 'Failed to load visualization data.');
        return;
      }
      const data = response?.data || {};

      setActivityData(
        Array.isArray(data.activityData)
          ? data.activityData.map((a) => ({
              label: a.label || a.status || 'Other',
              count: Number(a.count ?? 0),
              percentage: Number(a.percentage ?? a.value ?? 0),
            }))
          : []
      );

      setPerformanceMonths(
        Array.isArray(data.performanceData)
          ? data.performanceData.map((m) => ({
              month: m.month,
              projects: Number(m.projects ?? 0),
              submissions: Number(m.submissions ?? 0),
              completions: Number(m.completions ?? 0),
            }))
          : []
      );

      setProjectProgress(
        Array.isArray(data.projectProgress) ? data.projectProgress : []
      );
    } catch (err) {
      console.error('Failed to fetch visualization data', err);
      setError('Failed to fetch visualization data. Please check server connection.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchVisuals();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchVisuals]);

  const renderActivityChart = (heightClass) => {
    if (activityData.length === 0) {
      return (
        <EmptyState
          title='No Activity Data'
          description='No project status counts available to visualize.'
          icon={BarChart2}
          className='p-6'
        />
      );
    }

    if (chartType === 'pie') {
      return (
        <div className={`w-full ${heightClass}`}>
          <ResponsiveContainer width='100%' height='100%'>
            <PieChart>
              <Pie
                data={activityData}
                dataKey='count'
                nameKey='label'
                cx='50%'
                cy='50%'
                innerRadius={45}
                outerRadius={75}
                paddingAngle={4}
              >
                {activityData.map((entry, idx) => (
                  <Cell
                    key={entry.label}
                    fill={CHART_COLORS[idx % CHART_COLORS.length]}
                  />
                ))}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      );
    }

    if (chartType === 'line') {
      return (
        <div className={`w-full ${heightClass}`}>
          <ResponsiveContainer width='100%' height='100%'>
            <LineChart
              data={activityData}
              margin={{ top: 10, right: 12, left: -20, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray='3 3'
                vertical={false}
                stroke='#e2e8f0'
              />
              <XAxis dataKey='label' tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={tooltipStyle} />
              <Line
                type='monotone'
                dataKey='count'
                name='Projects'
                stroke='#6366f1'
                strokeWidth={2.5}
                dot={{ r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      );
    }

    if (chartType === 'radar') {
      return (
        <div className={`w-full ${heightClass}`}>
          <ResponsiveContainer width='100%' height='100%'>
            <RadarChart data={activityData} outerRadius='72%'>
              <PolarGrid stroke='#cbd5e1' />
              <PolarAngleAxis dataKey='label' tick={{ fontSize: 11 }} />
              <PolarRadiusAxis allowDecimals={false} tick={{ fontSize: 10 }} />
              <Radar
                name='Projects'
                dataKey='count'
                stroke='#6366f1'
                fill='#6366f1'
                fillOpacity={0.35}
              />
              <Tooltip contentStyle={tooltipStyle} />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      );
    }

    return (
      <div className={`w-full ${heightClass}`}>
        <ResponsiveContainer width='100%' height='100%'>
          <BarChart
            data={activityData}
            margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
          >
            <CartesianGrid
              strokeDasharray='3 3'
              vertical={false}
              stroke='#e2e8f0'
            />
            <XAxis dataKey='label' tick={{ fontSize: 11 }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
            <Tooltip contentStyle={tooltipStyle} />
            <Bar dataKey='count' name='Projects' radius={[6, 6, 0, 0]} maxBarSize={44}>
              {activityData.map((entry, idx) => (
                <Cell
                  key={entry.label}
                  fill={CHART_COLORS[idx % CHART_COLORS.length]}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    );
  };

  const renderTrendsChart = (heightClass) => {
    if (performanceMonths.length === 0) {
      return (
        <EmptyState
          title='No Trend Data'
          description='Monthly performance series is not available yet.'
          icon={BarChart2}
          className='p-6'
        />
      );
    }

    if (chartType === 'line') {
      return (
        <div className={`w-full ${heightClass}`}>
          <ResponsiveContainer width='100%' height='100%'>
            <LineChart
              data={performanceMonths}
              margin={{ top: 10, right: 12, left: -20, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray='3 3'
                vertical={false}
                stroke='#e2e8f0'
              />
              <XAxis dataKey='month' tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <Line
                type='monotone'
                dataKey='projects'
                name='Projects'
                stroke='#3b82f6'
                strokeWidth={2}
              />
              <Line
                type='monotone'
                dataKey='submissions'
                name='Submissions'
                stroke='#6366f1'
                strokeWidth={2}
              />
              <Line
                type='monotone'
                dataKey='completions'
                name='Completions'
                stroke='#10b981'
                strokeWidth={2}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      );
    }

    if (chartType === 'pie') {
      const totals = [
        {
          name: 'Projects',
          value: performanceMonths.reduce((s, m) => s + m.projects, 0),
          color: '#3b82f6',
        },
        {
          name: 'Submissions',
          value: performanceMonths.reduce((s, m) => s + m.submissions, 0),
          color: '#6366f1',
        },
        {
          name: 'Completions',
          value: performanceMonths.reduce((s, m) => s + m.completions, 0),
          color: '#10b981',
        },
      ];
      return (
        <div className={`w-full ${heightClass}`}>
          <ResponsiveContainer width='100%' height='100%'>
            <PieChart>
              <Pie
                data={totals}
                dataKey='value'
                nameKey='name'
                cx='50%'
                cy='50%'
                innerRadius={45}
                outerRadius={80}
                paddingAngle={4}
              >
                {totals.map((t) => (
                  <Cell key={t.name} fill={t.color} />
                ))}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      );
    }

    if (chartType === 'radar') {
      return (
        <div className={`w-full ${heightClass}`}>
          <ResponsiveContainer width='100%' height='100%'>
            <RadarChart data={performanceMonths} outerRadius='72%'>
              <PolarGrid stroke='#cbd5e1' />
              <PolarAngleAxis dataKey='month' tick={{ fontSize: 11 }} />
              <PolarRadiusAxis allowDecimals={false} tick={{ fontSize: 10 }} />
              <Radar
                name='Submissions'
                dataKey='submissions'
                stroke='#6366f1'
                fill='#6366f1'
                fillOpacity={0.25}
              />
              <Radar
                name='Completions'
                dataKey='completions'
                stroke='#10b981'
                fill='#10b981'
                fillOpacity={0.35}
              />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      );
    }

    return (
      <div className={`w-full ${heightClass}`}>
        <ResponsiveContainer width='100%' height='100%'>
          <BarChart
            data={performanceMonths}
            margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
          >
            <CartesianGrid
              strokeDasharray='3 3'
              vertical={false}
              stroke='#e2e8f0'
            />
            <XAxis dataKey='month' tick={{ fontSize: 11 }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
            <Tooltip contentStyle={tooltipStyle} />
            <Legend wrapperStyle={{ fontSize: '11px' }} />
            <Bar
              dataKey='projects'
              name='Projects'
              fill='#3b82f6'
              radius={[5, 5, 0, 0]}
              maxBarSize={22}
            />
            <Bar
              dataKey='submissions'
              name='Submissions'
              fill='#6366f1'
              radius={[5, 5, 0, 0]}
              maxBarSize={22}
            />
            <Bar
              dataKey='completions'
              name='Completions'
              fill='#10b981'
              radius={[5, 5, 0, 0]}
              maxBarSize={22}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    );
  };

  return (
    <div className='space-y-4 md:space-y-6 animate-fade-in pt-0 pb-8 md:pb-6'>
      <PageHeader
        title='Data Visualizations'
        subtitle='Interactive graphical breakdowns and telemetry visualizations'
        icon={BarChart2}
        actions={
          <div className='hidden md:flex items-center gap-2'>
            <div className='flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800'>
              {CHART_TYPES.map((type) => (
                <button
                  key={type}
                  type='button'
                  onClick={() => setChartType(type)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold capitalize transition-all ${
                    chartType === type
                      ? 'bg-white text-indigo-600 shadow dark:bg-slate-700 dark:text-indigo-400'
                      : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
            <button
              type='button'
              onClick={fetchVisuals}
              aria-label='Refresh visualizations'
              className='flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
            >
              <RefreshCw size={15} />
            </button>
          </div>
        }
      />

      {/* Mobile Chart Type Selector */}
      <div className='flex items-center gap-2 md:hidden'>
        <div className='flex flex-1 items-center gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1 no-scrollbar dark:bg-slate-800'>
          {CHART_TYPES.map((type) => (
            <button
              key={type}
              type='button'
              onClick={() => setChartType(type)}
              className={`no-touch-target flex-1 shrink-0 rounded-lg px-3 py-2 text-[11px] font-bold capitalize transition-all ${
                chartType === type
                  ? 'bg-white text-indigo-600 shadow-xs dark:bg-slate-700 dark:text-indigo-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {type}
            </button>
          ))}
        </div>
        <button
          type='button'
          onClick={fetchVisuals}
          aria-label='Refresh visualizations'
          className='no-touch-target flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 active:scale-95 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
        >
          <RefreshCw className='h-4 w-4' />
        </button>
      </div>

      {loading ? (
        <LoadingSpinner message='Loading visualizations...' />
      ) : error ? (
        <ErrorState
          title='Error Loading Visualizations'
          message={error}
          onRetry={fetchVisuals}
        />
      ) : (
        <>
          <div className='grid grid-cols-1 gap-4 md:gap-6 lg:grid-cols-2'>
            {/* Activity Distribution */}
            <div className='rounded-2xl md:rounded-lg border border-slate-200 bg-white p-4 md:p-6 shadow-xs md:shadow-none dark:border-slate-800 md:dark:border-slate-700 dark:bg-slate-900 md:dark:bg-slate-800'>
              <h3 className='mb-1 text-[15px] md:text-lg font-bold md:font-semibold text-slate-900 dark:text-white'>
                Activity Distribution
              </h3>
              <p className='mb-3 text-[11px] md:text-xs text-slate-500 dark:text-slate-400'>
                Live project counts by workflow stage ({chartType} view).
              </p>
              {renderActivityChart('h-52 md:h-64')}
              {activityData.length > 0 && (
                <div className='mt-3 flex flex-wrap gap-2'>
                  {activityData.map((item, idx) => (
                    <span
                      key={item.label}
                      className='inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                    >
                      <span
                        className='h-2 w-2 rounded-full'
                        style={{
                          backgroundColor: CHART_COLORS[idx % CHART_COLORS.length],
                        }}
                      />
                      {item.label}: {item.count} ({item.percentage}%)
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Recent Project Progress Breakdown */}
            <div className='rounded-2xl md:rounded-lg border border-slate-200 bg-white p-4 md:p-6 shadow-xs md:shadow-none dark:border-slate-800 md:dark:border-slate-700 dark:bg-slate-900 md:dark:bg-slate-800'>
              <h3 className='mb-1 text-[15px] md:text-lg font-bold md:font-semibold text-slate-900 dark:text-white'>
                Recent Project Completion
              </h3>
              <p className='mb-3 text-[11px] md:text-xs text-slate-500 dark:text-slate-400'>
                Live completion percentages from recently updated projects.
              </p>
              {projectProgress.length === 0 ? (
                <EmptyState
                  title='No Projects Found'
                  description='Recent project progress will appear here once projects are created.'
                  icon={BarChart2}
                  className='p-6'
                />
              ) : (
                <div className='space-y-3.5 md:space-y-4'>
                  {projectProgress.map((proj, idx) => {
                    const pct = Math.min(100, Math.max(0, Number(proj.progress) || 0));
                    return (
                      <div key={proj.id || proj.name || idx}>
                        <div className='mb-1 flex items-center justify-between gap-2 text-[12px] md:text-sm text-slate-600 dark:text-slate-400'>
                          <span className='min-w-0 truncate font-medium text-slate-900 dark:text-white'>
                            {proj.name}
                          </span>
                          <span className='shrink-0 font-bold text-slate-800 dark:text-slate-200'>
                            {pct}%
                          </span>
                        </div>
                        <div className='h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700'>
                          <div
                            className={`h-full rounded-full ${
                              pct >= 80
                                ? 'bg-emerald-500'
                                : pct >= 50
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
          </div>

          {/* Performance Trends Over Time */}
          <div className='rounded-2xl md:rounded-lg border border-slate-200 bg-white p-4 md:p-6 shadow-xs md:shadow-none dark:border-slate-800 md:dark:border-slate-700 dark:bg-slate-900 md:dark:bg-slate-800'>
            <h3 className='mb-1 text-[15px] md:text-lg font-bold md:font-semibold text-slate-900 dark:text-white'>
              Project Trends Over Time
            </h3>
            <p className='mb-3 md:mb-4 text-[11px] md:text-xs text-slate-500 dark:text-slate-400'>
              Monthly project, submission, and completion totals ({chartType} view).
            </p>
            {renderTrendsChart('h-56 md:h-72')}
          </div>
        </>
      )}
    </div>
  );
});

Visualizations.displayName = 'Visualizations';

export default Visualizations;
