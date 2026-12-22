import { useState, useEffect, useCallback, useMemo, memo } from 'react';
import { useNavigate, Outlet } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import meetingService from '../../../services/meetingService';
import { useAuth } from '../../../hooks/useAuth';
import Mobile3DLoader from '../../common/Mobile3DLoader';
import {
  List,
  Plus,
  Calendar,
  Clock,
  Users,
  User,
  Eye,
  Edit2,
  Trash2,
  FolderKanban,
  AlertCircle,
  RefreshCw,
  MapPin,
} from 'lucide-react';
import PageHeader from '../../common/PageHeader';
import SearchInput from '../../ui/SearchInput';
import '../../../assets/styles/meetings.css';

const TYPE_LABELS = {
  review: 'Project Review',
  project: 'Project Review',
  team: 'Team Sync',
  one_on_one: 'One-on-One',
  faculty: 'Faculty Meeting',
  client: 'Client Review',
};

const getStatusBadge = (status) => {
  switch (status) {
    case 'upcoming':
    case 'scheduled':
      return (
        <span className='inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800'>
          Upcoming
        </span>
      );
    case 'ongoing':
      return (
        <span className='inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 border border-amber-200 dark:border-amber-800 animate-pulse'>
          Ongoing
        </span>
      );
    case 'completed':
      return (
        <span className='inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'>
          Completed
        </span>
      );
    case 'cancelled':
      return (
        <span className='inline-flex items-center rounded-full bg-rose-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:bg-rose-900/30 dark:text-rose-400 border border-rose-200 dark:border-rose-800'>
          Cancelled
        </span>
      );
    default:
      return (
        <span className='inline-flex items-center rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300'>
          {status || 'Scheduled'}
        </span>
      );
  }
};

