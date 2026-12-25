import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { notificationService } from '../services/notificationService';
import { toast } from '../components/NotificationToast';
import { AppNotification } from '../types';
import { useAuth } from './AuthContext';

function sortNotificationsNewestFirst(list: AppNotification[]): AppNotification[] {
  return [...list].sort((a, b) => {
    const timeA = Date.parse(a?.createdAt || '') || 0;
    const timeB = Date.parse(b?.createdAt || '') || 0;
    if (timeB !== timeA) return timeB - timeA;
    const idA = (a?._id || a?.id || '').toString();
    const idB = (b?._id || b?.id || '').toString();
    return idB.localeCompare(idA);
  });
}

let notificationOpenHandler: (() => void) | null = null;

/**
 * Registers a callback invoked when the user taps an in-app notification banner.
 */
export function setNotificationOpenHandler(handler: (() => void) | null) {
  notificationOpenHandler = handler;
}

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
    }),
  });
}

interface NotificationContextValue {
  notifications: AppNotification[];
  unreadCount: number;
  loading: boolean;
  refreshNotifications: () => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
  clearAll: () => Promise<void>;
}

const NotificationContext = createContext<NotificationContextValue | undefined>(undefined);

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, user } = useAuth();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(false);
  const initialLoadRef = useRef(true);
  const seenIdsRef = useRef<Set<string>>(new Set());

  // Configure Android notification channel & request permission gracefully
  useEffect(() => {
    if (!isAuthenticated || Platform.OS === 'web') return;
    const setupNotifications = async () => {
      try {
        if (Platform.OS === 'android') {
          await Notifications.setNotificationChannelAsync('default', {
            name: 'Academic Alerts',
            importance: Notifications.AndroidImportance.DEFAULT,
            vibrationPattern: [0, 200, 100, 200],
          });
        }
        const { status } = await Notifications.getPermissionsAsync();
        if (status !== 'granted') {
          await Notifications.requestPermissionsAsync();
        }
      } catch {
        // Notification permission is optional; API listing still works
      }
    };
    setupNotifications();
  }, [isAuthenticated]);

  const refreshNotifications = useCallback(async () => {
    if (!isAuthenticated || !user) {
      setNotifications([]);
      initialLoadRef.current = true;
      seenIdsRef.current.clear();
      return;
    }

    try {
      setLoading(true);
      const rawList = await notificationService.getAll(100, 1);
      const list = sortNotificationsNewestFirst(rawList);
      setNotifications(list);

      if (
        !initialLoadRef.current &&
        user.settings?.pushNotifications !== false
      ) {
        const newlyArrived = list.filter((n) => {
          const id = (n._id || n.id || '').toString();
          return id && !n.read && !seenIdsRef.current.has(id);
        });
        for (const item of newlyArrived.slice(0, 2).reverse()) {
          const notifId = (item._id || item.id || '').toString();
          toast.show({
            id: notifId ? `notif-${notifId}` : undefined,
            type: item.type,
            title: item.title,
            message: item.message,
            time: 'Just now',
            unread: true,
            onPress: () => notificationOpenHandler?.(),
          });
        }
        if (Platform.OS !== 'web') {
          for (const item of newlyArrived.slice(0, 3)) {
            Notifications.scheduleNotificationAsync({
              content: {
                title: item.title || 'SPS Academic Alert',
                body: item.message,
              },
              trigger: null,
            }).catch(() => {});
          }
        }
      }

      list.forEach((n) => {
        const id = (n._id || n.id || '').toString();
        if (id) seenIdsRef.current.add(id);
      });
      initialLoadRef.current = false;
    } catch {
      // Avoid noisy errors during background polling
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, user]);

  useEffect(() => {
    if (!isAuthenticated || !user) {
      setNotifications([]);
      toast.clear();
      initialLoadRef.current = true;
      seenIdsRef.current.clear();
      return;
    }

    refreshNotifications();
    const timer = setInterval(refreshNotifications, 20000);
    return () => clearInterval(timer);
  }, [isAuthenticated, user?._id, refreshNotifications]);

  const markAsRead = useCallback(async (id: string) => {
    await notificationService.markAsRead(id);
    setNotifications((prev) =>
      prev.map((n) => (n._id === id || n.id === id ? { ...n, read: true } : n))
    );
  }, []);

  const markAllAsRead = useCallback(async () => {
    await notificationService.markAllAsRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const deleteNotification = useCallback(async (id: string) => {
    await notificationService.deleteNotification(id);
    setNotifications((prev) => prev.filter((n) => n._id !== id && n.id !== id));
  }, []);

  const clearAll = useCallback(async () => {
    await notificationService.clearAll();
    setNotifications([]);
  }, []);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const value = useMemo(
    () => ({
      notifications,
      unreadCount,
      loading,
      refreshNotifications,
      markAsRead,
      markAllAsRead,
      deleteNotification,
      clearAll,
    }),
    [
      notifications,
      unreadCount,
      loading,
      refreshNotifications,
      markAsRead,
      markAllAsRead,
      deleteNotification,
      clearAll,
    ]
  );

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
};

export function useNotifications(): NotificationContextValue {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error('useNotifications must be used within NotificationProvider');
  }
  return ctx;
}
