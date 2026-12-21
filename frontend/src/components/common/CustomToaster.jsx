import { useToaster, toast } from 'react-hot-toast';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import {
  NotificationCard,
  getNotificationVisualMeta,
} from '../ui/AnimatedList';

const resolveToastType = (t) => {
  if (
    t.type === 'warning' ||
    t.className?.includes('sps-toast-warning') ||
    t.icon === '⚠️'
  ) {
    return 'warning';
  }
  if (t.type === 'success') return 'success';
  if (t.type === 'error') return 'error';
  if (t.type === 'loading') return 'loading';
  return 'info';
};

/**
 * ToastItem Component
 * Renders each toast using the exact NotificationCenter NotificationCard design
 * and spring pop-in/out motion physics.
 */
const ToastItem = ({ t, handlers }) => {
  const { startPause, endPause } = handlers || {};
  const resolvedType = resolveToastType(t);
  const meta = getNotificationVisualMeta(resolvedType);
  const IconComp = meta.Icon;

  const customIcon =
    t.icon && t.icon !== '⚠️' && typeof t.icon !== 'string' ? t.icon : null;

  const renderMessage = () => {
    if (typeof t.message === 'function') {
      return t.message(t);
    }
    return t.message;
  };

  return (
    <motion.div
      layout
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1, originY: 1 }}
      exit={{ scale: 0, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 350, damping: 40 }}
      onMouseEnter={startPause}
      onMouseLeave={endPause}
      role={resolvedType === 'error' ? 'alert' : 'status'}
      className='pointer-events-auto w-full'
    >
      <NotificationCard
        fullWidth
        clampDescription={false}
        name={meta.label}
        description={renderMessage()}
        time='Just now'
        color={meta.color}
        hoverScale={false}
        icon={
          customIcon || (
            <IconComp
              size={18}
              strokeWidth={2.2}
              className={meta.spin ? 'animate-spin' : undefined}
              aria-hidden='true'
            />
          )
        }
        className='bg-white/95 dark:bg-slate-900/90'
        actions={
          <button
            type='button'
            onClick={() => toast.dismiss(t.id)}
            className='no-touch-target rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus:outline-none dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
            aria-label='Close notification'
            title='Close notification'
          >
            <X className='h-4 w-4' aria-hidden='true' />
          </button>
        }
      />
    </motion.div>
  );
};

/**
 * CustomToaster Component
 * Global toast notification container matching the Notification Center page.
 * Positioned in the bottom-right corner on desktop, and cleanly above the
 * floating BottomNav dock on mobile Dashboard (or bottom safe-area on sub-pages)
 * so notifications never overlap headers, page titles, or action buttons.
 */
export const CustomToaster = () => {
  const { toasts, handlers } = useToaster({
    duration: 2500,
  });
  const location = useLocation();

  const normalizedPath = location.pathname.replace(/\/+$/, '') || '/';
  const hasBottomNav = [
    '/',
    '/dashboard',
    '/projects',
    '/meetings',
    '/resources',
  ].includes(normalizedPath);

  const visibleToasts = toasts.filter((t) => t.visible);

  return (
    <div
      aria-live='polite'
      className={`sps-toast-viewport pointer-events-none fixed inset-x-3 z-[9999] flex flex-col gap-2.5 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-full sm:max-w-[390px] ${
        hasBottomNav
          ? 'bottom-[calc(5.25rem+env(safe-area-inset-bottom,0px))]'
          : 'bottom-[calc(1rem+env(safe-area-inset-bottom,0px))]'
      }`}
    >
      <AnimatePresence mode='popLayout'>
        {visibleToasts.map((t) => (
          <ToastItem key={t.id} t={t} handlers={handlers} />
        ))}
      </AnimatePresence>
    </div>
  );
};

export default CustomToaster;
