import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../context/ThemeContext';
import { AnimatedLogo, AnimatedLogoSize } from './AnimatedLogo';

interface CircularLogoLoaderProps {
  message?: string;
  size?: AnimatedLogoSize;
  compact?: boolean;
  fullScreen?: boolean;
}

/**
 * CircularLogoLoader
 * Application-wide reusable branded 3D orbiting logo loader.
 * Used consistently across every loading screen in light & dark mode.
 */
export const CircularLogoLoader: React.FC<CircularLogoLoaderProps> = ({
  message = 'Loading…',
  size,
  compact = false,
  fullScreen = false,
}) => {
  const { colors, isDark } = useTheme();
  const reducedMotion = useReducedMotion();
  const barX = useSharedValue(-60);
  const trackWidth = compact ? 96 : 124;

  useEffect(() => {
    if (reducedMotion) return;
    barX.value = withRepeat(
      withTiming(trackWidth, {
        duration: 1250,
        easing: Easing.inOut(Easing.cubic),
      }),
      -1,
      false
    );
  }, [barX, reducedMotion, trackWidth]);

  const barStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: barX.value }],
  }));

  const resolvedSize: AnimatedLogoSize = size || (compact ? 'sm' : 'md');

  return (
    <View
      style={[
        styles.container,
        fullScreen && [styles.fullScreen, { backgroundColor: colors.background }],
        compact && styles.compact,
      ]}
      accessibilityRole="progressbar"
      accessibilityLabel={message}
    >
      <AnimatedLogo size={resolvedSize} animateEntrance={false} orbitDurationMs={2800} />

      {message ? (
        <Text
          style={[
            styles.message,
            { color: colors.textSecondary, fontSize: compact ? 12.5 : 13.5 },
          ]}
        >
          {message}
        </Text>
      ) : null}

      <View
        style={[
          styles.track,
          {
            width: trackWidth,
            backgroundColor: isDark ? 'rgba(51,65,85,0.75)' : 'rgba(203,213,225,0.75)',
          },
        ]}
      >
        <Animated.View style={[styles.barWrap, barStyle]}>
          <LinearGradient
            colors={isDark ? ['#60a5fa', '#818cf8', '#38bdf8'] : ['#2563eb', '#4f46e5', '#0ea5e9']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.bar}
          />
        </Animated.View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 32,
    gap: 10,
  },
  fullScreen: {
    ...StyleSheet.absoluteFill,
    zIndex: 100,
  },
  compact: {
    flex: 0,
    paddingVertical: 20,
    gap: 8,
  },
  message: {
    fontWeight: '600',
    textAlign: 'center',
    letterSpacing: -0.1,
    marginTop: 4,
  },
  track: {
    height: 3,
    borderRadius: 999,
    overflow: 'hidden',
  },
  barWrap: {
    width: 52,
    height: 3,
  },
  bar: {
    flex: 1,
    borderRadius: 999,
  },
});
