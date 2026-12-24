import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, {
  Easing,
  FadeOut,
  LinearTransition,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import {
  AlertTriangle,
  Check,
  CheckCheck,
  CheckCircle2,
  Info,
  Trash2,
  XCircle,
} from 'lucide-react-native';
import { ScreenContainer, useSmartSafeInsets } from '../../components/ScreenContainer';
import { AppHeader } from '../../components/AppHeader';
import { EmptyState } from '../../components/UI';
import { useNotifications } from '../../context/NotificationContext';
import { useTheme } from '../../context/ThemeContext';
import { AppNotification } from '../../types';
import { getErrorMessage } from '../../utils/errorHandler';
import { timeAgo } from '../../utils/formatters';

type NotificationFilter = 'all' | 'unread' | 'read';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function getNotificationVisualMeta(type?: string) {
  switch ((type || '').toLowerCase()) {
    case 'success':
      return { color: '#00C9A7', label: 'Success', Icon: CheckCircle2 };
    case 'warning':
      return { color: '#FFB800', label: 'Warning', Icon: AlertTriangle };
    case 'error':
    case 'danger':
    case 'alert':
      return { color: '#FF3D71', label: 'Alert', Icon: XCircle };
    case 'info':
    case 'blank':
    case '':
      return { color: '#1E86FF', label: 'Info', Icon: Info };
    default:
      return { color: '#1E86FF', label: type || 'System', Icon: Info };
  }
}

interface AnimatedNotificationCardProps {
  item: AppNotification;
  index: number;
  isBusy: boolean;
  onMarkRead: (id: string) => void;
  onDelete: (id: string) => void;
}

const AnimatedNotificationCard: React.FC<AnimatedNotificationCardProps> = ({
  item,
  index,
  isBusy,
  onMarkRead,
  onDelete,
}) => {
  const { colors, isDark } = useTheme();
  const reducedMotion = useReducedMotion();

  const id = (item._id || item.id || '').toString();
  const { color, label, Icon } = getNotificationVisualMeta(item.type);

  // Mirror web AnimatedListItem physics: scale 0 -> 1, opacity 0 -> 1, spring(350, 40), 140ms stagger
  const scale = useSharedValue(reducedMotion ? 1 : 0.72);
  const opacity = useSharedValue(reducedMotion ? 1 : 0);
  const pressScale = useSharedValue(1);

  useEffect(() => {
    if (reducedMotion) {
      scale.value = 1;
      opacity.value = 1;
      return;
    }
    const delayMs = Math.min(index, 12) * 140;
    opacity.value = withDelay(
      delayMs,
      withTiming(1, { duration: 220, easing: Easing.out(Easing.cubic) })
    );
    scale.value = withDelay(
      delayMs,
      withSpring(1, { stiffness: 350, damping: 40, mass: 1 })
    );
  }, [index, opacity, reducedMotion, scale]);

  const cardAnimStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value * pressScale.value }],
    transformOrigin: 'top center',
  }));

  const handlePressIn = () => {
    if (reducedMotion || isBusy) return;
    pressScale.value = withSpring(0.985, { stiffness: 400, damping: 28 });
  };

  const handlePressOut = () => {
    if (reducedMotion) return;
    pressScale.value = withSpring(1, { stiffness: 360, damping: 24 });
  };

  return (
    <Animated.View
      layout={LinearTransition.springify().stiffness(350).damping(40)}
      exiting={FadeOut.duration(180)}
    >
      <Animated.View style={cardAnimStyle}>
      <AnimatedPressable
        disabled={isBusy}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={() => {
          if (!item.read && id) onMarkRead(id);
        }}
        style={[
          styles.card,
          {
            backgroundColor: isDark ? 'rgba(15, 23, 42, 0.78)' : '#ffffff',
            borderColor: !item.read
              ? isDark
                ? 'rgba(96, 165, 250, 0.45)'
                : 'rgba(59, 130, 246, 0.42)'
              : isDark
                ? 'rgba(255, 255, 255, 0.1)'
                : 'rgba(15, 23, 42, 0.06)',
            borderWidth: !item.read ? 1.25 : 1,
          },
        ]}
      >
        <View style={styles.row}>
          {/* Vibrant solid colored icon badge matching web NotificationCard */}
          <View style={[styles.iconBadge, { backgroundColor: color }]}>
            <Icon size={19} color="#ffffff" strokeWidth={2.2} />
          </View>

          <View style={styles.body}>
            <View style={styles.headerLine}>
              <Text
                style={[styles.titleText, { color: colors.text }]}
                numberOfLines={1}
              >
                {item.title || label}
              </Text>
              <Text style={[styles.dotSep, { color: colors.textMuted }]}>·</Text>
              <Text style={[styles.timeText, { color: colors.textMuted }]}>
                {timeAgo(item.createdAt)}
              </Text>
              {!item.read && (
                <View style={[styles.unreadDot, { backgroundColor: '#3b82f6' }]} />
              )}
            </View>

            <Text
              style={[
                styles.descText,
                {
                  color: isDark ? 'rgba(255, 255, 255, 0.72)' : colors.textSecondary,
                  fontWeight: item.read ? '400' : '500',
                },
              ]}
            >
              {item.message}
            </Text>

            <View style={styles.itemActions}>
              {!item.read && (
                <TouchableOpacity
                  disabled={isBusy}
                  onPress={() => onMarkRead(id)}
                  style={[
                    styles.miniBtn,
                    {
                      backgroundColor: isDark ? 'rgba(59,130,246,0.16)' : '#eff6ff',
                      borderColor: isDark ? 'rgba(96,165,250,0.3)' : '#bfdbfe',
                    },
                  ]}
                  hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                >
                  {isBusy ? (
                    <ActivityIndicator size="small" color={colors.primary} />
                  ) : (
                    <>
                      <Check size={12} color={colors.primary} strokeWidth={2.6} />
                      <Text style={{ fontSize: 11, fontWeight: '700', color: colors.primary }}>
                        Mark read
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              )}

              <TouchableOpacity
                disabled={isBusy}
                onPress={() => onDelete(id)}
                style={styles.miniDelete}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityLabel="Delete notification"
              >
                <Trash2 size={15} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </AnimatedPressable>
      </Animated.View>
    </Animated.View>
  );
};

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
        showBack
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
  card: {
    borderRadius: 18,
    padding: 14,
    shadowColor: '#0f172a',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  iconBadge: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0f172a',
    shadowOpacity: 0.14,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  body: {
    flex: 1,
  },
  headerLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  titleText: {
    fontSize: 14,
    fontWeight: '700',
    flexShrink: 1,
  },
  dotSep: {
    fontSize: 12,
    fontWeight: '700',
  },
  timeText: {
    fontSize: 11.5,
    fontWeight: '500',
    flexShrink: 0,
  },
  unreadDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginLeft: 2,
  },
  descText: {
    fontSize: 13,
    lineHeight: 18.5,
    marginTop: 3,
  },
  itemActions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  miniBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  miniDelete: {
    marginLeft: 'auto',
    padding: 4,
  },
  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
    paddingTop: 24,
  },
});
