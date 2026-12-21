import { toast } from 'react-hot-toast';

/**
 * Notification hook backed by react-hot-toast and CustomToaster
 * (Notification Center NotificationCard design) for consistent UX app-wide.
 */
const useNotification = () => {
  return {
    showSuccess: (message) => toast.success(message),
    showError: (message) => toast.error(message),
    showWarning: (message) => toast(message, { className: 'sps-toast-warning' }),
    showInfo: (message) => toast(message, { className: 'sps-toast-info' }),
    notifications: [],
    removeNotification: () => {},
  };
};

export default useNotification;
