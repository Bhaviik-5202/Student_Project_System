import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../context/ThemeContext';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export interface AnimatedButtonHandle {
  focus: () => void;
}

interface AnimatedButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'outline';
  loading?: boolean;
  disabled?: boolean;
  compact?: boolean;
  focused?: boolean;
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

/**
 * AnimatedButton
 * Tactile press-scale spring CTA button with optional gradient primary fill,
 * clean inline loading spinner, and imperative focus ring support for keyboard
 * Done / Tab navigation.
 */
export const AnimatedButton = React.forwardRef<AnimatedButtonHandle, AnimatedButtonProps>(
  (
    {
      title,
      onPress,
      variant = 'primary',
      loading = false,
      disabled = false,
      compact = false,
      focused = false,
      icon,
      style,
    },
    ref
  ) => {
    const { colors } = useTheme();
    const reducedMotion = useReducedMotion();
    const scale = useSharedValue(1);
    const pressableRef = useRef<React.ComponentRef<typeof Pressable>>(null);
    const [nativeFocused, setNativeFocused] = useState(false);
    const isDisabled = disabled || loading;
    const showFocusRing = (focused || nativeFocused) && !isDisabled;

    useImperativeHandle(ref, () => ({
      focus: () => {
        const node = pressableRef.current as unknown as { focus?: () => void } | null;
        node?.focus?.();
        if (!reducedMotion) {
          scale.value = withSpring(1.015, { damping: 14, stiffness: 280 });
        }
      },
    }));

    useEffect(() => {
      if (!showFocusRing && !reducedMotion) {
        scale.value = withSpring(1, { damping: 16, stiffness: 300 });
      }
    }, [showFocusRing, reducedMotion, scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    if (reducedMotion || isDisabled) return;
    scale.value = withSpring(0.97, { damping: 18, stiffness: 320 });
  };

  const handlePressOut = () => {
    if (reducedMotion) return;
    scale.value = withSpring(1, { damping: 16, stiffness: 300 });
  };

  const textColor =
    variant === 'primary' || variant === 'danger' ? '#ffffff' : colors.text;

  const innerContent = loading ? (
    <ActivityIndicator size="small" color={textColor} />
  ) : (
    <>
      {icon}
      <Text style={[styles.text, { color: textColor }]}>{title}</Text>
    </>
  );

  if (variant === 'primary') {
    return (
      <AnimatedPressable
        ref={pressableRef}
        focusable={!isDisabled}
        onFocus={() => setNativeFocused(true)}
        onBlur={() => setNativeFocused(false)}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={isDisabled}
        style={[
          animatedStyle,
          styles.focusFrame,
          showFocusRing && [styles.focusRingActive, { borderColor: colors.primaryLight }],
          { opacity: isDisabled ? 0.68 : 1 },
          style,
        ]}
        accessibilityRole="button"
        accessibilityState={{ disabled: isDisabled, busy: loading }}
      >
        <View style={styles.gradientClip}>
          <LinearGradient
            colors={['#2563eb', '#4f46e5']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={[styles.button, compact && styles.buttonCompact]}
          >
            {innerContent}
          </LinearGradient>
        </View>
      </AnimatedPressable>
    );
  }

  const bg =
    variant === 'danger'
      ? colors.error
      : variant === 'secondary'
        ? colors.surface
        : 'transparent';

  return (
    <AnimatedPressable
      ref={pressableRef}
      focusable={!isDisabled}
      onFocus={() => setNativeFocused(true)}
      onBlur={() => setNativeFocused(false)}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={isDisabled}
      style={[
        animatedStyle,
        styles.button,
        compact && styles.buttonCompact,
        {
          backgroundColor: bg,
          borderWidth: showFocusRing ? 2 : variant === 'outline' ? 1.2 : 0,
          borderColor: showFocusRing
            ? colors.primary
            : variant === 'outline'
              ? colors.border
              : 'transparent',
          opacity: isDisabled ? 0.65 : 1,
        },
        style,
      ]}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
    >
      {innerContent}
    </AnimatedPressable>
  );
});

AnimatedButton.displayName = 'AnimatedButton';

const styles = StyleSheet.create({
  gradientClip: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  focusFrame: {
    borderWidth: 2,
    borderColor: 'transparent',
    borderRadius: 15,
    padding: 1,
  },
  focusRingActive: {
    shadowColor: '#2563eb',
    shadowOpacity: 0.35,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  button: {
    minHeight: 50,
    borderRadius: 12,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  buttonCompact: {
    minHeight: 46,
    borderRadius: 12,
  },
  text: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.1,
  },
});
