import React from 'react';
import {
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Bell, CheckCheck, Trash2 } from 'lucide-react-native';
import { ScreenContainer } from '../../components/ScreenContainer';
import { AppHeader } from '../../components/AppHeader';
import { Badge, Card, EmptyState } from '../../components/UI';
import { useNotifications } from '../../context/NotificationContext';
import { useTheme } from '../../context/ThemeContext';
import { timeAgo } from '../../utils/formatters';

export const NotificationsScreen: React.FC = () => {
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

  const handleClearAll = () => {
    if (notifications.length === 0) return;
    Alert.alert('Clear Notifications', 'Remove all notifications?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear All', style: 'destructive', onPress: clearAll },
    ]);
  };

  return (
    <ScreenContainer scroll={false}>
      <AppHeader
        title="Notifications"
        subtitle={unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
        showBack
        showBell={false}
        rightAction={
          <View style={styles.headerActions}>
            {unreadCount > 0 && (
              <TouchableOpacity
                onPress={markAllAsRead}
                style={[styles.iconBtn, { backgroundColor: colors.primarySoft }]}
                accessibilityLabel="Mark all read"
              >
                <CheckCheck size={18} color={colors.primary} />
              </TouchableOpacity>
            )}
            {notifications.length > 0 && (
              <TouchableOpacity
                onPress={handleClearAll}
                style={[styles.iconBtn, { backgroundColor: colors.errorSoft }]}
                accessibilityLabel="Clear all notifications"
              >
                <Trash2 size={18} color={colors.error} />
              </TouchableOpacity>
            )}
          </View>
        }
      />

      <FlatList
        data={notifications}
        keyExtractor={(item, idx) => (item._id || item.id || `${idx}`).toString()}
        contentContainerStyle={styles.list}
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
          return (
            <Card
              style={{
                borderLeftWidth: item.read ? 1 : 4,
                borderLeftColor: item.read ? colors.border : colors.primary,
                opacity: item.read ? 0.8 : 1,
              }}
              onPress={() => {
                if (!item.read && id) markAsRead(id);
              }}
            >
              <View style={styles.row}>
                <View style={[styles.dotBox, { backgroundColor: colors.primarySoft }]}>
                  <Bell size={16} color={colors.primary} />
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <View style={styles.topRow}>
                    <Badge
                      label={item.type || 'info'}
                      tone={
                        item.type === 'error'
                          ? 'error'
                          : item.type === 'warning'
                            ? 'warning'
                            : item.type === 'success'
                              ? 'success'
                              : 'info'
                      }
                    />
                    <Text style={{ fontSize: 11, color: colors.textMuted }}>
                      {timeAgo(item.createdAt)}
                    </Text>
                  </View>
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: item.read ? '500' : '700',
                      color: colors.text,
                      lineHeight: 20,
                    }}
                  >
                    {item.message}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => id && deleteNotification(id)}>
                  <Trash2 size={16} color={colors.textMuted} />
                </TouchableOpacity>
              </View>
            </Card>
          );
        }}
        ListEmptyComponent={
          <EmptyState
            title="All caught up!"
            message="You have no notifications right now."
          />
        }
      />
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  headerActions: { flexDirection: 'row', gap: 8 },
  iconBtn: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  list: { padding: 16, gap: 10, paddingBottom: 30 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  dotBox: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
