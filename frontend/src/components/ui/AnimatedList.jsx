import React, { memo, useEffect, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Loader2,
  XCircle,
} from 'lucide-react';

/**
 * Shared Notification Center visual metadata (colors, labels, icons).
 * Used across NotificationsPage, CustomToaster, and NotificationMenu so all
 * notifications share one consistent visual design.
 */
export const getNotificationVisualMeta = (type) => {
  switch ((type || '').toLowerCase()) {
    case 'success':
      return { color: '#00C9A7', label: 'Success', Icon: CheckCircle2 };
    case 'warning':
      return { color: '#FFB800', label: 'Warning', Icon: AlertTriangle };
    case 'error':
    case 'danger':
    case 'alert':
      return { color: '#FF3D71', label: 'Alert', Icon: XCircle };
    case 'loading':
      return {
        color: '#6366F1',
        label: 'Loading',
        Icon: Loader2,
        spin: true,
      };
    case 'info':
    case 'blank':
    case '':
      return { color: '#1E86FF', label: 'Info', Icon: Info };
    default:
      return { color: '#1E86FF', label: type || 'System', Icon: Info };
  }
};

/**
 * AnimatedListItem
 * Spring scale/opacity pop-in wrapper for AnimatedList children.
 */
export const AnimatedListItem = ({ children }) => {
  return (
    <motion.div
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1, originY: 0 }}
      exit={{ scale: 0, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 350, damping: 40 }}
      layout
      className='mx-auto w-full'
    >
      {children}
    </motion.div>
  );
};

AnimatedListItem.propTypes = {
  children: PropTypes.node.isRequired,
};

/**
 * AnimatedList
 * Sequentially reveals items from top to bottom using spring physics.
 */
export const AnimatedList = memo(
  ({ children, className = '', delay = 1000, ...props }) => {
    const [index, setIndex] = useState(0);
    const childrenArray = useMemo(
      () => React.Children.toArray(children),
      [children]
    );

    useEffect(() => {
      if (index < childrenArray.length - 1) {
        const timeout = setTimeout(() => {
          setIndex((prevIndex) => (prevIndex + 1) % childrenArray.length);
        }, delay);

        return () => clearTimeout(timeout);
      }
      return undefined;
    }, [index, delay, childrenArray.length]);

    const itemsToShow = useMemo(() => {
      const safeIndex = Math.min(index, Math.max(0, childrenArray.length - 1));
      return childrenArray.slice(0, safeIndex + 1).reverse();
    }, [index, childrenArray]);

    return (
      <div
        className={`flex flex-col items-center gap-4 ${className}`.trim()}
        {...props}
      >
        <AnimatePresence>
          {itemsToShow.map((item) => (
            <AnimatedListItem key={item.key}>{item}</AnimatedListItem>
          ))}
        </AnimatePresence>
      </div>
    );
  }
);

AnimatedList.displayName = 'AnimatedList';

AnimatedList.propTypes = {
  children: PropTypes.node,
  className: PropTypes.string,
  delay: PropTypes.number,
};

/**
 * NotificationCard
 * Glassmorphic light/dark notification card matching the Notification Center style.
 */
export const NotificationCard = memo(
  ({
    name,
    description,
    icon,
    color = '#3B82F6',
    time = 'Just now',
    unread = false,
    fullWidth = false,
    clampDescription = true,
    compact = false,
    hoverScale = true,
    onClick,
    actions,
    className = '',
  }) => {
    return (
      <figure
        onClick={onClick}
        className={`relative mx-auto min-h-fit w-full ${
          fullWidth ? 'max-w-full' : 'max-w-[400px]'
        } ${onClick ? 'cursor-pointer' : ''} overflow-hidden rounded-2xl ${
          compact ? 'p-3' : 'p-4'
        } transition-all duration-200 ease-in-out ${
          hoverScale ? 'hover:scale-[1.02]' : ''
        } bg-white [box-shadow:0_0_0_1px_rgba(0,0,0,.04),0_2px_4px_rgba(0,0,0,.05),0_12px_24px_rgba(0,0,0,.05)] transform-gpu dark:bg-slate-900/60 dark:backdrop-blur-md dark:[border:1px_solid_rgba(255,255,255,.1)] dark:[box-shadow:0_-20px_80px_-20px_#ffffff1f_inset] ${
          unread ? 'ring-1 ring-blue-500/35 dark:ring-blue-400/35' : ''
        } ${className}`.trim()}
      >
        <div className='flex flex-row items-center gap-3'>
          <div
            className={`flex ${
              compact ? 'h-9 w-9 rounded-xl' : 'h-10 w-10 rounded-2xl'
            } shrink-0 items-center justify-center text-white shadow-sm`}
            style={{ backgroundColor: color }}
          >
            <span className='flex items-center justify-center text-lg'>
              {icon}
            </span>
          </div>

          <div className='flex min-w-0 flex-1 flex-col overflow-hidden'>
            <figcaption className='flex flex-row items-center text-sm font-semibold text-slate-900 dark:text-white'>
              <span className='truncate text-sm sm:text-[15px]'>{name}</span>
              <span className='mx-1.5 text-slate-400'>·</span>
              <span className='shrink-0 text-xs font-medium text-gray-500 dark:text-slate-400'>
                {time}
              </span>
              {unread && (
                <span className='ml-2 h-2 w-2 shrink-0 rounded-full bg-blue-500' />
              )}
            </figcaption>
            {description && (
              <p
                className={`mt-0.5 ${
                  clampDescription ? 'line-clamp-2' : 'break-words'
                } text-[13px] font-normal leading-snug text-slate-600 dark:text-white/60`}
              >
                {description}
              </p>
            )}
          </div>

          {actions && (
            <div className='flex shrink-0 items-center gap-1'>{actions}</div>
          )}
        </div>
      </figure>
    );
  }
);

NotificationCard.displayName = 'NotificationCard';

NotificationCard.propTypes = {
  name: PropTypes.string.isRequired,
  description: PropTypes.node,
  icon: PropTypes.node.isRequired,
  color: PropTypes.string,
  time: PropTypes.string,
  unread: PropTypes.bool,
  fullWidth: PropTypes.bool,
  clampDescription: PropTypes.bool,
  compact: PropTypes.bool,
  hoverScale: PropTypes.bool,
  onClick: PropTypes.func,
  actions: PropTypes.node,
  className: PropTypes.string,
};

export default AnimatedList;
