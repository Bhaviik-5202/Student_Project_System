import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import Animated, {
  Easing,
  FadeOut,
  LinearTransition,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { X } from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';
import { useSmartSafeInsets } from './ScreenContainer';
import { NotificationCard, NotificationVisualType } from './NotificationCard';

export interface ToastOptions {
  id?: string;
  type?: NotificationVisualType;
  title?: string;
  message: string;
  time?: string;
  duration?: number;
  unread?: boolean;
  onPress?: () => void;
}

interface ToastRecord extends ToastOptions {
  id: string;
  duration: number;
}

type ToastListener = (toasts: ToastRecord[]) => void;

const MAX_VISIBLE_TOASTS = 3;
const DEFAULT_DURATION_MS = 3800;

let activeToasts: ToastRecord[] = [];
let toastCounter = 0;
const listeners = new Set<ToastListener>();

function emitToasts() {
  const snapshot = [...activeToasts];
  listeners.forEach((fn) => fn(snapshot));
}

function dismissToast(id: string) {
  const next = activeToasts.filter((t) => t.id !== id);
  if (next.length !== activeToasts.length) {
    activeToasts = next;
    emitToasts();
  }
}

function pushToast(options: ToastOptions): string {
  const id = options.id || `toast-${Date.now()}-${++toastCounter}`;
  const duration = options.duration ?? DEFAULT_DURATION_MS;
  const record: ToastRecord = {
    ...options,
    id,
    duration,
    unread: options.unread ?? true,
  };
  // Deduplicate by id if the same notification arrives twice, keep newest on top
  activeToasts = [record, ...activeToasts.filter((t) => t.id !== id)].slice(
    0,
    MAX_VISIBLE_TOASTS
  );
  emitToasts();
  return id;
}

/**
 * Global imperative toast helper rendering the exact NotificationCard design
 * across the mobile app (mirroring web `CustomToaster.jsx`).
 */
export const toast = {
  show: (options: ToastOptions) => pushToast(options),
  success: (message: string, title?: string, onPress?: () => void) =>
    pushToast({ type: 'success', title, message, onPress }),
  error: (message: string, title?: string, onPress?: () => void) =>
    pushToast({ type: 'error', title, message, onPress, duration: 4600 }),
  warning: (message: string, title?: string, onPress?: () => void) =>
    pushToast({ type: 'warning', title, message, onPress, duration: 4200 }),
  info: (message: string, title?: string, onPress?: () => void) =>
    pushToast({ type: 'info', title, message, onPress }),
  dismiss: (id: string) => dismissToast(id),
  clear: () => {
    activeToasts = [];
    emitToasts();
  },
};

interface ToastBannerItemProps {
  item: ToastRecord;
  onDismiss: (id: string) => void;
}

const ToastBannerItem: React.FC<ToastBannerItemProps> = ({ item, onDismiss }) => {
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();
  const dismissedRef = useRef(false);

  const opacity = useSharedValue(reducedMotion ? 1 : 0);
  const scale = useSharedValue(reducedMotion ? 1 : 0.86);
  const translateY = useSharedValue(reducedMotion ? 0 : -18);

  const handleClose = useCallback(() => {
    if (dismissedRef.current) return;
    dismissedRef.current = true;
    onDismiss(item.id);
  }, [item.id, onDismiss]);

  useEffect(() => {
    if (reducedMotion) {
      opacity.value = 1;
      scale.value = 1;
      translateY.value = 0;
    } else {
      opacity.value = withTiming(1, { duration: 190, easing: Easing.out(Easing.cubic) });
      scale.value = withSpring(1, { stiffness: 350, damping: 34, mass: 1 });
      translateY.value = withSpring(0, { stiffness: 340, damping: 32, mass: 1 });
    }

    if (item.duration <= 0) return;
    const timer = setTimeout(handleClose, item.duration);
    return () => clearTimeout(timer);
  }, [handleClose, item.duration, opacity, reducedMotion, scale, translateY]);

  const swipeGesture = Gesture.Pan()
    .activeOffsetY([-8, 8])
    .onUpdate((e) => {
      if (e.translationY < 0) {
        translateY.value = e.translationY;
        opacity.value = Math.max(0.25, 1 + e.translationY / 90);
      }
    })
    .onEnd((e) => {
      if (e.translationY < -36 || e.velocityY < -420) {
        runOnJS(handleClose)();
      } else {
        translateY.value = withSpring(0, { stiffness: 350, damping: 30 });
        opacity.value = withTiming(1, { duration: 140 });
      }
    });

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }, { scale: scale.value }],
  }));

  return (
    <Animated.View
      layout={LinearTransition.springify().stiffness(350).damping(40)}
      exiting={FadeOut.duration(180)}
      style={styles.itemWrap}
    >
      <GestureDetector gesture={swipeGesture}>
        <Animated.View style={animatedStyle}>
          <NotificationCard
            compact
            elevated
            clampMessage
            type={item.type}
            title={item.title}
            message={item.message}
            time={item.time || 'Just now'}
            unread={item.unread}
            onPress={() => {
              item.onPress?.();
              handleClose();
            }}
            rightAction={
              <TouchableOpacity
                onPress={handleClose}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                style={styles.closeBtn}
                accessibilityRole="button"
                accessibilityLabel="Dismiss notification"
              >
                <X size={16} color={colors.textMuted} />
              </TouchableOpacity>
            }
          />
        </Animated.View>
      </GestureDetector>
    </Animated.View>
  );
};

/**
 * NotificationToastHost
 * Renders floating NotificationCard banners cleanly below the top safe area
 * so they never overlap keyboards or bottom navigation tabs.
 */
export const NotificationToastHost: React.FC = () => {
  const safe = useSmartSafeInsets();
  const [items, setItems] = useState<ToastRecord[]>(activeToasts);

  useEffect(() => {
    listeners.add(setItems);
    return () => {
      listeners.delete(setItems);
    };
  }, []);

  if (items.length === 0) return null;

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.viewport,
        { top: Math.max(10, safe.top + 8) },
      ]}
    >
      {items.map((item) => (
        <ToastBannerItem key={item.id} item={item} onDismiss={dismissToast} />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  viewport: {
    position: 'absolute',
    left: 12,
    right: 12,
    zIndex: 9999,
    gap: 8,
  },
  itemWrap: {
    width: '100%',
  },
  closeBtn: {
    padding: 4,
    borderRadius: 8,
  },
});
