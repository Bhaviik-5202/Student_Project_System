import { useCallback, useState, useEffect, memo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import Mobile3DLoader from '../../common/Mobile3DLoader';
import {
  Save,
  ChevronDown,
  Plus,
  Info,
  History,
  Check,
  Trash2,
  Edit,
  ArrowLeft,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import PageHeader from '../../common/PageHeader';
import timelineService from '../../../services/timelineService';
import projectService from '../../../services/projectService';

const formatSafeDate = (raw) => {
  if (!raw) return 'TBD';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return 'TBD';
  return d.toLocaleDateString();
};

const TimelineEditor = memo(() => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [timeline, setTimeline] = useState({
    project: '',
    milestones: [],
  });
  const [fetching, setFetching] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const [newMilestone, setNewMilestone] = useState({
    title: '',
    dueDate: '',
    description: '',
  });

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const response = await projectService.getAllProjects({ limit: 100 });
        const list = Array.isArray(response?.projects) ? response.projects : [];
        setProjects(list);

        if (list.length === 0) {
          setFetching(false);
          return;
        }

        if (id) {
          const foundProject = list.find(
            (p) => (p._id || p.id) === id || p.slug === id
          );
          setSelectedProjectId(
            foundProject
              ? foundProject._id || foundProject.id
              : list[0]._id || list[0].id
          );
        } else {
          setSelectedProjectId(list[0]._id || list[0].id);
        }
      } catch (err) {
        console.error('Failed to fetch projects', err);
        setError('Could not load projects.');
        setFetching(false);
      }
    };
    fetchProjects();
  }, [id]);

  const fetchTimeline = useCallback(async (projectId) => {
    if (!projectId) return;
    setFetching(true);
    setError(null);
    try {
      const response = await timelineService.getByProject(projectId);
      if (response?.success && Array.isArray(response.data) && response.data.length > 0) {
        setTimeline(response.data[0]);
      } else if (response && !response.success) {
        setError(response.message || 'Failed to load timeline.');
        setTimeline({ project: projectId, milestones: [] });
      } else {
        setTimeline({ project: projectId, milestones: [] });
      }
    } catch (err) {
      console.error('Failed to fetch timeline data', err);
      setError('Could not load timeline data.');
    } finally {
      setFetching(false);
    }
  }, []);

  useEffect(() => {
    if (selectedProjectId) {
      fetchTimeline(selectedProjectId);
    }
  }, [selectedProjectId, fetchTimeline]);

  const handleProjectChange = (e) => {
    const newId = e.target.value;
    const project = projects.find((p) => (p._id || p.id) === newId);
    if (project) {
      navigate(`/timeline-editor/${project.slug || newId}`);
    } else {
      setSelectedProjectId(newId);
    }
  };

  const handleNewMilestoneChange = useCallback((e) => {
    const { name, value } = e.target;
    setNewMilestone((prev) => ({ ...prev, [name]: value }));
  }, []);

  const addMilestone = useCallback(() => {
    if (!newMilestone.title.trim() || !newMilestone.dueDate) {
      toast.error('Title and Due Date are required for a milestone');
      return;
    }

    const tempId = `temp-${Date.now()}`;
    setTimeline((prev) => ({
      ...prev,
      milestones: [
        ...prev.milestones,
        {
          ...newMilestone,
          title: newMilestone.title.trim(),
          description: newMilestone.description.trim(),
          _id: tempId,
          completed: false,
        },
      ],
    }));
    setNewMilestone({ title: '', dueDate: '', description: '' });
    toast.success('Milestone added (remember to save)');
  }, [newMilestone]);

  const removeMilestone = useCallback((mid) => {
    setTimeline((prev) => ({
      ...prev,
      milestones: prev.milestones.filter((m) => (m._id || m.id) !== mid),
    }));
    toast.success('Milestone removed');
  }, []);

  const toggleMilestoneStatus = useCallback((mid) => {
    setTimeline((prev) => ({
      ...prev,
      milestones: prev.milestones.map((m) =>
        (m._id || m.id) === mid ? { ...m, completed: !m.completed } : m
      ),
    }));
  }, []);

  const saveTimeline = useCallback(async () => {
    if (!selectedProjectId) {
      toast.error('Please select a project first');
      return;
    }

    setLoading(true);
    try {
      const cleanedMilestones = timeline.milestones.map((m) => {
        const { _id, ...rest } = m;
        if (_id && /^[0-9a-fA-F]{24}$/.test(String(_id))) {
          return { _id, ...rest };
        }
        return rest;
      });

      const response = timeline._id
        ? await timelineService.update(timeline._id, {
            milestones: cleanedMilestones,
          })
        : await timelineService.create({
            project: selectedProjectId,
            milestones: cleanedMilestones,
          });

      if (response?.success) {
        toast.success('Timeline saved successfully');
        navigate('/timeline');
      } else {
        toast.error(response?.message || 'Failed to save timeline');
      }
    } catch (err) {
      toast.error('Failed to save timeline');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [timeline, selectedProjectId, navigate]);

  return (
    <div className='space-y-4 md:space-y-6 animate-fade-in pt-0 pb-6'>
      <PageHeader
        title='Timeline Editor'
        subtitle='Configure milestones, deadlines, and project phase trajectories'
        icon={Edit}
        actions={
          <div className='flex flex-wrap items-center gap-2 sm:gap-3 w-full sm:w-auto'>
            <button
              type='button'
              onClick={() => navigate('/timeline')}
              className='no-touch-target flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-bold text-gray-700 dark:text-gray-200 shadow-xs hover:bg-gray-50 dark:hover:bg-slate-800 dark:border-slate-700 transition-all'
            >
              <ArrowLeft size={15} />
              <span>Overview</span>
            </button>
            {projects.length > 0 && (
              <div className='relative flex-1 min-w-[140px] sm:flex-none'>
                <select
                  aria-label='Select Project'
                  value={selectedProjectId}
                  onChange={handleProjectChange}
                  className='w-full appearance-none truncate rounded-xl border border-gray-200 bg-white dark:bg-slate-900 pl-3 pr-9 py-2 text-xs font-bold text-indigo-600 shadow-xs focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-indigo-400'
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
            <button
              type='button'
              onClick={saveTimeline}
              disabled={loading || !selectedProjectId}
              className='no-touch-target flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-indigo-700 transition-all disabled:opacity-50'
            >
              <Save size={15} />
              <span>{loading ? 'Saving...' : 'Save Timeline'}</span>
            </button>
          </div>
        }
      />

      {fetching ? (
        <>
          <Mobile3DLoader
            variant='timeline'
            message='Loading timeline data...'
          />
          <div className='hidden md:flex flex-col items-center gap-3 rounded-2xl border border-slate-200 bg-white dark:bg-slate-900 p-14 md:p-20 text-center shadow-xs dark:border-slate-800'>
            <RefreshCw className='h-7 w-7 animate-spin text-indigo-600' />
            <p className='text-xs sm:text-sm text-slate-500 dark:text-slate-400'>
              Loading timeline data...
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
            onClick={() => fetchTimeline(selectedProjectId)}
            className='no-touch-target inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white'
          >
            <RefreshCw size={14} /> Retry
          </button>
        </div>
      ) : projects.length === 0 ? (
        <div className='rounded-2xl border border-dashed border-slate-300 bg-white p-10 md:p-16 text-center dark:border-slate-700 dark:bg-slate-900'>
          <History className='mx-auto mb-3 h-10 w-10 text-slate-300 dark:text-slate-600' />
          <h3 className='text-base font-bold text-slate-900 dark:text-white'>
            No Projects Available
          </h3>
          <p className='mx-auto mt-1 max-w-xs text-xs text-slate-500 dark:text-slate-400'>
            Create a project first before configuring its timeline.
          </p>
        </div>
      ) : (
        <div className='grid grid-cols-1 gap-4 md:gap-6 lg:grid-cols-3'>
          {/* Add Milestone Panel */}
          <div className='space-y-4 md:space-y-6 lg:col-span-1'>
            <div className='rounded-2xl border border-slate-200 bg-white dark:bg-slate-900 p-4 md:p-6 shadow-xs md:shadow-sm dark:border-slate-800'>
              <h3 className='mb-4 border-b border-slate-100 pb-2 text-xs sm:text-sm font-bold uppercase tracking-wider text-gray-900 dark:text-white dark:border-slate-800'>
                Add Milestone
              </h3>
              <div className='space-y-3.5'>
                <div>
                  <label className='mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300'>
                    Milestone Title <span className='text-rose-500'>*</span>
                  </label>
                  <input
                    type='text'
                    name='title'
                    placeholder='e.g. Beta Launch'
                    className='w-full rounded-xl border border-gray-200 bg-gray-50 dark:bg-slate-800 px-3 py-2 text-sm font-medium outline-none transition-all placeholder:text-gray-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:text-white'
                    value={newMilestone.title}
                    onChange={handleNewMilestoneChange}
                  />
                </div>
                <div>
                  <label className='mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300'>
                    Due Date <span className='text-rose-500'>*</span>
                  </label>
                  <input
                    type='date'
                    name='dueDate'
                    className='w-full rounded-xl border border-gray-200 bg-gray-50 dark:bg-slate-800 px-3 py-2 text-sm font-medium outline-none transition-all focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:text-white'
                    value={newMilestone.dueDate}
                    onChange={handleNewMilestoneChange}
                  />
                </div>
                <div>
                  <label className='mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300'>
                    Description
                  </label>
                  <textarea
                    name='description'
                    rows='3'
                    placeholder='What must be achieved?'
                    className='w-full resize-none rounded-xl border border-gray-200 bg-gray-50 dark:bg-slate-800 px-3 py-2 text-sm font-medium outline-none transition-all placeholder:text-gray-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:text-white'
                    value={newMilestone.description}
                    onChange={handleNewMilestoneChange}
                  />
                </div>
                <button
                  type='button'
                  onClick={addMilestone}
                  className='no-touch-target flex w-full items-center justify-center gap-1.5 rounded-xl bg-gray-900 py-2.5 text-xs font-bold tracking-wider text-white transition-all hover:opacity-90 active:scale-[0.99] dark:bg-indigo-600'
                >
                  <Plus size={15} />
                  <span>Add to Manifest</span>
                </button>
              </div>
            </div>

            <div className='rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4 md:p-5 dark:border-slate-800 dark:bg-indigo-950/20'>
              <h4 className='mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400'>
                <Info size={13} /> Note
              </h4>
              <p className='text-xs leading-relaxed text-slate-600 dark:text-slate-400'>
                Staged milestones are only saved after clicking{' '}
                <strong>Save Timeline</strong>. Existing sprints are preserved.
              </p>
            </div>
          </div>

          {/* Milestones Manifest */}
          <div className='space-y-4 lg:col-span-2'>
            <div className='md:min-h-[460px] rounded-2xl border border-slate-200 bg-white dark:bg-slate-900 p-4 md:p-6 shadow-xs md:shadow-sm dark:border-slate-800'>
              <div className='mb-4 md:mb-6 flex items-center justify-between gap-3'>
                <h3 className='text-xs sm:text-sm font-bold uppercase tracking-wider text-gray-900 dark:text-white shrink-0'>
                  Phase Manifest ({timeline.milestones.length})
                </h3>
                <div className='h-px flex-1 bg-slate-100 dark:bg-slate-800' />
              </div>

              {timeline.milestones.length === 0 ? (
                <div className='flex flex-col items-center justify-center py-12 md:py-20 text-center'>
                  <History size={32} className='mb-3 text-slate-300 dark:text-slate-600' />
                  <h4 className='mb-1 text-sm font-bold text-gray-900 dark:text-white'>
                    No Milestones Staged
                  </h4>
                  <p className='max-w-xs text-xs leading-relaxed text-slate-500 dark:text-slate-400'>
                    Add your first milestone to begin planning this project
                    timeline.
                  </p>
                </div>
              ) : (
                <div className='space-y-2.5 md:space-y-4'>
                  {timeline.milestones.map((m, i) => (
                    <div
                      key={m._id || m.id || i}
                      className='rounded-xl border border-slate-200/80 bg-slate-50/70 dark:bg-slate-800/40 p-3.5 md:p-5 transition-all hover:border-indigo-500/30 dark:border-slate-700/70'
                    >
                      <div className='flex items-start justify-between gap-3'>
                        <div className='flex flex-1 min-w-0 items-start gap-3'>
                          <button
                            type='button'
                            aria-label={
                              m.completed ? 'Mark incomplete' : 'Mark complete'
                            }
                            onClick={() => toggleMilestoneStatus(m._id || m.id)}
                            className={`no-touch-target mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition-all ${
                              m.completed
                                ? 'border-emerald-500 bg-emerald-500 text-white'
                                : 'border-slate-300 bg-white text-transparent hover:border-indigo-500 dark:border-slate-600 dark:bg-slate-800'
                            }`}
                          >
                            <Check size={13} />
                          </button>
                          <div className='flex-1 min-w-0'>
                            <div className='mb-1 flex items-center gap-2'>
                              <h4
                                className={`text-sm md:text-base font-bold leading-snug ${m.completed ? 'text-gray-400 line-through' : 'text-gray-900 dark:text-white'}`}
                              >
                                {m.title}
                              </h4>
                              <span className='shrink-0 text-[10px] font-bold text-indigo-500/70'>
                                #{i + 1}
                              </span>
                            </div>
                            <div className='flex flex-wrap items-center gap-x-3 gap-y-1'>
                              <span className='text-[11px] font-semibold tabular-nums text-slate-500 dark:text-slate-400'>
                                Due: {formatSafeDate(m.dueDate)}
                              </span>
                              <span
                                className={`text-[11px] font-bold ${m.completed ? 'text-emerald-600 dark:text-emerald-400' : 'text-indigo-600 dark:text-indigo-400'}`}
                              >
                                {m.completed ? 'Completed' : 'Scheduled'}
                              </span>
                            </div>
                            {m.description && (
                              <p className='mt-2 border-l-2 border-slate-200 pl-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400 dark:border-slate-700'>
                                {m.description}
                              </p>
                            )}
                          </div>
                        </div>

                        <button
                          type='button'
                          aria-label='Remove milestone'
                          onClick={() => removeMilestone(m._id || m.id)}
                          className='no-touch-target flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-400 transition-all hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:hover:bg-rose-950/40'
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
});

TimelineEditor.displayName = 'TimelineEditor';

export default TimelineEditor;
