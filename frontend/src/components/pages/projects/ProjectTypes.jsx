import { memo, useMemo, useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import {
  FolderKanban,
  Plus,
  Trash2 as TrashIcon,
  Calendar as CalendarIcon,
  Users as UsersIcon,
  ChevronRight as ChevronRightIcon,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import api from '../../../utils/api';
import {
  PageHeader,
  Card,
  Badge,
  StatusBadge,
  SearchInput,
  PrimaryButton,
  IconButton,
  LoadingState,
  EmptyState,
  ConfirmationModal,
} from './ui';

const ProjectArchitectureCard = memo(({ architecture, onEdit, onDelete }) => (
  <Card className='flex flex-col justify-between space-y-3.5 !p-4 md:!p-5'>
    <div>
      <div className='mb-2.5 flex items-start justify-between gap-2.5'>
        <div className='flex-1 min-w-0'>
          <div className='mb-1 flex flex-wrap items-center gap-2'>
            <h3 className='text-sm md:text-base font-bold leading-tight text-gray-900 dark:text-white'>
              {architecture.name}
            </h3>
            <StatusBadge status={architecture.status || 'Active'} />
          </div>
          <Badge variant='indigo' className='!px-2 !py-0.5 mt-0.5'>
            {architecture.category || 'General'}
          </Badge>
        </div>

        <IconButton
          icon={TrashIcon}
          variant='danger'
          title='Delete Architecture'
          onClick={() => onDelete(architecture._id || architecture.id)}
        />
      </div>

      <p className='line-clamp-2 text-xs text-gray-500 dark:text-gray-400 leading-relaxed'>
        {architecture.description}
      </p>
    </div>

    <div>
      <div className='grid grid-cols-2 gap-3 border-t border-gray-100 pt-3 dark:border-slate-700'>
        <div className='flex items-center gap-2'>
          <CalendarIcon
            size={14}
            className='text-gray-400 dark:text-gray-500 shrink-0'
          />
          <div className='flex flex-col min-w-0'>
            <span className='text-[9.5px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500'>
              Timeline
            </span>
            <span className='truncate text-xs font-semibold text-gray-700 dark:text-gray-300'>
              {architecture.duration}
            </span>
          </div>
        </div>

        <div className='flex items-center gap-2'>
          <UsersIcon
            size={14}
            className='text-gray-400 dark:text-gray-500 shrink-0'
          />
          <div className='flex flex-col min-w-0'>
            <span className='text-[9.5px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500'>
              Team Size
            </span>
            <span className='truncate text-xs font-semibold text-gray-700 dark:text-gray-300'>
              {architecture.maxStudents} Students
            </span>
          </div>
        </div>
      </div>

      <div className='mt-3 flex justify-end border-t border-gray-100 pt-2.5 dark:border-slate-700'>
        <button
          type='button'
          onClick={() => onEdit(architecture._id || architecture.id)}
          className='no-touch-target flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 transition-all'
        >
          Manage Configuration <ChevronRightIcon size={14} />
        </button>
      </div>
    </div>
  </Card>
));

ProjectArchitectureCard.displayName = 'ProjectArchitectureCard';

const ProjectArchitecturesList = memo(() => {
  const navigate = useNavigate();
  const [architectures, setArchitectures] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('All');
  const [architectureToDelete, setArchitectureToDelete] = useState(null);

  const fetchArchitectures = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.get('/projects/types');
      const rawData = response?.data ?? response;
      const typesList = Array.isArray(rawData)
        ? rawData
        : Array.isArray(rawData?.data)
          ? rawData.data
          : [];

      setArchitectures(typesList);
    } catch (err) {
      console.error('Failed to fetch project types', err);
      setError('Unable to load project types from the server.');
      setArchitectures([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchArchitectures();
  }, [fetchArchitectures]);

  const filteredArchitectures = useMemo(() => {
    const query = searchQuery.toLowerCase();
    return architectures.filter((a) => {
      const matchesSearch =
        (a.name || '').toLowerCase().includes(query) ||
        (a.description || '').toLowerCase().includes(query);
      const matchesFilter =
        filterCategory === 'All' || a.category === filterCategory;
      return matchesSearch && matchesFilter;
    });
  }, [architectures, searchQuery, filterCategory]);

  const categories = useMemo(() => {
    const cats = new Set(architectures.map((a) => a.category).filter(Boolean));
    return ['All', ...Array.from(cats)];
  }, [architectures]);

  const handleEdit = useCallback(
    (id) => {
      if (!id) {
        toast.error('Invalid Architecture ID');
        return;
      }
      navigate(`/project-types/${id}/edit`);
    },
    [navigate]
  );

  const confirmDelete = useCallback(async () => {
    if (!architectureToDelete) return;
    const toastId = toast.loading('Deleting project type...');
    try {
      const res = await api.delete(`/projects/types/${architectureToDelete}`);
      if (res?.success) {
        toast.success('Project type deleted', { id: toastId });
        fetchArchitectures();
      } else {
        toast.error(res?.message || 'Deletion failed', { id: toastId });
      }
    } catch {
      toast.error('Error occurred while deleting', { id: toastId });
    } finally {
      setArchitectureToDelete(null);
    }
  }, [architectureToDelete, fetchArchitectures]);

  return (
    <div className='space-y-4 md:space-y-6 pt-0 pb-6 animate-fade-in'>
      <PageHeader
        title='Project Types'
        subtitle='Manage project classification templates and team limits'
        icon={FolderKanban}
        badge={`${architectures.length} Types`}
        actions={
          <PrimaryButton
            icon={Plus}
            onClick={() => navigate('/project-types/new')}
          >
            New Definition
          </PrimaryButton>
        }
      />

      <Card className='flex flex-col items-stretch md:items-center gap-3 md:flex-row !p-3 md:!p-4'>
        <SearchInput
          placeholder='Search definitions...'
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className='flex-1 w-full'
        />
        {categories.length > 1 && (
          <div className='flex flex-nowrap md:flex-wrap overflow-x-auto no-scrollbar gap-1.5 md:gap-2 w-full md:w-auto'>
            {categories.map((cat) => (
              <button
                key={cat}
                type='button'
                onClick={() => setFilterCategory(cat)}
                className={`no-touch-target shrink-0 rounded-full md:rounded-xl px-3 md:px-3.5 py-1.5 md:py-2 text-[11px] md:text-xs font-bold transition-all ${
                  filterCategory === cat
                    ? 'bg-indigo-600 dark:bg-indigo-500 text-white shadow-xs'
                    : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
      </Card>

      {loading ? (
        <LoadingState message='Loading project types...' />
      ) : error ? (
        <div className='flex flex-col items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50/70 p-10 text-center dark:border-rose-900/40 dark:bg-rose-950/20'>
          <AlertCircle className='h-8 w-8 text-rose-500' />
          <p className='text-sm font-semibold text-rose-700 dark:text-rose-300'>
            {error}
          </p>
          <button
            type='button'
            onClick={fetchArchitectures}
            className='no-touch-target inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white'
          >
            <RefreshCw size={14} /> Retry
          </button>
        </div>
      ) : (
        <div className='grid grid-cols-1 gap-3.5 md:gap-6 md:grid-cols-2 lg:grid-cols-3'>
          {filteredArchitectures.length > 0 ? (
            filteredArchitectures.map((arch) => (
              <ProjectArchitectureCard
                key={arch._id || arch.id}
                architecture={arch}
                onEdit={handleEdit}
                onDelete={(id) => setArchitectureToDelete(id)}
              />
            ))
          ) : (
            <div className='col-span-full'>
              <EmptyState
                title='No Project Types Found'
                description={
                  architectures.length === 0
                    ? 'Create your first project type definition to configure academic classifications.'
                    : 'No project architecture definitions match your criteria.'
                }
                icon={FolderKanban}
                actionText='New Definition'
                onAction={() => navigate('/project-types/new')}
              />
            </div>
          )}
        </div>
      )}

      <ConfirmationModal
        isOpen={Boolean(architectureToDelete)}
        onClose={() => setArchitectureToDelete(null)}
        onConfirm={confirmDelete}
        title='Delete Project Definition'
        message='Are you sure you want to delete this project architecture definition?'
        isDanger
        confirmText='Delete'
      />
    </div>
  );
});

ProjectArchitecturesList.displayName = 'ProjectArchitecturesList';
export default ProjectArchitecturesList;
