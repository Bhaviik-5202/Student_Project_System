import React from 'react';
import { Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { LogOut, X } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';

interface ExitConfirmModalProps {
  visible: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * ExitConfirmModal
 * Clean, themed confirmation dialog displayed before ending a user session.
 * Mirrors the web app's ExitConfirmModal ("Are you sure you want to exit?").
 */
export const ExitConfirmModal: React.FC<ExitConfirmModalProps> = ({
  visible,
  onCancel,
  onConfirm,
}) => {
  const { colors, isDark } = useTheme();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable
        style={[
          styles.backdrop,
          { backgroundColor: isDark ? 'rgba(0,0,0,0.68)' : 'rgba(15,23,42,0.48)' },
        ]}
        onPress={onCancel}
      >
        <Pressable
          style={[
            styles.dialog,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
          onPress={() => {}}
        >
          <TouchableOpacity
            onPress={onCancel}
            style={styles.closeBtn}
            accessibilityLabel="Close exit confirmation"
          >
            <X size={18} color={colors.textMuted} />
          </TouchableOpacity>

          <View
            style={[
              styles.iconBox,
              {
                backgroundColor: colors.errorSoft,
                borderColor: isDark ? 'rgba(239,68,68,0.28)' : 'rgba(220,38,38,0.16)',
              },
            ]}
          >
            <LogOut size={22} color={colors.error} strokeWidth={1.75} />
          </View>

          <Text style={[styles.title, { color: colors.text }]}>
            Are you sure you want to exit?
          </Text>
          <Text style={[styles.desc, { color: colors.textSecondary }]}>
            Your current session will end and you will return to the login screen.
          </Text>

          <View style={styles.actions}>
            <TouchableOpacity
              onPress={onCancel}
              activeOpacity={0.8}
              style={[
                styles.btn,
                {
                  backgroundColor: isDark ? colors.surface : '#ffffff',
                  borderColor: colors.border,
                  borderWidth: 1,
                },
              ]}
            >
              <Text style={[styles.btnText, { color: colors.text }]}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={onConfirm}
              activeOpacity={0.85}
              style={[styles.btn, { backgroundColor: colors.error }]}
            >
              <Text style={[styles.btnText, { color: '#ffffff' }]}>Yes, Exit</Text>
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
    padding: 20,
  },
  dialog: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 18,
    borderWidth: 1,
    padding: 22,
  },
  closeBtn: {
    position: 'absolute',
    right: 14,
    top: 14,
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBox: {
    width: 46,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    marginTop: 14,
    letterSpacing: -0.2,
  },
  desc: {
    fontSize: 13.5,
    lineHeight: 20,
    marginTop: 6,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 22,
  },
  btn: {
    flex: 1,
    height: 44,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
