import { useCallback, useState, useEffect, useMemo, memo } from 'react';
import { useNavigate } from 'react-router-dom';
import Mobile3DLoader from '../../common/Mobile3DLoader';
import {
  Clock,
  Plus,
  Flag,
  Compass,
  Kanban,
  BarChart,
  Edit,
  AlertCircle,
  RefreshCw,
  Calendar,
} from 'lucide-react';
import PageHeader from '../../common/PageHeader';
import timelineService from '../../../services/timelineService';
import { useAuth } from '../../../hooks/useAuth';

const formatSafeDate = (raw) => {
  if (!raw) return 'TBD';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return 'TBD';
  return d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const ProjectTimeline = memo(() => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchTimelines = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await timelineService.getAll();
      if (response?.success && Array.isArray(response.data)) {
        const mappedProjects = response.data.map((t) => {
          const milestones = Array.isArray(t.milestones) ? t.milestones : [];
          const total = milestones.length;
          const completed = milestones.filter((m) => m.completed).length;

          const dates = milestones
            .map((m) => new Date(m.dueDate).getTime())
            .filter((d) => !Number.isNaN(d));
          const start =
            dates.length > 0
              ? new Date(Math.min(...dates))
              : new Date(t.createdAt);
          const end =
            dates.length > 0
              ? new Date(Math.max(...dates))
              : new Date(t.updatedAt);

          return {
            id: t._id,
            projectId: t.project?._id,
            projectSlug: t.project?.slug,
            name: t.project?.title || 'Untitled Project',
            progress: total > 0 ? Math.round((completed / total) * 100) : 0,
            totalMilestones: total,
            completedMilestones: completed,
            sprintCount: Array.isArray(t.sprints) ? t.sprints.length : 0,
            start,
            end,
          };
        });
        setProjects(mappedProjects);
      } else {
        setError(response?.message || 'Failed to load timelines.');
        setProjects([]);
      }
    } catch (err) {
      console.error('Failed to fetch timeline projects', err);
      setError('Unable to load project timelines.');
      setProjects([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTimelines();
  }, [fetchTimelines]);

  const months = useMemo(
    () => [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ],
    []
  );

  const summary = useMemo(() => {
    const totalMilestones = projects.reduce(
      (sum, p) => sum + p.totalMilestones,
      0
    );
    const avgProgress =
      projects.length > 0
        ? Math.round(
            projects.reduce((sum, p) => sum + p.progress, 0) / projects.length
          )
        : 0;
    return { count: projects.length, totalMilestones, avgProgress };
  }, [projects]);

  return (
    <div className='space-y-4 md:space-y-6 animate-fade-in text-gray-600 dark:text-gray-400 pt-0 pb-6'>
      <PageHeader
        title='Project Timelines'
        subtitle='Overview of active academic projects and milestone schedules'
        icon={Clock}
        badge={`${projects.length} Active`}
        actions={
          isAdmin && (
            <button
              type='button'
              onClick={() => navigate('/projects/new')}
              className='no-touch-target flex w-full sm:w-auto justify-center items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 md:px-4 md:py-2.5 text-xs font-bold text-white shadow-xs hover:bg-indigo-700 transition-all'
            >
              <Plus size={15} />
              <span>New Project</span>
            </button>
          )
        }
      />

      {/* Mobile Quick Navigation Chips */}
      <div className='flex md:hidden items-center gap-2 overflow-x-auto no-scrollbar pb-0.5'>
        <button
          type='button'
          onClick={() => navigate('/milestones')}
          className='no-touch-target shrink-0 inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
        >
          <Flag size={12} /> Milestones
        </button>
        {isAdmin && (
          <>
            <button
              type='button'
              onClick={() => navigate('/gantt')}
              className='no-touch-target shrink-0 inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
            >
              <BarChart size={12} /> Gantt
            </button>
            <button
              type='button'
              onClick={() => navigate('/roadmap')}
              className='no-touch-target shrink-0 inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
            >
              <Compass size={12} /> Roadmap
            </button>
            <button
              type='button'
              onClick={() => navigate('/sprint-planner')}
              className='no-touch-target shrink-0 inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
            >
              <Kanban size={12} /> Sprints
            </button>
            <button
              type='button'
              onClick={() => navigate('/timeline-editor')}
              className='no-touch-target shrink-0 inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-[11px] font-semibold text-indigo-700 dark:border-indigo-900/50 dark:bg-indigo-950/50 dark:text-indigo-300'
            >
              <Edit size={12} /> Editor
            </button>
          </>
        )}
      </div>

      {loading ? (
        <>
          <Mobile3DLoader
            variant='timeline'
            message='Loading timelines...'
          />
          <div className='hidden md:flex flex-col items-center gap-3 rounded-2xl border border-slate-200 bg-white p-14 md:p-20 text-center dark:border-slate-800 dark:bg-slate-900'>
            <RefreshCw className='h-7 w-7 animate-spin text-indigo-600' />
            <p className='text-xs sm:text-sm text-slate-500 dark:text-slate-400'>
              Loading timelines...
            </p>
          </div>
        </>
      ) : error ? (
        <div className='flex flex-col items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50/70 p-10 text-center dark:border-rose-900/40 dark:bg-rose-950/20'>
          <AlertCircle className='h-8 w-8 text-rose-500' />
          <p className='text-sm font-semibold text-rose-700 dark:text-rose-300'>
            {error}
          </p>
          <button
            type='button'
            onClick={fetchTimelines}
            className='no-touch-target inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700'
          >
            <RefreshCw size={14} /> Retry
          </button>
        </div>
      ) : projects.length === 0 ? (
        <div className='rounded-2xl border border-dashed border-slate-300 bg-white p-10 md:p-16 text-center dark:border-slate-700 dark:bg-slate-900'>
          <Clock className='mx-auto mb-3 h-10 w-10 text-slate-300 dark:text-slate-600' />
          <h3 className='text-base font-bold text-slate-900 dark:text-white'>
            No Project Timelines Yet
          </h3>
          <p className='mx-auto mt-1 max-w-xs text-xs text-slate-500 dark:text-slate-400'>
            Add milestones to a project to track its schedule and progress here.
          </p>
          <button
            type='button'
            onClick={() => navigate('/milestones')}
            className='no-touch-target mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-700'
          >
            <Flag size={14} /> Go to Milestones
          </button>
        </div>
      ) : (
        <div className='space-y-4 md:space-y-6'>
          {/* Mobile Summary Strip + Cards */}
          <div className='md:hidden space-y-3'>
            <div className='grid grid-cols-3 gap-2'>
              <div className='rounded-2xl border border-slate-200/80 bg-white p-2.5 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900'>
                <div className='font-mono text-lg font-extrabold text-slate-900 dark:text-white'>
                  {summary.count}
                </div>
                <div className='text-[10px] font-semibold text-slate-500 dark:text-slate-400'>
                  Timelines
                </div>
              </div>
              <div className='rounded-2xl border border-slate-200/80 bg-white p-2.5 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900'>
                <div className='font-mono text-lg font-extrabold text-indigo-600 dark:text-indigo-400'>
                  {summary.totalMilestones}
                </div>
                <div className='text-[10px] font-semibold text-slate-500 dark:text-slate-400'>
                  Milestones
                </div>
              </div>
              <div className='rounded-2xl border border-slate-200/80 bg-white p-2.5 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900'>
                <div className='font-mono text-lg font-extrabold text-emerald-600 dark:text-emerald-400'>
                  {summary.avgProgress}%
                </div>
                <div className='text-[10px] font-semibold text-slate-500 dark:text-slate-400'>
                  Avg Done
                </div>
              </div>
            </div>

            {projects.map((project) => {
              const targetKey = project.projectSlug || project.projectId;
              return (
                <div
                  key={project.id}
                  className='rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-2.5'
                >
                  <div className='flex items-start justify-between gap-2'>
                    <div className='min-w-0 flex-1'>
                      <h3 className='truncate text-sm font-bold text-slate-900 dark:text-white'>
                        {project.name}
                      </h3>
                      <p className='mt-0.5 flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400'>
                        <Calendar size={11} />
                        {formatSafeDate(project.start)} —{' '}
                        {formatSafeDate(project.end)}
                      </p>
                    </div>
                    <span className='shrink-0 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'>
                      {project.progress}%
                    </span>
                  </div>

                  <div className='h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800'>
                    <div
                      className='h-full rounded-full bg-indigo-600 transition-all duration-500'
                      style={{ width: `${project.progress}%` }}
                    />
                  </div>

                  <div className='flex items-center justify-between pt-1.5 border-t border-slate-100 dark:border-slate-800'>
                    <span className='text-[11px] font-medium text-slate-500 dark:text-slate-400'>
                      {project.completedMilestones}/{project.totalMilestones}{' '}
                      milestones
                      {project.sprintCount > 0
                        ? ` • ${project.sprintCount} sprints`
                        : ''}
                    </span>
                    <div className='flex items-center gap-1.5'>
                      {targetKey && (
                        <>
                          <button
                            type='button'
                            onClick={() => navigate(`/milestones/${targetKey}`)}
                            className='no-touch-target rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                          >
                            Milestones
                          </button>
                          <button
                            type='button'
                            onClick={() => navigate(`/projects/${targetKey}`)}
                            className='no-touch-target rounded-lg bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-300'
                          >
                            Review
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Timeline Visualization Card (full 12-month scale fixed) */}
          <div className='hidden md:block project-card-simple overflow-hidden'>
            <h3 className='mb-8 text-[10px] font-bold uppercase tracking-wider text-gray-400'>
              Annual Temporal Overview
            </h3>

            <div className='relative overflow-x-auto'>
              <div className='min-w-[680px]'>
                <div className='mb-4 flex'>
                  <div className='w-1/4 pr-4' />
                  <div className='flex flex-1 justify-between px-1'>
                    {months.map((month) => (
                      <span
                        key={month}
                        className='text-[10px] font-bold text-gray-400'
                      >
                        {month}
                      </span>
                    ))}
                  </div>
                </div>

                <div className='space-y-6'>
                  {projects.map((project) => {
                    const sDate = new Date(project.start);
                    const eDate = new Date(project.end);
                    const startMonth = Number.isNaN(sDate.getTime())
                      ? 0
                      : sDate.getMonth();
                    const endMonth = Number.isNaN(eDate.getTime())
                      ? startMonth
                      : Math.max(startMonth, eDate.getMonth());
                    const leftPct = (startMonth / 12) * 100;
                    const widthPct = Math.min(
                      100 - leftPct,
                      Math.max(8, ((endMonth - startMonth + 1) / 12) * 100)
                    );

                    return (
                      <div key={project.id} className='flex items-center gap-4'>
                        <div className='w-1/4 pr-2'>
                          <div
                            className='truncate text-xs font-bold text-gray-900 dark:text-white'
                            title={project.name}
                          >
                            {project.name}
                          </div>
                          <div className='mt-1 text-[10px] text-gray-500 dark:text-gray-400'>
                            {project.progress}% Complete
                          </div>
                        </div>
                        <div className='relative h-6 flex-1 overflow-hidden rounded-lg border border-gray-100 bg-gray-50 dark:border-slate-800 dark:bg-slate-900'>
                          <div
                            className='absolute inset-y-0 border-x border-indigo-500/20 bg-indigo-500/10'
                            style={{
                              left: `${leftPct}%`,
                              width: `${widthPct}%`,
                            }}
                          >
                            <div
                              className='h-full bg-indigo-500 transition-all duration-1000'
                              style={{ width: `${project.progress}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Desktop Project Details Table */}
          <div className='hidden md:block project-card-simple overflow-hidden'>
            <div className='overflow-x-auto'>
              <table className='w-full text-left'>
                <thead>
                  <tr className='border-b border-gray-100 bg-gray-50 dark:border-slate-700 dark:bg-slate-900/40'>
                    <th className='px-6 py-4 text-[10px] font-bold text-gray-400'>
                      Project
                    </th>
                    <th className='px-6 py-4 text-[10px] font-bold text-gray-400'>
                      Schedule
                    </th>
                    <th className='px-6 py-4 text-[10px] font-bold text-gray-400'>
                      Status
                    </th>
                    <th className='px-6 py-4 text-right text-[10px] font-bold text-gray-400'>
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className='divide-y divide-gray-50 dark:divide-slate-700/50'>
                  {projects.map((project) => (
                    <tr
                      key={project.id}
                      className='transition-colors hover:bg-gray-50 dark:hover:bg-slate-800/30'
                    >
                      <td className='px-6 py-4'>
                        <span className='text-xs font-bold text-gray-900 dark:text-white'>
                          {project.name}
                        </span>
                      </td>
                      <td className='px-6 py-4'>
                        <span className='text-[10px] font-bold text-gray-500 dark:text-gray-400'>
                          {formatSafeDate(project.start)} —{' '}
                          {formatSafeDate(project.end)}
                        </span>
                      </td>
                      <td className='px-6 py-4'>
                        <div className='flex items-center gap-2'>
                          <div className='h-1 w-16 flex-1 rounded-full bg-gray-100 dark:bg-slate-900'>
                            <div
                              className='h-full rounded-full bg-emerald-500'
                              style={{ width: `${project.progress}%` }}
                            />
                          </div>
                          <span className='text-[10px] font-bold text-emerald-600'>
                            {project.progress}%
                          </span>
                        </div>
                      </td>
                      <td className='px-6 py-4 text-right'>
                        <button
                          type='button'
                          onClick={() =>
                            navigate(
                              `/projects/${project.projectSlug || project.projectId}`
                            )
                          }
                          className='text-[10px] font-bold text-indigo-600 hover:underline'
                        >
                          Review
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});

ProjectTimeline.displayName = 'ProjectTimeline';
export default ProjectTimeline;
