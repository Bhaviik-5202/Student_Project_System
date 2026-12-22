import { useState, useEffect, useMemo, useCallback, memo } from 'react';
import Mobile3DLoader from '../../common/Mobile3DLoader';
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Clock,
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

const MeetingCalendar = memo(() => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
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

  const monthName = currentDate.toLocaleString('default', { month: 'long' });
  const year = currentDate.getFullYear();

  const getMeetingsForDate = useCallback(
    (date) => {
      return meetings.filter((m) => {
        if (!m.date) return false;
        const mDate = new Date(m.date);
        return mDate.toDateString() === date.toDateString();
      });
    },
    [meetings]
  );

  const selectedDayMeetings = useMemo(
    () => getMeetingsForDate(selectedDate),
    [getMeetingsForDate, selectedDate]
  );

  const changeMonth = (offset) => {
    setCurrentDate(
      new Date(currentDate.getFullYear(), currentDate.getMonth() + offset, 1)
    );
  };

  const handleGoToday = () => {
    const now = new Date();
    setCurrentDate(now);
    setSelectedDate(now);
  };

  return (
    <div className='space-y-4 md:space-y-6 animate-fade-in pt-0 pb-6'>
      <PageHeader
        title='Meeting Calendar'
        subtitle='Track and schedule project review sessions'
        icon={CalendarIcon}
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
            {isAdmin && (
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
          <p className='text-sm font-semibold text-rose-700 dark:text-rose-300'>
            {error}
          </p>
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
          <div className='meeting-card !rounded-2xl md:!rounded-lg'>
            {/* Calendar Controls */}
            <div className='meeting-card-header !p-3.5 md:!p-6 flex-wrap gap-2'>
              <h2 className='text-base md:text-xl font-bold text-gray-900 dark:text-white'>
                {monthName} <span className='text-indigo-600'>{year}</span>
              </h2>
              <div className='flex items-center gap-1.5 md:gap-2'>
                <button
                  type='button'
                  aria-label='Previous month'
                  onClick={() => changeMonth(-1)}
                  className='no-touch-target meeting-btn meeting-btn-secondary !p-2'
                >
                  <ChevronLeft className='h-4 w-4 md:h-5 md:w-5' />
                </button>
                <button
                  type='button'
                  onClick={handleGoToday}
                  className='no-touch-target meeting-btn meeting-btn-secondary !px-3 !py-1.5 text-[11px] md:text-xs font-bold uppercase tracking-wider'
                >
                  Today
                </button>
                <button
                  type='button'
                  aria-label='Next month'
                  onClick={() => changeMonth(1)}
                  className='no-touch-target meeting-btn meeting-btn-secondary !p-2'
                >
                  <ChevronRight className='h-4 w-4 md:h-5 md:w-5' />
                </button>
              </div>
            </div>

            {/* Calendar Grid */}
            <div className='meeting-calendar-grid-wrapper no-scrollbar'>
              <div className='meeting-calendar-grid'>
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                  <div
                    key={day}
                    className='bg-gray-50 p-2 sm:p-4 text-center dark:bg-slate-900/50'
                  >
                    <span className='text-[10px] font-bold uppercase tracking-wider text-gray-400'>
                      {day}
                    </span>
                  </div>
                ))}

                {daysInMonth.map((item, index) => {
                  const dayMeetings = getMeetingsForDate(item.date);
                  const isToday =
                    item.date.toDateString() === new Date().toDateString();
                  const isSelected =
                    item.date.toDateString() === selectedDate.toDateString();

                  return (
                    <div
                      key={index}
                      onClick={() => setSelectedDate(item.date)}
                      className={`meeting-calendar-day cursor-pointer transition-colors ${item.month !== 'curr' ? 'inactive' : ''} ${isToday ? 'selected' : ''} ${isSelected ? 'ring-2 ring-inset ring-indigo-500 sm:ring-0' : ''}`}
                    >
                      <div className='mb-1 sm:mb-2 flex items-start justify-between'>
                        <span
                          className={`text-xs sm:text-sm font-bold ${
                            isSelected
                              ? 'text-indigo-600 dark:text-indigo-400 sm:text-inherit'
                              : isToday
                                ? 'text-indigo-600'
                                : 'text-gray-500 dark:text-gray-400'
                          }`}
                        >
                          {item.day}
                        </span>
                        {dayMeetings.length > 0 && (
                          <span className='inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-indigo-600 px-1 text-[9px] font-bold text-white sm:hidden'>
                            {dayMeetings.length}
                          </span>
                        )}
                      </div>

                      <div className='space-y-1 hidden sm:block'>
                        {dayMeetings.slice(0, 2).map((m, i) => (
                          <div
                            key={i}
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/meetings/${m._id || m.id}`);
                            }}
                            className='cursor-pointer truncate rounded border border-indigo-100 bg-indigo-50 p-1 text-[9px] font-bold text-indigo-600 transition-colors hover:bg-indigo-100 dark:border-indigo-800/30 dark:bg-indigo-900/20 dark:text-indigo-400'
                          >
                            {m.time ? `${m.time} ${m.title}` : m.title}
                          </div>
                        ))}
                        {dayMeetings.length > 2 && (
                          <div className='pl-1 text-[9px] font-bold text-gray-400'>
                            +{dayMeetings.length - 2} more
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Mobile Selected Day Agenda Panel */}
          <div className='md:hidden rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-3'>
            <div className='flex items-center justify-between gap-2'>
              <div>
                <h3 className='text-sm font-bold text-slate-900 dark:text-white'>
                  {selectedDate.toLocaleDateString(undefined, {
                    weekday: 'short',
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
              {isAdmin && (
                <button
                  type='button'
                  onClick={() => navigate('/meetings/new')}
                  className='no-touch-target inline-flex items-center gap-1 rounded-xl bg-indigo-50 px-2.5 py-1.5 text-[11px] font-bold text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-300'
                >
                  <Plus size={13} /> Add
                </button>
              )}
            </div>

            {loading ? (
              <Mobile3DLoader
                variant='meetings'
                message='Loading day schedule...'
                compact
              />
            ) : selectedDayMeetings.length === 0 ? (
              <div className='rounded-xl border border-dashed border-slate-200 bg-slate-50/70 py-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400'>
                No meetings scheduled for this day.
              </div>
            ) : (
              <div className='space-y-2'>
                {selectedDayMeetings.map((m) => (
                  <button
                    key={m._id || m.id}
                    type='button'
                    onClick={() => navigate(`/meetings/${m._id || m.id}`)}
                    className='no-touch-target w-full rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 text-left transition-colors active:bg-indigo-50/70 dark:border-slate-800 dark:bg-slate-800/50 space-y-1'
                  >
                    <div className='flex items-start justify-between gap-2'>
                      <p className='text-xs font-bold text-slate-900 dark:text-white leading-snug'>
                        {m.title}
                      </p>
                      <span className='shrink-0 rounded-full bg-indigo-50 px-2 py-0.5 text-[9.5px] font-bold uppercase text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300'>
                        {m.status || 'Scheduled'}
                      </span>
                    </div>
                    <div className='flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-500 dark:text-slate-400'>
                      <span className='inline-flex items-center gap-1'>
                        <Clock size={11} /> {m.time || 'TBD'}
                      </span>
                      {m.location && (
                        <span className='inline-flex items-center gap-1 truncate max-w-[190px]'>
                          <MapPin size={11} /> {m.location}
                        </span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
});

MeetingCalendar.displayName = 'MeetingCalendar';
export default MeetingCalendar;
