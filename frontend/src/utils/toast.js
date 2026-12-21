import toast from 'react-hot-toast';

/**
 * Custom Toast Notifications System
 * Backed by CustomToaster using the Notification Center NotificationCard design.
 */

export const notify = {
  success: (msg, duration = 2500) =>
    toast.success(msg, {
      duration,
    }),

  error: (msg, duration = 2500) =>
    toast.error(msg, {
      duration,
    }),

  warning: (msg, duration = 2500) =>
    toast(msg, {
      duration,
      className: 'sps-toast-warning',
    }),

  info: (msg, duration = 2500) =>
    toast(msg, {
      duration,
      className: 'sps-toast-info',
    }),

  dismiss: (id) => toast.dismiss(id),
};

export default notify;
