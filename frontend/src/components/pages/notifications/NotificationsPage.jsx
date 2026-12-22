import { useState, useEffect } from 'react';
import Mobile3DLoader from '../../common/Mobile3DLoader';
import {
  Bell,
  CheckCircle2,
  Trash2,
  CheckCheck,
  RefreshCw,
  Filter,
} from 'lucide-react';
import PageHeader from '../../common/PageHeader';
import {
  AnimatedList,
  NotificationCard,
  getNotificationVisualMeta,
} from '../../ui/AnimatedList';
import { useNotificationsContext } from '../../../context/NotificationContext';
import { timeAgo } from '../../../utils/helpers';
import { toast } from 'react-hot-toast';

const NotificationsPage = () => {
  const {
    notifications,
    unreadCount,
    loading,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearAll,
  } = useNotificationsContext();

  const [filter, setFilter] = useState('all'); // 'all' | 'unread' | 'read'

  // Mark all as read when opening full notification page
  useEffect(() => {
    if (unreadCount > 0) {
      markAllAsRead();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredNotifications = notifications.filter((item) => {
    if (filter === 'unread') return !item.read;
    if (filter === 'read') return item.read;
    return true;
  });

  const handleMarkAllRead = async () => {
    await markAllAsRead();
    toast.success('All notifications marked as read');
  };

  const handleClearAll = async () => {
    if (window.confirm('Are you sure you want to clear all notifications?')) {
      await clearAll();
      toast.success('All notifications cleared');
    }
  };

  const counts = {
    all: notifications.length,
    unread: notifications.filter((n) => !n.read).length,
    read: notifications.filter((n) => n.read).length,
  };

  return (
    <div className='space-y-4 md:space-y-6 animate-fade-in pt-0 pb-6'>
      <PageHeader
        title='Notification Center'
        subtitle='Stay updated with real-time system alerts, project updates, and meeting invites'
        icon={Bell}
        badge={`${unreadCount} Unread`}
        actions={
          <div className='flex flex-wrap gap-2'>
            <button
              type='button'
              onClick={handleMarkAllRead}
              disabled={unreadCount === 0}
              className='no-touch-target flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-bold text-gray-700 dark:text-gray-200 shadow-xs hover:bg-gray-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-all dark:border-slate-700'
            >
              <CheckCheck size={14} className='text-blue-500' />
              <span>Mark All Read</span>
            </button>
            <button
              type='button'
              onClick={handleClearAll}
              disabled={notifications.length === 0}
              className='no-touch-target flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-bold text-red-600 dark:text-red-400 shadow-xs hover:bg-red-50 dark:hover:bg-red-900/20 disabled:opacity-50 transition-all dark:border-slate-700'
            >
              <Trash2 size={14} />
              <span>Clear All</span>
            </button>
          </div>
        }
      />

      <div className='rounded-2xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900 p-3.5 sm:p-6 shadow-xs md:shadow-sm space-y-4 sm:space-y-6'>
        {/* Filter Controls */}
        <div className='flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3 sm:pb-4'>
          <div className='flex flex-wrap items-center gap-1.5'>
            <Filter size={14} className='text-gray-400 mr-0.5 shrink-0' />
            {['all', 'unread', 'read'].map((mode) => (
              <button
                key={mode}
                type='button'
                onClick={() => setFilter(mode)}
                className={`no-touch-target inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-bold capitalize transition-all ${
                  filter === mode
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <span>{mode}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[9.5px] leading-none ${
                    filter === mode
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-200/80 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                  }`}
                >
                  {counts[mode]}
                </span>
              </button>
            ))}
          </div>

          <button
            type='button'
            onClick={fetchNotifications}
            className='no-touch-target flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline'
          >
            <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
        </div>

        {/* Animated Notifications List */}
        {loading && notifications.length === 0 ? (
          <>
            <Mobile3DLoader
              variant='notifications'
              message='Loading notifications...'
              compact
            />
            <div className='hidden md:flex flex-col items-center justify-center py-12 text-center'>
              <RefreshCw size={24} className='animate-spin text-blue-600 mb-2' />
              <p className='text-xs font-medium text-slate-500 dark:text-slate-400'>
                Loading notifications...
              </p>
            </div>
          </>
        ) : filteredNotifications.length === 0 ? (
          <div className='flex flex-col items-center justify-center py-16 text-center'>
            <div className='mb-3 rounded-full bg-gray-100 p-4 dark:bg-slate-800'>
              <Bell size={28} className='text-gray-400 dark:text-gray-500' />
            </div>
            <h4 className='text-base font-bold text-gray-800 dark:text-gray-200'>
              No Notifications Found
            </h4>
            <p className='mt-1 text-xs text-gray-500 dark:text-gray-400'>
              {filter === 'unread'
                ? "You're all caught up! No unread notifications."
                : 'You have no notifications in your inbox.'}
            </p>
          </div>
        ) : (
          <AnimatedList key={filter} delay={140} className='gap-3'>
            {filteredNotifications.map((notif) => {
              const id = notif._id || notif.id;
              const meta = getNotificationVisualMeta(notif.type);
              const IconComp = meta.Icon;

              return (
                <NotificationCard
                  key={id}
                  fullWidth
                  name={notif.title || meta.label}
                  description={notif.message || notif.title}
                  time={timeAgo(notif.createdAt || notif.time)}
                  color={meta.color}
                  unread={!notif.read}
                  icon={<IconComp size={18} strokeWidth={2.2} />}
                  onClick={() => !notif.read && markAsRead(id)}
                  actions={
                    <>
                      {!notif.read && (
                        <button
                          type='button'
                          onClick={(e) => {
                            e.stopPropagation();
                            markAsRead(id);
                          }}
                          className='no-touch-target rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-blue-600 dark:hover:bg-slate-700 dark:hover:text-blue-400 transition-colors'
                          title='Mark as read'
                        >
                          <CheckCircle2 size={16} />
                        </button>
                      )}
                      <button
                        type='button'
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteNotification(id);
                        }}
                        className='no-touch-target rounded-lg p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/30 dark:hover:text-red-400 transition-colors'
                        title='Delete notification'
                      >
                        <Trash2 size={16} />
                      </button>
                    </>
                  }
                />
              );
            })}
          </AnimatedList>
        )}
      </div>
    </div>
  );
};

export default NotificationsPage;
