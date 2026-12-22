import { memo, useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FolderKanban,
  Plus,
  UserCheck,
  Users,
  ExternalLink,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import api from '../../../utils/api';
import { useAuth } from '../../../hooks/useAuth';
import {
  PageHeader,
  Card,
  SearchInput,
  StatusBadge,
  PrimaryButton,
  SecondaryButton,
  LoadingState,
  EmptyState,
} from './ui';

const GroupCard = memo(({ group }) => {
  const navigate = useNavigate();

  const title = group.name || group.title || 'Untitled Project Group';

  const guideName = group.guide
    ? typeof group.guide === 'object'
      ? group.guide.name || group.guide.email || 'Assigned Guide'
      : group.guide
    : 'Not Assigned';

  const membersList = Array.isArray(group.members)
    ? group.members
        .map((m) => (typeof m === 'object' ? m.name || m.email : m))
        .filter(Boolean)
        .join(', ')
    : 'No team members';

  return (
    <Card className='flex flex-col justify-between space-y-3.5 !p-4 md:!p-5'>
      <div className='flex items-start justify-between gap-2.5'>
        <div className='min-w-0 flex-1'>
          <h3 className='truncate text-sm md:text-base font-bold text-gray-900 dark:text-white'>
            {title}
          </h3>
          <div className='flex flex-wrap items-center gap-2 mt-1.5'>
            <StatusBadge status={group.status || 'assigned'} />
            <span className='text-[10px] font-bold uppercase text-gray-400 dark:text-gray-500'>
              {group.progress || 0}% Progress
            </span>
          </div>
        </div>
        <SecondaryButton
          size='sm'
          icon={ExternalLink}
          onClick={() =>
            navigate(
              `/projects/${group.slug || group.projectId || group.id || group._id}`
            )
          }
        >
          Details
        </SecondaryButton>
      </div>

      <div className='space-y-1.5 border-t border-gray-100 pt-3 dark:border-slate-700/60 text-xs'>
        <div className='flex items-center gap-2 text-gray-600 dark:text-gray-300'>
          <UserCheck
            size={14}
            className='text-indigo-500 dark:text-indigo-400 shrink-0'
          />
          <span className='truncate'>
            <strong className='font-semibold text-gray-800 dark:text-gray-200'>
              Guide:
            </strong>{' '}
            {guideName}
          </span>
        </div>
        <div className='flex items-center gap-2 text-gray-600 dark:text-gray-300'>
          <Users
            size={14}
            className='text-indigo-500 dark:text-indigo-400 shrink-0'
          />
          <span className='truncate'>
            <strong className='font-semibold text-gray-800 dark:text-gray-200'>
              Team:
            </strong>{' '}
            {membersList || 'No team members'}
          </span>
        </div>
      </div>

      <div className='border-t border-gray-100 pt-2.5 dark:border-slate-700'>
        <div className='h-1.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-slate-900'>
          <div
            className='h-full bg-indigo-600 dark:bg-indigo-500 transition-all duration-700 rounded-full'
            style={{ width: `${group.progress || 0}%` }}
          />
        </div>
      </div>
    </Card>
  );
});

GroupCard.displayName = 'GroupCard';

const ProjectGroupsList = memo(() => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');

  const fetchGroups = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get('/projects/groups');
      setGroups(Array.isArray(response?.data) ? response.data : []);
    } catch (err) {
      console.error('Failed to fetch project groups', err);
      setError('Unable to load project groups.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchGroups();
  }, [fetchGroups]);

  const filteredGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return groups;
    return groups.filter((g) => {
      const title = (g.name || g.title || '').toLowerCase();
      const guide = (
        typeof g.guide === 'object' ? g.guide?.name || '' : g.guide || ''
      ).toLowerCase();
      const memberMatch = Array.isArray(g.members)
        ? g.members.some((m) =>
            (typeof m === 'object' ? m.name || m.email || '' : String(m))
              .toLowerCase()
              .includes(q)
          )
        : false;
      return title.includes(q) || guide.includes(q) || memberMatch;
    });
  }, [groups, search]);

  const stats = useMemo(() => {
    const assigned = groups.filter((g) => Boolean(g.guide)).length;
    const avgProgress =
      groups.length > 0
        ? Math.round(
            groups.reduce((sum, g) => sum + (Number(g.progress) || 0), 0) /
              groups.length
          )
        : 0;
    return { total: groups.length, assigned, avgProgress };
  }, [groups]);

  return (
    <div className='space-y-4 md:space-y-6 pt-0 pb-6 animate-fade-in'>
      <PageHeader
        title='Project Groups'
        subtitle='Overview of collaborative project teams and faculty guides'
        icon={FolderKanban}
        badge={`${groups.length} Groups`}
        actions={
          isAdmin && (
            <PrimaryButton icon={Plus} onClick={() => navigate('/projects/new')}>
              Create Group
            </PrimaryButton>
          )
        }
      />

      {/* Compact Stats Strip */}
      <div className='grid grid-cols-3 gap-2 md:gap-4'>
        <div className='rounded-2xl border border-slate-200/80 bg-white p-2.5 md:p-4 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900'>
          <div className='font-mono text-lg md:text-2xl font-extrabold text-slate-900 dark:text-white'>
            {stats.total}
          </div>
          <div className='text-[10px] md:text-xs font-semibold text-slate-500 dark:text-slate-400'>
            Groups
          </div>
        </div>
        <div className='rounded-2xl border border-slate-200/80 bg-white p-2.5 md:p-4 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900'>
          <div className='font-mono text-lg md:text-2xl font-extrabold text-indigo-600 dark:text-indigo-400'>
            {stats.assigned}
          </div>
          <div className='text-[10px] md:text-xs font-semibold text-slate-500 dark:text-slate-400'>
            With Guide
          </div>
        </div>
        <div className='rounded-2xl border border-slate-200/80 bg-white p-2.5 md:p-4 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900'>
          <div className='font-mono text-lg md:text-2xl font-extrabold text-emerald-600 dark:text-emerald-400'>
            {stats.avgProgress}%
          </div>
          <div className='text-[10px] md:text-xs font-semibold text-slate-500 dark:text-slate-400'>
            Avg Done
          </div>
        </div>
      </div>

      {/* Search */}
      <Card className='!p-3 md:!p-4'>
        <SearchInput
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder='Search groups by project, guide, or member...'
        />
      </Card>

      {loading ? (
        <LoadingState message='Loading project groups...' />
      ) : error ? (
        <div className='flex flex-col items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50/70 p-10 text-center dark:border-rose-900/40 dark:bg-rose-950/20'>
          <AlertCircle className='h-7 w-7 text-rose-500' />
          <p className='text-sm font-semibold text-rose-700 dark:text-rose-300'>
            {error}
          </p>
          <button
            type='button'
            onClick={fetchGroups}
            className='no-touch-target inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white'
          >
            <RefreshCw size={14} /> Retry
          </button>
        </div>
      ) : filteredGroups.length === 0 ? (
        <EmptyState
          title='No Groups Found'
          description={
            search
              ? 'No groups match your search query.'
              : 'There are currently no project groups registered.'
          }
          icon={FolderKanban}
          {...(isAdmin &&
            !search && {
              actionText: 'Create Group',
              onAction: () => navigate('/projects/new'),
            })}
        />
      ) : (
        <div className='grid grid-cols-1 gap-3.5 md:gap-6 md:grid-cols-2 xl:grid-cols-3'>
          {filteredGroups.map((group) => (
            <GroupCard key={group.id || group._id} group={group} />
          ))}
        </div>
      )}
    </div>
  );
});

ProjectGroupsList.displayName = 'ProjectGroupsList';
export default ProjectGroupsList;
