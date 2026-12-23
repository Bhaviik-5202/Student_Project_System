import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import Animated, {
  Easing,
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '../../context/ThemeContext';

interface AnimatedInputProps extends TextInputProps {
  label: string;
  error?: string;
  leftIcon?: React.ReactNode;
  rightElement?: React.ReactNode;
  required?: boolean;
}

/**
 * AnimatedInput
 * Native input with smooth focus border transition, floating label motion,
 * flex icon slots (zero overlap), and animated validation error appearance.
 */
export const AnimatedInput: React.FC<AnimatedInputProps> = ({
  label,
  error,
  leftIcon,
  rightElement,
  required,
  value,
  onFocus,
  onBlur,
  style,
  ...rest
}) => {
  const { colors, isDark } = useTheme();
  const reducedMotion = useReducedMotion();
  const [focused, setFocused] = useState(false);

  const hasValue = Boolean(value && String(value).length > 0);
  const focusAnim = useSharedValue(0);
  const floatAnim = useSharedValue(hasValue ? 1 : 0);
  const errorAnim = useSharedValue(error ? 1 : 0);

  useEffect(() => {
    const duration = reducedMotion ? 0 : 180;
    focusAnim.value = withTiming(focused ? 1 : 0, {
      duration,
      easing: Easing.out(Easing.cubic),
    });
    floatAnim.value = withTiming(focused || hasValue ? 1 : 0, {
      duration,
      easing: Easing.out(Easing.cubic),
    });
  }, [floatAnim, focusAnim, focused, hasValue, reducedMotion]);

  useEffect(() => {
    errorAnim.value = withTiming(error ? 1 : 0, {
      duration: reducedMotion ? 0 : 180,
      easing: Easing.out(Easing.cubic),
    });
  }, [error, errorAnim, reducedMotion]);

  const wrapperStyle = useAnimatedStyle(() => {
    const borderColor = error
      ? colors.error
      : interpolateColor(focusAnim.value, [0, 1], [colors.border, colors.primary]);
    const backgroundColor = interpolateColor(
      focusAnim.value,
      [0, 1],
      [colors.inputBg, isDark ? '#0f172a' : '#ffffff']
    );
    return { borderColor, backgroundColor };
  });

  const labelStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: floatAnim.value * -2 },
      { scale: 1 - floatAnim.value * 0.06 },
    ],
    color: error
      ? colors.error
      : interpolateColor(focusAnim.value, [0, 1], [colors.textMuted, colors.primary]),
  }));

  const errorStyle = useAnimatedStyle(() => ({
    opacity: errorAnim.value,
    transform: [{ translateY: (1 - errorAnim.value) * -4 }],
  }));

  return (
    <View style={styles.container}>
      <Animated.Text style={[styles.label, labelStyle]}>
        {label}
        {required ? <Text style={{ color: colors.error }}> *</Text> : null}
      </Animated.Text>

      <Animated.View style={[styles.inputBox, wrapperStyle]}>
        {leftIcon ? <View style={styles.leftSlot}>{leftIcon}</View> : null}
        <TextInput
          value={value}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          placeholderTextColor={colors.textMuted}
          style={[styles.input, { color: colors.text }, style]}
          {...rest}
        />
        {rightElement ? <View style={styles.rightSlot}>{rightElement}</View> : null}
      </Animated.View>

      {error ? (
        <Animated.Text style={[styles.error, { color: colors.error }, errorStyle]}>
          {error}
        </Animated.Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 14,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
    letterSpacing: 0.3,
    transformOrigin: 'left center',
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 50,
    borderRadius: 12,
    borderWidth: 1.25,
    paddingHorizontal: 14,
    gap: 10,
  },
  leftSlot: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  rightSlot: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: '500',
    paddingVertical: 10,
  },
  error: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 5,
  },
});
