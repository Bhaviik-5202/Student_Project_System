import React, { useEffect } from 'react';
import {
  ActivityIndicator,
  Pressable,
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
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Info,
  Loader2,
  Trash2,
  XCircle,
} from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';
import { AppNotification } from '../types';
import { timeAgo } from '../utils/formatters';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export type NotificationVisualType =
  | 'success'
  | 'warning'
  | 'error'
  | 'danger'
  | 'alert'
  | 'loading'
  | 'info'
  | 'blank'
  | string;

export interface NotificationVisualMeta {
  color: string;
  label: string;
  Icon: typeof Info;
  spin?: boolean;
}

/**
 * Shared Notification Center visual metadata (colors, labels, icons).
 * Matches web `getNotificationVisualMeta` so Notification Screen, Drawer,
 * and floating in-app toast banners share one consistent design language.
 */
export function getNotificationVisualMeta(type?: NotificationVisualType): NotificationVisualMeta {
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
      return { color: '#6366F1', label: 'Loading', Icon: Loader2, spin: true };
    case 'info':
    case 'blank':
    case '':
      return { color: '#1E86FF', label: 'Info', Icon: Info };
    default:
      return { color: '#1E86FF', label: type || 'System', Icon: Info };
  }
}

export interface NotificationCardProps {
  title?: string;
  message: string;
  type?: NotificationVisualType;
  time?: string;
  unread?: boolean;
  compact?: boolean;
  clampMessage?: boolean;
  elevated?: boolean;
  isBusy?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  onMarkRead?: () => void;
  onDelete?: () => void;
  rightAction?: React.ReactNode;
}

/**
 * NotificationCard
 * Glassmorphic light/dark notification card matching the Notification Center
 * design: solid vibrant rounded-square icon badge, `Title · timeAgo`,
 * unread blue dot + crisp highlight border, and optional quick actions.
 */
