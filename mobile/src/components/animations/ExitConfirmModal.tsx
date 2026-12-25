import React from 'react';
import { Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { DoorOpen, LogOut } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';

interface ExitConfirmModalProps {
  visible: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  variant?: 'exit' | 'logout';
  title?: string;
  description?: string;
  cancelLabel?: string;
  confirmLabel?: string;
}

/**
 * ExitConfirmModal
 * High-contrast, readable confirmation dialog supporting two distinct flows:
 * - `exit`: Closing the Android app via hardware back button
 * - `logout`: Signing out of the current session and returning to Login
 */
export const ExitConfirmModal: React.FC<ExitConfirmModalProps> = ({
  visible,
  onCancel,
  onConfirm,
  variant = 'exit',
  title = 'Exit App?',
  description = 'Are you sure you want to exit the application?',
  cancelLabel = 'Cancel',
  confirmLabel = 'Yes, Exit',
}) => {
  const { colors, isDark } = useTheme();
  const IconComp = variant === 'logout' ? LogOut : DoorOpen;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable
        style={[
          styles.backdrop,
          { backgroundColor: isDark ? 'rgba(2,6,23,0.72)' : 'rgba(15,23,42,0.5)' },
        ]}
        onPress={onCancel}
      >
        <Pressable
          accessibilityRole="alert"
          style={[
            styles.dialog,
            {
              backgroundColor: colors.card,
              borderColor: isDark ? 'rgba(148,163,184,0.2)' : 'rgba(226,232,240,0.95)',
              shadowOpacity: isDark ? 0.45 : 0.16,
            },
          ]}
          onPress={() => {}}
        >
          {/* Layered soft-halo icon badge */}
          <View
            style={[
              styles.iconOuter,
              {
                backgroundColor: isDark
                  ? 'rgba(239,68,68,0.12)'
                  : 'rgba(254,226,226,0.75)',
              },
            ]}
          >
            <View
              style={[
                styles.iconInner,
                {
                  backgroundColor: colors.errorSoft,
                  borderColor: isDark
                    ? 'rgba(248,113,113,0.35)'
                    : 'rgba(220,38,38,0.22)',
                },
              ]}
            >
              <IconComp size={24} color={colors.error} strokeWidth={2.1} />
            </View>
          </View>

          <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
          <Text style={[styles.desc, { color: colors.textSecondary }]}>
            {description}
          </Text>

          <View style={styles.actions}>
            <TouchableOpacity
              onPress={onCancel}
              activeOpacity={0.78}
              accessibilityRole="button"
              accessibilityLabel={cancelLabel}
              style={[
                styles.btn,
                {
                  backgroundColor: isDark ? colors.surface : '#f8fafc',
                  borderColor: colors.border,
                  borderWidth: 1,
                },
              ]}
            >
              <Text style={[styles.btnText, { color: colors.text }]}>
                {cancelLabel}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={onConfirm}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel={confirmLabel}
              style={[
                styles.btn,
                styles.confirmBtn,
                { backgroundColor: colors.error },
              ]}
            >
              <Text style={[styles.btnText, { color: '#ffffff' }]}>
                {confirmLabel}
              </Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
  },
  dialog: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 24,
    paddingTop: 26,
    paddingBottom: 22,
    alignItems: 'center',
    shadowColor: '#0f172a',
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 10,
  },
  iconOuter: {
    width: 64,
    height: 64,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconInner: {
    width: 48,
    height: 48,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 19.5,
    fontWeight: '800',
    marginTop: 16,
    letterSpacing: -0.3,
    textAlign: 'center',
  },
  desc: {
    fontSize: 14.5,
    lineHeight: 22,
    fontWeight: '500',
    marginTop: 8,
    paddingHorizontal: 4,
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    width: '100%',
    gap: 12,
    marginTop: 24,
  },
  btn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmBtn: {
    shadowColor: '#dc2626',
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  btnText: {
    fontSize: 14.5,
    fontWeight: '700',
    letterSpacing: 0.1,
  },
});
