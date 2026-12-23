import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../context/ThemeContext';
import { APP_CONFIG } from '../../config/env';
import { AnimatedLogo } from './AnimatedLogo';

interface AnimatedSplashScreenProps {
  /** Hold exit transition until session restore finishes */
  ready: boolean;
  onComplete: () => void;
}

/**
 * AnimatedSplashScreen
 * 4-stage branded splash sequence:
 *  Stage 1: Adaptive brand gradient canvas
 *  Stage 2: 3D logo + orbiting circular ring entrance
 *  Stage 3: Brand name vertical reveal
 *  Stage 4: Smooth fade/scale transition into Auth or Dashboard
 */
export const AnimatedSplashScreen: React.FC<AnimatedSplashScreenProps> = ({
  ready,
  onComplete,
}) => {
  const { isDark } = useTheme();
  const reducedMotion = useReducedMotion();

  const screenOpacity = useSharedValue(1);
  const screenScale = useSharedValue(1);
  const titleOpacity = useSharedValue(reducedMotion ? 1 : 0);
  const titleY = useSharedValue(reducedMotion ? 0 : 18);
  const subOpacity = useSharedValue(reducedMotion ? 1 : 0);
  const subY = useSharedValue(reducedMotion ? 0 : 12);
  const progressWidth = useSharedValue(0);

  // Stage 2 & 3 entrance sequence
  useEffect(() => {
    if (reducedMotion) return;
    titleOpacity.value = withDelay(
      320,
      withTiming(1, { duration: 480, easing: Easing.out(Easing.cubic) })
    );
    titleY.value = withDelay(
      320,
      withTiming(0, { duration: 480, easing: Easing.out(Easing.cubic) })
    );
    subOpacity.value = withDelay(
      480,
      withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) })
    );
    subY.value = withDelay(
      480,
      withTiming(0, { duration: 420, easing: Easing.out(Easing.cubic) })
    );
    progressWidth.value = withTiming(1, {
      duration: 1200,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
    });
  }, [progressWidth, reducedMotion, subOpacity, subY, titleOpacity, titleY]);

  // Stage 4 smooth exit once ready AND minimum entrance completed
  useEffect(() => {
    if (!ready) return;
    const minDelay = reducedMotion ? 250 : 1350;
    const timer = setTimeout(() => {
      screenOpacity.value = withTiming(
        0,
        { duration: reducedMotion ? 120 : 380, easing: Easing.out(Easing.cubic) },
        (finished) => {
          if (finished) {
            runOnJS(onComplete)();
          }
        }
      );
      if (!reducedMotion) {
        screenScale.value = withTiming(1.04, {
          duration: 380,
          easing: Easing.out(Easing.cubic),
        });
      }
    }, minDelay);

    return () => clearTimeout(timer);
  }, [onComplete, ready, reducedMotion, screenOpacity, screenScale]);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: screenOpacity.value,
    transform: [{ scale: screenScale.value }],
  }));

  const titleStyle = useAnimatedStyle(() => ({
    opacity: titleOpacity.value,
    transform: [{ translateY: titleY.value }],
  }));

  const subStyle = useAnimatedStyle(() => ({
    opacity: subOpacity.value,
    transform: [{ translateY: subY.value }],
  }));

  const progressStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: progressWidth.value }],
  }));

  const gradientColors: readonly [string, string, string] = isDark
    ? ['#020617', '#0b152a', '#172554']
    : ['#eff6ff', '#f8fafc', '#eef2ff'];

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.root, containerStyle]}>
      <LinearGradient
        colors={gradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradient}
      >
        <View style={styles.center}>
          <AnimatedLogo
            size="lg"
            variant={isDark ? 'onDark' : 'default'}
            animateEntrance
            orbitDurationMs={2800}
          />

          <Animated.Text
            style={[
              styles.title,
              { color: isDark ? '#ffffff' : '#0f172a' },
              titleStyle,
            ]}
          >
            {APP_CONFIG.FULL_NAME}
          </Animated.Text>

          <Animated.Text
            style={[
              styles.subtitle,
              { color: isDark ? 'rgba(226,232,240,0.75)' : '#475569' },
              subStyle,
            ]}
          >
            Academic Project Management
          </Animated.Text>

          <View
            style={[
              styles.progressTrack,
              {
                backgroundColor: isDark
                  ? 'rgba(148,163,184,0.22)'
                  : 'rgba(99,102,241,0.16)',
              },
            ]}
          >
            <Animated.View
              style={[
                styles.progressFill,
                {
                  backgroundColor: isDark ? '#60a5fa' : '#4f46e5',
                },
                progressStyle,
              ]}
            />
          </View>
        </View>
      </LinearGradient>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  root: {
    zIndex: 999,
  },
  gradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  center: {
    alignItems: 'center',
  },
  title: {
    marginTop: 22,
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  subtitle: {
    marginTop: 6,
    fontSize: 13.5,
    fontWeight: '500',
    letterSpacing: 0.2,
    textAlign: 'center',
  },
  progressTrack: {
    marginTop: 26,
    width: 148,
    height: 3,
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: {
    width: '100%',
    height: '100%',
    borderRadius: 999,
    transformOrigin: 'left center',
  },
});
