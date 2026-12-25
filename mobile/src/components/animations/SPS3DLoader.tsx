import React, { useEffect } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../context/ThemeContext';

export type SPS3DLoaderSize = 'sm' | 'md' | 'lg';

export interface SPS3DLoaderProps {
  message?: string;
  size?: SPS3DLoaderSize;
  compact?: boolean;
  fullScreen?: boolean;
}

const SIZE_CONFIG = {
  sm: {
    stage: 92,
    halo: 68,
    innerRing: 74,
    midRing: 86,
    outerRing: 94,
    tile: 44,
    radius: 13,
    bead: 6,
    shadowW: 40,
    msgSize: 12,
  },
  md: {
    stage: 132,
    halo: 96,
    innerRing: 102,
    midRing: 120,
    outerRing: 134,
    tile: 62,
    radius: 18,
    bead: 8,
    shadowW: 56,
    msgSize: 13,
  },
  lg: {
    stage: 162,
    halo: 118,
    innerRing: 126,
    midRing: 148,
    outerRing: 164,
    tile: 76,
    radius: 22,
    bead: 9,
    shadowW: 68,
    msgSize: 14,
  },
} as const;

/**
 * SPS3DLoader
 * Custom reusable 3D gyroscopic loading animation built around the official
 * transparent SPS application logo (`assets/splash-icon.png`). Uses pure Reanimated UI-thread
 * transforms (`perspective`, multi-axis tilted orbital rings, depth backplate,
 * floating tile, specular sheen sweep, and synced grounding shadow) for smooth
 * 60fps Android performance in both Light and Dark modes.
 */
