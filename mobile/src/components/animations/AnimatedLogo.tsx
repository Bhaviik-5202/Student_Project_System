import React, { useEffect } from 'react';
import { Image, StyleSheet, View } from 'react-native';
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

export type AnimatedLogoSize = 'sm' | 'md' | 'lg';
export type AnimatedLogoVariant = 'default' | 'onDark';

interface AnimatedLogoProps {
  size?: AnimatedLogoSize;
  variant?: AnimatedLogoVariant;
  /** Play a subtle scale + 3D tilt entrance on mount */
  animateEntrance?: boolean;
  /** Orbit speed multiplier (lower duration = faster rotation) */
  orbitDurationMs?: number;
}

const SIZES = {
  sm: {
    stage: 96,
    orbitA: 82,
    orbitB: 94,
    tile: 54,
    radius: 15,
    halo: 72,
    nodeA: 6,
    nodeB: 5,
    shadowW: 44,
  },
  md: {
    stage: 132,
    orbitA: 112,
    orbitB: 128,
    tile: 74,
    radius: 20,
    halo: 102,
    nodeA: 8,
    nodeB: 6,
    shadowW: 64,
  },
  lg: {
    stage: 162,
    orbitA: 138,
    orbitB: 158,
    tile: 92,
    radius: 25,
    halo: 126,
    nodeA: 9,
    nodeB: 7,
    shadowW: 78,
  },
};

/**
 * AnimatedLogo
 * Reanimated 3D-inspired showcase around the existing unmodified application logo
 * (`assets/icon.png`). Features depth plate, subtle 3D float/tilt, dual tilted
 * circular orbiting rings with circuit-node dots, and soft ambient halo.
 */
