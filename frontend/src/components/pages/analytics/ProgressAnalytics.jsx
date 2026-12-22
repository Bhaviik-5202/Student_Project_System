import { useState, useEffect, useCallback, useMemo, memo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, RefreshCw, Users, ChevronRight } from 'lucide-react';
import PageHeader from '../../common/PageHeader';
import LoadingSpinner from '../../ui/LoadingSpinner';
import ErrorState from '../../ui/ErrorState';
import EmptyState from '../../ui/EmptyState';
import Button from '../../ui/Button';
import api from '../../../utils/api';

const STATUS_META = [
  {
    key: 'On Track',
    dot: 'bg-emerald-500',
    badge:
      'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300',
  },
  {
    key: 'Ahead',
    dot: 'bg-blue-500',
    badge: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  },
  {
    key: 'Slightly Behind',
    dot: 'bg-amber-500',
    badge:
      'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
  },
  {
    key: 'Behind Schedule',
    dot: 'bg-rose-500',
    badge: 'bg-rose-100 text-rose-800 dark:bg-rose-900/30 dark:text-rose-300',
  },
];

const getProgressBarColor = (val) => {
  if (val >= 80) return 'bg-emerald-500';
  if (val >= 60) return 'bg-blue-500';
  if (val >= 40) return 'bg-amber-500';
  return 'bg-rose-500';
};

const getBadgeClass = (timeline) =>
  STATUS_META.find((m) => m.key === timeline)?.badge ||
  'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';

