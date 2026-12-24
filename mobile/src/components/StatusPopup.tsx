import React, { useEffect } from 'react';
import { Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';

export type StatusPopupType = 'success' | 'error' | 'warning' | 'info';

interface StatusPopupProps {
  visible: boolean;
  type?: StatusPopupType;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm?: () => void;
  onClose: () => void;
}

/**
 * StatusPopup
 * Clean, themed native Android confirmation & feedback dialog matching the
 * app's Material 3 design system (no upper X button, bottom action buttons).
 */
export const StatusPopup: React.FC<StatusPopupProps> = ({
  visible,
  type = 'info',
  title,
  message,
  confirmLabel = 'OK',
  cancelLabel,
  onConfirm,
  onClose,
}) => {
  const { colors, isDark } = useTheme();
  const reducedMotion = useReducedMotion();

  const scale = useSharedValue(reducedMotion ? 1 : 0.92);
  const opacity = useSharedValue(reducedMotion ? 1 : 0);

  useEffect(() => {
    if (!visible) return;
    if (reducedMotion) {
      scale.value = 1;
      opacity.value = 1;
      return;
    }
    scale.value = 0.92;
    opacity.value = 0;
    opacity.value = withTiming(1, { duration: 170, easing: Easing.out(Easing.cubic) });
    scale.value = withSpring(1, { damping: 18, stiffness: 280 });
  }, [opacity, reducedMotion, scale, visible]);

  const cardStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  const visual = {
    success: {
      Icon: CheckCircle2,
      bg: colors.successSoft,
      fg: colors.success,
      btnBg: colors.success,
      border: isDark ? 'rgba(52,211,153,0.3)' : 'rgba(22,163,74,0.2)',
    },
    error: {
      Icon: XCircle,
      bg: colors.errorSoft,
      fg: colors.error,
      btnBg: colors.error,
      border: isDark ? 'rgba(248,113,113,0.3)' : 'rgba(220,38,38,0.2)',
    },
    warning: {
      Icon: AlertTriangle,
      bg: colors.warningSoft,
      fg: colors.warning,
      btnBg: colors.warning,
      border: isDark ? 'rgba(251,191,36,0.3)' : 'rgba(217,119,6,0.22)',
    },
    info: {
      Icon: Info,
      bg: colors.primarySoft,
      fg: colors.primary,
      btnBg: colors.primary,
      border: isDark ? 'rgba(96,165,250,0.3)' : 'rgba(37,99,235,0.2)',
    },
  }[type];

  const IconComp = visual.Icon;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable
        style={[
          styles.backdrop,
          { backgroundColor: isDark ? 'rgba(0,0,0,0.68)' : 'rgba(15,23,42,0.48)' },
        ]}
        onPress={cancelLabel ? onClose : undefined}
      >
        <Animated.View
          style={[
            styles.dialog,
            { backgroundColor: colors.card, borderColor: colors.border },
            cardStyle,
          ]}
        >
          <Pressable style={styles.inner} onPress={() => {}}>
            <View
              style={[
                styles.iconCircle,
                { backgroundColor: visual.bg, borderColor: visual.border },
              ]}
            >
              <IconComp size={24} color={visual.fg} strokeWidth={2} />
            </View>

            <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
            <Text style={[styles.message, { color: colors.textSecondary }]}>
              {message}
            </Text>

            <View style={styles.actions}>
              {cancelLabel ? (
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={onClose}
                  style={[
                    styles.btn,
                    {
                      backgroundColor: isDark ? colors.surface : '#ffffff',
                      borderColor: colors.border,
                      borderWidth: 1,
                    },
                  ]}
                  accessibilityRole="button"
                >
                  <Text style={[styles.btnText, { color: colors.text }]}>{cancelLabel}</Text>
                </TouchableOpacity>
              ) : null}

              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => {
                  if (onConfirm) onConfirm();
                  else onClose();
                }}
                style={[styles.btn, { backgroundColor: visual.btnBg }]}
                accessibilityRole="button"
              >
                <Text style={[styles.btnText, { color: '#ffffff' }]}>{confirmLabel}</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Animated.View>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  dialog: {
    width: '100%',
    maxWidth: 320,
    borderRadius: 22,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#0f172a',
    shadowOpacity: 0.2,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  inner: {
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 20,
    alignItems: 'center',
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.25,
    marginTop: 14,
    textAlign: 'center',
  },
  message: {
    fontSize: 13.5,
    lineHeight: 19,
    marginTop: 6,
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    width: '100%',
    gap: 10,
    marginTop: 20,
  },
  btn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