export const AnimatedLogo: React.FC<AnimatedLogoProps> = ({
  size = 'md',
  variant = 'default',
  animateEntrance = true,
  orbitDurationMs = 3400,
}) => {
  const s = SIZES[size];
  const reducedMotion = useReducedMotion();
  const isOnDark = variant === 'onDark';

  const enterOpacity = useSharedValue(animateEntrance && !reducedMotion ? 0 : 1);
  const enterScale = useSharedValue(animateEntrance && !reducedMotion ? 0.78 : 1);
  const floatProgress = useSharedValue(0);
  const orbitA = useSharedValue(0);
  const orbitB = useSharedValue(0);
  const haloPulse = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) {
      enterOpacity.value = 1;
      enterScale.value = 1;
      return;
    }

    if (animateEntrance) {
      enterOpacity.value = withTiming(1, {
        duration: 420,
        easing: Easing.out(Easing.cubic),
      });
      enterScale.value = withTiming(1, {
        duration: 620,
        easing: Easing.out(Easing.back(1.15)),
      });
    }

    floatProgress.value = withDelay(
      animateEntrance ? 150 : 0,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 2200, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 2200, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        false
      )
    );

    orbitA.value = withRepeat(
      withTiming(360, { duration: orbitDurationMs, easing: Easing.linear }),
      -1,
      false
    );

    orbitB.value = withRepeat(
      withTiming(-360, {
        duration: Math.round(orbitDurationMs * 1.48),
        easing: Easing.linear,
      }),
      -1,
      false
    );

    haloPulse.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1900, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 1900, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );
  }, [animateEntrance, enterOpacity, enterScale, floatProgress, haloPulse, orbitA, orbitB, orbitDurationMs, reducedMotion]);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: enterOpacity.value,
    transform: [{ scale: enterScale.value }],
  }));

  const logo3dStyle = useAnimatedStyle(() => {
    const p = floatProgress.value;
    const translateY = -6 * p;
    const rotX = 6 - 10 * p;
    const rotY = -8 + 16 * p;
    return {
      transform: [
        { perspective: 850 },
        { translateY },
        { rotateX: `${rotX}deg` },
        { rotateY: `${rotY}deg` },
      ],
    };
  });

  const orbitAStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 700 },
      { rotateX: '68deg' },
      { rotateY: '16deg' },
      { rotateZ: `${orbitA.value}deg` },
    ],
  }));

  const orbitBStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 700 },
      { rotateX: '64deg' },
      { rotateY: '-22deg' },
      { rotateZ: `${orbitB.value}deg` },
    ],
  }));

  const haloStyle = useAnimatedStyle(() => ({
    opacity: 0.24 + 0.16 * haloPulse.value,
    transform: [{ scale: 0.94 + 0.08 * haloPulse.value }],
  }));

  const shadowStyle = useAnimatedStyle(() => ({
    opacity: 0.36 - 0.16 * floatProgress.value,
    transform: [{ scaleX: 1 - 0.22 * floatProgress.value }],
  }));

  return (
    <Animated.View style={[styles.wrapper, containerStyle]}>
      <View style={[styles.stage, { width: s.stage, height: s.stage }]}>
        {/* Ambient Palette Halo */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.halo,
            {
              width: s.halo,
              height: s.halo,
              borderRadius: s.halo / 2,
              backgroundColor: isOnDark ? '#38bdf8' : '#4f46e5',
            },
            haloStyle,
          ]}
        />

        {/* Primary Circular 3D Orbiting Ring + Circuit Node */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.orbitRing,
            {
              width: s.orbitA,
              height: s.orbitA,
              borderRadius: s.orbitA / 2,
              borderWidth: 1.75,
              borderColor: isOnDark ? 'rgba(255,255,255,0.45)' : 'rgba(59,130,246,0.45)',
              borderTopColor: isOnDark ? '#bae6fd' : '#0ea5e9',
              borderRightColor: isOnDark ? '#e0e7ff' : '#4f46e5',
            },
            orbitAStyle,
          ]}
        >
          <View
            style={[
              styles.node,
              {
                width: s.nodeA,
                height: s.nodeA,
                borderRadius: s.nodeA / 2,
                top: -s.nodeA / 2,
                backgroundColor: isOnDark ? '#ffffff' : '#0ea5e9',
              },
            ]}
          />
        </Animated.View>

        {/* Secondary Counter-Rotating Dashed Ring */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.orbitRing,
            {
              width: s.orbitB,
              height: s.orbitB,
              borderRadius: s.orbitB / 2,
              borderWidth: 1,
              borderStyle: 'dashed',
              borderColor: isOnDark ? 'rgba(186,230,253,0.42)' : 'rgba(99,102,241,0.34)',
            },
            orbitBStyle,
          ]}
        >
          <View
            style={[
              styles.node,
              {
                width: s.nodeB,
                height: s.nodeB,
                borderRadius: s.nodeB / 2,
                bottom: -s.nodeB / 2,
                right: s.orbitB * 0.24,
                backgroundColor: isOnDark ? '#bae6fd' : '#6366f1',
              },
            ]}
          />
        </Animated.View>

        {/* Floating Layered 3D Brand Logo (Unmodified Official Asset) */}
        <Animated.View style={[styles.logoGroup, logo3dStyle]}>
          {/* Depth Backplate */}
          <View
            style={[
              styles.depthPlate,
              {
                width: s.tile,
                height: s.tile,
                borderRadius: s.radius,
                backgroundColor: isOnDark ? '#172554' : '#1e1b4b',
                borderColor: isOnDark ? 'rgba(255,255,255,0.22)' : 'rgba(99,102,241,0.35)',
              },
            ]}
          />
          {/* Front Logo Emblem */}
          <View
            style={[
              styles.logoFrame,
              {
                width: s.tile,
                height: s.tile,
                borderRadius: s.radius,
                borderColor: isOnDark ? 'rgba(255,255,255,0.42)' : 'rgba(147,197,253,0.65)',
              },
            ]}
          >
            <Image
              source={require('../../../assets/icon.png')}
              style={[
                styles.logoImage,
                { width: s.tile * 1.08, height: s.tile * 1.08 },
              ]}
              resizeMode="cover"
            />
          </View>
        </Animated.View>
      </View>

      {/* Synced Grounding Shadow */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.shadow,
          {
            width: s.shadowW,
            backgroundColor: isOnDark ? 'rgba(2,6,23,0.55)' : 'rgba(30,27,75,0.28)',
          },
          shadowStyle,
        ]}
      />
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  stage: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  halo: {
    position: 'absolute',
  },
  orbitRing: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  node: {
    position: 'absolute',
    shadowColor: '#38bdf8',
    shadowOpacity: 0.9,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 0 },
    elevation: 4,
  },
  logoGroup: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  depthPlate: {
    position: 'absolute',
    transform: [{ translateY: 5 }, { translateX: 2 }],
    borderWidth: 1,
    opacity: 0.85,
  },
  logoFrame: {
    backgroundColor: '#0b152a',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    shadowColor: '#1d4ed8',
    shadowOpacity: 0.35,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  logoImage: {},
  shadow: {
    height: 7,
    borderRadius: 999,
    marginTop: 2,
  },
});
