import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { ArrowLeft, Bell } from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';
import { useNotifications } from '../context/NotificationContext';
import { useAuth } from '../context/AuthContext';
import { ROLE_LABELS } from '../config/roles';
import { Avatar } from './UI';

interface AppHeaderProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  showBell?: boolean;
  showProfile?: boolean;
  /** Places the Profile avatar button at the top-left (used on Dashboard) */
  profileLeft?: boolean;
  rightAction?: React.ReactNode;
}

/**
 * Material 3 native Android top app bar.
 * Profile avatar navigates to the dedicated Profile screen (`ProfileTab`).
 * Bell icon navigates to the dedicated Notifications screen (`Notifications`).
 */
export const AppHeader: React.FC<AppHeaderProps> = ({
  title,
  subtitle,
  showBack = false,
  showBell = true,
  showProfile = true,
  profileLeft = false,
  rightAction,
}) => {
  const { colors } = useTheme();
  const { unreadCount } = useNotifications();
  const { user, isAuthenticated } = useAuth();
  const navigation = useNavigation<any>();

  const displayBell = showBell && isAuthenticated;
  const displayProfile = showProfile && isAuthenticated;

  const handleBack = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else if (isAuthenticated) {
      navigation.navigate('MainTabs', { screen: 'HomeTab' });
    }
  };

  const openProfileScreen = () => {
    navigation.navigate('ProfileTab');
  };

  const openNotificationsScreen = () => {
    navigation.navigate('Notifications');
  };

  const profileAvatarButton = displayProfile ? (
    <TouchableOpacity
      onPress={openProfileScreen}
      activeOpacity={0.78}
      style={[styles.avatarBtn, { borderColor: colors.border }]}
      accessibilityRole="button"
      accessibilityLabel="Open profile screen"
      hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
    >
      <Avatar name={user?.name} uri={user?.avatar} role={user?.role} size={34} />
    </TouchableOpacity>
  ) : null;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.card,
          borderBottomColor: colors.border,
        },
      ]}
    >
      <View style={styles.leftRow}>
        {showBack ? (
          <TouchableOpacity
            onPress={handleBack}
            activeOpacity={0.72}
            style={[styles.backBtn, { backgroundColor: colors.surface }]}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
          >
            <ArrowLeft size={20} color={colors.text} strokeWidth={2.1} />
          </TouchableOpacity>
        ) : profileLeft ? (
          profileAvatarButton
        ) : null}
        <View style={styles.titleWrap}>
          <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={[styles.subtitle, { color: colors.textMuted }]} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : isAuthenticated && user?.role ? (
            <Text style={[styles.subtitle, { color: colors.primary }]} numberOfLines={1}>
              {ROLE_LABELS[user.role]}
            </Text>
          ) : null}
        </View>
      </View>

      <View style={styles.rightRow}>
        {rightAction}
        {displayBell ? (
          <TouchableOpacity
            onPress={openNotificationsScreen}
            activeOpacity={0.75}
            style={[styles.iconBtn, { backgroundColor: colors.surface }]}
            accessibilityRole="button"
            accessibilityLabel="Open notifications screen"
            hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
          >
            <Bell size={19} color={colors.text} strokeWidth={2} />
            {unreadCount > 0 ? (
              <View
                style={[
                  styles.badge,
                  { backgroundColor: colors.error, borderColor: colors.card },
                ]}
              >
                <Text style={styles.badgeText}>
                  {unreadCount > 9 ? '9+' : unreadCount}
                </Text>
              </View>
            ) : null}
          </TouchableOpacity>
        ) : null}
        {!profileLeft ? profileAvatarButton : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 9,
    minHeight: 56,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  leftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    marginRight: 8,
  },
  titleWrap: {
    flex: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.25,
  },
  subtitle: {
    fontSize: 11.5,
    fontWeight: '600',
    marginTop: 1,
  },
  rightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  avatarBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  badge: {
    position: 'absolute',
    top: -1,
    right: -1,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3.5,
  },
  badgeText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '800',
  },
});
