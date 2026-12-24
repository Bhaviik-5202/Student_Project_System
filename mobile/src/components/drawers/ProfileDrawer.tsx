import React, { useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Bell,
  ChevronRight,
  HelpCircle,
  KeyRound,
  LogOut,
  Monitor,
  Moon,
  Settings,
  Sun,
  Trash2,
  User as UserIcon,
  X,
} from 'lucide-react-native';
import { SideDrawer } from './SideDrawer';
import { Avatar, Badge, Button, InputField } from '../UI';
import { useDrawer } from '../../context/DrawerContext';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { ROLE_LABELS } from '../../config/roles';
import { APP_CONFIG } from '../../config/env';
import { getAdminId } from '../../utils/formatters';

interface ProfileDrawerProps {
  onNavigate: (route: string) => void;
}

export const ProfileDrawer: React.FC<ProfileDrawerProps> = ({ onNavigate }) => {
  const { activeDrawer, closeDrawer } = useDrawer();
  const { user, logout, changePassword, updateSettings } = useAuth();
  const { colors, themeMode, setThemeMode, isDark } = useTheme();
  const isAdmin = user?.role === 'admin';

  const [pwOpen, setPwOpen] = useState(false);
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwBusy, setPwBusy] = useState(false);

  const navigateAndClose = (route: string) => {
    closeDrawer();
    setTimeout(() => onNavigate(route), 120);
  };

  const handleSavePassword = async () => {
    if (isAdmin) return;
    if (!currentPw || newPw.length < 6 || newPw !== confirmPw) {
      Alert.alert(
        'Validation',
        'Enter current password and matching new passwords (minimum 6 characters).'
      );
      return;
    }
    setPwBusy(true);
    const res = await changePassword(currentPw, newPw);
    setPwBusy(false);
    if (res.success) {
      setPwOpen(false);
      setCurrentPw('');
      setNewPw('');
      setConfirmPw('');
      Alert.alert('Updated', 'Your password has been changed successfully.');
    } else {
      Alert.alert('Error', res.message || 'Failed to change password.');
    }
  };

  const handleLogout = () => {
    closeDrawer();
    setTimeout(() => {
      void logout();
    }, 150);
  };

  const Row: React.FC<{
    icon: React.ReactNode;
    iconBg: string;
    label: string;
    subtitle?: string;
    onPress: () => void;
    danger?: boolean;
  }> = ({ icon, iconBg, label, subtitle, onPress, danger }) => (
    <TouchableOpacity
      activeOpacity={0.75}
      onPress={onPress}
      style={[styles.menuRow, { borderBottomColor: colors.divider }]}
    >
      <View style={[styles.menuIcon, { backgroundColor: iconBg }]}>{icon}</View>
      <View style={styles.menuBody}>
        <Text
          style={[
            styles.menuLabel,
            { color: danger ? colors.error : colors.text },
          ]}
        >
          {label}
        </Text>
        {subtitle ? (
          <Text style={[styles.menuSub, { color: colors.textMuted }]} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <ChevronRight size={16} color={danger ? colors.error : colors.textMuted} />
    </TouchableOpacity>
  );

  return (
    <>
      <SideDrawer visible={activeDrawer === 'profile'} onClose={closeDrawer}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
          {/* Branded Profile Header */}
          <LinearGradient
            colors={isDark ? ['#172554', '#1e1b4b'] : ['#2563eb', '#4f46e5']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.heroCard}
          >
            <View style={styles.heroTop}>
              <Avatar name={user?.name} uri={user?.avatar} role={user?.role} size={58} />
              <TouchableOpacity
                onPress={closeDrawer}
                style={styles.closeBtn}
                accessibilityLabel="Close profile drawer"
              >
                <X size={18} color="#ffffff" />
              </TouchableOpacity>
            </View>

            <Text style={styles.name} numberOfLines={1}>
              {user?.name || 'User'}
            </Text>
            <Text style={styles.email} numberOfLines={1}>
              {user?.email || ''}
            </Text>

            <View style={styles.badgeRow}>
              <View style={styles.roleChip}>
                <Text style={styles.roleText}>
                  {user ? ROLE_LABELS[user.role] : 'Member'}
                </Text>
              </View>
              {!isAdmin && user?.department ? (
                <View style={styles.deptChip}>
                  <Text style={styles.deptText} numberOfLines={1}>
                    {user.department}
                  </Text>
                </View>
              ) : null}
            </View>
            {isAdmin ? (
              <View style={styles.idRow}>
                <Badge label={`Admin ID: ${getAdminId(user)}`} tone="info" />
              </View>
            ) : (user?.enrollmentNumber || user?.facultyId) ? (
              <View style={styles.idRow}>
                <Badge
                  label={user.role === 'faculty' ? user.facultyId || '' : user.enrollmentNumber || ''}
                  tone="info"
                />
              </View>
            ) : null}
          </LinearGradient>

          {/* Theme Switcher */}
          <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
            APPEARANCE
          </Text>
          <View style={[styles.cardGroup, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.themeRow}>
              {([
                { mode: 'light', label: 'Light', Icon: Sun },
                { mode: 'dark', label: 'Dark', Icon: Moon },
                { mode: 'system', label: 'Auto', Icon: Monitor },
              ] as const).map(({ mode, label, Icon }) => {
                const active = themeMode === mode;
                return (
                  <TouchableOpacity
                    key={mode}
                    onPress={() => setThemeMode(mode)}
                    style={[
                      styles.themePill,
                      {
                        backgroundColor: active ? colors.card : 'transparent',
                        borderColor: active ? colors.primary : 'transparent',
                      },
                    ]}
                  >
                    <Icon
                      size={14}
                      color={active ? colors.primary : colors.textMuted}
                      strokeWidth={2}
                    />
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: active ? '800' : '600',
                        color: active ? colors.primary : colors.textSecondary,
                      }}
                    >
                      {label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={[styles.switchRow, { borderTopColor: colors.border }]}>
              <View style={styles.switchLeft}>
                <Bell size={16} color={colors.primary} />
                <Text style={[styles.switchLabel, { color: colors.text }]}>
                  Push Notifications
                </Text>
              </View>
              <Switch
                value={user?.settings?.pushNotifications !== false}
                onValueChange={(v) => {
                  void updateSettings({ pushNotifications: v });
                }}
                trackColor={{ false: colors.border, true: colors.primary }}
              />
            </View>
          </View>

          {/* Account & Navigation */}
          <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
            ACCOUNT &amp; SETTINGS
          </Text>
          <View style={[styles.listGroup, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Row
              icon={<UserIcon size={17} color={colors.primary} />}
              iconBg={colors.primarySoft}
              label="My Profile"
              subtitle="Personal details & academic info"
              onPress={() => navigateAndClose('ProfileTab')}
            />
            {isAdmin && (
              <Row
                icon={<Settings size={17} color={colors.indigo} />}
                iconBg={colors.indigoSoft}
                label="System Settings"
                subtitle="Institution & platform config"
                onPress={() => navigateAndClose('SystemSettings')}
              />
            )}
            {!isAdmin && (
              <Row
                icon={<KeyRound size={17} color={colors.warning} />}
                iconBg={colors.warningSoft}
                label="Change Password"
                subtitle="Update login credentials"
                onPress={() => {
                  closeDrawer();
                  setTimeout(() => setPwOpen(true), 200);
                }}
              />
            )}
            <Row
              icon={<HelpCircle size={17} color={colors.info} />}
              iconBg={colors.infoSoft}
              label="Help, FAQs & Privacy"
              subtitle="Support & data policy"
              onPress={() => navigateAndClose('HelpCenter')}
            />
            {!isAdmin && (
              <Row
                icon={<Trash2 size={17} color={colors.error} />}
                iconBg={colors.errorSoft}
                label="Delete Account"
                subtitle="Manage permanent account removal"
                onPress={() => navigateAndClose('ProfileTab')}
                danger
              />
            )}
          </View>

          {/* Sign Out */}
          <TouchableOpacity
            activeOpacity={0.82}
            onPress={handleLogout}
            style={[
              styles.logoutBtn,
              { backgroundColor: colors.errorSoft, borderColor: colors.error + '35' },
            ]}
          >
            <LogOut size={17} color={colors.error} />
            <Text style={[styles.logoutText, { color: colors.error }]}>Sign Out</Text>
          </TouchableOpacity>

          <Text style={[styles.version, { color: colors.textMuted }]}>
            {APP_CONFIG.NAME} v{APP_CONFIG.VERSION}
          </Text>
        </ScrollView>
      </SideDrawer>

      {/* Change Password Modal (non-admin only) */}
      <Modal
        visible={pwOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setPwOpen(false)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setPwOpen(false)}>
          <Pressable
            style={[styles.modalSheet, { backgroundColor: colors.card }]}
            onPress={() => {}}
          >
            <View style={[styles.dragBar, { backgroundColor: colors.border }]} />
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                Change Password
              </Text>
              <TouchableOpacity onPress={() => setPwOpen(false)}>
                <X size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            <InputField
              label="Current Password"
              value={currentPw}
              onChangeText={setCurrentPw}
              secureTextEntry
              autoCapitalize="none"
            />
            <InputField
              label="New Password"
              value={newPw}
              onChangeText={setNewPw}
              secureTextEntry
              autoCapitalize="none"
            />
            <InputField
              label="Confirm New Password"
              value={confirmPw}
              onChangeText={setConfirmPw}
              secureTextEntry
              autoCapitalize="none"
            />
            <Button
              title="Update Password"
              onPress={handleSavePassword}
              loading={pwBusy}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  scroll: { padding: 14, paddingBottom: 28, gap: 10 },
  heroCard: {
    borderRadius: 20,
    padding: 16,
    marginBottom: 4,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { color: '#ffffff', fontSize: 18, fontWeight: '800', letterSpacing: -0.2 },
  email: { color: 'rgba(255,255,255,0.82)', fontSize: 12.5, marginTop: 2 },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  roleChip: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  roleText: { color: '#ffffff', fontSize: 11, fontWeight: '800' },
  deptChip: {
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    maxWidth: 190,
  },
  deptText: { color: 'rgba(255,255,255,0.92)', fontSize: 11, fontWeight: '600' },
  idRow: { marginTop: 8 },
  sectionLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.9,
    marginTop: 6,
    paddingHorizontal: 4,
  },
  cardGroup: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  themeRow: {
    flexDirection: 'row',
    gap: 6,
    padding: 6,
  },
  themePill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    borderRadius: 11,
    borderWidth: 1,
    paddingVertical: 9,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  switchLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  switchLabel: { fontSize: 13.5, fontWeight: '600' },
  listGroup: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  menuIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuBody: { flex: 1 },
  menuLabel: { fontSize: 13.5, fontWeight: '700' },
  menuSub: { fontSize: 11, marginTop: 1 },
  logoutBtn: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 13,
  },
  logoutText: { fontSize: 14, fontWeight: '800' },
  version: { fontSize: 11, textAlign: 'center', marginTop: 6 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.58)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    padding: 20,
    paddingBottom: 30,
  },
  dragBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 14,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  modalTitle: { fontSize: 17, fontWeight: '800' },
});
