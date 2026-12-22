import { useState, useCallback, useMemo, useEffect, memo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import Mobile3DLoader from '../../common/Mobile3DLoader';
import {
  Compass,
  ArrowLeft,
  Flag,
  CheckCircle2,
  Circle,
  Clock,
  AlertCircle,
  RefreshCw,
  ChevronDown,
  Edit,
  Kanban,
  Calendar,
} from 'lucide-react';
import PageHeader from '../../common/PageHeader';
import timelineService from '../../../services/timelineService';
import projectService from '../../../services/projectService';
import { useAuth } from '../../../hooks/useAuth';

const formatSafeDate = (raw) => {
  if (!raw) return 'Date TBD';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return 'Date TBD';
  return d.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

const getQuarterLabel = (raw) => {
  if (!raw) return 'TBD';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return 'TBD';
  return `Q${Math.floor(d.getMonth() / 3) + 1} ${d.getFullYear()}`;
};

const STATUS_STYLES = {
  completed: {
    indicator: 'bg-emerald-500',
    card: 'border-emerald-200 bg-emerald-50/50 dark:border-emerald-900/40 dark:bg-emerald-900/20',
    mobileCard:
      'border-emerald-200/80 bg-white dark:border-emerald-900/50 dark:bg-slate-900',
    badge:
      'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
    text: 'text-emerald-700 dark:text-emerald-300',
    bullet: 'text-emerald-500',
    label: 'Completed',
  },
  'in-progress': {
    indicator: 'bg-indigo-500',
    card: 'border-indigo-200 bg-indigo-50/50 dark:border-indigo-900/40 dark:bg-indigo-900/20',
    mobileCard:
      'border-indigo-200/90 bg-white dark:border-indigo-800/70 dark:bg-slate-900',
    badge:
      'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300',
    text: 'text-indigo-700 dark:text-indigo-300',
    bullet: 'text-indigo-500',
    label: 'In Focus',
  },
  upcoming: {
    indicator: 'bg-slate-300 dark:bg-slate-600',
    card: 'border-slate-100 bg-white dark:border-slate-800 dark:bg-slate-800/40',
    mobileCard:
      'border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900',
    badge:
      'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
    text: 'text-slate-500 dark:text-slate-400',
    bullet: 'text-slate-400',
    label: 'Upcoming',
  },
};

const RoadmapViewer = memo(() => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const canManage = user?.role === 'admin';

  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [timelineDoc, setTimelineDoc] = useState(null);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [loadingRoadmap, setLoadingRoadmap] = useState(false);
  const [error, setError] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);

  const loadProjects = useCallback(async () => {
    setLoadingProjects(true);
    setError(null);
    try {
      const response = await projectService.getAllProjects({ limit: 100 });
      const list = Array.isArray(response?.projects) ? response.projects : [];
      setProjects(list);

      if (list.length === 0) {
        setSelectedProjectId('');
        setTimelineDoc(null);
        return;
      }

      if (id) {
        const matched = list.find(
          (p) => (p._id || p.id) === id || p.slug === id
        );
        setSelectedProjectId(
          matched ? matched._id || matched.id : list[0]._id || list[0].id
        );
      } else {
        setSelectedProjectId((prev) =>
          prev && list.some((p) => (p._id || p.id) === prev)
            ? prev
            : list[0]._id || list[0].id
        );
      }
    } catch (err) {
      console.error('Failed to fetch projects for roadmap', err);
      setError('Could not load projects. Please check your connection.');
      setProjects([]);
    } finally {
      setLoadingProjects(false);
    }
  }, [id]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const fetchRoadmap = useCallback(async (projectId) => {
    if (!projectId) {
      setTimelineDoc(null);
      return;
    }
    setLoadingRoadmap(true);
    setError(null);
    try {
      const response = await timelineService.getByProject(projectId);
      if (response?.success && Array.isArray(response.data) && response.data.length > 0) {
        setTimelineDoc(response.data[0]);
      } else if (response && !response.success) {
        setError(response.message || 'Failed to load roadmap data.');
        setTimelineDoc(null);
      } else {
        setTimelineDoc(null);
      }
    } catch (err) {
      console.error('Failed to fetch roadmap data', err);
      setError('Could not load roadmap for this project.');
      setTimelineDoc(null);
    } finally {
      setLoadingRoadmap(false);
    }
  }, []);

  useEffect(() => {
    if (selectedProjectId) {
      fetchRoadmap(selectedProjectId);
    }
  }, [selectedProjectId, fetchRoadmap]);

  const selectedProject = useMemo(
    () => projects.find((p) => (p._id || p.id) === selectedProjectId) || null,
    [projects, selectedProjectId]
  );

  const projectData = useMemo(() => {
    if (!timelineDoc) return null;
    const rawMilestones = Array.isArray(timelineDoc.milestones)
      ? [...timelineDoc.milestones]
      : [];
    if (rawMilestones.length === 0) return null;

    // Order chronologically (undated milestones go last)
    rawMilestones.sort((a, b) => {
      const da = a.dueDate ? new Date(a.dueDate).getTime() : Infinity;
      const db = b.dueDate ? new Date(b.dueDate).getTime() : Infinity;
      return da - db;
    });

    const firstPendingIdx = rawMilestones.findIndex((m) => !m.completed);

    return {
      title:
        timelineDoc.project?.title ||
        selectedProject?.title ||
        'Project Roadmap',
      description:
        timelineDoc.project?.description ||
        selectedProject?.description ||
        'Visualizing the project trajectory and key milestone phases.',
      phases: rawMilestones.map((m, index) => {
        const status = m.completed
          ? 'completed'
          : index === firstPendingIdx
            ? 'in-progress'
            : 'upcoming';
        return {
          id: m._id || m.id || String(index),
          name: m.title,
          description: m.description || '',
          completed: Boolean(m.completed),
          rawDueDate: m.dueDate || null,
          dueLabel: formatSafeDate(m.dueDate),
          quarter: getQuarterLabel(m.dueDate),
          status,
          objectives: [
            m.description || 'Core deliverable phase',
            `Deadline: ${formatSafeDate(m.dueDate)}`,
            m.completed ? 'Criteria met' : 'Execution pending',
          ],
        };
      }),
    };
  }, [timelineDoc, selectedProject]);

  const stats = useMemo(() => {
    const phases = projectData?.phases || [];
    const total = phases.length;
    const completed = phases.filter((p) => p.completed).length;
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, remaining: total - completed, pct };
  }, [projectData]);

  const handleProjectChange = useCallback((e) => {
    setSelectedProjectId(e.target.value);
  }, []);

  const handleToggleMilestone = useCallback(
    async (phaseId) => {
      if (!canManage || !timelineDoc?._id) return;
      const rawMilestones = Array.isArray(timelineDoc.milestones)
        ? timelineDoc.milestones
        : [];
      const updated = rawMilestones.map((m) =>
        (m._id || m.id) === phaseId ? { ...m, completed: !m.completed } : m
      );

      setUpdatingId(phaseId);
      const prevDoc = timelineDoc;
      setTimelineDoc({ ...timelineDoc, milestones: updated });

      try {
        const payload = updated.map((m) => ({
          ...(m._id && /^[0-9a-fA-F]{24}$/.test(String(m._id))
            ? { _id: m._id }
            : {}),
          title: m.title,
          description: m.description || '',
          dueDate: m.dueDate || null,
          completed: Boolean(m.completed),
        }));
        const res = await timelineService.update(timelineDoc._id, {
          milestones: payload,
        });
        if (!res?.success) {
          throw new Error(res?.message || 'Failed to update phase status');
        }
        toast.success('Milestone status updated');
      } catch (err) {
        console.error(err);
        setTimelineDoc(prevDoc);
        toast.error(err.message || 'Could not update milestone status');
      } finally {
        setUpdatingId(null);
      }
    },
    [canManage, timelineDoc]
  );

  const handleNavigate = useCallback(
    (path) => {
      navigate(path);
    },
    [navigate]
  );

  const projectRouteKey = selectedProject?.slug || selectedProjectId;
  const isLoading = loadingProjects || loadingRoadmap;

  return (
    <div className='space-y-4 md:space-y-6 animate-fade-in pt-0 pb-6'>
      <PageHeader
        title={projectData ? projectData.title : 'Project Roadmap'}
        subtitle={
          projectData
            ? projectData.description
            : 'Select a project to visualize its milestones and execution phases'
        }
        icon={Compass}
        badge={
          projectData ? `${stats.completed}/${stats.total} Done` : 'Roadmap'
        }
        actions={
          <div className='flex flex-wrap items-center gap-2 sm:gap-3 w-full sm:w-auto'>
            <button
              type='button'
              onClick={() => handleNavigate('/timeline')}
              className='no-touch-target flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-bold text-gray-700 dark:text-gray-200 shadow-xs hover:bg-gray-50 dark:hover:bg-slate-800 dark:border-slate-700 transition-all'
            >
              <ArrowLeft size={15} />
              <span>Overview</span>
            </button>
            {projects.length > 0 && (
              <div className='relative flex-1 min-w-[160px] sm:flex-none'>
                <select
                  aria-label='Select Project'
                  value={selectedProjectId}
                  onChange={handleProjectChange}
                  className='w-full appearance-none truncate rounded-xl border border-gray-200 bg-white dark:bg-slate-900 pl-3 pr-9 py-2 text-xs font-bold text-indigo-600 shadow-xs transition-all focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-indigo-400'
                >
                  {projects.map((p) => (
                    <option
                      key={p._id || p.id}
                      value={p._id || p.id}
                      className='bg-white dark:bg-slate-800 text-xs text-gray-900 dark:text-white'
                    >
                      {p.title}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={14}
                  className='pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400'
                />
              </div>
            )}
          </div>
        }
      />

      {/* Mobile quick navigation chips */}
      <div className='flex md:hidden items-center gap-2 overflow-x-auto no-scrollbar pb-0.5'>
        <button
          type='button'
          onClick={() => handleNavigate('/timeline')}
          className='no-touch-target shrink-0 inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
        >
          <Clock size={12} /> Timeline
        </button>
        <button
          type='button'
          onClick={() =>
            handleNavigate(
              projectRouteKey ? `/milestones/${projectRouteKey}` : '/milestones'
            )
          }
          className='no-touch-target shrink-0 inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
        >
          <Flag size={12} /> Milestones
        </button>
        {canManage && (
          <>
            <button
              type='button'
              onClick={() => handleNavigate('/sprint-planner')}
              className='no-touch-target shrink-0 inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
            >
              <Kanban size={12} /> Sprints
            </button>
            <button
              type='button'
              onClick={() =>
                handleNavigate(
                  projectRouteKey
                    ? `/timeline-editor/${projectRouteKey}`
                    : '/timeline-editor'
                )
              }
              className='no-touch-target shrink-0 inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-[11px] font-semibold text-indigo-700 dark:border-indigo-900/50 dark:bg-indigo-950/50 dark:text-indigo-300'
            >
              <Edit size={12} /> Edit Timeline
            </button>
          </>
        )}
      </div>

      {isLoading ? (
        <>
          <Mobile3DLoader
            variant='timeline'
            message='Loading project roadmap...'
          />
          <div className='hidden md:flex flex-col items-center rounded-2xl border border-slate-200 bg-white p-14 md:p-20 text-center dark:border-slate-800 dark:bg-slate-900'>
            <RefreshCw className='mb-3 h-7 w-7 animate-spin text-indigo-600' />
            <span className='text-xs font-semibold text-slate-500 dark:text-slate-400'>
              Loading project roadmap...
            </span>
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
            onClick={() =>
              selectedProjectId ? fetchRoadmap(selectedProjectId) : loadProjects()
            }
            className='no-touch-target inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700'
          >
            <RefreshCw size={14} /> Retry
          </button>
        </div>
      ) : projects.length === 0 ? (
        <div className='rounded-2xl border border-dashed border-slate-300 bg-white p-10 md:p-16 text-center dark:border-slate-700 dark:bg-slate-900'>
          <Compass className='mx-auto mb-3 h-10 w-10 text-slate-300 dark:text-slate-600' />
          <h3 className='text-base font-bold text-slate-900 dark:text-white'>
            No Projects Available
          </h3>
          <p className='mx-auto mt-1 max-w-xs text-xs text-slate-500 dark:text-slate-400'>
            Create a student project first to plan its milestones and roadmap.
          </p>
          {canManage && (
            <button
              type='button'
              onClick={() => handleNavigate('/projects/new')}
              className='no-touch-target mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-700'
            >
              Create Project
            </button>
          )}
        </div>
      ) : !projectData ? (
        <div className='rounded-2xl border border-dashed border-slate-300 bg-white p-10 md:p-16 text-center dark:border-slate-700 dark:bg-slate-900'>
          <Flag className='mx-auto mb-3 h-10 w-10 text-indigo-300 dark:text-indigo-700' />
          <h3 className='text-base font-bold text-slate-900 dark:text-white'>
            No Roadmap Milestones Yet
          </h3>
          <p className='mx-auto mt-1 max-w-xs text-xs text-slate-500 dark:text-slate-400'>
            This project does not have any milestones configured yet. Add
            milestones to build its roadmap.
          </p>
          <div className='mt-5 flex flex-wrap items-center justify-center gap-2'>
            <button
              type='button'
              onClick={() =>
                handleNavigate(
                  projectRouteKey
                    ? `/milestones/${projectRouteKey}`
                    : '/milestones'
                )
              }
              className='no-touch-target inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-700'
            >
              <Flag size={14} /> Open Milestones
            </button>
            {canManage && (
              <button
                type='button'
                onClick={() =>
                  handleNavigate(
                    projectRouteKey
                      ? `/timeline-editor/${projectRouteKey}`
                      : '/timeline-editor'
                  )
                }
                className='no-touch-target inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              >
                <Edit size={14} /> Timeline Editor
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className='space-y-4 md:space-y-6'>
          {/* Mobile Progress Summary + Vertical Roadmap Stepper */}
          <div className='md:hidden space-y-3'>
            <div className='rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-2.5'>
              <div className='grid grid-cols-3 gap-2 text-center'>
                <div className='rounded-xl bg-slate-50 py-2 px-1 dark:bg-slate-800/70'>
                  <div className='font-mono text-base font-extrabold text-slate-900 dark:text-white'>
                    {stats.total}
                  </div>
                  <div className='text-[10px] font-semibold text-slate-500 dark:text-slate-400'>
                    Phases
                  </div>
                </div>
                <div className='rounded-xl bg-emerald-50/70 py-2 px-1 dark:bg-emerald-950/40'>
                  <div className='font-mono text-base font-extrabold text-emerald-700 dark:text-emerald-300'>
                    {stats.completed}
                  </div>
                  <div className='text-[10px] font-semibold text-emerald-600 dark:text-emerald-400'>
                    Done
                  </div>
                </div>
                <div className='rounded-xl bg-indigo-50/70 py-2 px-1 dark:bg-indigo-950/40'>
                  <div className='font-mono text-base font-extrabold text-indigo-700 dark:text-indigo-300'>
                    {stats.pct}%
                  </div>
                  <div className='text-[10px] font-semibold text-indigo-600 dark:text-indigo-400'>
                    Progress
                  </div>
                </div>
              </div>
              <div className='h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800'>
                <div
                  className='h-full rounded-full bg-indigo-600 transition-all duration-500'
                  style={{ width: `${stats.pct}%` }}
                />
              </div>
            </div>

            <div className='relative pl-6 space-y-3'>
              <div
                aria-hidden='true'
                className='absolute left-[11px] top-3 bottom-3 w-0.5 bg-slate-200 dark:bg-slate-800'
              />
              {projectData.phases.map((phase, idx) => {
                const st = STATUS_STYLES[phase.status];
                return (
                  <div key={phase.id} className='relative'>
                    <span
                      aria-hidden='true'
                      className={`absolute -left-6 top-4 flex h-[22px] w-[22px] items-center justify-center rounded-full border-4 border-slate-50 dark:border-slate-950 ${st.indicator}`}
                    />
                    <div
                      className={`rounded-2xl border p-3.5 shadow-xs space-y-2 ${st.mobileCard}`}
                    >
                      <div className='flex items-start justify-between gap-2'>
                        <div className='min-w-0 flex-1'>
                          <div className='flex flex-wrap items-center gap-1.5 mb-1'>
                            <span className='rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300'>
                              Phase {idx + 1} • {phase.quarter}
                            </span>
                            <span
                              className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${st.badge}`}
                            >
                              {st.label}
                            </span>
                          </div>
                          <h3 className='text-sm font-bold text-slate-900 dark:text-white leading-snug'>
                            {phase.name}
                          </h3>
                        </div>
                        {canManage && (
                          <button
                            type='button'
                            disabled={updatingId === phase.id}
                            onClick={() => handleToggleMilestone(phase.id)}
                            aria-label={
                              phase.completed
                                ? 'Mark incomplete'
                                : 'Mark complete'
                            }
                            className={`no-touch-target shrink-0 flex h-8 w-8 items-center justify-center rounded-xl border transition-colors ${
                              phase.completed
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-600 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-400'
                                : 'border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-700 dark:bg-slate-800'
                            } disabled:opacity-50`}
                          >
                            {phase.completed ? (
                              <CheckCircle2 size={16} />
                            ) : (
                              <Circle size={16} />
                            )}
                          </button>
                        )}
                      </div>
                      {phase.description && (
                        <p className='text-xs text-slate-600 dark:text-slate-400 leading-relaxed'>
                          {phase.description}
                        </p>
                      )}
                      <div className='flex items-center justify-between pt-1.5 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400'>
                        <span className='inline-flex items-center gap-1'>
                          <Calendar size={12} /> {phase.dueLabel}
                        </span>
                        <span className='font-semibold'>
                          {phase.completed ? 'Criteria met' : 'Pending'}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Desktop Roadmap Grid (preserved visual layout) */}
          <div className='hidden md:block relative mb-12 overflow-hidden rounded-[2.5rem] border border-gray-100 bg-white dark:bg-slate-900 p-10 shadow-sm dark:border-slate-700 dark:bg-slate-800'>
            <div className='relative z-10'>
              <div className='absolute left-[34px] right-0 top-[2.1rem] hidden h-px bg-slate-100 dark:bg-slate-700 lg:block' />

              <div className='relative grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4'>
                {projectData.phases.map((phase) => (
                  <div key={phase.id} className='group relative'>
                    <div
                      className={`absolute left-6 top-0 z-10 h-6 w-6 -translate-y-1/2 transform rounded-full border-[6px] border-white shadow-lg transition-all duration-500 dark:border-slate-800 lg:left-1/2 lg:-translate-x-1/2 ${
                        STATUS_STYLES[phase.status].indicator
                      } group-hover:scale-125`}
                    />

                    <div
                      className={`mt-10 rounded-3xl border-2 p-8 transition-all duration-500 hover:-translate-y-1 hover:shadow-2xl ${
                        STATUS_STYLES[phase.status].card
                      }`}
                    >
                      <div className='mb-6'>
                        <div className='flex items-start justify-between gap-4'>
                          <h3 className='text-xl font-black italic leading-tight tracking-tighter text-slate-900 dark:text-white'>
                            {phase.name}
                          </h3>
                          <span className='shrink-0 rounded-lg border border-gray-50 bg-white dark:bg-slate-900/50 px-3 py-1 text-[10px] font-black tracking-widest dark:border-slate-700'>
                            {phase.quarter}
                          </span>
                        </div>
                        <div className='mt-3 flex items-center justify-between gap-2'>
                          <span
                            className={`inline-block w-fit rounded px-2 py-0.5 text-[10px] font-black tracking-[0.2em] ${STATUS_STYLES[phase.status].text}`}
                          >
                            {STATUS_STYLES[phase.status].label}
                          </span>
                          {canManage && (
                            <button
                              type='button'
                              disabled={updatingId === phase.id}
                              onClick={() => handleToggleMilestone(phase.id)}
                              title={
                                phase.completed
                                  ? 'Mark as Pending'
                                  : 'Mark as Complete'
                              }
                              className={`rounded-lg p-1.5 transition-colors ${
                                phase.completed
                                  ? 'text-emerald-600 hover:bg-emerald-100 dark:text-emerald-400 dark:hover:bg-emerald-900/40'
                                  : 'text-slate-400 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-700'
                              }`}
                            >
                              <CheckCircle2 size={16} />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className='space-y-4 border-t border-slate-100 pt-6 dark:border-slate-700'>
                        <div className='mb-1 text-[10px] font-black tracking-widest text-slate-400'>
                          Phase Objectives
                        </div>
                        <ul className='space-y-3'>
                          {phase.objectives.map((objective, idx) => (
                            <li
                              key={idx}
                              className='group/item flex items-start text-xs font-bold text-slate-600 dark:text-slate-400'
                            >
                              <span
                                className={`mr-3 mt-0.5 transition-colors ${
                                  phase.status === 'completed'
                                    ? STATUS_STYLES.completed.bullet
                                    : phase.status === 'in-progress' &&
                                        idx === 0
                                      ? STATUS_STYLES['in-progress'].bullet
                                      : STATUS_STYLES.upcoming.bullet
                                } group-hover/item:scale-125`}
                              >
                                {phase.status === 'completed' ||
                                (phase.status === 'in-progress' && idx === 0)
                                  ? '●'
                                  : '○'}
                              </span>
                              {objective}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Legend */}
          <div className='flex flex-col items-start md:items-center justify-between gap-3 md:gap-6 rounded-2xl md:rounded-3xl border border-gray-100 bg-white dark:bg-slate-900 p-4 md:p-8 shadow-xs md:shadow-sm dark:border-slate-800 md:dark:border-slate-700 md:flex-row'>
            <div className='flex flex-col'>
              <h4 className='text-xs font-bold md:font-black tracking-wide md:tracking-widest text-slate-900 dark:text-white'>
                Roadmap Legend
              </h4>
              <p className='text-[11px] text-slate-500 dark:text-slate-400'>
                Status derived directly from project milestone completion
              </p>
            </div>
            <div className='flex flex-wrap items-center gap-4 md:gap-8'>
              <div className='flex items-center gap-2'>
                <div className='h-2.5 w-2.5 rounded-full bg-emerald-500' />
                <span className='text-[11px] font-semibold text-slate-600 dark:text-slate-400'>
                  Completed
                </span>
              </div>
              <div className='flex items-center gap-2'>
                <div className='h-2.5 w-2.5 rounded-full bg-indigo-500' />
                <span className='text-[11px] font-semibold text-slate-600 dark:text-slate-400'>
                  In Focus
                </span>
              </div>
              <div className='flex items-center gap-2'>
                <div className='h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-600' />
                <span className='text-[11px] font-semibold text-slate-600 dark:text-slate-400'>
                  Upcoming
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});

RoadmapViewer.displayName = 'RoadmapViewer';

export default RoadmapViewer;
