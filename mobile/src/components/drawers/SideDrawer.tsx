import React, { useEffect, useState } from 'react';
import {
  BackHandler,
  Dimensions,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '../../context/ThemeContext';
import { useSmartSafeInsets } from '../ScreenContainer';

interface SideDrawerProps {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: number;
}

/**
 * Right-side sliding native drawer with:
 *  - Smooth Reanimated slide-in / slide-out
 *  - Interactive swipe-right-to-close gesture (react-native-gesture-handler)
 *  - Subtle dimmed backdrop fading proportionally with drag offset
 *  - Android hardware Back button dismissal
 *  - Proper safe-area clearance on top & bottom
 */
export const SideDrawer: React.FC<SideDrawerProps> = ({
  visible,
  onClose,
  children,
  maxWidth = 360,
}) => {
  const { colors } = useTheme();
  const safe = useSmartSafeInsets();
  const screenWidth = Dimensions.get('window').width;
  const drawerWidth = Math.min(Math.round(screenWidth * 0.86), maxWidth);

  const [mounted, setMounted] = useState(visible);
  const translateX = useSharedValue(drawerWidth);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      translateX.value = withTiming(0, {
        duration: 260,
        easing: Easing.out(Easing.cubic),
      });
    } else if (mounted) {
      translateX.value = withTiming(
        drawerWidth,
        {
          duration: 220,
          easing: Easing.in(Easing.cubic),
        },
        (finished) => {
          if (finished) {
            runOnJS(setMounted)(false);
          }
        }
      );
    }
  }, [visible, drawerWidth, mounted, translateX]);

  // Android hardware back closes the active drawer instead of navigating away
  useEffect(() => {
    if (!visible || Platform.OS !== 'android') return undefined;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [visible, onClose]);

  const panGesture = Gesture.Pan()
    .activeOffsetX([12, 999])
    .failOffsetY([-16, 16])
    .onUpdate((e) => {
      if (e.translationX > 0) {
        translateX.value = Math.min(drawerWidth, e.translationX);
      }
    })
    .onEnd((e) => {
      if (e.translationX > drawerWidth * 0.28 || e.velocityX > 650) {
        translateX.value = withTiming(
          drawerWidth,
          { duration: 190, easing: Easing.in(Easing.cubic) },
          (finished) => {
            if (finished) {
              runOnJS(onClose)();
            }
          }
        );
      } else {
        translateX.value = withTiming(0, {
          duration: 190,
          easing: Easing.out(Easing.cubic),
        });
      }
    });

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: interpolate(translateX.value, [0, drawerWidth], [1, 0]),
  }));

  const panelStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  if (!mounted) return null;

  return (
    <View style={styles.root} pointerEvents={visible ? 'auto' : 'none'}>
      <Animated.View
        style={[
          styles.backdrop,
          { backgroundColor: colors.overlay },
          backdropStyle,
        ]}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
      </Animated.View>

      <GestureDetector gesture={panGesture}>
        <Animated.View
          style={[
            styles.panel,
            {
              width: drawerWidth,
              backgroundColor: colors.card,
              borderLeftColor: colors.border,
              paddingTop: safe.top,
              paddingBottom: safe.bottom,
            },
            panelStyle,
          ]}
        >
          <View style={[styles.dragHandleWrap]}>
            <View style={[styles.dragPill, { backgroundColor: colors.border }]} />
          </View>
          <View style={styles.content}>{children}</View>
        </Animated.View>
      </GestureDetector>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFill,
    zIndex: 900,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
  },
  panel: {
    height: '100%',
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderTopLeftRadius: 24,
    borderBottomLeftRadius: 24,
    shadowColor: '#020617',
    shadowOpacity: 0.24,
    shadowRadius: 24,
    shadowOffset: { width: -6, height: 0 },
    elevation: 20,
    overflow: 'hidden',
  },
  dragHandleWrap: {
    position: 'absolute',
    left: 6,
    top: '50%',
    marginTop: -22,
    zIndex: 10,
    justifyContent: 'center',
  },
  dragPill: {
    width: 3.5,
    height: 44,
    borderRadius: 4,
    opacity: 0.8,
  },
  content: {
    flex: 1,
    paddingLeft: 4,
  },
});
