import { useCallback, useState, useEffect, useMemo, memo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import Mobile3DLoader from '../../common/Mobile3DLoader';
import {
  Kanban,
  Plus,
  Trash2,
  Edit2,
  Calendar,
  ChevronDown,
  X,
  Save,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Clock,
  Flag,
  Compass,
  ListTodo,
} from 'lucide-react';
import PageHeader from '../../common/PageHeader';
import timelineService from '../../../services/timelineService';
import projectService from '../../../services/projectService';
import { useAuth } from '../../../hooks/useAuth';

const isObjectId = (val) => /^[0-9a-fA-F]{24}$/.test(String(val || ''));

const formatDate = (raw) => {
  if (!raw) return 'TBD';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return 'TBD';
  return d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const toInputDate = (raw) => {
  if (!raw) return '';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().split('T')[0];
};

const getSprintStatus = (startDate, endDate) => {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const start = startDate ? new Date(startDate) : null;
  const end = endDate ? new Date(endDate) : null;
  if (start && !Number.isNaN(start.getTime())) start.setHours(0, 0, 0, 0);
  if (end && !Number.isNaN(end.getTime())) end.setHours(23, 59, 59, 999);

  if (end && now > end) return 'completed';
  if (start && now >= start && (!end || now <= end)) return 'in-progress';
  return 'planned';
};

const getDurationDays = (startDate, endDate) => {
  if (!startDate || !endDate) return null;
  const s = new Date(startDate);
  const e = new Date(endDate);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return null;
  const diff = Math.round((e - s) / (1000 * 60 * 60 * 24)) + 1;
  return diff > 0 ? diff : null;
};

const sanitizeMilestones = (milestones = []) =>
  milestones.map((m) => ({
    ...(isObjectId(m._id) ? { _id: m._id } : {}),
    title: m.title,
    description: m.description || '',
    dueDate: m.dueDate || null,
    completed: Boolean(m.completed),
  }));

const sanitizeSprints = (sprints = []) =>
  sprints.map((s) => ({
    ...(isObjectId(s._id) ? { _id: s._id } : {}),
    name: String(s.name || '').trim(),
    startDate: s.startDate || null,
    endDate: s.endDate || null,
    tasks: Array.isArray(s.tasks)
      ? s.tasks.map((t) => String(t).trim()).filter(Boolean)
      : [],
  }));

const STATUS_STYLES = {
  completed: {
    badge:
      'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200',
    label: 'Completed',
  },
  'in-progress': {
    badge:
      'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-200',
    label: 'Active',
  },
  planned: {
    badge:
      'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    label: 'Planned',
  },
};

const SprintModal = ({ isOpen, onClose, onSave, sprint = null, saving }) => {
  const [form, setForm] = useState(() => ({
    name: sprint?.name || '',
    startDate: toInputDate(sprint?.startDate),
    endDate: toInputDate(sprint?.endDate),
  }));

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('Sprint name is required');
      return;
    }
    if (form.startDate && form.endDate && form.endDate < form.startDate) {
      toast.error('End date cannot be earlier than start date');
      return;
    }
    onSave(form);
  };

  return (
    <div
      className='fixed inset-0 z-[9999] flex items-end sm:items-center justify-center bg-slate-900/60 p-0 sm:p-4 backdrop-blur-sm'
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className='w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden'>
        <div className='flex items-center justify-between border-b border-slate-100 bg-indigo-600 px-5 py-4 dark:border-slate-800'>
          <h3 className='flex items-center gap-2 text-sm sm:text-base font-bold text-white'>
            <Kanban size={16} />
            {sprint ? 'Edit Sprint' : 'New Sprint'}
          </h3>
          <button
            type='button'
            aria-label='Close dialog'
            onClick={onClose}
            className='no-touch-target text-white/80 hover:text-white p-1 rounded-lg'
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className='space-y-4 p-5'>
          <div>
            <label className='mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300'>
              Sprint Name <span className='text-rose-500'>*</span>
            </label>
            <input
              type='text'
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder='e.g. Sprint 1: Backend API Setup'
              required
              maxLength={150}
              className='w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white'
            />
          </div>

          <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
            <div>
              <label className='mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300'>
                Start Date
              </label>
              <input
                type='date'
                value={form.startDate}
                onChange={(e) =>
                  setForm({ ...form, startDate: e.target.value })
                }
                className='w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white'
              />
            </div>
            <div>
              <label className='mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300'>
                End Date
              </label>
              <input
                type='date'
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                className='w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white'
              />
            </div>
          </div>

          <div className='flex flex-col-reverse sm:flex-row justify-end gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800'>
            <button
              type='button'
              onClick={onClose}
              className='no-touch-target rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
            >
              Cancel
            </button>
            <button
              type='submit'
              disabled={saving}
              className='no-touch-target flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-60'
            >
              {saving ? (
                <RefreshCw size={14} className='animate-spin' />
              ) : (
                <Save size={14} />
              )}
              {sprint ? 'Save Changes' : 'Create Sprint'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const SprintPlanner = memo(() => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const canManage = user?.role === 'admin';

  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [timelineDoc, setTimelineDoc] = useState(null);
  const [activeSprintId, setActiveSprintId] = useState(null);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [loadingTimeline, setLoadingTimeline] = useState(false);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingSprint, setEditingSprint] = useState(null);
  const [newTaskText, setNewTaskText] = useState('');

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
      console.error('Failed to fetch projects', err);
      setError('Could not load projects. Please check your connection.');
      setProjects([]);
    } finally {
      setLoadingProjects(false);
    }
  }, [id]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadProjects();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadProjects]);

  const fetchTimeline = useCallback(async (projectId) => {
    if (!projectId) {
      setTimelineDoc(null);
      setActiveSprintId(null);
      return;
    }
    setLoadingTimeline(true);
    setError(null);
    try {
      const response = await timelineService.getByProject(projectId);
      if (response?.success && Array.isArray(response.data) && response.data.length > 0) {
        const doc = response.data[0];
        setTimelineDoc(doc);
        const list = Array.isArray(doc.sprints) ? doc.sprints : [];
        if (list.length > 0) {
          const active =
            list.find(
              (s) => getSprintStatus(s.startDate, s.endDate) === 'in-progress'
            ) || list[0];
          setActiveSprintId((prev) =>
            prev && list.some((s) => (s._id || s.id || s.name) === prev)
              ? prev
              : active._id || active.id || active.name
          );
        } else {
          setActiveSprintId(null);
        }
      } else if (response && !response.success) {
        setError(response.message || 'Failed to load sprint schedule.');
        setTimelineDoc(null);
        setActiveSprintId(null);
      } else {
        setTimelineDoc(null);
        setActiveSprintId(null);
      }
    } catch (err) {
      console.error('Failed to fetch sprints', err);
      setError('Could not load sprint data for this project.');
      setTimelineDoc(null);
      setActiveSprintId(null);
    } finally {
      setLoadingTimeline(false);
    }
  }, []);

  useEffect(() => {
    if (!selectedProjectId) return;
    const timer = setTimeout(() => {
      fetchTimeline(selectedProjectId);
    }, 0);
    return () => clearTimeout(timer);
  }, [selectedProjectId, fetchTimeline]);

  const sprints = useMemo(() => {
    const raw = Array.isArray(timelineDoc?.sprints) ? timelineDoc.sprints : [];
    return raw.map((s, idx) => ({
      key: s._id || s.id || `${s.name}-${idx}`,
      _id: s._id,
      name: s.name,
      startDate: s.startDate || null,
      endDate: s.endDate || null,
      startLabel: formatDate(s.startDate),
      endLabel: formatDate(s.endDate),
      durationDays: getDurationDays(s.startDate, s.endDate),
      status: getSprintStatus(s.startDate, s.endDate),
      tasks: Array.isArray(s.tasks) ? s.tasks : [],
    }));
  }, [timelineDoc]);

  const activeSprint = useMemo(
    () =>
      sprints.find((s) => s.key === activeSprintId) ||
      sprints.find((s) => s._id === activeSprintId) ||
      sprints[0] ||
      null,
    [sprints, activeSprintId]
  );

  const selectedProject = useMemo(
    () => projects.find((p) => (p._id || p.id) === selectedProjectId) || null,
    [projects, selectedProjectId]
  );

  const summaryStats = useMemo(() => {
    const activeCount = sprints.filter((s) => s.status === 'in-progress').length;
    const completedCount = sprints.filter((s) => s.status === 'completed').length;
    const totalTasks = sprints.reduce((sum, s) => sum + s.tasks.length, 0);
    return {
      total: sprints.length,
      active: activeCount,
      completed: completedCount,
      totalTasks,
    };
  }, [sprints]);

  const milestoneCount = Array.isArray(timelineDoc?.milestones)
    ? timelineDoc.milestones.length
    : 0;

  const persistSprints = useCallback(
    async (nextSprints) => {
      if (!selectedProjectId) return null;
      const payloadSprints = sanitizeSprints(nextSprints);
      if (timelineDoc?._id) {
        const res = await timelineService.update(timelineDoc._id, {
          milestones: sanitizeMilestones(timelineDoc.milestones || []),
          sprints: payloadSprints,
        });
        if (!res?.success) throw new Error(res?.message || 'Update failed');
        return res;
      }
      const res = await timelineService.create({
        project: selectedProjectId,
        milestones: [],
        sprints: payloadSprints,
      });
      if (!res?.success) throw new Error(res?.message || 'Create failed');
      return res;
    },
    [selectedProjectId, timelineDoc]
  );

  const handleSaveSprint = useCallback(
    async (form) => {
      setSaving(true);
      try {
        const current = Array.isArray(timelineDoc?.sprints)
          ? timelineDoc.sprints
          : [];
        let next;
        if (editingSprint) {
          next = current.map((s) => {
            const matches = editingSprint._id
              ? s._id === editingSprint._id
              : s.name === editingSprint.name;
            return matches
              ? {
                  ...s,
                  name: form.name.trim(),
                  startDate: form.startDate || null,
                  endDate: form.endDate || null,
                }
              : s;
          });
        } else {
          next = [
            ...current,
            {
              name: form.name.trim(),
              startDate: form.startDate || null,
              endDate: form.endDate || null,
              tasks: [],
            },
          ];
        }

        await persistSprints(next);
        toast.success(editingSprint ? 'Sprint updated' : 'Sprint created');
        setModalOpen(false);
        setEditingSprint(null);
        await fetchTimeline(selectedProjectId);
      } catch (err) {
        console.error(err);
        toast.error(err.message || 'Failed to save sprint');
      } finally {
        setSaving(false);
      }
    },
    [timelineDoc, editingSprint, persistSprints, fetchTimeline, selectedProjectId]
  );

  const handleDeleteSprint = useCallback(
    async (sprint) => {
      if (!window.confirm(`Delete sprint "${sprint.name}" and its tasks?`))
        return;
      setSaving(true);
      try {
        const current = Array.isArray(timelineDoc?.sprints)
          ? timelineDoc.sprints
          : [];
        const next = current.filter((s) =>
          sprint._id ? s._id !== sprint._id : s.name !== sprint.name
        );
        await persistSprints(next);
        toast.success('Sprint deleted');
        if (activeSprintId === sprint.key || activeSprintId === sprint._id) {
          setActiveSprintId(null);
        }
        await fetchTimeline(selectedProjectId);
      } catch (err) {
        console.error(err);
        toast.error(err.message || 'Failed to delete sprint');
      } finally {
        setSaving(false);
      }
    },
    [timelineDoc, persistSprints, activeSprintId, fetchTimeline, selectedProjectId]
  );

  const handleAddTask = useCallback(
    async (e) => {
      e.preventDefault();
      const text = newTaskText.trim();
      if (!text || !activeSprint) return;
      setSaving(true);
      try {
        const current = Array.isArray(timelineDoc?.sprints)
          ? timelineDoc.sprints
          : [];
        const next = current.map((s) => {
          const matches = activeSprint._id
            ? s._id === activeSprint._id
            : s.name === activeSprint.name;
          return matches
            ? { ...s, tasks: [...(Array.isArray(s.tasks) ? s.tasks : []), text] }
            : s;
        });
        await persistSprints(next);
        setNewTaskText('');
        toast.success('Task added to sprint');
        await fetchTimeline(selectedProjectId);
      } catch (err) {
        console.error(err);
        toast.error(err.message || 'Failed to add task');
      } finally {
        setSaving(false);
      }
    },
    [newTaskText, activeSprint, timelineDoc, persistSprints, fetchTimeline, selectedProjectId]
  );

  const handleRemoveTask = useCallback(
    async (taskIndex) => {
      if (!activeSprint) return;
      setSaving(true);
      try {
        const current = Array.isArray(timelineDoc?.sprints)
          ? timelineDoc.sprints
          : [];
        const next = current.map((s) => {
          const matches = activeSprint._id
            ? s._id === activeSprint._id
            : s.name === activeSprint.name;
          if (!matches) return s;
          return {
            ...s,
            tasks: (Array.isArray(s.tasks) ? s.tasks : []).filter(
              (_, i) => i !== taskIndex
            ),
          };
        });
        await persistSprints(next);
        toast.success('Task removed');
        await fetchTimeline(selectedProjectId);
      } catch (err) {
        console.error(err);
        toast.error(err.message || 'Failed to remove task');
      } finally {
        setSaving(false);
      }
    },
    [activeSprint, timelineDoc, persistSprints, fetchTimeline, selectedProjectId]
  );

  const projectRouteKey = selectedProject?.slug || selectedProjectId;
  const isLoading = loadingProjects || loadingTimeline;

  return (
    <div className='space-y-4 md:space-y-6 animate-fade-in pt-0 pb-6'>
      <PageHeader
        title='Sprint Planner'
        subtitle={`Manage iteration cycles and sprint tasks (${selectedProject?.title || 'Select project'})`}
        icon={Kanban}
        badge={sprints.length > 0 ? `${sprints.length} Sprints` : 'Sprints'}
        actions={
          <div className='flex flex-wrap items-center gap-2 sm:gap-3 w-full sm:w-auto'>
            {projects.length > 0 && (
              <div className='relative flex-1 min-w-[155px] sm:flex-none'>
                <select
                  aria-label='Select Project'
                  value={selectedProjectId}
                  onChange={(e) => setSelectedProjectId(e.target.value)}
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
            {canManage && selectedProjectId && (
              <button
                type='button'
                onClick={() => {
                  setEditingSprint(null);
                  setModalOpen(true);
                }}
                className='no-touch-target flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-indigo-700 transition-all'
              >
                <Plus size={15} />
                <span>New Sprint</span>
              </button>
            )}
          </div>
        }
      />

      {/* Mobile quick navigation strip */}
      <div className='flex md:hidden items-center gap-2 overflow-x-auto no-scrollbar pb-0.5'>
        <button
          type='button'
          onClick={() => navigate('/timeline')}
          className='no-touch-target shrink-0 inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
        >
          <Clock size={12} /> Timeline
        </button>
        <button
          type='button'
          onClick={() =>
            navigate(
              projectRouteKey ? `/milestones/${projectRouteKey}` : '/milestones'
            )
          }
          className='no-touch-target shrink-0 inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
        >
          <Flag size={12} /> Milestones ({milestoneCount})
        </button>
        {canManage && (
          <button
            type='button'
            onClick={() => navigate('/roadmap')}
            className='no-touch-target shrink-0 inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
          >
            <Compass size={12} /> Roadmap
          </button>
        )}
      </div>

      {isLoading ? (
        <>
          <Mobile3DLoader
            variant='timeline'
            message='Loading sprint schedule...'
          />
          <div className='hidden md:flex flex-col items-center rounded-2xl border border-slate-200 bg-white p-14 md:p-20 text-center dark:border-slate-800 dark:bg-slate-900'>
            <RefreshCw className='mb-3 h-7 w-7 animate-spin text-indigo-600' />
            <span className='text-xs font-semibold text-slate-500 dark:text-slate-400'>
              Loading sprint schedule...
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
              selectedProjectId ? fetchTimeline(selectedProjectId) : loadProjects()
            }
            className='no-touch-target inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700'
          >
            <RefreshCw size={14} /> Retry
          </button>
        </div>
      ) : projects.length === 0 ? (
        <div className='rounded-2xl border border-dashed border-slate-300 bg-white p-10 md:p-16 text-center dark:border-slate-700 dark:bg-slate-900'>
          <Kanban className='mx-auto mb-3 h-10 w-10 text-slate-300 dark:text-slate-600' />
          <h3 className='text-base font-bold text-slate-900 dark:text-white'>
            No Projects Available
          </h3>
          <p className='mx-auto mt-1 max-w-xs text-xs text-slate-500 dark:text-slate-400'>
            Create a student project before planning sprints.
          </p>
          {canManage && (
            <button
              type='button'
              onClick={() => navigate('/projects/new')}
              className='no-touch-target mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-700'
            >
              <Plus size={15} /> Create Project
            </button>
          )}
        </div>
      ) : (
        <div className='space-y-4'>
          {/* Compact Summary Strip (mobile & desktop friendly) */}
          <div className='grid grid-cols-4 gap-2 md:gap-4'>
            {[
              {
                label: 'Sprints',
                value: summaryStats.total,
                cls: 'text-slate-900 dark:text-white',
              },
              {
                label: 'Active',
                value: summaryStats.active,
                cls: 'text-indigo-600 dark:text-indigo-400',
              },
              {
                label: 'Done',
                value: summaryStats.completed,
                cls: 'text-emerald-600 dark:text-emerald-400',
              },
              {
                label: 'Tasks',
                value: summaryStats.totalTasks,
                cls: 'text-amber-600 dark:text-amber-400',
              },
            ].map((item) => (
              <div
                key={item.label}
                className='rounded-2xl border border-slate-200/80 bg-white px-2.5 py-2.5 md:p-4 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900'
              >
                <div className={`font-mono text-lg md:text-2xl font-extrabold ${item.cls}`}>
                  {item.value}
                </div>
                <div className='text-[10px] md:text-xs font-semibold text-slate-500 dark:text-slate-400'>
                  {item.label}
                </div>
              </div>
            ))}
          </div>

          {sprints.length === 0 ? (
            <div className='rounded-2xl border border-dashed border-slate-300 bg-white p-10 md:p-16 text-center dark:border-slate-700 dark:bg-slate-900'>
              <ListTodo className='mx-auto mb-3 h-10 w-10 text-indigo-300 dark:text-indigo-700' />
              <h3 className='text-base font-bold text-slate-900 dark:text-white'>
                No Sprints Planned Yet
              </h3>
              <p className='mx-auto mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400'>
                {milestoneCount > 0
                  ? `This project has ${milestoneCount} milestone${milestoneCount === 1 ? '' : 's'}. Create your first sprint to break deliverables into actionable tasks.`
                  : 'Create the first sprint cycle for this project and add tasks to track execution.'}
              </p>
              <div className='mt-5 flex flex-wrap items-center justify-center gap-2'>
                {canManage && (
                  <button
                    type='button'
                    onClick={() => {
                      setEditingSprint(null);
                      setModalOpen(true);
                    }}
                    className='no-touch-target inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-700'
                  >
                    <Plus size={15} /> Create First Sprint
                  </button>
                )}
                {milestoneCount > 0 && (
                  <button
                    type='button'
                    onClick={() =>
                      navigate(
                        projectRouteKey
                          ? `/milestones/${projectRouteKey}`
                          : '/milestones'
                      )
                    }
                    className='no-touch-target inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  >
                    <Flag size={14} /> View Milestones
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className='grid grid-cols-1 gap-4 lg:gap-8 lg:grid-cols-4'>
              {/* Mobile Sprint Horizontal Pill Selector */}
              <div className='flex lg:hidden items-center gap-2 overflow-x-auto no-scrollbar pb-1'>
                {sprints.map((sprint) => {
                  const selected = activeSprint?.key === sprint.key;
                  return (
                    <button
                      key={sprint.key}
                      type='button'
                      onClick={() => setActiveSprintId(sprint.key)}
                      className={`no-touch-target shrink-0 rounded-xl border px-3 py-2 text-left transition-all ${
                        selected
                          ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs'
                          : 'border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                      }`}
                    >
                      <div className='text-xs font-bold whitespace-nowrap max-w-[160px] truncate'>
                        {sprint.name}
                      </div>
                      <div
                        className={`text-[10px] font-medium ${selected ? 'text-indigo-100' : 'text-slate-400'}`}
                      >
                        {sprint.tasks.length} task{sprint.tasks.length === 1 ? '' : 's'}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Desktop Sprint Sidebar */}
              <div className='hidden lg:block lg:col-span-1'>
                <div className='rounded-[2rem] border border-gray-100 bg-white dark:bg-slate-900 p-6 shadow-sm dark:border-slate-700 dark:bg-slate-800'>
                  <h3 className='mb-5 flex items-center gap-2 text-xs font-black tracking-[0.2em] text-slate-900 dark:text-white'>
                    <span className='h-2 w-2 rounded-full bg-indigo-600' />
                    Iteration Cycles
                  </h3>
                  <div className='space-y-3'>
                    {sprints.map((sprint) => {
                      const selected = activeSprint?.key === sprint.key;
                      return (
                        <button
                          key={sprint.key}
                          type='button'
                          onClick={() => setActiveSprintId(sprint.key)}
                          className={`group relative w-full overflow-hidden rounded-2xl p-4 text-left transition-all duration-200 ${
                            selected
                              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20'
                              : 'border border-gray-100 bg-gray-50 hover:border-indigo-500/50 dark:border-slate-700/50 dark:bg-slate-900/40'
                          }`}
                        >
                          <div
                            className={`mb-1 text-xs font-black truncate ${selected ? 'text-white' : 'text-slate-900 dark:text-white'}`}
                          >
                            {sprint.name}
                          </div>
                          <div
                            className={`mb-2.5 text-[10px] font-semibold ${selected ? 'text-indigo-100/80' : 'text-slate-400'}`}
                          >
                            {sprint.startLabel} — {sprint.endLabel}
                          </div>
                          <div className='flex items-center justify-between'>
                            <span
                              className={`rounded px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                                selected
                                  ? 'bg-white/20 text-white'
                                  : STATUS_STYLES[sprint.status].badge
                              }`}
                            >
                              {STATUS_STYLES[sprint.status].label}
                            </span>
                            <span
                              className={`text-[10px] font-bold ${selected ? 'text-indigo-100' : 'text-slate-500 dark:text-slate-400'}`}
                            >
                              {sprint.tasks.length} tasks
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Active Sprint Detail Panel */}
              <div className='lg:col-span-3'>
                {activeSprint && (
                  <div className='rounded-2xl md:rounded-[2.5rem] border border-slate-200/90 md:border-gray-100 bg-white dark:bg-slate-900 p-4 md:p-8 shadow-xs md:shadow-sm dark:border-slate-800 md:dark:border-slate-700 space-y-5'>
                    {/* Header */}
                    <div className='flex flex-col sm:flex-row sm:items-start justify-between gap-3'>
                      <div className='min-w-0 flex-1'>
                        <div className='flex flex-wrap items-center gap-2 mb-1.5'>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${STATUS_STYLES[activeSprint.status].badge}`}
                          >
                            {STATUS_STYLES[activeSprint.status].label}
                          </span>
                          {activeSprint.durationDays && (
                            <span className='text-[11px] font-semibold text-slate-500 dark:text-slate-400'>
                              {activeSprint.durationDays} day
                              {activeSprint.durationDays === 1 ? '' : 's'}
                            </span>
                          )}
                        </div>
                        <h3 className='text-lg md:text-2xl font-bold text-slate-900 dark:text-white leading-snug'>
                          {activeSprint.name}
                        </h3>
                        <p className='mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400'>
                          <Calendar size={13} />
                          <span>
                            {activeSprint.startLabel} — {activeSprint.endLabel}
                          </span>
                        </p>
                      </div>

                      {canManage && (
                        <div className='flex items-center gap-2 shrink-0'>
                          <button
                            type='button'
                            onClick={() => {
                              setEditingSprint(activeSprint);
                              setModalOpen(true);
                            }}
                            className='no-touch-target inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                          >
                            <Edit2 size={13} /> Edit
                          </button>
                          <button
                            type='button'
                            disabled={saving}
                            onClick={() => handleDeleteSprint(activeSprint)}
                            className='no-touch-target inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-100 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-400 disabled:opacity-50'
                          >
                            <Trash2 size={13} /> Delete
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Add Task Bar */}
                    {canManage && (
                      <form
                        onSubmit={handleAddTask}
                        className='flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50/70 p-2 dark:border-slate-800 dark:bg-slate-800/50'
                      >
                        <input
                          type='text'
                          value={newTaskText}
                          onChange={(e) => setNewTaskText(e.target.value)}
                          placeholder='Add a task to this sprint...'
                          className='flex-1 min-w-0 bg-transparent px-2.5 py-2 text-sm text-slate-900 placeholder-slate-400 outline-none dark:text-white'
                          style={{
                            minHeight: '40px',
                            padding: '0.5rem 0.625rem',
                            border: 'none',
                            borderRadius: '0.5rem',
                          }}
                        />
                        <button
                          type='submit'
                          disabled={saving || !newTaskText.trim()}
                          className='no-touch-target shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50'
                        >
                          <Plus size={14} /> Add
                        </button>
                      </form>
                    )}

                    {/* Tasks List */}
                    <div>
                      <div className='mb-3 flex items-center justify-between'>
                        <h4 className='flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300'>
                          <span className='h-1.5 w-1.5 rounded-full bg-indigo-600' />
                          Sprint Tasks ({activeSprint.tasks.length})
                        </h4>
                        <button
                          type='button'
                          onClick={() =>
                            navigate(
                              projectRouteKey
                                ? `/milestones/${projectRouteKey}`
                                : '/milestones'
                            )
                          }
                          className='no-touch-target text-[11px] font-bold text-indigo-600 hover:underline dark:text-indigo-400'
                        >
                          Milestones ({milestoneCount})
                        </button>
                      </div>

                      {activeSprint.tasks.length === 0 ? (
                        <div className='rounded-xl border border-dashed border-slate-200 bg-slate-50/50 py-8 px-4 text-center dark:border-slate-800 dark:bg-slate-800/30'>
                          <CheckCircle2 className='mx-auto mb-2 h-7 w-7 text-slate-300 dark:text-slate-600' />
                          <p className='text-xs font-medium text-slate-500 dark:text-slate-400'>
                            No tasks added to this sprint yet.
                          </p>
                        </div>
                      ) : (
                        <div className='space-y-2'>
                          {activeSprint.tasks.map((task, index) => (
                            <div
                              key={`${activeSprint.key}-${index}`}
                              className='flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white px-3.5 py-2.5 md:p-3.5 dark:border-slate-800 dark:bg-slate-800/40'
                            >
                              <div className='flex min-w-0 flex-1 items-center gap-3'>
                                <span className='flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-[11px] font-bold text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300'>
                                  {String(index + 1).padStart(2, '0')}
                                </span>
                                <span className='text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 break-words'>
                                  {task}
                                </span>
                              </div>
                              {canManage && (
                                <button
                                  type='button'
                                  disabled={saving}
                                  aria-label={`Remove task ${task}`}
                                  onClick={() => handleRemoveTask(index)}
                                  className='no-touch-target shrink-0 flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 disabled:opacity-50'
                                >
                                  <Trash2 size={14} />
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {modalOpen && (
        <SprintModal
          key={editingSprint?._id || editingSprint?.name || 'new-sprint'}
          isOpen={modalOpen}
          onClose={() => {
            setModalOpen(false);
            setEditingSprint(null);
          }}
          onSave={handleSaveSprint}
          sprint={editingSprint}
          saving={saving}
        />
      )}
    </div>
  );
});

SprintPlanner.displayName = 'SprintPlanner';

export default SprintPlanner;
