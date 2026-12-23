import React, { useEffect, useState } from 'react';
import {
  Alert,
  Linking,
  Modal,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  HelpCircle,
  KeyRound,
  LogOut,
  Moon,
  Shield,
  Sun,
  Trash2,
  User as UserIcon,
  X,
} from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { ScreenContainer } from '../../components/ScreenContainer';
import { AppHeader } from '../../components/AppHeader';
import {
  Avatar,
  Badge,
  Button,
  Card,
  InputField,
  SectionHeader,
} from '../../components/UI';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { ROLE_LABELS } from '../../config/roles';
import { APP_CONFIG } from '../../config/env';
import { adminService } from '../../services/adminService';
import { authService } from '../../services/authService';
import { getErrorMessage } from '../../utils/errorHandler';

/* ─── Profile & Settings Screen ─────────────────────────────────── */
export const ProfileScreen: React.FC = () => {
  const {
    user,
    logout,
    updateProfile,
    changePassword,
    updateSettings,
  } = useAuth();
  const isAdmin = user?.role === 'admin';
  const { colors, themeMode, setThemeMode, isDark } = useTheme();
  const navigation = useNavigation<any>();

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [saving, setSaving] = useState(false);

  const [pwModal, setPwModal] = useState(false);
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwSaving, setPwSaving] = useState(false);

  const [pendingDeletion, setPendingDeletion] = useState<{
    requestedAt: string;
    scheduledDeletionAt: string;
  } | null>(null);
  const [deleteModal, setDeleteModal] = useState(false);
  const [deletePw, setDeletePw] = useState('');
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleteReason, setDeleteReason] = useState('');
  const [deleteBusy, setDeleteBusy] = useState(false);

  const loadDeletionStatus = async () => {
    if (isAdmin) return;
    try {
      const res = await authService.getDeletionRequestStatus();
      setPendingDeletion(res.data?.pendingRequest || null);
    } catch {
      // ignore non-fatal load failure
    }
  };

  useEffect(() => {
    setName(user?.name || '');
    setPhone(user?.phone || '');
    setBio(user?.bio || '');
    void loadDeletionStatus();
  }, [user]);

  const handleSubmitDeletion = async () => {
    if (isAdmin) return;
    if (!deletePw || deleteConfirmText.trim().toUpperCase() !== 'DELETE') {
      Alert.alert(
        'Verification Required',
        'Enter your current password and type DELETE exactly to confirm.'
      );
      return;
    }
    setDeleteBusy(true);
    try {
      const res = await authService.submitDeletionRequest({
        password: deletePw,
        confirmationText: deleteConfirmText.trim(),
        reason: deleteReason.trim(),
        source: 'mobile',
      });
      if (res.success) {
        setDeleteModal(false);
        setDeletePw('');
        setDeleteConfirmText('');
        setDeleteReason('');
        await loadDeletionStatus();
        Alert.alert(
          'Deletion Requested',
          'Your permanent deletion request has been submitted for Admin review and will auto-complete after 7 days unless cancelled.'
        );
      } else {
        Alert.alert('Error', res.message || 'Could not submit deletion request.');
      }
    } catch (err) {
      Alert.alert('Error', getErrorMessage(err, 'Could not submit deletion request.'));
    } finally {
      setDeleteBusy(false);
    }
  };

  const handleCancelDeletion = async () => {
    setDeleteBusy(true);
    try {
      const res = await authService.cancelDeletionRequest();
      if (res.success) {
        setPendingDeletion(null);
        Alert.alert('Cancelled', 'Your account deletion request has been cancelled.');
      } else {
        Alert.alert('Error', res.message || 'Could not cancel request.');
      }
    } catch (err) {
      Alert.alert('Error', getErrorMessage(err, 'Could not cancel request.'));
    } finally {
      setDeleteBusy(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!name.trim()) {
      Alert.alert('Validation', 'Name cannot be empty.');
      return;
    }
    setSaving(true);
    const res = await updateProfile({
      name: name.trim(),
      phone: phone.trim(),
      bio: bio.trim(),
    });
    setSaving(false);
    if (res.success) {
      setEditing(false);
      Alert.alert('Updated', 'Your profile has been updated.');
    } else {
      Alert.alert('Error', res.message || 'Could not update profile.');
    }
  };

  const handleChangePassword = async () => {
    if (isAdmin) return;
    if (!currentPw || newPw.length < 6 || newPw !== confirmPw) {
      Alert.alert('Validation', 'Enter current password and matching new passwords (min 6 chars).');
      return;
    }
    setPwSaving(true);
    const res = await changePassword(currentPw, newPw);
    setPwSaving(false);
    if (res.success) {
      setPwModal(false);
      setCurrentPw('');
      setNewPw('');
      setConfirmPw('');
      Alert.alert('Success', 'Password changed successfully.');
    } else {
      Alert.alert('Error', res.message || 'Failed to change password.');
    }
  };

  const handleLogout = () => {
    void logout();
  };

  return (
    <ScreenContainer scroll={false}>
      <AppHeader title="Profile & Settings" showBack />
      <ScreenContainer edges={['left', 'right', 'bottom']}>
        {/* Identity Card (default avatar display — upload removed) */}
        <Card style={styles.identityCard}>
          <View style={styles.avatarWrap}>
            <Avatar name={user?.name} uri={user?.avatar} size={64} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 18, fontWeight: '900', color: colors.text }}>{user?.name}</Text>
            <Text style={{ fontSize: 13, color: colors.textMuted, marginTop: 2 }}>{user?.email}</Text>
            <View style={styles.badgeRow}>
              <Badge label={user ? ROLE_LABELS[user.role] : 'Member'} tone="primary" />
              {user?.department ? <Badge label={user.department} tone="neutral" /> : null}
              {user?.rollNumber ? <Badge label={user.rollNumber} tone="info" /> : null}
              {user?.facultyId ? <Badge label={user.facultyId} tone="purple" /> : null}
            </View>
          </View>
        </Card>

        {user?.role === 'student' && (
          <Card style={{ marginBottom: 14, gap: 6 }}>
            <Text style={{ fontSize: 13, fontWeight: '800', color: colors.text }}>Academic Profile</Text>
            <Text style={{ fontSize: 13, color: colors.textSecondary }}>
              {user.department} • {user.semester || 'N/A'} • {user.academicYear || 'N/A'}
            </Text>
            {user.enrollmentNumber ? (
              <Text style={{ fontSize: 12, color: colors.textMuted }}>
                Enrollment: {user.enrollmentNumber}
              </Text>
            ) : null}
          </Card>
        )}

        {/* Edit Profile */}
        <SectionHeader
          title="Personal Details"
          actionText={editing ? 'Cancel' : 'Edit'}
          onAction={() => setEditing((e) => !e)}
        />
        <Card style={{ marginBottom: 16 }}>
          {editing ? (
            <>
              <InputField label="Full Name" value={name} onChangeText={setName} />
              <InputField label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
              <InputField
                label="Bio"
                value={bio}
                onChangeText={setBio}
                multiline
                style={{ minHeight: 68, textAlignVertical: 'top' }}
              />
              <Button title="Save Profile" onPress={handleSaveProfile} loading={saving} />
            </>
          ) : (
            <View style={{ gap: 8 }}>
              <View style={styles.infoRow}>
                <UserIcon size={15} color={colors.textMuted} />
                <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
                  Phone: {user?.phone || 'Not provided'}
                </Text>
              </View>
              <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
                Bio: {user?.bio || 'No bio added yet.'}
              </Text>
            </View>
          )}
        </Card>

        {/* Appearance & Preferences */}
        <SectionHeader title="Appearance & Notifications" />
        <Card style={{ marginBottom: 16, gap: 12 }}>
          <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textSecondary }}>Theme Mode</Text>
          <View style={styles.themeRow}>
            {(['light', 'dark', 'system'] as const).map((m) => {
              const active = themeMode === m;
              return (
                <TouchableOpacity
                  key={m}
                  onPress={() => setThemeMode(m)}
                  style={[
                    styles.themeChip,
                    {
                      backgroundColor: active ? colors.primarySoft : colors.surface,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  {m === 'light' ? (
                    <Sun size={14} color={active ? colors.primary : colors.textMuted} />
                  ) : m === 'dark' ? (
                    <Moon size={14} color={active ? colors.primary : colors.textMuted} />
                  ) : (
                    <Shield size={14} color={active ? colors.primary : colors.textMuted} />
                  )}
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '700',
                      color: active ? colors.primary : colors.textSecondary,
                      textTransform: 'capitalize',
                    }}
                  >
                    {m}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={[styles.switchRow, { borderTopColor: colors.divider }]}>
            <Text style={{ fontSize: 14, fontWeight: '600', color: colors.text }}>
              Push Alerts ({isDark ? 'Dark' : 'Light'} UI)
            </Text>
            <Switch
              value={user?.settings?.pushNotifications !== false}
              onValueChange={(v) => {
                void updateSettings({ pushNotifications: v });
              }}
            />
          </View>
        </Card>

        {/* Security & Support */}
        <SectionHeader title="Security & Support" />
        <Card style={{ gap: 10 }}>
          {!isAdmin && (
            <Button
              title="Change Password"
              variant="secondary"
              onPress={() => setPwModal(true)}
              icon={<KeyRound size={16} color={colors.text} />}
            />
          )}
          <Button
            title="Help Center, FAQs & Privacy"
            variant="outline"
            onPress={() => navigation.navigate('HelpCenter')}
            icon={<HelpCircle size={16} color={colors.primary} />}
          />
          {!isAdmin && pendingDeletion ? (
            <View style={{ gap: 8, paddingTop: 4 }}>
              <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                Deletion pending — scheduled for{' '}
                {new Date(pendingDeletion.scheduledDeletionAt).toLocaleString()}.
              </Text>
              <Button
                title="Cancel Deletion Request"
                variant="secondary"
                loading={deleteBusy}
                onPress={handleCancelDeletion}
              />
            </View>
          ) : !isAdmin ? (
            <Button
              title="Delete Account"
              variant="outline"
              onPress={() => setDeleteModal(true)}
              icon={<Trash2 size={16} color="#dc2626" />}
            />
          ) : null}
          <Button
            title="Sign Out"
            variant="danger"
            onPress={handleLogout}
            icon={<LogOut size={16} color="#ffffff" />}
          />
        </Card>

        <Text style={[styles.versionText, { color: colors.textMuted }]}>
          {APP_CONFIG.NAME} v{APP_CONFIG.VERSION} ({APP_CONFIG.PACKAGE_ID})
        </Text>
      </ScreenContainer>

      <Modal visible={pwModal} transparent animationType="slide">
        <Pressable style={styles.backdrop} onPress={() => setPwModal(false)}>
          <Pressable style={[styles.sheet, { backgroundColor: colors.card }]} onPress={() => {}}>
            <View style={styles.rowBetween}>
              <Text style={{ fontSize: 17, fontWeight: '800', color: colors.text }}>Change Password</Text>
              <TouchableOpacity onPress={() => setPwModal(false)}>
                <X size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            <InputField label="Current Password" value={currentPw} onChangeText={setCurrentPw} secureTextEntry autoCapitalize="none" />
            <InputField label="New Password" value={newPw} onChangeText={setNewPw} secureTextEntry autoCapitalize="none" />
            <InputField label="Confirm New Password" value={confirmPw} onChangeText={setConfirmPw} secureTextEntry autoCapitalize="none" />
            <Button title="Update Password" onPress={handleChangePassword} loading={pwSaving} />
          </Pressable>
        </Pressable>
      </Modal>

      <Modal visible={deleteModal} transparent animationType="slide">
        <Pressable style={styles.backdrop} onPress={() => setDeleteModal(false)}>
          <Pressable style={[styles.sheet, { backgroundColor: colors.card }]} onPress={() => {}}>
            <View style={styles.rowBetween}>
              <Text style={{ fontSize: 17, fontWeight: '800', color: '#dc2626' }}>
                Delete Account
              </Text>
              <TouchableOpacity onPress={() => setDeleteModal(false)}>
                <X size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            <Text style={{ fontSize: 12.5, lineHeight: 18, color: colors.textSecondary }}>
              This permanently removes your account, sessions, profile, notifications, and drafts.
              Shared academic records are anonymized. An Admin is notified and deletion completes
              automatically within 7 days if not cancelled.
            </Text>
            <InputField
              label="Current Password"
              value={deletePw}
              onChangeText={setDeletePw}
              secureTextEntry
              autoCapitalize="none"
            />
            <InputField
              label="Reason (Optional)"
              value={deleteReason}
              onChangeText={setDeleteReason}
            />
            <InputField
              label="Type DELETE to Confirm"
              value={deleteConfirmText}
              onChangeText={setDeleteConfirmText}
              autoCapitalize="characters"
            />
            <Button
              title="Submit Deletion Request"
              variant="danger"
              onPress={handleSubmitDeletion}
              loading={deleteBusy}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </ScreenContainer>
  );
};

/* ─── Help, FAQs, Contact & Privacy Policy Screen ───────────────── */
export const HelpAndLegalScreen: React.FC = () => {
  const { colors } = useTheme();
  const [faqs, setFaqs] = useState<Array<{ question: string; answer: string }>>([]);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    adminService.getHelpFaqs().then(setFaqs).catch(() => {});
  }, []);

  const handleInquiry = async () => {
    if (!name.trim() || !email.trim() || !subject.trim() || !message.trim()) {
      Alert.alert('Validation', 'Please fill in all support inquiry fields.');
      return;
    }
    setSending(true);
    try {
      await adminService.submitContactInquiry({
        name: name.trim(),
        email: email.trim(),
        subject: subject.trim(),
        message: message.trim(),
      });
      setSubject('');
      setMessage('');
      Alert.alert('Sent', 'Your inquiry has been submitted to support.');
    } catch (err) {
      Alert.alert('Error', getErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <ScreenContainer scroll={false}>
      <AppHeader title="Help & Privacy" showBack showBell={false} />
      <ScreenContainer edges={['left', 'right', 'bottom']}>
        <Card style={{ gap: 10, marginBottom: 16 }}>
          <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text }}>
            Data Privacy & Policies
          </Text>
          <Text style={{ fontSize: 13, color: colors.textSecondary, lineHeight: 19 }}>
            SPS Academic connects directly over HTTPS to the official Student Project System API. Authentication tokens are encrypted on-device using Android Keystore / EncryptedSharedPreferences.
          </Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button
              title="Privacy Policy"
              variant="outline"
              onPress={() => Linking.openURL(APP_CONFIG.PRIVACY_POLICY_URL)}
              style={{ flex: 1 }}
            />
            <Button
              title="Terms"
              variant="outline"
              onPress={() => Linking.openURL(APP_CONFIG.TERMS_URL)}
              style={{ flex: 1 }}
            />
          </View>
        </Card>

        {faqs.length > 0 && (
          <>
            <SectionHeader title="Frequently Asked Questions" />
            <View style={{ gap: 10, marginBottom: 16 }}>
              {faqs.slice(0, 8).map((f, idx) => (
                <Card key={idx} style={{ gap: 4 }}>
                  <Text style={{ fontSize: 14, fontWeight: '800', color: colors.text }}>{f.question}</Text>
                  <Text style={{ fontSize: 13, color: colors.textSecondary, lineHeight: 19 }}>{f.answer}</Text>
                </Card>
              ))}
            </View>
          </>
        )}

        <SectionHeader title="Contact Support" />
        <Card>
          <InputField label="Your Name" value={name} onChangeText={setName} />
          <InputField label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
          <InputField label="Subject" value={subject} onChangeText={setSubject} />
          <InputField
            label="Message"
            value={message}
            onChangeText={setMessage}
            multiline
            style={{ minHeight: 75, textAlignVertical: 'top' }}
          />
          <Button title="Submit Inquiry" onPress={handleInquiry} loading={sending} />
        </Card>
      </ScreenContainer>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  identityCard: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 14 },
  avatarWrap: { position: 'relative' },
  cameraBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  themeRow: { flexDirection: 'row', gap: 8 },
  themeChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
  },
  versionText: { textAlign: 'center', fontSize: 11, marginTop: 18 },
  backdrop: { flex: 1, backgroundColor: 'rgba(2,6,23,0.55)', justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 28 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
});
