import { useState, useEffect, useMemo, useCallback, memo } from 'react';
import Mobile3DLoader from '../../common/Mobile3DLoader';
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Clock,
  FolderKanban,
  MapPin,
  Plus,
  List,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import meetingService from '../../../services/meetingService';
import { useAuth } from '../../../hooks/useAuth';
import PageHeader from '../../common/PageHeader';
import '../../../assets/styles/meetings.css';

const STATUS_META = {
  upcoming: {
    dot: 'bg-blue-500',
    pill: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30',
  },
  scheduled: {
    dot: 'bg-indigo-500',
    pill: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30',
  },
  ongoing: {
    dot: 'bg-amber-500',
    pill: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
  },
  completed: {
    dot: 'bg-emerald-500',
    pill: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
  },
  cancelled: {
    dot: 'bg-rose-500',
    pill: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30',
  },
};

function statusStyle(status) {
  return STATUS_META[String(status || 'scheduled').toLowerCase()] || STATUS_META.scheduled;
}

const MeetingCardItem = ({ m, onOpen }) => {
  const st = statusStyle(m.status);
  const projTitle =
    m.project && typeof m.project === 'object' ? m.project.title : null;
  return (
    <button
      type='button'
      onClick={() => onOpen(m._id || m.id)}
      className='no-touch-target w-full rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 text-left transition-colors hover:border-indigo-300 hover:bg-indigo-50/40 dark:border-slate-800 dark:bg-slate-800/50 dark:hover:border-indigo-500/40 space-y-1.5'
    >
      <div className='flex items-start justify-between gap-2'>
        <p className='text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-snug'>
          {m.title}
        </p>
        <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[9.5px] font-bold uppercase ${st.pill}`}>
          {m.status || 'Scheduled'}
        </span>
      </div>
      <div className='flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600 dark:text-slate-300'>
        <span className='inline-flex items-center gap-1'>
          <Clock size={12} className='text-indigo-500' /> {m.time || 'TBD'}
        </span>
        {m.location && (
          <span className='inline-flex items-center gap-1 truncate max-w-[220px]'>
            <MapPin size={12} className='text-indigo-500' /> {m.location}
          </span>
        )}
        {projTitle && (
          <span className='inline-flex items-center gap-1 truncate max-w-[220px] font-semibold text-purple-700 dark:text-purple-300'>
            <FolderKanban size={12} /> {projTitle}
          </span>
        )}
      </div>
    </button>
  );
};

const MeetingCalendar = memo(() => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const canSchedule = user?.role === 'admin';

  const [viewMode, setViewMode] = useState('month'); // 'month' | 'week' | 'day'
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [meetings, setMeetings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchMeetings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await meetingService.getAllMeetings();
      if (res?.success) {
        setMeetings(Array.isArray(res.data) ? res.data : []);
      } else {
        setError(res?.message || 'Failed to load meetings');
      }
    } catch {
      setError('Unable to load calendar schedule.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMeetings();
  }, [fetchMeetings]);

  const getMeetingsForDate = useCallback(
    (date) => {
      const key = date.toDateString();
      return meetings.filter((m) => {
        if (!m.date) return false;
        return new Date(m.date).toDateString() === key;
      });
    },
    [meetings]
  );

  const daysInMonth = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const days = [];
    const prevMonthLastDay = new Date(year, month, 0).getDate();
    for (let i = firstDay - 1; i >= 0; i--) {
      days.push({
        day: prevMonthLastDay - i,
        month: 'prev',
        date: new Date(year, month - 1, prevMonthLastDay - i),
      });
    }
    const lastDay = new Date(year, month + 1, 0).getDate();
    for (let i = 1; i <= lastDay; i++) {
      days.push({ day: i, month: 'curr', date: new Date(year, month, i) });
    }
    const remainingDays = 42 - days.length;
    for (let i = 1; i <= remainingDays; i++) {
      days.push({ day: i, month: 'next', date: new Date(year, month + 1, i) });
    }
    return days;
  }, [currentDate]);

  const weekDays = useMemo(() => {
    const base = new Date(selectedDate);
    const start = new Date(base.getFullYear(), base.getMonth(), base.getDate() - base.getDay());
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  }, [selectedDate]);

  const selectedDayMeetings = useMemo(
    () => getMeetingsForDate(selectedDate),
    [getMeetingsForDate, selectedDate]
  );

  const shiftPeriod = (offset) => {
    if (viewMode === 'month') {
      setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + offset, 1));
    } else if (viewMode === 'week') {
      const next = new Date(selectedDate);
      next.setDate(next.getDate() + offset * 7);
      setSelectedDate(next);
      setCurrentDate(new Date(next.getFullYear(), next.getMonth(), 1));
    } else {
      const next = new Date(selectedDate);
      next.setDate(next.getDate() + offset);
      setSelectedDate(next);
      setCurrentDate(new Date(next.getFullYear(), next.getMonth(), 1));
    }
  };

  const handleGoToday = () => {
    const now = new Date();
    setCurrentDate(now);
    setSelectedDate(now);
  };

  const headingLabel =
    viewMode === 'month'
      ? `${currentDate.toLocaleString('default', { month: 'long' })} ${currentDate.getFullYear()}`
      : viewMode === 'week'
        ? `${weekDays[0].toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} – ${weekDays[6].toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}`
        : selectedDate.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

  const todayStr = new Date().toDateString();

  return (
    <div className='space-y-4 md:space-y-6 animate-fade-in pt-0 pb-6'>
      <PageHeader
        title='Meeting Calendar'
        subtitle='Browse scheduled meetings across Month, Week, and Day views.'
        icon={CalendarIcon}
        badge={`${meetings.length} Meetings`}
        actions={
          <div className='flex flex-wrap items-center gap-2'>
            <button
              type='button'
              onClick={() => navigate('/meetings')}
              className='no-touch-target flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 shadow-xs hover:bg-slate-50 dark:border-slate-700 transition-all'
            >
              <List className='h-4 w-4' />
              <span>List View</span>
            </button>
            {canSchedule && (
              <button
                type='button'
                onClick={() => navigate('/meetings/new')}
                className='no-touch-target flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 md:px-4 md:py-2.5 text-xs font-bold text-white shadow-xs hover:bg-indigo-700 transition-all'
              >
                <Plus className='h-4 w-4' />
                <span>Schedule Meeting</span>
              </button>
            )}
          </div>
        }
      />

      {error ? (
        <div className='flex flex-col items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50/70 p-10 text-center dark:border-rose-900/40 dark:bg-rose-950/20'>
          <AlertCircle className='h-7 w-7 text-rose-500' />
          <p className='text-sm font-semibold text-rose-700 dark:text-rose-300'>{error}</p>
          <button
            type='button'
            onClick={fetchMeetings}
            className='no-touch-target inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white'
          >
            <RefreshCw size={13} /> Retry
          </button>
        </div>
      ) : (
        <>
          <div className='meeting-card !rounded-2xl md:!rounded-xl'>
            {/* Controls + View Switcher */}
            <div className='meeting-card-header !p-3.5 md:!p-5 flex-wrap gap-3'>
              <div className='min-w-0'>
                <h2 className='truncate text-base md:text-lg font-extrabold text-slate-900 dark:text-white'>
                  {headingLabel}
                </h2>
                <div className='mt-1.5 flex flex-wrap items-center gap-3 text-[10.5px] font-semibold text-slate-500 dark:text-slate-400'>
                  {['upcoming', 'ongoing', 'completed', 'cancelled'].map((s) => (
                    <span key={s} className='inline-flex items-center gap-1 capitalize'>
                      <span className={`h-2 w-2 rounded-full ${STATUS_META[s].dot}`} />
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              <div className='flex flex-wrap items-center gap-2'>
                <div className='inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-700 dark:bg-slate-800'>
                  {['month', 'week', 'day'].map((m) => (
                    <button
                      key={m}
                      type='button'
                      onClick={() => setViewMode(m)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-bold capitalize transition-colors ${
                        viewMode === m
                          ? 'bg-white text-indigo-600 shadow-xs dark:bg-slate-900 dark:text-indigo-400'
                          : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
                <div className='flex items-center gap-1'>
                  <button
                    type='button'
                    aria-label='Previous period'
                    onClick={() => shiftPeriod(-1)}
                    className='no-touch-target meeting-btn meeting-btn-secondary !p-2'
                  >
                    <ChevronLeft className='h-4 w-4' />
                  </button>
                  <button
                    type='button'
                    onClick={handleGoToday}
                    className='no-touch-target meeting-btn meeting-btn-secondary !px-3 !py-1.5 text-[11px] font-bold uppercase tracking-wider'
                  >
                    Today
                  </button>
                  <button
                    type='button'
                    aria-label='Next period'
                    onClick={() => shiftPeriod(1)}
                    className='no-touch-target meeting-btn meeting-btn-secondary !p-2'
                  >
                    <ChevronRight className='h-4 w-4' />
                  </button>
                </div>
              </div>
            </div>

            {viewMode === 'month' && (
              <div className='meeting-calendar-grid-wrapper no-scrollbar'>
                <div className='meeting-calendar-grid'>
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                    <div key={day} className='bg-slate-50 p-2 sm:p-3 text-center dark:bg-slate-900/60'>
                      <span className='text-[10px] font-bold uppercase tracking-wider text-slate-400'>{day}</span>
                    </div>
                  ))}
                  {daysInMonth.map((item, index) => {
                    const dayMeetings = getMeetingsForDate(item.date);
                    const isToday = item.date.toDateString() === todayStr;
                    const isSelected = item.date.toDateString() === selectedDate.toDateString();
                    return (
                      <div
                        key={index}
                        onClick={() => setSelectedDate(item.date)}
                        className={`meeting-calendar-day cursor-pointer transition-colors ${item.month !== 'curr' ? 'inactive' : ''} ${isSelected ? 'bg-blue-50/40 dark:bg-blue-500/10' : ''}`}
                      >
                        <div className='mb-1 flex flex-col items-center sm:flex-row sm:justify-between'>
                          <span
                            className={`inline-flex h-8 w-8 items-center justify-center rounded-xl text-xs font-bold transition-all ${
                              isSelected
                                ? 'bg-blue-600 text-white shadow-xs shadow-blue-600/30'
                                : isToday
                                  ? 'border border-blue-500 bg-blue-50 text-blue-600 dark:border-blue-400 dark:bg-blue-500/15 dark:text-blue-300'
                                  : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                            }`}
                          >
                            {item.day}
                          </span>
                          {dayMeetings.length > 0 && (
                            <div className='mt-1 flex items-center justify-center gap-0.5 sm:hidden'>
                              {dayMeetings.slice(0, 3).map((dm, di) => (
                                <span
                                  key={di}
                                  className={`h-1.5 w-1.5 rounded-full ${statusStyle(dm.status).dot}`}
                                />
                              ))}
                            </div>
                          )}
                        </div>
                        <div className='space-y-1 hidden sm:block'>
                          {dayMeetings.slice(0, 2).map((m, i) => {
                            const st = statusStyle(m.status);
                            return (
                              <div
                                key={i}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  navigate(`/meetings/${m._id || m.id}`);
                                }}
                                className={`cursor-pointer truncate rounded border px-1.5 py-0.5 text-[9.5px] font-bold transition-opacity hover:opacity-85 ${st.pill}`}
                              >
                                {m.time ? `${m.time} ` : ''}{m.title}
                              </div>
                            );
                          })}
                          {dayMeetings.length > 2 && (
                            <div className='pl-1 text-[9px] font-bold text-slate-400'>
                              +{dayMeetings.length - 2} more
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {viewMode === 'week' && (
              <div className='grid grid-cols-1 divide-y divide-slate-100 dark:divide-slate-800 md:grid-cols-7 md:divide-x md:divide-y-0'>
                {weekDays.map((d) => {
                  const list = getMeetingsForDate(d);
                  const isToday = d.toDateString() === todayStr;
                  const isSelected = d.toDateString() === selectedDate.toDateString();
                  return (
                    <div
                      key={d.toISOString()}
                      onClick={() => setSelectedDate(d)}
                      className={`cursor-pointer p-3 min-h-[140px] space-y-2 transition-colors ${isSelected ? 'bg-blue-50/40 dark:bg-blue-500/10' : ''}`}
                    >
                      <div className='flex items-center justify-between md:flex-col md:items-start md:gap-1'>
                        <span className='text-[10.5px] font-bold uppercase text-slate-400'>
                          {d.toLocaleDateString(undefined, { weekday: 'short' })}
                        </span>
                        <span
                          className={`inline-flex h-8 w-8 items-center justify-center rounded-xl text-xs font-extrabold transition-all ${
                            isSelected
                              ? 'bg-blue-600 text-white shadow-xs shadow-blue-600/30'
                              : isToday
                                ? 'border border-blue-500 bg-blue-50 text-blue-600 dark:border-blue-400 dark:bg-blue-500/15 dark:text-blue-300'
                                : 'text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          {d.getDate()}
                        </span>
                      </div>
                      {list.length === 0 ? (
                        <p className='text-[11px] italic text-slate-400'>No meetings</p>
                      ) : (
                        <div className='space-y-1.5'>
                          {list.map((m) => {
                            const st = statusStyle(m.status);
                            return (
                              <button
                                key={m._id || m.id}
                                type='button'
                                onClick={() => navigate(`/meetings/${m._id || m.id}`)}
                                className={`w-full rounded-lg border p-2 text-left text-[10.5px] font-bold ${st.pill}`}
                              >
                                <div className='truncate'>{m.title}</div>
                                <div className='mt-0.5 text-[9.5px] opacity-80'>{m.time || 'TBD'}</div>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {viewMode === 'day' && (
              <div className='p-4 sm:p-6 space-y-3'>
                {loading ? (
                  <Mobile3DLoader variant='meetings' message='Loading day schedule...' compact />
                ) : selectedDayMeetings.length === 0 ? (
                  <div className='rounded-xl border border-dashed border-slate-200 bg-slate-50/70 py-10 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400'>
                    No meetings scheduled for this day.
                  </div>
                ) : (
                  selectedDayMeetings.map((m) => (
                    <MeetingCardItem
                      key={m._id || m.id}
                      m={m}
                      onOpen={(mid) => navigate(`/meetings/${mid}`)}
                    />
                  ))
                )}
              </div>
            )}
          </div>

          {/* Selected Day Agenda below Month grid */}
          {viewMode === 'month' && (
            <div className='rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-3'>
              <div className='flex items-center justify-between gap-2'>
                <div>
                  <h3 className='text-sm font-bold text-slate-900 dark:text-white'>
                    {selectedDate.toLocaleDateString(undefined, {
                      weekday: 'long',
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </h3>
                  <p className='text-[11px] text-slate-500 dark:text-slate-400'>
                    {loading
                      ? 'Loading schedule...'
                      : `${selectedDayMeetings.length} meeting${selectedDayMeetings.length === 1 ? '' : 's'} scheduled`}
                  </p>
                </div>
                {canSchedule && (
                  <button
                    type='button'
                    onClick={() => navigate('/meetings/new')}
                    className='no-touch-target inline-flex items-center gap-1 rounded-xl bg-indigo-50 px-3 py-1.5 text-[11px] font-bold text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-300'
                  >
                    <Plus size={13} /> Schedule
                  </button>
                )}
              </div>

              {loading ? (
                <Mobile3DLoader variant='meetings' message='Loading day schedule...' compact />
              ) : selectedDayMeetings.length === 0 ? (
                <div className='rounded-xl border border-dashed border-slate-200 bg-slate-50/70 py-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400'>
                  No meetings scheduled for this day.
                </div>
              ) : (
                <div className='grid grid-cols-1 gap-2 md:grid-cols-2'>
                  {selectedDayMeetings.map((m) => (
                    <MeetingCardItem
                      key={m._id || m.id}
                      m={m}
                      onOpen={(mid) => navigate(`/meetings/${mid}`)}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
});

MeetingCalendar.displayName = 'MeetingCalendar';
export default MeetingCalendar;
