import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { CheckCheck, Trash2 } from 'lucide-react-native';
import { ScreenContainer, useSmartSafeInsets } from '../../components/ScreenContainer';
import { AppHeader } from '../../components/AppHeader';
import { EmptyState } from '../../components/UI';
import { AnimatedNotificationCard } from '../../components/NotificationCard';
import { useNotifications } from '../../context/NotificationContext';
import { useTheme } from '../../context/ThemeContext';
import { getErrorMessage } from '../../utils/errorHandler';

type NotificationFilter = 'all' | 'unread' | 'read';

export const NotificationsScreen: React.FC = () => {
  const { colors } = useTheme();
  const safe = useSmartSafeInsets();
  const {
    notifications,
    unreadCount,
    loading,
    refreshNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearAll,
  } = useNotifications();

  const [filter, setFilter] = useState<NotificationFilter>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);

  const readCount = Math.max(0, notifications.length - unreadCount);

  const visible = useMemo(() => {
    if (filter === 'unread') return notifications.filter((n) => !n.read);
    if (filter === 'read') return notifications.filter((n) => Boolean(n.read));
    return notifications;
  }, [filter, notifications]);

  const handleMarkAsRead = async (id: string) => {
    if (!id || busyId === id) return;
    setBusyId(id);
    try {
      await markAsRead(id);
    } catch (err) {
      Alert.alert('Action Failed', getErrorMessage(err, 'Could not mark notification as read.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkAllRead = async () => {
    if (unreadCount === 0 || bulkBusy) return;
    setBulkBusy(true);
    try {
      await markAllAsRead();
    } catch (err) {
      Alert.alert('Action Failed', getErrorMessage(err, 'Could not mark all notifications as read.'));
    } finally {
      setBulkBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!id || busyId === id) return;
    setBusyId(id);
    try {
      await deleteNotification(id);
    } catch (err) {
      Alert.alert('Delete Failed', getErrorMessage(err, 'Could not delete notification.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleClearAll = () => {
    if (notifications.length === 0 || bulkBusy) return;
    Alert.alert('Clear Notifications', 'Remove all notifications from your inbox?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear All',
        style: 'destructive',
        onPress: async () => {
          setBulkBusy(true);
          try {
            await clearAll();
          } catch (err) {
            Alert.alert('Action Failed', getErrorMessage(err, 'Could not clear notifications.'));
          } finally {
            setBulkBusy(false);
          }
        },
      },
    ]);
  };

  return (
    <ScreenContainer scroll={false}>
      <AppHeader
        title="Notifications"
        subtitle={unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
        showBell={false}
        showProfile
        rightAction={
          <View style={styles.headerActions}>
            {unreadCount > 0 && (
              <TouchableOpacity
                disabled={bulkBusy}
                onPress={handleMarkAllRead}
                style={[styles.iconBtn, { backgroundColor: colors.primarySoft, opacity: bulkBusy ? 0.6 : 1 }]}
                accessibilityRole="button"
                accessibilityLabel="Mark all as read"
              >
                {bulkBusy ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : (
                  <CheckCheck size={18} color={colors.primary} />
                )}
              </TouchableOpacity>
            )}
            {notifications.length > 0 && (
              <TouchableOpacity
                disabled={bulkBusy}
                onPress={handleClearAll}
                style={[styles.iconBtn, { backgroundColor: colors.errorSoft, opacity: bulkBusy ? 0.6 : 1 }]}
                accessibilityRole="button"
                accessibilityLabel="Clear all notifications"
              >
                <Trash2 size={17} color={colors.error} />
              </TouchableOpacity>
            )}
          </View>
        }
      />

      {/* Filter Bar */}
      <View
        style={[
          styles.filterBar,
          { backgroundColor: colors.card, borderBottomColor: colors.border },
        ]}
      >
        {([
          { key: 'all', label: `All (${notifications.length})` },
          { key: 'unread', label: `Unread (${unreadCount})` },
          { key: 'read', label: `Read (${readCount})` },
        ] as const).map((tab) => {
          const active = filter === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              activeOpacity={0.78}
              onPress={() => setFilter(tab.key)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? colors.primary : colors.surface,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}
              accessibilityRole="button"
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '700',
                  color: active ? '#ffffff' : colors.textSecondary,
                }}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <FlatList
        key={filter}
        data={visible}
        keyExtractor={(item, idx) => (item._id || item.id || `${idx}`).toString()}
        contentContainerStyle={[
          styles.list,
          { paddingBottom: Math.max(28, safe.bottom + 16), flexGrow: 1 },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={() => {
              void refreshNotifications();
            }}
            colors={[colors.primary]}
            tintColor={colors.primary}
            progressBackgroundColor={colors.card}
          />
        }
        renderItem={({ item, index }) => (
          <AnimatedNotificationCard
            item={item}
            index={index}
            isBusy={busyId === (item._id || item.id || '').toString()}
            onMarkRead={(id) => {
              void handleMarkAsRead(id);
            }}
            onDelete={(id) => {
              void handleDelete(id);
            }}
          />
        )}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            {filter === 'unread' ? (
              <EmptyState
                title="No unread notifications"
                message="Every alert has been read."
              />
            ) : filter === 'read' ? (
              <EmptyState
                title="No read notifications"
                message="Notifications you mark as read will appear here."
              />
            ) : (
              <EmptyState
                title="All caught up!"
                message="Project updates, meeting alerts, and reviews will appear here."
              />
            )}
          </View>
        }
      />
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  headerActions: { flexDirection: 'row', gap: 8 },
  iconBtn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  filterBar: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  list: { padding: 14, gap: 11 },
  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
    paddingTop: 24,
  },
});
