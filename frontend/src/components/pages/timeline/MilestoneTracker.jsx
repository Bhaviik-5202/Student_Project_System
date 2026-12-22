import { useState, useCallback, useMemo, useEffect, memo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import Mobile3DLoader from '../../common/Mobile3DLoader';
import {
  Flag,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  Clock,
  ChevronDown,
  X,
  Save,
  AlertCircle,
  RefreshCw,
  Compass,
  Kanban,
  Edit,
} from 'lucide-react';
import PageHeader from '../../common/PageHeader';
import timelineService from '../../../services/timelineService';
import projectService from '../../../services/projectService';
import { useAuth } from '../../../hooks/useAuth';

const formatMilestoneDate = (raw) => {
  if (!raw) return 'TBD';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return 'TBD';
  return d.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

const toDateInput = (raw) => {
  if (!raw) return '';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().split('T')[0];
};

/* ─── Milestone Form Modal ────────────────────────────────────── */
const MilestoneModal = ({
  isOpen,
  onClose,
  onSave,
  milestone = null,
  saving,
}) => {
  const [form, setForm] = useState(() => ({
    title: milestone?.name || milestone?.title || '',
    description: milestone?.description || '',
    dueDate: toDateInput(milestone?.rawDueDate),
  }));

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      toast.error('Milestone title is required');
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
      <div className='w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden'>
        <div className='flex items-center justify-between border-b border-gray-100 bg-indigo-600 px-5 py-4 dark:border-slate-700'>
          <h3 className='flex items-center gap-2 text-sm sm:text-base font-bold text-white'>
            <Flag size={16} />
            {milestone ? 'Edit Milestone' : 'New Milestone'}
          </h3>
          <button
            onClick={onClose}
            type='button'
            aria-label='Close dialog'
            className='no-touch-target text-white/80 hover:text-white p-1'
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className='space-y-4 p-5 sm:p-6'>
          <div>
            <label className='mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300'>
              Title <span className='text-rose-500'>*</span>
            </label>
            <input
              type='text'
              className='w-full rounded-xl border border-slate-200 bg-slate-50 dark:bg-slate-800 px-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 dark:border-slate-700'
              placeholder='e.g. Literature Review Submission'
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
          </div>

          <div>
            <label className='mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300'>
              Description
            </label>
            <textarea
              rows={3}
              className='w-full rounded-xl border border-slate-200 bg-slate-50 dark:bg-slate-800 px-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 dark:border-slate-700'
              placeholder='Brief description of this milestone...'
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
            />
          </div>

          <div>
            <label className='mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300'>
              Due Date
            </label>
            <input
              type='date'
              className='w-full rounded-xl border border-slate-200 bg-slate-50 dark:bg-slate-800 px-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 dark:border-slate-700'
              value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
            />
          </div>

          <div className='flex flex-col-reverse sm:flex-row justify-end gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800'>
            <button
              type='button'
              onClick={onClose}
              className='no-touch-target rounded-xl border border-slate-200 bg-white dark:bg-slate-800 px-5 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:border-slate-700'
            >
              Cancel
            </button>
            <button
              type='submit'
              disabled={saving}
              className='no-touch-target flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:opacity-60'
            >
              {saving ? (
                <RefreshCw size={14} className='animate-spin' />
              ) : (
                <Save size={14} />
              )}
              {milestone ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* ─── Delete Confirm Modal ────────────────────────────────────── */
const DeleteModal = ({ isOpen, onClose, onConfirm, saving }) => {
  if (!isOpen) return null;
  return (
    <div
      className='fixed inset-0 z-[9999] flex items-end sm:items-center justify-center bg-slate-900/60 p-0 sm:p-4 backdrop-blur-sm'
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className='w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xl'>
        <div className='mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-rose-100 dark:bg-rose-900/30'>
          <AlertCircle size={22} className='text-rose-600 dark:text-rose-400' />
        </div>
        <h3 className='mb-1.5 text-base font-bold text-slate-900 dark:text-white'>
          Delete Milestone?
        </h3>
        <p className='mb-5 text-xs sm:text-sm text-slate-500 dark:text-slate-400'>
          This action cannot be undone. The milestone will be permanently
          removed.
        </p>
        <div className='flex flex-col-reverse sm:flex-row justify-end gap-2.5'>
          <button
            type='button'
            onClick={onClose}
            className='no-touch-target rounded-xl border border-slate-200 bg-white dark:bg-slate-800 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:border-slate-700'
          >
            Cancel
          </button>
          <button
            type='button'
            onClick={onConfirm}
            disabled={saving}
            className='no-touch-target flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60'
          >
            {saving && <RefreshCw size={14} className='animate-spin' />}
            Delete
          </button>
        </div>
      </div>
    </div>
  );
};

/* ─── Main Component ──────────────────────────────────────────── */
const MilestoneTracker = memo(() => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [timelineId, setTimelineId] = useState(null);
  const [milestones, setMilestones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [editingMilestone, setEditingMilestone] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const isStaff = user?.role === 'admin';

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const res = await projectService.getAllProjects({ limit: 100 });
        const list = Array.isArray(res?.projects) ? res.projects : [];
        setProjects(list);

        if (list.length === 0) {
          setLoading(false);
          return;
        }

        if (id) {
          const found = list.find(
            (p) => (p._id || p.id) === id || p.slug === id
          );
          setSelectedProjectId(
            found ? found._id || found.id : list[0]._id || list[0].id
          );
        } else {
          setSelectedProjectId(list[0]._id || list[0].id);
        }
      } catch (err) {
        console.error('Failed to fetch projects', err);
        setError('Could not load projects');
        setLoading(false);
      }
    };
    fetchProjects();
  }, [id]);

  const fetchMilestones = useCallback(async (projectId) => {
    if (!projectId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await timelineService.getByProject(projectId);
      const dataArr = res?.success && Array.isArray(res.data) ? res.data : [];

      if (dataArr.length > 0) {
        const timeline = dataArr[0];
        setTimelineId(timeline._id || timeline.id);
        const mapped = (
          Array.isArray(timeline.milestones) ? timeline.milestones : []
        ).map((m) => ({
          id: m._id || m.id,
          name: m.title,
          description: m.description || '',
          rawDueDate: m.dueDate || null,
          dueDate: formatMilestoneDate(m.dueDate),
          completed: Boolean(m.completed),
        }));
        setMilestones(mapped);
      } else {
        setTimelineId(null);
        setMilestones([]);
      }
    } catch (err) {
      console.error('Failed to fetch milestones', err);
      setError('Could not load milestones for this project');
      setMilestones([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!selectedProjectId) return;
    const timer = setTimeout(() => {
      fetchMilestones(selectedProjectId);
    }, 0);
    return () => clearTimeout(timer);
  }, [selectedProjectId, fetchMilestones]);

  const handleProjectChange = useCallback(
    (e) => {
      const newId = e.target.value;
      setSelectedProjectId(newId);
      const project = projects.find((p) => (p._id || p.id) === newId);
      if (project)
        navigate(`/milestones/${project.slug || newId}`, { replace: true });
    },
    [projects, navigate]
  );

  const persistMilestones = useCallback(
    async (updatedMilestones) => {
      const payload = updatedMilestones.map((m) => ({
        ...(m.id && /^[0-9a-fA-F]{24}$/.test(String(m.id))
          ? { _id: m.id }
          : {}),
        title: m.name,
        description: m.description || '',
        dueDate: m.rawDueDate || null,
        completed: Boolean(m.completed),
      }));

      if (timelineId) {
        const res = await timelineService.update(timelineId, {
          milestones: payload,
        });
        if (!res?.success) throw new Error(res?.message || 'Update failed');
        return res;
      }
      const res = await timelineService.create({
        project: selectedProjectId,
        milestones: payload,
      });
      if (!res?.success) throw new Error(res?.message || 'Create failed');
      return res;
    },
    [timelineId, selectedProjectId]
  );

  const handleSaveMilestone = useCallback(
    async (form) => {
      setSaving(true);
      try {
        let updated;
        if (editingMilestone) {
          updated = milestones.map((m) =>
            m.id === editingMilestone.id
              ? {
                  ...m,
                  name: form.title.trim(),
                  description: form.description.trim(),
                  rawDueDate: form.dueDate || null,
                  dueDate: formatMilestoneDate(form.dueDate),
                }
              : m
          );
        } else {
          updated = [
            ...milestones,
            {
              id: null,
              name: form.title.trim(),
              description: form.description.trim(),
              rawDueDate: form.dueDate || null,
              dueDate: formatMilestoneDate(form.dueDate),
              completed: false,
            },
          ];
        }

        await persistMilestones(updated);
        toast.success(
          editingMilestone ? 'Milestone updated' : 'Milestone created'
        );
        setShowModal(false);
        setEditingMilestone(null);
        await fetchMilestones(selectedProjectId);
      } catch (err) {
        console.error(err);
        toast.error(err.message || 'Failed to save milestone');
      } finally {
        setSaving(false);
      }
    },
    [
      editingMilestone,
      milestones,
      persistMilestones,
      fetchMilestones,
      selectedProjectId,
    ]
  );

  const handleToggleComplete = useCallback(
    async (milestoneId) => {
      const updated = milestones.map((m) =>
        m.id === milestoneId ? { ...m, completed: !m.completed } : m
      );
      setMilestones(updated);
      try {
        await persistMilestones(updated);
        toast.success('Status updated');
      } catch (err) {
        console.error(err);
        toast.error('Failed to update status');
        setMilestones(milestones);
      }
    },
    [milestones, persistMilestones]
  );

  const handleDeleteConfirm = useCallback(async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      const updated = milestones.filter((m) => m.id !== deleteTarget);
      await persistMilestones(updated);
      setMilestones(updated);
      toast.success('Milestone deleted');
      setDeleteTarget(null);
    } catch (err) {
      console.error(err);
      toast.error('Failed to delete milestone');
    } finally {
      setSaving(false);
    }
  }, [deleteTarget, milestones, persistMilestones]);

  const stats = useMemo(() => {
    const completed = milestones.filter((m) => m.completed).length;
    const pending = milestones.length - completed;
    const pct =
      milestones.length > 0
        ? Math.round((completed / milestones.length) * 100)
        : 0;
    return { completed, pending, total: milestones.length, pct };
  }, [milestones]);

  const selectedProject = useMemo(
    () => projects.find((p) => (p._id || p.id) === selectedProjectId),
    [projects, selectedProjectId]
  );

  const projectRouteKey = selectedProject?.slug || selectedProjectId;

  return (
    <div className='animate-fade-in space-y-4 md:space-y-6 pt-0 pb-6'>
      <PageHeader
        title='Milestone Tracker'
        subtitle='Track and evaluate key project deliverables and target deadlines'
        icon={Flag}
        badge={
          milestones.length > 0
            ? `${stats.completed}/${stats.total} Done`
            : undefined
        }
        actions={
          <div className='flex flex-wrap items-center gap-2 sm:gap-3 w-full sm:w-auto'>
            <div className='flex items-center gap-2 flex-1 sm:flex-none min-w-[160px]'>
              <span className='hidden text-xs font-semibold text-slate-500 dark:text-slate-400 sm:block'>
                Project:
              </span>
              <div className='relative w-full sm:w-auto'>
                <select
                  aria-label='Select Project'
                  value={selectedProjectId}
                  onChange={handleProjectChange}
                  disabled={projects.length === 0}
                  className='appearance-none w-full sm:w-auto truncate rounded-xl border border-gray-200 bg-white dark:bg-slate-900 py-2 pl-3 pr-9 text-xs font-semibold text-indigo-600 shadow-xs transition-all focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:border-slate-700 dark:bg-slate-800 dark:text-indigo-400 disabled:opacity-50'
                >
                  {projects.length === 0 ? (
                    <option value=''>No project found</option>
                  ) : (
                    projects.map((p) => (
                      <option key={p._id || p.id} value={p._id || p.id}>
                        {p.title}
                      </option>
                    ))
                  )}
                </select>
                <ChevronDown
                  size={14}
                  className='pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400'
                />
              </div>
            </div>

            {isStaff && selectedProjectId && (
              <button
                type='button'
                onClick={() => {
                  setEditingMilestone(null);
                  setShowModal(true);
                }}
                className='no-touch-target flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-indigo-700 transition-all'
              >
                <Plus size={15} />
                <span>New Milestone</span>
              </button>
            )}
          </div>
        }
      />

      {/* Mobile Quick Navigation Chips */}
      <div className='flex md:hidden items-center gap-2 overflow-x-auto no-scrollbar pb-0.5'>
        <button
          type='button'
          onClick={() => navigate('/timeline')}
          className='no-touch-target shrink-0 inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
        >
          <Clock size={12} /> Timeline
        </button>
        {isStaff && (
          <>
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
            {projectRouteKey && (
              <button
                type='button'
                onClick={() => navigate(`/timeline-editor/${projectRouteKey}`)}
                className='no-touch-target shrink-0 inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-[11px] font-semibold text-indigo-700 dark:border-indigo-900/50 dark:bg-indigo-950/50 dark:text-indigo-300'
              >
                <Edit size={12} /> Editor
              </button>
            )}
          </>
        )}
      </div>

      {/* Progress Summary Card */}
      {milestones.length > 0 && (
        <div className='rounded-2xl border border-slate-200 bg-white dark:bg-slate-900 p-3.5 md:p-4 shadow-xs md:shadow-sm dark:border-slate-800'>
          <div className='mb-2 flex items-center justify-between'>
            <span className='text-xs font-semibold text-slate-600 dark:text-slate-300'>
              Overall Progress
            </span>
            <span className='font-mono text-xs font-extrabold text-indigo-600 dark:text-indigo-400'>
              {stats.pct}%
            </span>
          </div>
          <div className='h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800'>
            <div
              className='h-full rounded-full bg-indigo-600 transition-all duration-700'
              style={{ width: `${stats.pct}%` }}
            />
          </div>
          <div className='mt-2.5 flex items-center justify-between text-[11px] sm:text-xs text-slate-500 dark:text-slate-400'>
            <span className='flex items-center gap-1.5'>
              <CheckCircle2 size={13} className='text-emerald-500' />{' '}
              {stats.completed} completed
            </span>
            <span className='flex items-center gap-1.5'>
              <Clock size={13} className='text-amber-500' /> {stats.pending}{' '}
              pending
            </span>
          </div>
        </div>
      )}

      {/* Content */}
      {loading ? (
        <>
          <Mobile3DLoader
            variant='timeline'
            message='Loading milestones...'
          />
          <div className='hidden md:flex flex-col items-center gap-3 rounded-2xl border border-slate-200 bg-white dark:bg-slate-900 p-14 md:p-20 text-center shadow-xs dark:border-slate-800'>
            <RefreshCw className='h-7 w-7 animate-spin text-indigo-500' />
            <p className='text-xs sm:text-sm text-slate-500 dark:text-slate-400'>
              Loading milestones...
            </p>
          </div>
        </>
      ) : error ? (
        <div className='flex flex-col items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-10 md:p-20 text-center dark:border-rose-900/30 dark:bg-rose-950/20'>
          <AlertCircle className='h-8 w-8 text-rose-500' />
          <p className='text-sm font-medium text-rose-600 dark:text-rose-400'>
            {error}
          </p>
          <button
            type='button'
            onClick={() => fetchMilestones(selectedProjectId)}
            className='no-touch-target rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700'
          >
            Retry
          </button>
        </div>
      ) : milestones.length === 0 ? (
        <div className='flex flex-col items-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-white dark:bg-slate-900 p-10 md:p-16 text-center shadow-xs dark:border-slate-700'>
          <div className='flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 dark:bg-indigo-900/20'>
            <Flag size={24} className='text-indigo-500' />
          </div>
          <div>
            <h3 className='mb-1 text-base font-bold text-gray-900 dark:text-white'>
              {projects.length === 0
                ? 'No Projects Found'
                : 'No Milestones Yet'}
            </h3>
            <p className='text-xs sm:text-sm text-gray-500 dark:text-slate-400'>
              {projects.length === 0
                ? 'Create a project first to start tracking milestones.'
                : isStaff
                  ? 'Add the first milestone to start tracking progress.'
                  : 'No milestones have been set for this project yet.'}
            </p>
          </div>
          {isStaff && projects.length > 0 && (
            <button
              type='button'
              onClick={() => {
                setEditingMilestone(null);
                setShowModal(true);
              }}
              className='no-touch-target mt-1 flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-indigo-700'
            >
              <Plus size={15} /> Create First Milestone
            </button>
          )}
        </div>
      ) : (
        <div className='space-y-3 md:space-y-4'>
          {milestones.map((milestone) => (
            <div
              key={milestone.id || milestone.name}
              className={`group relative overflow-hidden rounded-2xl border bg-white dark:bg-slate-900 p-3.5 md:p-6 shadow-xs md:shadow-sm transition-all hover:shadow-md ${
                milestone.completed
                  ? 'border-emerald-200 dark:border-emerald-900/50'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div
                className={`absolute left-0 top-0 h-full w-1 ${
                  milestone.completed
                    ? 'bg-emerald-500'
                    : 'bg-indigo-300 dark:bg-slate-600'
                }`}
              />

              <div className='pl-2.5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between'>
                <div className='flex-1 min-w-0'>
                  <div className='mb-1 flex flex-wrap items-center gap-2'>
                    <span className='text-[10px] font-bold uppercase tracking-wider text-indigo-500 dark:text-indigo-400'>
                      Milestone
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        milestone.completed
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200'
                          : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {milestone.completed ? 'Completed' : 'Pending'}
                    </span>
                  </div>

                  <h3 className='text-sm md:text-base font-bold text-gray-900 dark:text-white leading-snug'>
                    {milestone.name}
                  </h3>

                  {milestone.description && (
                    <p className='mt-1 text-xs md:text-sm leading-relaxed text-slate-500 dark:text-slate-400'>
                      {milestone.description}
                    </p>
                  )}

                  <div className='mt-2 flex items-center gap-1.5 text-[11px] md:text-xs text-slate-500 dark:text-slate-400'>
                    <Clock size={12} />
                    <span>
                      Due:{' '}
                      <span className='font-semibold text-slate-700 dark:text-slate-300'>
                        {milestone.dueDate}
                      </span>
                    </span>
                  </div>
                </div>

                <div className='flex shrink-0 items-center justify-between sm:justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 sm:pt-0 sm:border-0'>
                  <button
                    type='button'
                    onClick={() =>
                      navigate(`/projects/${projectRouteKey}`)
                    }
                    className='no-touch-target rounded-xl border border-slate-200 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 md:py-2 text-[11px] md:text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:border-slate-700'
                  >
                    View Project
                  </button>

                  {isStaff && (
                    <div className='flex items-center gap-1.5'>
                      <button
                        type='button'
                        onClick={() => handleToggleComplete(milestone.id)}
                        aria-label={
                          milestone.completed
                            ? 'Mark as Pending'
                            : 'Mark as Complete'
                        }
                        title={
                          milestone.completed
                            ? 'Mark as Pending'
                            : 'Mark as Complete'
                        }
                        className={`no-touch-target flex h-8 w-8 items-center justify-center rounded-xl transition-colors ${
                          milestone.completed
                            ? 'bg-emerald-100 text-emerald-600 hover:bg-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400'
                            : 'border border-slate-200 bg-white dark:bg-slate-800 text-slate-400 hover:border-emerald-300 hover:text-emerald-500 dark:border-slate-700'
                        }`}
                      >
                        <CheckCircle2 size={15} />
                      </button>

                      <button
                        type='button'
                        onClick={() => {
                          setEditingMilestone(milestone);
                          setShowModal(true);
                        }}
                        aria-label='Edit milestone'
                        title='Edit milestone'
                        className='no-touch-target flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700'
                      >
                        <Edit2 size={14} />
                      </button>

                      <button
                        type='button'
                        onClick={() => setDeleteTarget(milestone.id)}
                        aria-label='Delete milestone'
                        title='Delete milestone'
                        className='no-touch-target flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:border-rose-300 hover:text-rose-600 dark:border-slate-700'
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <MilestoneModal
          key={editingMilestone?.id || 'new-milestone'}
          isOpen={showModal}
          onClose={() => {
            setShowModal(false);
            setEditingMilestone(null);
          }}
          onSave={handleSaveMilestone}
          milestone={editingMilestone}
          saving={saving}
        />
      )}

      <DeleteModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        saving={saving}
      />
    </div>
  );
});

MilestoneTracker.displayName = 'MilestoneTracker';

export default MilestoneTracker;