export const SPS3DLoader: React.FC<SPS3DLoaderProps> = ({
  message = 'Loading…',
  size,
  compact = false,
  fullScreen = false,
}) => {
  const { colors, isDark } = useTheme();
  const reducedMotion = useReducedMotion();
  const cfg = SIZE_CONFIG[size || (compact ? 'sm' : 'md')];

  const spinInner = useSharedValue(0);
  const spinMid = useSharedValue(0);
  const spinOuter = useSharedValue(0);
  const floatY = useSharedValue(0);
  const haloPulse = useSharedValue(0);
  const sheenX = useSharedValue(-cfg.tile * 1.4);
  const dot1 = useSharedValue(0.3);
  const dot2 = useSharedValue(0.3);
  const dot3 = useSharedValue(0.3);

  useEffect(() => {
    if (reducedMotion) {
      floatY.value = 0.5;
      haloPulse.value = 0.5;
      dot1.value = 0.85;
      dot2.value = 0.55;
      dot3.value = 0.35;
      return;
    }

    spinInner.value = withRepeat(
      withTiming(360, { duration: 2400, easing: Easing.linear }),
      -1,
      false
    );
    spinMid.value = withRepeat(
      withTiming(-360, { duration: 3600, easing: Easing.linear }),
      -1,
      false
    );
    spinOuter.value = withRepeat(
      withTiming(360, { duration: 5400, easing: Easing.linear }),
      -1,
      false
    );
    floatY.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 1800, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );
    haloPulse.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1600, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 1600, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );
    sheenX.value = withRepeat(
      withSequence(
        withTiming(cfg.tile * 1.4, { duration: 1500, easing: Easing.inOut(Easing.cubic) }),
        withDelay(900, withTiming(-cfg.tile * 1.4, { duration: 0 }))
      ),
      -1,
      false
    );

    const pulseDot = (sv: { value: number }, delayMs: number) => {
      sv.value = withDelay(
        delayMs,
        withRepeat(
          withSequence(
            withTiming(1, { duration: 420, easing: Easing.inOut(Easing.sin) }),
            withTiming(0.28, { duration: 680, easing: Easing.inOut(Easing.sin) })
          ),
          -1,
          false
        )
      );
    };
    pulseDot(dot1, 0);
    pulseDot(dot2, 180);
    pulseDot(dot3, 360);
  }, [cfg.tile, dot1, dot2, dot3, floatY, haloPulse, reducedMotion, sheenX, spinInner, spinMid, spinOuter]);

  const innerRingStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 680 },
      { rotateX: '70deg' },
      { rotateY: '18deg' },
      { rotateZ: `${spinInner.value}deg` },
    ],
  }));

  const midRingStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 680 },
      { rotateX: '62deg' },
      { rotateY: '-34deg' },
      { rotateZ: `${spinMid.value}deg` },
    ],
  }));

  const outerRingStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 760 },
      { rotateX: '76deg' },
      { rotateY: '4deg' },
      { rotateZ: `${spinOuter.value}deg` },
    ],
  }));

  const tile3dStyle = useAnimatedStyle(() => {
    const p = floatY.value;
    return {
      transform: [
        { perspective: 850 },
        { translateY: -6 * p },
        { rotateX: `${7 - 12 * p}deg` },
        { rotateY: `${-9 + 18 * p}deg` },
        { scale: 0.98 + 0.04 * p },
      ],
    };
  });

  const haloStyle = useAnimatedStyle(() => ({
    opacity: (isDark ? 0.28 : 0.18) + 0.14 * haloPulse.value,
    transform: [{ scale: 0.9 + 0.14 * haloPulse.value }],
  }));

  const shadowStyle = useAnimatedStyle(() => ({
    opacity: (isDark ? 0.52 : 0.24) - 0.12 * floatY.value,
    transform: [{ scaleX: 1.04 - 0.24 * floatY.value }],
  }));

  const sheenStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: sheenX.value }, { rotate: '22deg' }],
  }));

  const dot1Style = useAnimatedStyle(() => ({
    opacity: dot1.value,
    transform: [{ scale: 0.78 + 0.32 * dot1.value }],
  }));
  const dot2Style = useAnimatedStyle(() => ({
    opacity: dot2.value,
    transform: [{ scale: 0.78 + 0.32 * dot2.value }],
  }));
  const dot3Style = useAnimatedStyle(() => ({
    opacity: dot3.value,
    transform: [{ scale: 0.78 + 0.32 * dot3.value }],
  }));

  const primaryStroke = isDark ? '#38bdf8' : '#2563eb';
  const indigoStroke = isDark ? '#818cf8' : '#4f46e5';
  const skyStroke = isDark ? '#bae6fd' : '#0ea5e9';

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
      <View style={[styles.stage, { width: cfg.outerRing + 8, height: cfg.stage }]}>
        {/* Ambient Brand Glow Halo */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.halo,
            {
              width: cfg.halo,
              height: cfg.halo,
              borderRadius: cfg.halo / 2,
              backgroundColor: isDark ? '#3b82f6' : '#4f46e5',
            },
            haloStyle,
          ]}
        />

        {/* Outer Precision Dashed Gyro Ring */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.ring,
            {
              width: cfg.outerRing,
              height: cfg.outerRing,
              borderRadius: cfg.outerRing / 2,
              borderWidth: 1.1,
              borderStyle: 'dashed',
              borderColor: isDark ? 'rgba(186,230,253,0.34)' : 'rgba(79,70,229,0.26)',
            },
            outerRingStyle,
          ]}
        />

        {/* Middle Counter-Rotating Tilted 3D Ring + Twin Beacons */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.ring,
            {
              width: cfg.midRing,
              height: cfg.midRing,
              borderRadius: cfg.midRing / 2,
              borderWidth: 1.8,
              borderColor: isDark ? 'rgba(129,140,248,0.24)' : 'rgba(79,70,229,0.18)',
              borderBottomColor: indigoStroke,
              borderLeftColor: skyStroke,
            },
            midRingStyle,
          ]}
        >
          <View
            style={[
              styles.bead,
              {
                width: cfg.bead - 1,
                height: cfg.bead - 1,
                borderRadius: (cfg.bead - 1) / 2,
                bottom: -(cfg.bead - 1) / 2,
                backgroundColor: indigoStroke,
                shadowColor: indigoStroke,
              },
            ]}
          />
          <View
            style={[
              styles.bead,
              {
                width: cfg.bead - 2,
                height: cfg.bead - 2,
                borderRadius: (cfg.bead - 2) / 2,
                top: -(cfg.bead - 2) / 2,
                backgroundColor: skyStroke,
                shadowColor: skyStroke,
              },
            ]}
          />
        </Animated.View>

        {/* Inner High-Contrast 3D Orbital Ring + Glowing Node */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.ring,
            {
              width: cfg.innerRing,
              height: cfg.innerRing,
              borderRadius: cfg.innerRing / 2,
              borderWidth: 2.2,
              borderColor: isDark ? 'rgba(56,189,248,0.2)' : 'rgba(37,99,235,0.16)',
              borderTopColor: primaryStroke,
              borderRightColor: skyStroke,
            },
            innerRingStyle,
          ]}
        >
          <View
            style={[
              styles.bead,
              {
                width: cfg.bead,
                height: cfg.bead,
                borderRadius: cfg.bead / 2,
                top: -cfg.bead / 2,
                backgroundColor: isDark ? '#ffffff' : '#0ea5e9',
                shadowColor: '#38bdf8',
              },
            ]}
          />
        </Animated.View>

        {/* Floating Layered 3D SPS Logo Emblem */}
        <Animated.View style={[styles.tileGroup, tile3dStyle]}>
          {/* Lower Depth Bevel Plate */}
          <View
            style={[
              styles.depthPlate,
              {
                width: cfg.tile,
                height: cfg.tile,
                borderRadius: cfg.radius,
                backgroundColor: isDark ? '#1e1b4b' : '#1d4ed8',
                borderColor: isDark ? 'rgba(129,140,248,0.45)' : 'rgba(59,130,246,0.35)',
              },
            ]}
          />
          {/* Front Glass-Edged Logo Tile */}
          <View
            style={[
              styles.tileFrame,
              {
                width: cfg.tile,
                height: cfg.tile,
                borderRadius: cfg.radius,
                backgroundColor: isDark ? 'rgba(15, 23, 42, 0.85)' : '#ffffff',
                borderColor: isDark ? 'rgba(186,230,253,0.55)' : 'rgba(191,219,254,0.9)',
                shadowColor: isDark ? '#38bdf8' : '#1e3a8a',
              },
            ]}
          >
            <Image
              source={require('../../../assets/splash-icon.png')}
              style={{ width: cfg.tile * 0.86, height: cfg.tile * 0.86 }}
              resizeMode="contain"
            />
            {/* Subtle Specular Sheen Sweep */}
            <Animated.View
              pointerEvents="none"
              style={[
                styles.sheenWrap,
                { height: cfg.tile * 1.7, width: cfg.tile * 0.42 },
                sheenStyle,
              ]}
            >
              <LinearGradient
                colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.36)', 'rgba(255,255,255,0)']}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={StyleSheet.absoluteFill}
              />
            </Animated.View>
          </View>
        </Animated.View>
      </View>

      {/* Synced Grounding Shadow */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.groundShadow,
          {
            width: cfg.shadowW,
            backgroundColor: isDark ? 'rgba(2,6,23,0.65)' : 'rgba(30,58,138,0.22)',
          },
          shadowStyle,
        ]}
      />

      {message ? (
        <Text
          style={[
            styles.message,
            { color: colors.textSecondary, fontSize: cfg.msgSize },
          ]}
        >
          {message}
        </Text>
      ) : null}

      {/* Minimal 3-Dot Pulse Indicator */}
      <View style={styles.dotsRow}>
        <Animated.View style={[styles.dot, { backgroundColor: primaryStroke }, dot1Style]} />
        <Animated.View style={[styles.dot, { backgroundColor: indigoStroke }, dot2Style]} />
        <Animated.View style={[styles.dot, { backgroundColor: skyStroke }, dot3Style]} />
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
    paddingVertical: 28,
  },
  fullScreen: {
    ...StyleSheet.absoluteFill,
    zIndex: 100,
  },
  compact: {
    flex: 0,
    paddingVertical: 16,
  },
  stage: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  halo: {
    position: 'absolute',
  },
  ring: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bead: {
    position: 'absolute',
    shadowOpacity: 0.9,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 0 },
    elevation: 4,
  },
  tileGroup: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  depthPlate: {
    position: 'absolute',
    transform: [{ translateY: 5 }, { translateX: 2 }],
    borderWidth: 1,
    opacity: 0.8,
  },
  tileFrame: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    shadowOpacity: 0.3,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  sheenWrap: {
    position: 'absolute',
  },
  groundShadow: {
    height: 7,
    borderRadius: 999,
    marginTop: 2,
  },
  message: {
    marginTop: 10,
    fontWeight: '600',
    letterSpacing: -0.1,
    textAlign: 'center',
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});
