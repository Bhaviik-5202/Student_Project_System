import { Link } from 'react-router-dom';
import { Bell, Trash2, BellOff, ArrowRight } from 'lucide-react';
import {
  NotificationCard,
  getNotificationVisualMeta,
} from '../../ui/AnimatedList';

const formatTime = (dateString) => {
  if (!dateString) return 'Just now';
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now - date) / 1000);

  if (diffInSeconds < 60) return 'Just now';
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
  return `${Math.floor(diffInSeconds / 86400)}d ago`;
};

/**
 * NotificationMenu Component
 * Header Bell dropdown reusing the Notification Center NotificationCard design.
 */
const NotificationMenu = ({
  notifications,
  unreadCount,
  onMarkAllAsRead,
  onClose,
  onDelete,
}) => {
  return (
    <>
      <div className='border-b border-gray-100 px-4 py-3 dark:border-gray-700'>
        <div className='flex items-center justify-between'>
          <h3 className='flex items-center gap-2 font-semibold text-gray-900 dark:text-white'>
            <Bell className='h-4 w-4 text-blue-500' aria-hidden='true' />
            Notifications
          </h3>
          <div className='flex items-center gap-3'>
            {unreadCount > 0 && (
              <button
                type='button'
                onClick={onMarkAllAsRead}
                className='text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300'
              >
                Mark all read
              </button>
            )}
            <Link
              to='/notifications'
              onClick={() => {
                if (unreadCount > 0 && onMarkAllAsRead) onMarkAllAsRead();
                if (onClose) onClose();
              }}
              className='text-xs text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
            >
              View all
            </Link>
          </div>
        </div>
      </div>

      <div className='max-h-80 space-y-2.5 overflow-y-auto bg-slate-50/60 p-3 dark:bg-slate-900/40'>
        {notifications.length > 0 ? (
          notifications.slice(0, 5).map((notification) => {
            const id = notification._id || notification.id;
            const meta = getNotificationVisualMeta(notification.type);
            const IconComp = meta.Icon;

            return (
              <NotificationCard
                key={id}
                fullWidth
                compact
                hoverScale={false}
                name={notification.title || meta.label}
                description={notification.message || notification.title}
                time={formatTime(notification.createdAt || notification.time)}
                color={meta.color}
                unread={!notification.read}
                icon={
                  <IconComp
                    size={16}
                    strokeWidth={2.2}
                    aria-hidden='true'
                  />
                }
                actions={
                  onDelete ? (
                    <button
                      type='button'
                      onClick={(e) => {
                        e.stopPropagation();
                        onDelete(id);
                      }}
                      className='no-touch-target rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/30 dark:hover:text-red-400'
                      title='Delete notification'
                      aria-label='Delete notification'
                    >
                      <Trash2 size={14} aria-hidden='true' />
                    </button>
                  ) : null
                }
              />
            );
          })
        ) : (
          <div className='px-4 py-8 text-center'>
            <BellOff
              className='mx-auto mb-2 h-8 w-8 text-gray-300 dark:text-gray-600'
              aria-hidden='true'
            />
            <p className='text-sm text-gray-500 dark:text-gray-400'>
              No new notifications
            </p>
          </div>
        )}
      </div>

      <div className='border-t border-gray-100 px-4 py-3 dark:border-gray-700'>
        <Link
          to='/notifications'
          onClick={() => {
            if (unreadCount > 0 && onMarkAllAsRead) onMarkAllAsRead();
            if (onClose) onClose();
          }}
          className='flex items-center justify-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300'
        >
          View all notifications
          <ArrowRight className='h-3 w-3' aria-hidden='true' />
        </Link>
      </div>
    </>
  );
};

export default NotificationMenu;
