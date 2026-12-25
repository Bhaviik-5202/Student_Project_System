import React, { useEffect } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '../../context/ThemeContext';

export type SPS3DLoaderSize = 'sm' | 'md' | 'lg';

export interface SPS3DLoaderProps {
  message?: string;
  size?: SPS3DLoaderSize;
  compact?: boolean;
  fullScreen?: boolean;
}

const SIZES = {
  sm: { box: 110, logo: 56, stroke: 3, font: 12 },
  md: { box: 200, logo: 104, stroke: 5, font: 14 },
  lg: { box: 250, logo: 130, stroke: 6, font: 15 },
} as const;

const LOOP_MS = 2400;

/** A full ring that stays centred and softly swells and brightens. */
const Ring = ({
  clock,
  diameter,
  width,
  color,
  delay,
}: {
  clock: SharedValue<number>;
  diameter: number;
  width: number;
  color: string;
  delay: number;
}) => {
  const animated = useAnimatedStyle(() => {
    // 0 → 1 → 0 once per loop, with no sudden jumps
    const wave = 0.5 - 0.5 * Math.cos((clock.value - delay) * 2 * Math.PI);
    return {
      opacity: 0.2 + 0.8 * wave,
      transform: [{ scale: 0.94 + 0.06 * wave }],
    };
  });

  return (
    <Animated.View
      style={[
        styles.ring,
        {
          width: diameter,
          height: diameter,
          borderRadius: diameter / 2,
          borderWidth: width,
          borderColor: color,
        },
        animated,
      ]}
    />
  );
};

export const SPS3DLoader: React.FC<SPS3DLoaderProps> = ({
  message = 'Loading…',
  size,
  compact = false,
  fullScreen = false,
}) => {
  const { colors, isDark } = useTheme();
  const reducedMotion = useReducedMotion();
  const { box, logo, stroke, font } = SIZES[size ?? (compact ? 'sm' : 'md')];
  const clock = useSharedValue(0.4);

  useEffect(() => {
    if (reducedMotion) {
      clock.value = 0.4;
      return;
    }
    clock.value = 0;
    clock.value = withRepeat(
      withTiming(1, { duration: LOOP_MS, easing: Easing.linear }),
      -1,
      false
    );
    return () => cancelAnimation(clock);
  }, [clock, reducedMotion]);

  return (
    <View
      style={[
        styles.container,
        compact && styles.compact,
        fullScreen && [styles.fullScreen, { backgroundColor: colors.background }],
      ]}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={message || 'Loading'}
      accessibilityState={{ busy: true }}
    >
      <View style={[styles.center, { width: box, height: box }]}>
        {/* The inner ring leads and the outer ring follows, like a wave */}
        <Ring
          clock={clock}
          diameter={box - stroke * 6}
          width={stroke * 0.6}
          color={isDark ? '#818cf8' : '#4f46e5'}
          delay={0}
        />
        <Ring
          clock={clock}
          diameter={box - stroke}
          width={stroke}
          color={isDark ? '#38bdf8' : '#2563eb'}
          delay={0.2}
        />
        <View
          style={{
            width: logo,
            height: logo,
            borderRadius: logo * 0.24,
            overflow: 'hidden',
            backgroundColor: '#133163',
          }}
        >
          <Image
            source={require('../../../assets/3d-icon.png')}
            style={{ width: logo, height: logo }}
            resizeMode="cover"
          />
        </View>
      </View>

      {message ? (
        <Text style={[styles.message, { color: colors.textSecondary, fontSize: font }]}>
          {message}
        </Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  compact: { flex: 0, paddingVertical: 16 },
  fullScreen: { ...StyleSheet.absoluteFill, zIndex: 100 },
  center: { alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute' },
  message: { marginTop: 16, fontWeight: '600', textAlign: 'center' },
});
