import React, { useEffect } from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

interface AnimatedScreenTransitionProps {
  children: React.ReactNode;
  delay?: number;
  offsetY?: number;
  duration?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * AnimatedScreenTransition
 * Lightweight staggered fade + subtle vertical slide entrance used across
 * screens, auth sections, and progressive dashboard reveals.
 */
export const AnimatedScreenTransition: React.FC<AnimatedScreenTransitionProps> = ({
  children,
  delay = 0,
  offsetY = 14,
  duration = 320,
  style,
}) => {
  const reducedMotion = useReducedMotion();
  const opacity = useSharedValue(reducedMotion ? 1 : 0);
  const translateY = useSharedValue(reducedMotion ? 0 : offsetY);

  useEffect(() => {
    if (reducedMotion) {
      opacity.value = 1;
      translateY.value = 0;
      return;
    }
    const cfg = { duration, easing: Easing.out(Easing.cubic) };
    opacity.value = delay > 0 ? withDelay(delay, withTiming(1, cfg)) : withTiming(1, cfg);
    translateY.value = delay > 0 ? withDelay(delay, withTiming(0, cfg)) : withTiming(0, cfg);
  }, [delay, duration, opacity, reducedMotion, translateY]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  return <Animated.View style={[style, animStyle]}>{children}</Animated.View>;
};