const MeetingCard = memo(
  ({ meeting, onView, onEdit, onDelete, currentUser }) => {
    const canManage = currentUser?.role === 'admin';

    return (
      <div className='flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 md:p-4 shadow-xs md:shadow-sm dark:border-slate-800 dark:bg-slate-900 transition-all hover:shadow-md'>
        <div className='flex items-start justify-between gap-2.5'>
          <button
            type='button'
            onClick={() => onView(meeting.id)}
            className='no-touch-target text-left min-w-0 flex-1'
          >
            <div className='text-sm md:text-[15px] font-bold md:font-black text-slate-900 dark:text-white leading-snug line-clamp-2'>
              {meeting.title}
            </div>
            <div className='text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 mt-0.5'>
              {TYPE_LABELS[meeting.type] || meeting.type || 'Sync Session'}
            </div>
          </button>
          <div className='shrink-0'>{getStatusBadge(meeting.status)}</div>
        </div>

        <div className='flex flex-col gap-1.5 rounded-xl bg-slate-50/80 p-2.5 md:p-3 dark:bg-slate-800/50 flex-1'>
          <div className='flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] md:text-[12px] font-semibold text-slate-700 dark:text-slate-300'>
            <span className='inline-flex items-center gap-1.5'>
              <Calendar size={13} className='text-slate-400 shrink-0' />
              {meeting.date
                ? new Date(meeting.date).toLocaleDateString(undefined, {
                    dateStyle: 'medium',
                  })
                : 'N/A'}
            </span>
            <span className='text-slate-300 dark:text-slate-600'>•</span>
            <span className='inline-flex items-center gap-1.5'>
              <Clock size={13} className='text-slate-400 shrink-0' />
              {meeting.time || 'TBD'}
            </span>
          </div>
          <div className='flex items-center gap-1.5 text-[11.5px] md:text-[12px] font-medium text-slate-600 dark:text-slate-300'>
            <User size={13} className='text-slate-400 shrink-0' />
            <span className='truncate'>
              {meeting.organizer?.name || 'Faculty Guide'}
            </span>
          </div>
          {meeting.project?.title && (
            <div className='flex items-center gap-1.5 text-[11.5px] md:text-[12px] font-medium text-slate-600 dark:text-slate-300'>
              <FolderKanban size={13} className='text-slate-400 shrink-0' />
              <span className='truncate'>{meeting.project.title}</span>
            </div>
          )}
          {meeting.location && (
            <div className='flex items-center gap-1.5 text-[11.5px] md:text-[12px] font-medium text-slate-500 dark:text-slate-400'>
              <MapPin size={13} className='text-slate-400 shrink-0' />
              <span className='truncate'>{meeting.location}</span>
            </div>
          )}
        </div>

        <div className='flex items-center justify-between pt-1'>
          <div className='flex items-center gap-1.5'>
            <Users size={13} className='text-indigo-500' />
            <span className='text-[11px] font-bold text-slate-600 dark:text-slate-300'>
              {Array.isArray(meeting.participants)
                ? meeting.participants.length
                : 0}{' '}
              Members
            </span>
          </div>
          <div className='flex items-center gap-1.5'>
            <button
              type='button'
              aria-label='View meeting details'
              onClick={() => onView(meeting.id)}
              className='no-touch-target flex h-8 w-8 md:h-9 md:w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600 transition-transform active:scale-95 dark:bg-slate-800 dark:text-slate-300'
            >
              <Eye size={15} />
            </button>
            {canManage && (
              <>
                <button
                  type='button'
                  aria-label='Edit meeting'
                  onClick={() => onEdit(meeting.id)}
                  className='no-touch-target flex h-8 w-8 md:h-9 md:w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 transition-transform active:scale-95 dark:bg-indigo-500/20 dark:text-indigo-400'
                >
                  <Edit2 size={15} />
                </button>
                <button
                  type='button'
                  aria-label='Delete meeting'
                  onClick={() => onDelete(meeting.id)}
                  className='no-touch-target flex h-8 w-8 md:h-9 md:w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-600 transition-transform active:scale-95 dark:bg-rose-500/20 dark:text-rose-400'
                >
                  <Trash2 size={15} />
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }
);

MeetingCard.displayName = 'MeetingCard';

const STATUS_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'ongoing', label: 'Ongoing' },
  { id: 'completed', label: 'Completed' },
  { id: 'cancelled', label: 'Cancelled' },
];

const MeetingList = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [meetings, setMeetings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const fetchMeetings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await meetingService.getAllMeetings();
      if (res?.success) {
        setMeetings(
          (res.data || []).map((m) => ({
            id: m._id || m.id,
            title: m.title,
            type: m.type,
            project: m.project,
            organizer: m.organizer,
            participants: m.participants || [],
            date: m.date,
            time: m.time,
            location: m.location,
            status: (m.status || 'scheduled').toLowerCase(),
            isActive: m.isActive !== false && m.status !== 'cancelled',
          }))
        );
      } else {
        setError(res?.message || 'Failed to load meetings');
      }
    } catch {
      setError('Unable to load meetings. Please check your connection.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchMeetings();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchMeetings]);

  const stats = useMemo(() => {
    const upcoming = meetings.filter(
      (m) => m.status === 'upcoming' || m.status === 'scheduled'
    ).length;
    const completed = meetings.filter((m) => m.status === 'completed').length;
    return { total: meetings.length, upcoming, completed };
  }, [meetings]);

  const filteredMeetings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return meetings.filter((m) => {
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'upcoming'
          ? m.status === 'upcoming' || m.status === 'scheduled'
          : m.status === statusFilter);
      const matchesQuery =
        !q ||
        m.title?.toLowerCase().includes(q) ||
        m.project?.title?.toLowerCase().includes(q) ||
        m.organizer?.name?.toLowerCase().includes(q) ||
        m.location?.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [meetings, searchQuery, statusFilter]);

  const handleView = useCallback(
    (id) => navigate(`/meetings/${id}`),
    [navigate]
  );
  const handleEdit = useCallback(
    (id) => navigate(`/meetings/${id}/edit`),
    [navigate]
  );
  const handleDelete = useCallback(async (id) => {
    if (!window.confirm('Are you sure you want to delete this meeting?'))
      return;
    const res = await meetingService.deleteMeeting(id);
    if (res?.success) {
      toast.success('Meeting deleted successfully');
      setMeetings((prev) => prev.filter((m) => m.id !== id));
    } else {
      toast.error(res?.message || 'Failed to delete meeting');
    }
  }, []);

  const canCreate = user?.role === 'admin';

  return (
    <div className='space-y-4 md:space-y-6 animate-fade-in pt-0 pb-4 md:pb-6'>
      <PageHeader
        title='Meeting Management'
        subtitle='Organize and monitor project review and synchronization sessions'
        icon={List}
        badge={`${meetings.length} Meetings`}
        actions={
          <div className='flex flex-wrap items-center gap-2'>
            <button
              type='button'
              onClick={() => navigate('/meetings/calendar')}
              className='no-touch-target flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 shadow-xs hover:bg-slate-50 dark:border-slate-700 transition-all'
            >
              <Calendar size={15} />
              <span>Calendar</span>
            </button>
            {canCreate && (
              <button
                type='button'
                onClick={() => navigate('/meetings/new')}
                className='no-touch-target flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 md:px-4 md:py-2.5 text-xs font-bold text-white shadow-xs hover:bg-indigo-700 transition-all'
              >
                <Plus size={15} />
                <span>Schedule Meeting</span>
              </button>
            )}
          </div>
        }
      />

      {/* Compact Stats Strip */}
      <div className='grid grid-cols-3 gap-2 md:gap-4'>
        <div className='rounded-2xl border border-slate-200/80 bg-white p-2.5 md:p-4 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900'>
          <div className='font-mono text-lg md:text-2xl font-extrabold text-slate-900 dark:text-white'>
            {stats.total}
          </div>
          <div className='text-[10px] md:text-xs font-semibold text-slate-500 dark:text-slate-400'>
            Total
          </div>
        </div>
        <div className='rounded-2xl border border-slate-200/80 bg-white p-2.5 md:p-4 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900'>
          <div className='font-mono text-lg md:text-2xl font-extrabold text-indigo-600 dark:text-indigo-400'>
            {stats.upcoming}
          </div>
          <div className='text-[10px] md:text-xs font-semibold text-slate-500 dark:text-slate-400'>
            Upcoming
          </div>
        </div>
        <div className='rounded-2xl border border-slate-200/80 bg-white p-2.5 md:p-4 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900'>
          <div className='font-mono text-lg md:text-2xl font-extrabold text-emerald-600 dark:text-emerald-400'>
            {stats.completed}
          </div>
          <div className='text-[10px] md:text-xs font-semibold text-slate-500 dark:text-slate-400'>
            Completed
          </div>
        </div>
      </div>

      {/* Search & Status Filter Chips */}
      <div className='rounded-2xl border border-slate-200/80 bg-white p-3 md:p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-2.5'>
        <SearchInput
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder='Search meetings by title, project, guide...'
        />
        <div className='flex items-center gap-1.5 overflow-x-auto no-scrollbar'>
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.id}
              type='button'
              onClick={() => setStatusFilter(f.id)}
              className={`no-touch-target shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold transition-all ${
                statusFilter === f.id
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Meeting Grid */}
      <div className='rounded-2xl md:border md:border-slate-200 md:bg-white md:dark:bg-slate-900 md:p-6 md:shadow-sm md:dark:border-slate-800'>
        <div className='hidden md:flex mb-5 items-center justify-between'>
          <div>
            <h2 className='text-lg font-bold text-slate-900 dark:text-white'>
              All Meeting Records
            </h2>
            <p className='text-xs text-slate-500 dark:text-slate-400'>
              Showing {filteredMeetings.length} of {meetings.length} meetings
            </p>
          </div>
          <button
            type='button'
            onClick={fetchMeetings}
            className='inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline'
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>

        <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-5'>
          {loading ? (
            <>
              <Mobile3DLoader
                variant='meetings'
                message='Loading meetings...'
                className='col-span-full'
              />
              <div className='col-span-full hidden md:flex flex-col items-center justify-center rounded-2xl border border-slate-200/80 bg-white py-12 px-4 text-center dark:border-slate-800 dark:bg-slate-900'>
                <RefreshCw className='h-6 w-6 animate-spin text-indigo-500' />
                <span className='mt-3 text-xs font-semibold text-slate-500'>
                  Loading meetings...
                </span>
              </div>
            </>
          ) : error ? (
            <div className='col-span-full flex flex-col items-center justify-center gap-3 rounded-2xl border border-rose-200 bg-rose-50/70 py-10 px-4 text-center dark:border-rose-900/40 dark:bg-rose-950/20'>
              <AlertCircle className='h-7 w-7 text-rose-500' />
              <span className='text-xs font-semibold text-rose-600 dark:text-rose-300'>
                {error}
              </span>
              <button
                type='button'
                onClick={fetchMeetings}
                className='no-touch-target inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white'
              >
                <RefreshCw size={13} /> Retry
              </button>
            </div>
          ) : filteredMeetings.length === 0 ? (
            <div className='col-span-full flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white py-12 px-4 text-center dark:border-slate-700 dark:bg-slate-900'>
              <Calendar className='mb-3 h-9 w-9 text-slate-300 dark:text-slate-600' />
              <span className='text-sm font-bold text-slate-700 dark:text-slate-300'>
                No meetings found
              </span>
              <span className='mt-1 text-xs text-slate-500 dark:text-slate-400'>
                {searchQuery || statusFilter !== 'all'
                  ? 'Try adjusting your search or filter.'
                  : 'No meetings have been scheduled yet.'}
              </span>
            </div>
          ) : (
            filteredMeetings.map((meeting) => (
              <MeetingCard
                key={meeting.id}
                meeting={meeting}
                onView={handleView}
                onEdit={handleEdit}
                onDelete={handleDelete}
                currentUser={user}
              />
            ))
          )}
        </div>
      </div>
      <Outlet />
    </div>
  );
};

MeetingList.displayName = 'MeetingList';
export default MeetingList;