export const NotificationCard: React.FC<NotificationCardProps> = ({
  title,
  message,
  type,
  time = 'Just now',
  unread = false,
  compact = false,
  clampMessage = false,
  elevated = false,
  isBusy = false,
  disabled = false,
  onPress,
  onMarkRead,
  onDelete,
  rightAction,
}) => {
  const { colors, isDark } = useTheme();
  const reducedMotion = useReducedMotion();
  const { color, label, Icon, spin } = getNotificationVisualMeta(type);

  const pressScale = useSharedValue(1);
  const spinDeg = useSharedValue(0);

  useEffect(() => {
    if (!spin || reducedMotion) return;
    spinDeg.value = withRepeat(
      withTiming(360, { duration: 900, easing: Easing.linear }),
      -1,
      false
    );
  }, [reducedMotion, spin, spinDeg]);

  const cardPressStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pressScale.value }],
  }));

  const iconSpinStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spin ? spinDeg.value : 0}deg` }],
  }));

  const isInteractive = Boolean(onPress) && !isBusy && !disabled;

  const handlePressIn = () => {
    if (reducedMotion || !isInteractive) return;
    pressScale.value = withSpring(0.985, { stiffness: 400, damping: 28 });
  };

  const handlePressOut = () => {
    if (reducedMotion) return;
    pressScale.value = withSpring(1, { stiffness: 360, damping: 24 });
  };

  const showFooterActions = Boolean((!compact && unread && onMarkRead) || (!compact && onDelete));

  const cardBg = isDark
    ? elevated
      ? 'rgba(15, 23, 42, 0.96)'
      : 'rgba(15, 23, 42, 0.78)'
    : elevated
      ? 'rgba(255, 255, 255, 0.98)'
      : '#ffffff';

  const cardBorder = unread
    ? isDark
      ? 'rgba(96, 165, 250, 0.45)'
      : 'rgba(59, 130, 246, 0.42)'
    : isDark
      ? 'rgba(255, 255, 255, 0.1)'
      : 'rgba(15, 23, 42, 0.07)';

  return (
    <AnimatedPressable
      disabled={!isInteractive}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={onPress}
      style={[
        styles.card,
        compact ? styles.cardCompact : styles.cardDefault,
        elevated && styles.cardElevated,
        {
          backgroundColor: cardBg,
          borderColor: cardBorder,
          borderWidth: unread ? 1.25 : 1,
        },
        cardPressStyle,
      ]}
    >
      <View style={styles.row}>
        {/* Vibrant solid colored rounded-square icon badge */}
        <View
          style={[
            styles.iconBadge,
            compact ? styles.iconBadgeCompact : styles.iconBadgeDefault,
            { backgroundColor: color },
          ]}
        >
          <Animated.View style={spin ? iconSpinStyle : undefined}>
            <Icon size={compact ? 16 : 19} color="#ffffff" strokeWidth={2.2} />
          </Animated.View>
        </View>

        <View style={styles.body}>
          <View style={styles.headerLine}>
            <Text
              style={[
                styles.titleText,
                { color: colors.text, fontSize: compact ? 13 : 14 },
              ]}
              numberOfLines={1}
            >
              {title || label}
            </Text>
            <Text style={[styles.dotSep, { color: colors.textMuted }]}>·</Text>
            <Text
              style={[
                styles.timeText,
                { color: colors.textMuted, fontSize: compact ? 11 : 11.5 },
              ]}
            >
              {time}
            </Text>
            {unread && <View style={styles.unreadDot} />}
          </View>

          <Text
            style={[
              styles.descText,
              {
                color: isDark ? 'rgba(255, 255, 255, 0.72)' : colors.textSecondary,
                fontSize: compact ? 12.25 : 13,
                lineHeight: compact ? 17 : 18.5,
                fontWeight: unread ? '500' : '400',
              },
            ]}
            numberOfLines={clampMessage ? 2 : undefined}
          >
            {message}
          </Text>

          {showFooterActions && (
            <View style={styles.itemActions}>
              {unread && onMarkRead && (
                <TouchableOpacity
                  disabled={isBusy}
                  onPress={onMarkRead}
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
                      <Text style={[styles.miniBtnText, { color: colors.primary }]}>
                        Mark read
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              )}

              {onDelete && (
                <TouchableOpacity
                  disabled={isBusy}
                  onPress={onDelete}
                  style={styles.miniDelete}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  accessibilityLabel="Delete notification"
                >
                  <Trash2 size={15} color={colors.textMuted} />
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>

        {rightAction ? (
          <View style={styles.rightAction}>{rightAction}</View>
        ) : compact && onDelete ? (
          <TouchableOpacity
            disabled={isBusy}
            onPress={onDelete}
            style={styles.compactDelete}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityLabel="Delete notification"
          >
            <Trash2 size={14} color={colors.textMuted} />
          </TouchableOpacity>
        ) : null}
      </View>
    </AnimatedPressable>
  );
};

export interface AnimatedNotificationCardProps {
  item: AppNotification;
  index: number;
  compact?: boolean;
  clampMessage?: boolean;
  isBusy?: boolean;
  onMarkRead?: (id: string) => void;
  onDelete?: (id: string) => void;
  onPressItem?: (item: AppNotification) => void;
}

/**
 * AnimatedNotificationCard
 * Spring scale/opacity pop-in wrapper mirroring web AnimatedListItem physics:
 * stiffness 350, damping 40, staggered reveal, smooth layout transition & exit.
 * Keeps layout animations on outer Animated.View and opacity/transform on inner
 * Animated.View to avoid Reanimated overwrite warnings.
 */
export const AnimatedNotificationCard: React.FC<AnimatedNotificationCardProps> = ({
  item,
  index,
  compact = false,
  clampMessage = false,
  isBusy = false,
  onMarkRead,
  onDelete,
  onPressItem,
}) => {
  const reducedMotion = useReducedMotion();
  const id = (item._id || item.id || '').toString();

  const scale = useSharedValue(reducedMotion ? 1 : 0.72);
  const opacity = useSharedValue(reducedMotion ? 1 : 0);

  useEffect(() => {
    if (reducedMotion) {
      scale.value = 1;
      opacity.value = 1;
      return;
    }
    const delayMs = Math.min(index, 12) * (compact ? 70 : 140);
    opacity.value = withDelay(
      delayMs,
      withTiming(1, { duration: 220, easing: Easing.out(Easing.cubic) })
    );
    scale.value = withDelay(
      delayMs,
      withSpring(1, { stiffness: 350, damping: 40, mass: 1 })
    );
  }, [compact, index, opacity, reducedMotion, scale]);

  const cardAnimStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
    transformOrigin: 'top center',
  }));

  return (
    <Animated.View
      layout={LinearTransition.springify().stiffness(350).damping(40)}
      exiting={FadeOut.duration(180)}
    >
      <Animated.View style={cardAnimStyle}>
        <NotificationCard
          title={item.title}
          message={item.message}
          type={item.type}
          time={timeAgo(item.createdAt)}
          unread={!item.read}
          compact={compact}
          clampMessage={clampMessage}
          isBusy={isBusy}
          onPress={() => {
            if (!item.read && id && onMarkRead) onMarkRead(id);
            if (onPressItem) onPressItem(item);
          }}
          onMarkRead={id && onMarkRead ? () => onMarkRead(id) : undefined}
          onDelete={id && onDelete ? () => onDelete(id) : undefined}
        />
      </Animated.View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    shadowColor: '#0f172a',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  cardDefault: {
    padding: 14,
  },
  cardCompact: {
    padding: 12,
    borderRadius: 16,
  },
  cardElevated: {
    shadowOpacity: 0.16,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  iconBadge: {
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0f172a',
    shadowOpacity: 0.14,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  iconBadgeDefault: {
    width: 40,
    height: 40,
    borderRadius: 14,
  },
  iconBadgeCompact: {
    width: 34,
    height: 34,
    borderRadius: 11,
    marginTop: 1,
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
    fontWeight: '700',
    flexShrink: 1,
  },
  dotSep: {
    fontSize: 12,
    fontWeight: '700',
  },
  timeText: {
    fontWeight: '500',
    flexShrink: 0,
  },
  unreadDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginLeft: 2,
    backgroundColor: '#3b82f6',
  },
  descText: {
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
  miniBtnText: {
    fontSize: 11,
    fontWeight: '700',
  },
  miniDelete: {
    marginLeft: 'auto',
    padding: 4,
  },
  compactDelete: {
    padding: 4,
    alignSelf: 'flex-start',
  },
  rightAction: {
    alignSelf: 'center',
    marginLeft: 2,
  },
});
