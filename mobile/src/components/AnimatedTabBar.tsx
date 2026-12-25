import React, { useEffect, useState } from 'react';
import {
  Keyboard,
  LayoutChangeEvent,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '../context/ThemeContext';
import { useSmartSafeInsets } from './ScreenContainer';

const SPRING_CONFIG = {
  damping: 22,
  stiffness: 260,
  mass: 0.72,
};

const PRESS_SPRING = {
  damping: 22,
  stiffness: 380,
  mass: 0.6,
};

interface TabItemProps {
  focused: boolean;
  isAllMenu?: boolean;
  label: string;
  activeColor: string;
  inactiveColor: string;
  rippleColor: string;
  renderIcon?: (props: { focused: boolean; color: string; size: number }) => React.ReactNode;
  onPress: () => void;
  onLongPress: () => void;
  reducedMotion: boolean;
}

const AnimatedTabItem: React.FC<TabItemProps> = ({
  focused,
  isAllMenu = false,
  label,
  activeColor,
  inactiveColor,
  rippleColor,
  renderIcon,
  onPress,
  onLongPress,
  reducedMotion,
}) => {
  const focusScale = useSharedValue(focused ? (isAllMenu ? 1.1 : 1.07) : 1);
  const pressScale = useSharedValue(1);

  useEffect(() => {
    const target = focused ? (isAllMenu ? 1.1 : 1.07) : 1;
    focusScale.value = reducedMotion ? target : withSpring(target, SPRING_CONFIG);
  }, [focused, focusScale, isAllMenu, reducedMotion]);

  const iconWrapStyle = useAnimatedStyle(() => ({
    transform: [{ scale: focusScale.value }],
  }));

  const pressWrapStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pressScale.value }],
  }));

  const handlePressIn = () => {
    if (reducedMotion) return;
    pressScale.value = withSpring(0.92, PRESS_SPRING);
  };

  const handlePressOut = () => {
    if (reducedMotion) return;
    pressScale.value = withSpring(1, PRESS_SPRING);
  };

  const color = focused ? activeColor : inactiveColor;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={focused ? { selected: true } : {}}
      accessibilityLabel={label}
      android_ripple={{ color: rippleColor, borderless: true, radius: 34 }}
      onPress={onPress}
      onLongPress={onLongPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={styles.tabItem}
    >
      <Animated.View style={[styles.tabInner, pressWrapStyle]}>
        <Animated.View style={[styles.iconSlot, iconWrapStyle]}>
          {renderIcon ? renderIcon({ focused, color, size: 20 }) : null}
        </Animated.View>
        <Text
          numberOfLines={1}
          style={[
            styles.tabLabel,
            {
              color,
              fontWeight: focused ? '800' : '600',
              opacity: focused ? 1 : 0.78,
            },
          ]}
        >
          {label}
        </Text>
      </Animated.View>
    </Pressable>
  );
};

/**
 * AnimatedTabBar
 * Modern translucent bottom navigation bar with a smoothly gliding
 * Reanimated pill indicator, responsive icon scaling, and safe-area support.
 */
export const AnimatedTabBar: React.FC<BottomTabBarProps> = ({
  state,
  descriptors,
  navigation,
}) => {
  const { colors, isDark } = useTheme();
  const safe = useSmartSafeInsets();
  const reducedMotion = useReducedMotion();
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [rowWidth, setRowWidth] = useState(0);

  const activeIndex = useSharedValue(state.index);
  const indicatorWidth = rowWidth > 0 ? rowWidth / state.routes.length : 0;

  useEffect(() => {
    activeIndex.value = reducedMotion
      ? state.index
      : withSpring(state.index, SPRING_CONFIG);
  }, [activeIndex, reducedMotion, state.index]);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, () => setKeyboardVisible(true));
    const hideSub = Keyboard.addListener(hideEvent, () => setKeyboardVisible(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const pillAnimStyle = useAnimatedStyle(() => ({
    opacity: indicatorWidth > 0 ? (reducedMotion ? 1 : withTiming(1, { duration: 150 })) : 0,
    transform: [{ translateX: activeIndex.value * indicatorWidth }],
  }));

  if (keyboardVisible) return null;

  const bottomInset = Math.max(8, safe.bottom);
  const barBg = isDark ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 255, 255, 0.88)';
  const barBorder = isDark
    ? 'rgba(148, 163, 184, 0.16)'
    : 'rgba(15, 23, 42, 0.08)';
  const pillBg = isDark
    ? 'rgba(96, 165, 250, 0.18)'
    : 'rgba(37, 99, 235, 0.11)';

  const handleLayout = (e: LayoutChangeEvent) => {
    const nextW = e.nativeEvent.layout.width;
    if (nextW > 0 && Math.abs(nextW - rowWidth) > 0.5) {
      setRowWidth(nextW);
    }
  };

  return (
    <View
      style={[
        styles.outer,
        {
          paddingBottom: bottomInset,
          backgroundColor: 'transparent',
        },
      ]}
      pointerEvents="box-none"
    >
      <View
        style={[
          styles.dock,
          {
            backgroundColor: barBg,
            borderColor: barBorder,
          },
        ]}
      >
        <View style={styles.row} onLayout={handleLayout}>
          {indicatorWidth > 0 && (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.slidingIndicatorWrap,
                { width: indicatorWidth },
                pillAnimStyle,
              ]}
            >
              <View style={[styles.slidingPill, { backgroundColor: pillBg }]} />
            </Animated.View>
          )}

          {state.routes.map((route, index) => {
            const { options } = descriptors[route.key];
            const focused = state.index === index;
            const label =
              typeof options.tabBarLabel === 'string'
                ? options.tabBarLabel
                : options.title !== undefined
                  ? options.title
                  : route.name;

            const onPress = () => {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!focused && !event.defaultPrevented) {
                navigation.navigate(route.name);
              }
            };

            const onLongPress = () => {
              navigation.emit({
                type: 'tabLongPress',
                target: route.key,
              });
            };

            const rippleColor = isDark
              ? 'rgba(147, 197, 253, 0.16)'
              : 'rgba(37, 99, 235, 0.12)';

            return (
              <AnimatedTabItem
                key={route.key}
                focused={focused}
                isAllMenu={route.name === 'AllMenusTab'}
                label={label}
                activeColor={colors.primary}
                inactiveColor={colors.textMuted}
                rippleColor={rippleColor}
                renderIcon={options.tabBarIcon}
                onPress={onPress}
                onLongPress={onLongPress}
                reducedMotion={Boolean(reducedMotion)}
              />
            );
          })}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  outer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 12,
    paddingTop: 4,
  },
  dock: {
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 6,
    paddingVertical: 6,
    shadowColor: '#0f172a',
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
  },
  slidingIndicatorWrap: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: 1,
  },
  slidingPill: {
    width: '82%',
    height: 32,
    borderRadius: 16,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  tabInner: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 2,
    gap: 2,
  },
  iconSlot: {
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: {
    fontSize: 10.5,
    letterSpacing: 0.1,
  },
});
