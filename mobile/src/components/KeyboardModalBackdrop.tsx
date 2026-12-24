import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useSmartSafeInsets } from './ScreenContainer';
import { useKeyboardInset } from '../hooks/useKeyboard';

interface KeyboardModalSheetProps {
  onClose: () => void;
  children: React.ReactNode;
  maxHeightPct?: number;
}

/**
 * Keyboard-safe bottom sheet wrapper for all React Native <Modal> forms.
 * Uses real-time OS keyboard overlap detection so sheets lift right above
 * the Android/iOS soft keyboard without blank white areas or clipped inputs.
 */
export const KeyboardModalSheet: React.FC<KeyboardModalSheetProps> = ({
  onClose,
  children,
  maxHeightPct = 88,
}) => {
  const { colors } = useTheme();
  const safe = useSmartSafeInsets();
  const keyboard = useKeyboardInset();

  return (
    <Pressable
      ref={keyboard.containerRef}
      onLayout={keyboard.onContainerLayout}
      collapsable={false}
      style={[
        styles.backdrop,
        {
          paddingBottom: keyboard.isKeyboardVisible ? keyboard.effectiveInset : 0,
        },
      ]}
      onPress={onClose}
    >
      <Pressable
        style={[
          styles.sheet,
          {
            backgroundColor: colors.card,
            maxHeight: keyboard.isKeyboardVisible ? '92%' : (`${maxHeightPct}%` as any),
            paddingBottom: keyboard.isKeyboardVisible
              ? 14
              : Math.max(24, safe.bottom + 14),
          },
        ]}
        onPress={() => {}}
      >
        <View style={[styles.dragHandle, { backgroundColor: colors.border }]} />
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          overScrollMode="never"
        >
          {children}
        </ScrollView>
      </Pressable>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(2,6,23,0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  dragHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 10,
  },
});
