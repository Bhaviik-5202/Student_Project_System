import React from 'react';
import { Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';
import { ArrowLeft, Bell } from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';
import { useNotifications } from '../context/NotificationContext';
import { useAuth } from '../context/AuthContext';
import { ROLE_LABELS } from '../config/roles';
import { Avatar } from './UI';

const HeaderActionButton: React.FC<{
  onPress: () => void;
  style: StyleProp<ViewStyle>;
  rippleColor: string;
  accessibilityLabel: string;
  children: React.ReactNode;
}> = ({ onPress, style, rippleColor, accessibilityLabel, children }) => {
  const reducedMotion = useReducedMotion();
  const scale = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View style={animStyle}>
      <Pressable
        onPress={onPress}
        onPressIn={() => {
          if (!reducedMotion) {
            scale.value = withSpring(0.92, { stiffness: 400, damping: 22, mass: 0.6 });
          }
        }}
        onPressOut={() => {
          if (!reducedMotion) {
            scale.value = withSpring(1, { stiffness: 360, damping: 20, mass: 0.6 });
          }
        }}
        android_ripple={{ color: rippleColor, borderless: true, radius: 22 }}
        style={style}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
};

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
 * Clean, softly tinted top app bar with clear active page title hierarchy.
 * Light/Dark aware; back button is only rendered for nested form/detail flows.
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
  const { colors, isDark } = useTheme();
  const { unreadCount } = useNotifications();
  const { user, isAuthenticated } = useAuth();
  const navigation = useNavigation<any>();

  const displayBell = showBell && isAuthenticated;
  const displayProfile = showProfile && isAuthenticated;

  const headerBg = isDark ? '#0f182e' : '#f1f5ff';
  const headerBorder = isDark
    ? 'rgba(129, 140, 248, 0.2)'
    : 'rgba(37, 99, 235, 0.12)';
  const actionBg = isDark ? 'rgba(255, 255, 255, 0.07)' : '#ffffff';
  const actionBorder = isDark
    ? 'rgba(148, 163, 184, 0.16)'
    : 'rgba(37, 99, 235, 0.12)';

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

  const rippleColor = isDark
    ? 'rgba(147, 197, 253, 0.18)'
    : 'rgba(37, 99, 235, 0.14)';

  const profileAvatarButton = displayProfile ? (
    <HeaderActionButton
      onPress={openProfileScreen}
      style={[styles.avatarBtn, { borderColor: actionBorder, backgroundColor: actionBg }]}
      rippleColor={rippleColor}
      accessibilityLabel="Open profile screen"
    >
      <Avatar name={user?.name} uri={user?.avatar} role={user?.role} size={32} />
    </HeaderActionButton>
  ) : null;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: headerBg,
          borderBottomColor: headerBorder,
        },
      ]}
    >
      <View style={styles.leftRow}>
        {showBack ? (
          <HeaderActionButton
            onPress={handleBack}
            style={[
              styles.backBtn,
              { backgroundColor: actionBg, borderColor: actionBorder },
            ]}
            rippleColor={rippleColor}
            accessibilityLabel="Go back"
          >
            <ArrowLeft size={19} color={colors.text} strokeWidth={2} />
          </HeaderActionButton>
        ) : profileLeft ? (
          profileAvatarButton
        ) : (
          <View
            style={[
              styles.titleAccent,
              { backgroundColor: colors.primary },
            ]}
          />
        )}

        <View style={styles.titleWrap}>
          <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={[styles.subtitle, { color: colors.textSecondary }]} numberOfLines={1}>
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
          <HeaderActionButton
            onPress={openNotificationsScreen}
            style={[
              styles.iconBtn,
              { backgroundColor: actionBg, borderColor: actionBorder },
            ]}
            rippleColor={rippleColor}
            accessibilityLabel="Open notifications screen"
          >
            <Bell size={18} color={colors.text} strokeWidth={2} />
            {unreadCount > 0 ? (
              <View
                style={[
                  styles.badge,
                  { backgroundColor: colors.error, borderColor: headerBg },
                ]}
              >
                <Text style={styles.badgeText}>
                  {unreadCount > 9 ? '9+' : unreadCount}
                </Text>
              </View>
            ) : null}
          </HeaderActionButton>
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
    paddingVertical: 11,
    minHeight: 60,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  leftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    marginRight: 8,
  },
  titleAccent: {
    width: 4,
    height: 28,
    borderRadius: 2,
  },
  titleWrap: {
    flex: 1,
  },
  title: {
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: -0.35,
  },
  subtitle: {
    fontSize: 11.5,
    fontWeight: '600',
    marginTop: 1,
    opacity: 0.85,
  },
  rightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  avatarBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  badge: {
    position: 'absolute',
    top: -2,
    right: -2,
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