const ProgressAnalytics = memo(() => {
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const fetchProgress = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/analytics/progress');
      if (response?.success && Array.isArray(response.data)) {
        setProjects(response.data);
      } else if (Array.isArray(response?.data)) {
        setProjects(response.data);
      } else {
        setProjects([]);
        if (response?.message) setError(response.message);
      }
    } catch (err) {
      console.error('Failed to fetch progress analytics', err);
      setError('Failed to fetch project progress analytics. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchProgress();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchProgress]);

  const avgProgress = useMemo(() => {
    if (projects.length === 0) return 0;
    return Math.round(
      projects.reduce((sum, p) => sum + (Number(p.progress) || 0), 0) /
        projects.length
    );
  }, [projects]);

  const statusCounts = useMemo(
    () =>
      STATUS_META.map((s) => ({
        ...s,
        count: projects.filter((p) => p.timeline === s.key).length,
      })),
    [projects]
  );

  const filteredProjects = useMemo(() => {
    if (statusFilter === 'All') return projects;
    return projects.filter((p) => p.timeline === statusFilter);
  }, [projects, statusFilter]);

  return (
    <div className='animate-fade-in space-y-4 md:space-y-6 pt-0 pb-8 md:pb-6'>
      <PageHeader
        title='Progress Analytics'
        subtitle='Monitor project completion trajectories and milestone fulfillment'
        icon={Activity}
        badge={`${projects.length} Projects Analyzed`}
        actions={
          <div className='hidden md:flex items-center'>
            <Button
              variant='outline'
              size='sm'
              icon={RefreshCw}
              onClick={fetchProgress}
            >
              Refresh
            </Button>
          </div>
        }
      />

      {loading ? (
        <LoadingSpinner message='Loading project progress...' />
      ) : error ? (
        <ErrorState
          title='Error Loading Progress Analytics'
          message={error}
          onRetry={fetchProgress}
        />
      ) : (
        <>
          {/* Mobile Compact Summary */}
          <div className='space-y-3 md:hidden'>
            <div className='rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900'>
              <div className='flex items-center justify-between gap-3'>
                <div>
                  <p className='text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400'>
                    Average Completion
                  </p>
                  <p className='mt-1 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white'>
                    {avgProgress}%
                  </p>
                </div>
                <button
                  type='button'
                  onClick={fetchProgress}
                  aria-label='Refresh progress'
                  className='no-touch-target flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 active:scale-95 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                >
                  <RefreshCw className='h-4 w-4' />
                </button>
              </div>
              <div className='mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700'>
                <div
                  className={`h-full rounded-full transition-all ${getProgressBarColor(avgProgress)}`}
                  style={{ width: `${Math.min(100, Math.max(0, avgProgress))}%` }}
                />
              </div>

              <div className='mt-3.5 grid grid-cols-2 gap-2'>
                {statusCounts.map((s) => (
                  <button
                    key={s.key}
                    type='button'
                    onClick={() =>
                      setStatusFilter((prev) => (prev === s.key ? 'All' : s.key))
                    }
                    className={`no-touch-target flex items-center justify-between rounded-xl border px-3 py-2 text-left transition-colors ${
                      statusFilter === s.key
                        ? 'border-indigo-500 bg-indigo-50/70 dark:border-indigo-400 dark:bg-indigo-950/40'
                        : 'border-slate-200/70 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-800/40'
                    }`}
                  >
                    <span className='flex min-w-0 items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300'>
                      <span className={`h-2 w-2 shrink-0 rounded-full ${s.dot}`} />
                      <span className='truncate'>{s.key}</span>
                    </span>
                    <span className='ml-1.5 text-sm font-extrabold text-slate-900 dark:text-white'>
                      {s.count}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Mobile Filter Chips */}
            <div className='flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar'>
              {['All', ...STATUS_META.map((m) => m.key)].map((label) => (
                <button
                  key={label}
                  type='button'
                  onClick={() => setStatusFilter(label)}
                  className={`no-touch-target shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold transition-colors ${
                    statusFilter === label
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Mobile Project Progress Cards */}
            <div className='space-y-2.5'>
              {filteredProjects.length === 0 ? (
                <EmptyState
                  title='No Matching Projects'
                  description={
                    statusFilter === 'All'
                      ? 'No project progress data found yet.'
                      : `No projects currently marked "${statusFilter}".`
                  }
                  icon={Activity}
                  className='p-6'
                />
              ) : (
                filteredProjects.map((project) => {
                  const id = project.id || project._id;
                  const pct = Math.min(100, Math.max(0, Number(project.progress) || 0));
                  return (
                    <button
                      key={id}
                      type='button'
                      onClick={() => id && navigate(`/projects/${id}`)}
                      className='no-touch-target w-full rounded-2xl border border-slate-200/80 bg-white p-3.5 text-left shadow-xs active:scale-[0.99] dark:border-slate-800 dark:bg-slate-900'
                    >
                      <div className='flex items-start justify-between gap-2'>
                        <div className='min-w-0'>
                          <p className='truncate text-[14px] font-bold text-slate-900 dark:text-white'>
                            {project.name || project.title}
                          </p>
                          <p className='mt-0.5 flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400'>
                            <Users className='h-3 w-3 shrink-0' />
                            {project.teamSize || 0} member(s)
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${getBadgeClass(project.timeline)}`}
                        >
                          {project.timeline || 'Unknown'}
                        </span>
                      </div>

                      <div className='mt-3'>
                        <div className='mb-1 flex items-center justify-between text-[11px]'>
                          <span className='font-medium text-slate-500 dark:text-slate-400'>
                            Progress
                          </span>
                          <span className='font-extrabold text-slate-900 dark:text-white'>
                            {pct}%
                          </span>
                        </div>
                        <div className='h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700'>
                          <div
                            className={`h-full rounded-full ${getProgressBarColor(pct)}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>

                      <div className='mt-2.5 flex items-center justify-end text-[11px] font-bold text-indigo-600 dark:text-indigo-400'>
                        View Details
                        <ChevronRight className='h-3.5 w-3.5' />
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Desktop Layout */}
          <div className='mb-8 hidden md:grid grid-cols-1 gap-6 lg:grid-cols-3'>
            {/* Summary Stats */}
            <div className='lg:col-span-1'>
              <div className='rounded-lg border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800'>
                <h3 className='mb-4 text-lg font-semibold text-slate-900 dark:text-white'>
                  Progress Summary
                </h3>
                <div className='space-y-6'>
                  <div>
                    <div className='mb-2 text-sm text-slate-600 dark:text-slate-400'>
                      Average Progress
                    </div>
                    <div className='text-3xl font-bold text-slate-900 dark:text-white'>
                      {avgProgress}%
                    </div>
                  </div>

                  <div>
                    <div className='mb-2 text-sm text-slate-600 dark:text-slate-400'>
                      Projects by Status
                    </div>
                    <div className='space-y-2'>
                      {statusCounts.map((status) => (
                        <div
                          key={status.key}
                          className='flex items-center justify-between'
                        >
                          <div className='flex items-center'>
                            <div
                              className={`mr-2 h-3 w-3 rounded-full ${status.dot}`}
                            />
                            <span className='text-sm text-slate-700 dark:text-slate-300'>
                              {status.key}
                            </span>
                          </div>
                          <span className='font-medium text-slate-900 dark:text-white'>
                            {status.count}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Progress Details */}
            <div className='lg:col-span-2'>
              <div className='rounded-lg border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800'>
                <h3 className='mb-4 text-lg font-semibold text-slate-900 dark:text-white'>
                  Project Progress Details
                </h3>
                <div className='space-y-4'>
                  {projects.length === 0 ? (
                    <div className='py-4 text-center text-slate-500 dark:text-slate-400'>
                      No project progress data found.
                    </div>
                  ) : (
                    projects.map((project) => {
                      const id = project.id || project._id;
                      const pct = Math.min(100, Math.max(0, Number(project.progress) || 0));
                      return (
                        <div
                          key={id}
                          className='rounded-lg border border-slate-200 p-4 dark:border-slate-700'
                        >
                          <div className='mb-3 flex items-start justify-between'>
                            <div>
                              <div className='font-medium text-slate-900 dark:text-white'>
                                {project.name || project.title}
                              </div>
                              <div className='text-sm text-slate-600 dark:text-slate-400'>
                                Team Size: {project.teamSize || 0} members
                              </div>
                            </div>
                            <span
                              className={`rounded-full px-3 py-1 text-sm font-medium ${getBadgeClass(project.timeline)}`}
                            >
                              {project.timeline || 'Unknown'}
                            </span>
                          </div>

                          <div className='mb-2'>
                            <div className='mb-1 flex justify-between text-sm text-slate-600 dark:text-slate-400'>
                              <span>Progress</span>
                              <span>{pct}%</span>
                            </div>
                            <div className='h-3 w-full rounded-full bg-slate-200 dark:bg-slate-700'>
                              <div
                                className={`h-3 rounded-full ${getProgressBarColor(pct)}`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>

                          <div className='flex gap-2'>
                            <button
                              type='button'
                              onClick={() => id && navigate(`/projects/${id}`)}
                              className='text-sm text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300'
                            >
                              View Details
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
});

ProgressAnalytics.displayName = 'ProgressAnalytics';

export default ProgressAnalytics;
