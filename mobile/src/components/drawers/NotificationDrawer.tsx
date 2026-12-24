import React, { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  CheckCircle2,
  ChevronRight,
  Info,
  Trash2,
  X,
  XCircle,
} from 'lucide-react-native';
import { SideDrawer } from './SideDrawer';
import { useDrawer } from '../../context/DrawerContext';
import { useNotifications } from '../../context/NotificationContext';
import { useTheme } from '../../context/ThemeContext';
import { timeAgo } from '../../utils/formatters';

interface NotificationDrawerProps {
  onOpenFullInbox: () => void;
}

export const NotificationDrawer: React.FC<NotificationDrawerProps> = ({
  onOpenFullInbox,
}) => {
  const { activeDrawer, closeDrawer } = useDrawer();
  const { colors } = useTheme();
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

  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const visible = useMemo(
    () =>
      filter === 'unread' ? notifications.filter((n) => !n.read) : notifications,
    [filter, notifications]
  );

  const handleClearAll = () => {
    if (notifications.length === 0) return;
    Alert.alert('Clear Notifications', 'Remove all notifications from your inbox?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear All', style: 'destructive', onPress: clearAll },
    ]);
  };

  const getVisual = (type?: string) => {
    const t = (type || 'info').toLowerCase();
    if (t === 'success') {
      return { Icon: CheckCircle2, bg: colors.successSoft, fg: colors.success };
    }
    if (t === 'warning') {
      return { Icon: AlertTriangle, bg: colors.warningSoft, fg: colors.warning };
    }
    if (t === 'error') {
      return { Icon: XCircle, bg: colors.errorSoft, fg: colors.error };
    }
    return { Icon: Info, bg: colors.infoSoft, fg: colors.info };
  };

  return (
    <SideDrawer visible={activeDrawer === 'notifications'} onClose={closeDrawer}>
      {/* Drawer Header */}
      <View style={[styles.header, { borderBottomColor: colors.divider }]}>
        <View style={styles.titleRow}>
          <Text style={[styles.title, { color: colors.text }]}>Notifications</Text>
          {unreadCount > 0 && (
            <View style={[styles.countPill, { backgroundColor: colors.errorSoft }]}>
              <Text style={[styles.countText, { color: colors.error }]}>
                {unreadCount} new
              </Text>
            </View>
          )}
        </View>
        <TouchableOpacity
          onPress={closeDrawer}
          style={[styles.closeBtn, { backgroundColor: colors.surface }]}
          accessibilityLabel="Close notifications drawer"
        >
          <X size={18} color={colors.text} />
        </TouchableOpacity>
      </View>

      {/* Filter & Actions Bar */}
      <View style={[styles.toolbar, { borderBottomColor: colors.divider }]}>
        <View style={styles.chips}>
          {(['all', 'unread'] as const).map((tab) => {
            const active = filter === tab;
            return (
              <TouchableOpacity
                key={tab}
                onPress={() => setFilter(tab)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? colors.primarySoft : colors.surface,
                    borderColor: active ? colors.primary : 'transparent',
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '700',
                    color: active ? colors.primary : colors.textSecondary,
                  }}
                >
                  {tab === 'all' ? `All (${notifications.length})` : `Unread (${unreadCount})`}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.actions}>
          {unreadCount > 0 && (
            <TouchableOpacity
              onPress={markAllAsRead}
              style={[styles.actionIcon, { backgroundColor: colors.primarySoft }]}
              accessibilityLabel="Mark all read"
            >
              <CheckCheck size={16} color={colors.primary} />
            </TouchableOpacity>
          )}
          {notifications.length > 0 && (
            <TouchableOpacity
              onPress={handleClearAll}
              style={[styles.actionIcon, { backgroundColor: colors.errorSoft }]}
              accessibilityLabel="Clear all notifications"
            >
              <Trash2 size={15} color={colors.error} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Notification List */}
      <FlatList
        data={visible}
        keyExtractor={(item, idx) => (item._id || item.id || `${idx}`).toString()}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={refreshNotifications}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
        renderItem={({ item }) => {
          const id = item._id || item.id || '';
          const { Icon, bg, fg } = getVisual(item.type);
          return (
            <TouchableOpacity
              activeOpacity={0.78}
              onPress={() => {
                if (!item.read && id) {
                  void markAsRead(id);
                }
              }}
              style={[
                styles.item,
                {
                  backgroundColor: item.read ? colors.card : colors.primarySoft,
                  borderColor: item.read ? colors.border : colors.primary + '38',
                },
              ]}
            >
              <View style={[styles.typeIcon, { backgroundColor: bg }]}>
                <Icon size={16} color={fg} strokeWidth={2.2} />
              </View>
              <View style={styles.itemBody}>
                <View style={styles.itemTop}>
                  <Text style={[styles.timeText, { color: colors.textMuted }]}>
                    {timeAgo(item.createdAt)}
                  </Text>
                  {!item.read && (
                    <View style={[styles.unreadDot, { backgroundColor: colors.primary }]} />
                  )}
                </View>
                <Text
                  style={[
                    styles.msgText,
                    {
                      color: colors.text,
                      fontWeight: item.read ? '500' : '700',
                    },
                  ]}
                  numberOfLines={3}
                >
                  {item.message}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => id && void deleteNotification(id)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityLabel="Delete notification"
              >
                <Trash2 size={14} color={colors.textMuted} />
              </TouchableOpacity>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <View style={[styles.emptyCircle, { backgroundColor: colors.surface }]}>
              <Bell size={24} color={colors.textMuted} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              {filter === 'unread' ? 'No unread alerts' : 'All caught up'}
            </Text>
            <Text style={[styles.emptySub, { color: colors.textMuted }]}>
              {filter === 'unread'
                ? 'Every notification has been read.'
                : 'New updates from projects and meetings will appear here.'}
            </Text>
          </View>
        }
      />

      {/* Footer CTA */}
      <TouchableOpacity
        activeOpacity={0.82}
        onPress={() => {
          closeDrawer();
          onOpenFullInbox();
        }}
        style={[
          styles.footerBtn,
          { borderTopColor: colors.divider, backgroundColor: colors.surface },
        ]}
      >
        <Text style={[styles.footerText, { color: colors.primary }]}>
          Open Full Notification Center
        </Text>
        <ChevronRight size={16} color={colors.primary} />
      </TouchableOpacity>
    </SideDrawer>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontSize: 18, fontWeight: '800', letterSpacing: -0.3 },
  countPill: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  countText: { fontSize: 11, fontWeight: '800' },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  chips: { flexDirection: 'row', gap: 6, flex: 1 },
  chip: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  actions: { flexDirection: 'row', gap: 6 },
  actionIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: { padding: 14, gap: 9, flexGrow: 1 },
  item: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  typeIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  itemBody: { flex: 1, gap: 3 },
  itemTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  timeText: { fontSize: 11, fontWeight: '600' },
  unreadDot: { width: 7, height: 7, borderRadius: 4 },
  msgText: { fontSize: 13, lineHeight: 18 },
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
    paddingHorizontal: 24,
  },
  emptyCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: { fontSize: 16, fontWeight: '800' },
  emptySub: { fontSize: 12.5, textAlign: 'center', marginTop: 4, lineHeight: 18 },
  footerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  footerText: { fontSize: 13, fontWeight: '700' },
});
