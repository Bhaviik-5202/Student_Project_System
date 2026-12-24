import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  Bell,
  CalendarClock,
  Check,
  ChevronRight,
  Eye,
  EyeOff,
  HelpCircle,
  KeyRound,
  LogOut,
  Mail,
  Monitor,
  Moon,
  Phone,
  Settings,
  Sun,
  Trash2,
  User as UserIcon,
  X,
} from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { ScreenContainer, useSmartSafeInsets } from '../../components/ScreenContainer';
import { AppHeader } from '../../components/AppHeader';
import {
  Avatar,
  Badge,
  Button,
  Card,
  InputField,
  SectionHeader,
  SelectPickerField,
} from '../../components/UI';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { ROLE_LABELS } from '../../config/roles';
import { APP_CONFIG } from '../../config/env';
import { adminService } from '../../services/adminService';
import { authService } from '../../services/authService';
import { ThemeMode } from '../../config/theme';
import { UserSettings } from '../../types';
import { getErrorMessage } from '../../utils/errorHandler';
import { getAdminId } from '../../utils/formatters';

const DELETE_REASONS = [
  'Graduated / Completed Course',
  'Transferred to Another Institution',
  'No Longer Using System',
  'Privacy Concerns',
  'Duplicate Account',
  'Other',
];

const DELETE_REASON_OPTIONS = DELETE_REASONS.map((r) => ({ label: r, value: r }));

type VerifyStatus = 'idle' | 'checking' | 'valid' | 'invalid';

/* ─── Profile & Settings Screen ─────────────────────────────────── */
export const ProfileScreen: React.FC = () => {
  const {
    user,
    logout,
    refreshProfile,
    updateProfile,
    changePassword,
    updateSettings,
  } = useAuth();
  const isAdmin = user?.role === 'admin';
  const { colors, themeMode, setThemeMode, isDark } = useTheme();
  const safe = useSmartSafeInsets();
  const navigation = useNavigation<any>();

  const [refreshing, setRefreshing] = useState(false);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [profileErr, setProfileErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savingSettingKey, setSavingSettingKey] = useState<keyof UserSettings | null>(null);

  const [pwModal, setPwModal] = useState(false);
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [currentPwStatus, setCurrentPwStatus] = useState<VerifyStatus>('idle');
  const [currentPwErr, setCurrentPwErr] = useState('');
  const [pwErr, setPwErr] = useState<string | null>(null);
  const [pwSaving, setPwSaving] = useState(false);

  const [pendingDeletion, setPendingDeletion] = useState<{
    requestedAt: string;
    scheduledDeletionAt: string;
  } | null>(null);
  const [latestDeletion, setLatestDeletion] = useState<{
    status: string;
    cancelledAt?: string;
    rejectedAt?: string;
    completedAt?: string;
    adminNotes?: string;
    updatedAt?: string;
  } | null>(null);
  const [deleteModal, setDeleteModal] = useState(false);
  const [deletePw, setDeletePw] = useState('');
  const [showDeletePw, setShowDeletePw] = useState(false);
  const [deletePwStatus, setDeletePwStatus] = useState<VerifyStatus>('idle');
  const [deletePwErr, setDeletePwErr] = useState('');
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleteReasonCategory, setDeleteReasonCategory] = useState('');
  const [deleteReason, setDeleteReason] = useState('');
  const [deleteErr, setDeleteErr] = useState<string | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const loadDeletionStatus = useCallback(async () => {
    if (isAdmin) return;
    try {
      const res = await authService.getDeletionRequestStatus();
      setPendingDeletion(res.data?.pendingRequest || null);
      setLatestDeletion(res.data?.latestRequest || null);
    } catch {
      // Non-fatal on load
    }
  }, [isAdmin]);

  // Debounced backend verification for Change Password modal
  useEffect(() => {
    if (!pwModal || isAdmin) return undefined;
    if (!currentPw) {
      setCurrentPwStatus('idle');
      setCurrentPwErr('');
      return undefined;
    }
    let cancelled = false;
    setCurrentPwStatus('checking');
    setCurrentPwErr('');
    const timer = setTimeout(async () => {
      try {
        const res = await authService.verifyPassword(currentPw);
        if (cancelled) return;
        if (res.success && res.data?.valid) {
          setCurrentPwStatus('valid');
          setCurrentPwErr('');
        } else {
          setCurrentPwStatus('invalid');
          setCurrentPwErr(res.message || 'Current password is incorrect.');
        }
      } catch (err) {
        if (cancelled) return;
        setCurrentPwStatus('invalid');
        setCurrentPwErr(getErrorMessage(err, 'Current password is incorrect.'));
      }
    }, 450);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [currentPw, isAdmin, pwModal]);

  // Debounced backend verification for Delete Account modal
  useEffect(() => {
    if (!deleteModal || isAdmin) return undefined;
    if (!deletePw) {
      setDeletePwStatus('idle');
      setDeletePwErr('');
      return undefined;
    }
    let cancelled = false;
    setDeletePwStatus('checking');
    setDeletePwErr('');
    const timer = setTimeout(async () => {
      try {
        const res = await authService.verifyPassword(deletePw);
        if (cancelled) return;
        if (res.success && res.data?.valid) {
          setDeletePwStatus('valid');
          setDeletePwErr('');
        } else {
          setDeletePwStatus('invalid');
          setDeletePwErr(res.message || 'Current password is incorrect.');
        }
      } catch (err) {
        if (cancelled) return;
        setDeletePwStatus('invalid');
        setDeletePwErr(getErrorMessage(err, 'Current password is incorrect.'));
      }
    }, 450);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [deleteModal, deletePw, isAdmin]);

  const newPwError =
    newPw && newPw.length < 6
      ? 'New password must be at least 6 characters.'
      : newPw && currentPw && newPw === currentPw
        ? 'New password must be different from your current password.'
        : '';

  const confirmPwError =
    confirmPw && confirmPw !== newPw ? 'New passwords do not match.' : '';

  const canChangePassword =
    currentPwStatus === 'valid' &&
    Boolean(newPw) &&
    Boolean(confirmPw) &&
    !newPwError &&
    !confirmPwError &&
    !pwSaving;

  const deleteConfirmError =
    deleteConfirmText && deleteConfirmText !== 'DELETE'
      ? 'Type DELETE exactly in uppercase letters.'
      : '';

  const canSubmitDeletion =
    deletePwStatus === 'valid' &&
    Boolean(deleteReasonCategory) &&
    deleteConfirmText === 'DELETE' &&
    !deleteBusy;

  useEffect(() => {
    setName(user?.name || '');
    setPhone(user?.phone || '');
    setBio(user?.bio || '');
  }, [user?.name, user?.phone, user?.bio]);

  useEffect(() => {
    void loadDeletionStatus();
  }, [loadDeletionStatus]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([refreshProfile(), loadDeletionStatus()]);
    } finally {
      setRefreshing(false);
    }
  };

  const closePasswordModal = () => {
    setPwModal(false);
    setCurrentPw('');
    setNewPw('');
    setConfirmPw('');
    setShowCurrentPw(false);
    setShowNewPw(false);
    setShowConfirmPw(false);
    setCurrentPwStatus('idle');
    setCurrentPwErr('');
    setPwErr(null);
  };

  const closeDeleteModal = () => {
    setDeleteModal(false);
    setDeletePw('');
    setShowDeletePw(false);
    setDeletePwStatus('idle');
    setDeletePwErr('');
    setDeleteConfirmText('');
    setDeleteReasonCategory('');
    setDeleteReason('');
    setDeleteErr(null);
  };

  const handleThemeChange = async (mode: ThemeMode) => {
    setThemeMode(mode);
    const res = await updateSettings({ theme: mode });
    if (!res.success) {
      // Local theme still applies immediately even if offline
    }
  };

  const handleToggleSetting = async (key: keyof UserSettings, value: boolean) => {
    setSavingSettingKey(key);
    try {
      const res = await updateSettings({ [key]: value });
      if (!res.success) {
        Alert.alert('Could Not Save', res.message || 'Please check your connection and try again.');
      }
    } finally {
      setSavingSettingKey(null);
    }
  };

  const handleSaveProfile = async () => {
    setProfileErr(null);
    if (!name.trim()) {
      setProfileErr('Full name cannot be empty.');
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
      Alert.alert('Updated', 'Your profile details have been saved.');
    } else {
      setProfileErr(res.message || 'Could not update profile.');
    }
  };

  const handleChangePassword = async () => {
    if (isAdmin || !canChangePassword) return;
    setPwErr(null);

    setPwSaving(true);
    const res = await changePassword(currentPw, newPw);
    setPwSaving(false);
    if (res.success) {
      closePasswordModal();
      Alert.alert('Success', 'Your password has been updated.');
    } else {
      setPwErr(res.message || 'Failed to change password.');
    }
  };

  const handleSubmitDeletion = async () => {
    if (isAdmin || !canSubmitDeletion) return;
    setDeleteErr(null);

    setDeleteBusy(true);
    try {
      const res = await authService.submitDeletionRequest({
        password: deletePw,
        confirmationText: deleteConfirmText,
        reasonCategory: deleteReasonCategory,
        reason: deleteReason.trim(),
        source: 'mobile',
      });
      if (res.success) {
        closeDeleteModal();
        await loadDeletionStatus();
        Alert.alert(
          'Deletion Requested',
          'Your permanent deletion request has been submitted for Admin review and will complete automatically within 7 days unless cancelled.'
        );
      } else {
        setDeleteErr(res.message || 'Could not submit deletion request.');
      }
    } catch (err) {
      setDeleteErr(getErrorMessage(err, 'Could not submit deletion request.'));
    } finally {
      setDeleteBusy(false);
    }
  };

  const handleCancelDeletion = async () => {
    setDeleteBusy(true);
    try {
      const res = await authService.cancelDeletionRequest();
      if (res.success) {
        await loadDeletionStatus();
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

  const ActionRow: React.FC<{
    icon: React.ReactNode;
    iconBg: string;
    title: string;
    subtitle?: string;
    onPress: () => void;
    danger?: boolean;
    last?: boolean;
  }> = ({ icon, iconBg, title, subtitle, onPress, danger, last }) => (
    <TouchableOpacity
      activeOpacity={0.75}
      onPress={onPress}
      style={[
        styles.menuRow,
        !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.divider },
      ]}
      accessibilityRole="button"
    >
      <View style={[styles.menuIcon, { backgroundColor: iconBg }]}>{icon}</View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.menuTitle, { color: danger ? colors.error : colors.text }]}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={[styles.menuSub, { color: colors.textMuted }]} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <ChevronRight size={17} color={danger ? colors.error : colors.textMuted} />
    </TouchableOpacity>
  );

  return (
    <ScreenContainer scroll={false}>
      <AppHeader
        title="Profile"
        subtitle={user ? ROLE_LABELS[user.role] : 'Account & Settings'}
        showBack
        showBell
        showProfile={false}
      />

      <ScreenContainer
        edges={['left', 'right', 'bottom']}
        refreshing={refreshing}
        onRefresh={handleRefresh}
        contentStyle={{ paddingBottom: Math.max(28, safe.bottom + 18) }}
      >
        {/* Branded Native Profile Hero */}
        <LinearGradient
          colors={isDark ? ['#172554', '#1e1b4b'] : ['#2563eb', '#4f46e5']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroCard}
        >
          <View style={styles.avatarRing}>
            <Avatar name={user?.name} uri={user?.avatar} role={user?.role} size={62} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroName} numberOfLines={1}>
              {user?.name || 'User'}
            </Text>
            <Text style={styles.heroEmail} numberOfLines={1}>
              {user?.email || ''}
            </Text>
            <View style={styles.badgeRow}>
              <View style={styles.heroChip}>
                <Text style={styles.heroChipText}>
                  {user ? ROLE_LABELS[user.role] : 'Member'}
                </Text>
              </View>
              {isAdmin ? (
                <View style={styles.heroChipMuted}>
                  <Text style={styles.heroChipMutedText} numberOfLines={1}>
                    {getAdminId(user)}
                  </Text>
                </View>
              ) : user?.department ? (
                <View style={styles.heroChipMuted}>
                  <Text style={styles.heroChipMutedText} numberOfLines={1}>
                    {user.department}
                  </Text>
                </View>
              ) : null}
            </View>
          </View>
        </LinearGradient>

        {/* Role-Specific ID Card */}
        {isAdmin ? (
          <Card style={styles.academicCard}>
            <View style={styles.badgeRow}>
              <Badge label={`Admin ID: ${getAdminId(user)}`} tone="primary" />
            </View>
          </Card>
        ) : user?.role === 'faculty' && user?.facultyId ? (
          <Card style={styles.academicCard}>
            <View style={styles.badgeRow}>
              <Badge label={`Faculty ID: ${user.facultyId}`} tone="purple" />
            </View>
          </Card>
        ) : user?.role === 'student' && (user.enrollmentNumber || user.semester || user.academicYear) ? (
          <Card style={styles.academicCard}>
            <View style={styles.badgeRow}>
              {user.enrollmentNumber ? <Badge label={`Enrollment: ${user.enrollmentNumber}`} tone="info" /> : null}
              {user.semester ? <Badge label={user.semester} tone="primary" /> : null}
              {user.academicYear ? <Badge label={user.academicYear} tone="neutral" /> : null}
            </View>
          </Card>
        ) : null}

        {/* Personal Details */}
        <SectionHeader
          title="Personal Details"
          actionText={editing ? 'Cancel' : 'Edit'}
          onAction={() => {
            setProfileErr(null);
            if (editing) {
              setName(user?.name || '');
              setPhone(user?.phone || '');
              setBio(user?.bio || '');
            }
            setEditing((e) => !e);
          }}
        />
        <Card style={styles.cardGap}>
          {editing ? (
            <>
              {profileErr ? (
                <View style={[styles.inlineErrBox, { backgroundColor: colors.errorSoft }]}>
                  <Text style={{ color: colors.error, fontSize: 12.5, fontWeight: '600' }}>
                    {profileErr}
                  </Text>
                </View>
              ) : null}
              <InputField
                label="Full Name"
                required
                value={name}
                onChangeText={(v) => {
                  setName(v);
                  if (profileErr) setProfileErr(null);
                }}
              />
              <InputField
                label="Phone"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                placeholder="Optional contact number"
              />
              <InputField
                label="Bio"
                value={bio}
                onChangeText={setBio}
                placeholder="Short bio about your academic focus"
                multiline
                style={{ minHeight: 68, textAlignVertical: 'top' }}
              />
              <Button title="Save Profile" onPress={handleSaveProfile} loading={saving} />
            </>
          ) : (
            <View style={{ gap: 10 }}>
              <View style={styles.infoRow}>
                <Phone size={15} color={colors.textMuted} />
                <Text style={{ color: colors.textSecondary, fontSize: 13.5, flex: 1 }}>
                  {user?.phone || 'No phone number added'}
                </Text>
              </View>
              <View style={styles.infoRow}>
                <UserIcon size={15} color={colors.textMuted} />
                <Text style={{ color: colors.textSecondary, fontSize: 13.5, flex: 1, lineHeight: 19 }}>
                  {user?.bio || 'No bio added yet. Tap Edit to update your details.'}
                </Text>
              </View>
            </View>
          )}
        </Card>

        {/* Appearance & Preferences */}
        <SectionHeader title="Theme & Notifications" />
        <Card style={[styles.cardGap, { gap: 12 }]}>
          <View style={[styles.segmentTrack, { backgroundColor: colors.surface }]}>
            {([
              { mode: 'light', label: 'Light', Icon: Sun },
              { mode: 'dark', label: 'Dark', Icon: Moon },
              { mode: 'system', label: 'Auto', Icon: Monitor },
            ] as const).map(({ mode, label, Icon }) => {
              const active = themeMode === mode;
              return (
                <TouchableOpacity
                  key={mode}
                  onPress={() => {
                    void handleThemeChange(mode);
                  }}
                  style={[
                    styles.segmentPill,
                    {
                      backgroundColor: active ? colors.card : 'transparent',
                      borderColor: active ? colors.primary : 'transparent',
                    },
                  ]}
                  accessibilityRole="button"
                >
                  <Icon
                    size={14}
                    color={active ? colors.primary : colors.textMuted}
                    strokeWidth={2}
                  />
                  <Text
                    style={{
                      fontSize: 12.5,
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

          <View style={[styles.switchRow, { borderTopColor: colors.divider }]}>
            <View style={styles.switchLeft}>
              <Bell size={16} color={colors.primary} />
              <Text style={[styles.switchLabel, { color: colors.text }]}>Push Notifications</Text>
            </View>
            {savingSettingKey === 'pushNotifications' ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <Switch
                value={user?.settings?.pushNotifications !== false}
                onValueChange={(v) => {
                  void handleToggleSetting('pushNotifications', v);
                }}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor="#ffffff"
              />
            )}
          </View>

          <View style={[styles.switchRow, { borderTopColor: colors.divider }]}>
            <View style={styles.switchLeft}>
              <Mail size={16} color={colors.indigo} />
              <Text style={[styles.switchLabel, { color: colors.text }]}>Email Notifications</Text>
            </View>
            {savingSettingKey === 'emailNotifications' ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <Switch
                value={user?.settings?.emailNotifications !== false}
                onValueChange={(v) => {
                  void handleToggleSetting('emailNotifications', v);
                }}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor="#ffffff"
              />
            )}
          </View>

          <View style={[styles.switchRow, { borderTopColor: colors.divider }]}>
            <View style={styles.switchLeft}>
              <CalendarClock size={16} color={colors.warning} />
              <Text style={[styles.switchLabel, { color: colors.text }]}>Meeting Reminders</Text>
            </View>
            {savingSettingKey === 'meetingReminders' ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <Switch
                value={user?.settings?.meetingReminders !== false}
                onValueChange={(v) => {
                  void handleToggleSetting('meetingReminders', v);
                }}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor="#ffffff"
              />
            )}
          </View>
        </Card>

        {/* Settings, Security & Support */}
        <SectionHeader title="Settings & Security" />
        <Card style={{ padding: 0, overflow: 'hidden', marginBottom: 14 }}>
          {isAdmin && (
            <ActionRow
              icon={<Settings size={17} color={colors.indigo} />}
              iconBg={colors.indigoSoft}
              title="System Settings"
              subtitle="Academic year, maintenance & email config"
              onPress={() => navigation.navigate('SystemSettings')}
            />
          )}
          <ActionRow
            icon={<Bell size={17} color={colors.primary} />}
            iconBg={colors.primarySoft}
            title="Notifications"
            subtitle="View alerts & unread updates"
            onPress={() => navigation.navigate('Notifications')}
          />
          {!isAdmin && (
            <ActionRow
              icon={<KeyRound size={17} color={colors.warning} />}
              iconBg={colors.warningSoft}
              title="Change Password"
              subtitle="Update your account password"
              onPress={() => setPwModal(true)}
            />
          )}
          <ActionRow
            icon={<HelpCircle size={17} color={colors.info} />}
            iconBg={colors.infoSoft}
            title="Help Center, FAQs & Privacy"
            subtitle="Support, privacy policy & terms"
            onPress={() => navigation.navigate('HelpCenter')}
            last={isAdmin}
          />
          {!isAdmin && !pendingDeletion && (
            <ActionRow
              icon={<Trash2 size={17} color={colors.error} />}
              iconBg={colors.errorSoft}
              title="Delete Account"
              subtitle="Request permanent account removal"
              onPress={() => setDeleteModal(true)}
              danger
              last
            />
          )}
        </Card>

        {!isAdmin && pendingDeletion && (
          <Card
            style={{
              marginBottom: 14,
              borderColor: colors.warning,
              backgroundColor: colors.warningSoft,
              gap: 8,
            }}
          >
            <View style={styles.rowBetweenCompact}>
              <Text style={{ fontSize: 13.5, fontWeight: '800', color: colors.warning }}>
                Account Deletion Request
              </Text>
              <Badge label="Pending" tone="warning" />
            </View>
            <Text style={{ fontSize: 12.5, color: colors.textSecondary, lineHeight: 18 }}>
              Scheduled for {new Date(pendingDeletion.scheduledDeletionAt).toLocaleString()}.
            </Text>
            <Button
              title="Cancel Deletion Request"
              variant="secondary"
              loading={deleteBusy}
              onPress={handleCancelDeletion}
            />
          </Card>
        )}

        {!isAdmin && !pendingDeletion && latestDeletion?.status === 'rejected' && (
          <Card
            style={{
              marginBottom: 14,
              borderColor: colors.error,
              backgroundColor: colors.errorSoft,
              gap: 6,
            }}
          >
            <View style={styles.rowBetweenCompact}>
              <Text style={{ fontSize: 13.5, fontWeight: '800', color: colors.error }}>
                Account Deletion Request
              </Text>
              <Badge label="Rejected" tone="error" />
            </View>
            <Text style={{ fontSize: 12.5, color: colors.textSecondary, lineHeight: 18 }}>
              Rejected
              {latestDeletion.rejectedAt
                ? ` on ${new Date(latestDeletion.rejectedAt).toLocaleString()}`
                : ''}
              .{latestDeletion.adminNotes ? ` Note: ${latestDeletion.adminNotes}` : ''}
            </Text>
          </Card>
        )}

        {!isAdmin && !pendingDeletion && latestDeletion?.status === 'completed' && (
          <Card
            style={{
              marginBottom: 14,
              borderColor: colors.success,
              backgroundColor: colors.successSoft,
              gap: 6,
            }}
          >
            <View style={styles.rowBetweenCompact}>
              <Text style={{ fontSize: 13.5, fontWeight: '800', color: colors.success }}>
                Account Deletion Request
              </Text>
              <Badge label="Approved" tone="success" />
            </View>
          </Card>
        )}

        {!isAdmin && !pendingDeletion && latestDeletion?.status === 'cancelled' && (
          <Card style={{ marginBottom: 14, gap: 4 }}>
            <View style={styles.rowBetweenCompact}>
              <Text style={{ fontSize: 13, fontWeight: '700', color: colors.text }}>
                Previous Deletion Request
              </Text>
              <Badge label="Cancelled" tone="neutral" />
            </View>
            <Text style={{ fontSize: 12, color: colors.textMuted }}>
              Cancelled on{' '}
              {new Date(
                latestDeletion.cancelledAt || latestDeletion.updatedAt || Date.now()
              ).toLocaleString()}
              .
            </Text>
          </Card>
        )}

        <Button
          title="Sign Out"
          variant="danger"
          onPress={() => {
            void logout();
          }}
          icon={<LogOut size={16} color="#ffffff" />}
        />

        <Text style={[styles.versionText, { color: colors.textMuted }]}>
          {APP_CONFIG.NAME} v{APP_CONFIG.VERSION}
        </Text>
      </ScreenContainer>

      {/* Change Password Modal (non-admin only) */}
      <Modal
        visible={pwModal}
        transparent
        animationType="slide"
        onRequestClose={closePasswordModal}
      >
        <Pressable style={styles.backdrop} onPress={closePasswordModal}>
          <Pressable
            style={[
              styles.sheet,
              { backgroundColor: colors.card, paddingBottom: Math.max(24, safe.bottom + 14) },
            ]}
            onPress={() => {}}
          >
            <View style={[styles.dragHandle, { backgroundColor: colors.border }]} />
            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              <View style={styles.rowBetween}>
                <Text style={{ fontSize: 17, fontWeight: '800', color: colors.text }}>
                  Change Password
                </Text>
                <TouchableOpacity onPress={closePasswordModal}>
                  <X size={20} color={colors.textMuted} />
                </TouchableOpacity>
              </View>
              {pwErr ? (
                <View style={[styles.inlineErrBox, { backgroundColor: colors.errorSoft }]}>
                  <Text style={{ color: colors.error, fontSize: 12.5, fontWeight: '600' }}>
                    {pwErr}
                  </Text>
                </View>
              ) : null}
              <InputField
                label="Current Password"
                required
                value={currentPw}
                onChangeText={(v) => {
                  setCurrentPw(v);
                  if (pwErr) setPwErr(null);
                }}
                secureTextEntry={!showCurrentPw}
                autoCapitalize="none"
                error={currentPwStatus === 'invalid' ? currentPwErr : undefined}
                rightElement={
                  <TouchableOpacity
                    onPress={() => setShowCurrentPw((v) => !v)}
                    hitSlop={8}
                    accessibilityLabel={showCurrentPw ? 'Hide current password' : 'Show current password'}
                  >
                    {showCurrentPw ? (
                      <EyeOff size={18} color={colors.textMuted} />
                    ) : (
                      <Eye size={18} color={colors.textMuted} />
                    )}
                  </TouchableOpacity>
                }
              />
              {currentPwStatus === 'checking' ? (
                <View style={styles.verifyRow}>
                  <ActivityIndicator size="small" color={colors.textMuted} />
                  <Text style={{ fontSize: 11.5, color: colors.textMuted }}>Verifying password...</Text>
                </View>
              ) : currentPwStatus === 'valid' ? (
                <View style={styles.verifyRow}>
                  <Check size={14} color={colors.success} />
                  <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.success }}>
                    Current password verified
                  </Text>
                </View>
              ) : null}
              <InputField
                label="New Password"
                required
                value={newPw}
                onChangeText={(v) => {
                  setNewPw(v);
                  if (pwErr) setPwErr(null);
                }}
                secureTextEntry={!showNewPw}
                autoCapitalize="none"
                error={newPwError || undefined}
                rightElement={
                  <TouchableOpacity
                    onPress={() => setShowNewPw((v) => !v)}
                    hitSlop={8}
                    accessibilityLabel={showNewPw ? 'Hide new password' : 'Show new password'}
                  >
                    {showNewPw ? (
                      <EyeOff size={18} color={colors.textMuted} />
                    ) : (
                      <Eye size={18} color={colors.textMuted} />
                    )}
                  </TouchableOpacity>
                }
              />
              <InputField
                label="Confirm New Password"
                required
                value={confirmPw}
                onChangeText={(v) => {
                  setConfirmPw(v);
                  if (pwErr) setPwErr(null);
                }}
                secureTextEntry={!showConfirmPw}
                autoCapitalize="none"
                error={confirmPwError || undefined}
                rightElement={
                  <TouchableOpacity
                    onPress={() => setShowConfirmPw((v) => !v)}
                    hitSlop={8}
                    accessibilityLabel={showConfirmPw ? 'Hide confirm password' : 'Show confirm password'}
                  >
                    {showConfirmPw ? (
                      <EyeOff size={18} color={colors.textMuted} />
                    ) : (
                      <Eye size={18} color={colors.textMuted} />
                    )}
                  </TouchableOpacity>
                }
              />
              <Button
                title="Update Password"
                onPress={handleChangePassword}
                loading={pwSaving}
                disabled={!canChangePassword}
              />
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Delete Account Modal (non-admin only) */}
      <Modal
        visible={deleteModal}
        transparent
        animationType="slide"
        onRequestClose={closeDeleteModal}
      >
        <Pressable style={styles.backdrop} onPress={closeDeleteModal}>
          <Pressable
            style={[
              styles.sheet,
              { backgroundColor: colors.card, paddingBottom: Math.max(24, safe.bottom + 14) },
            ]}
            onPress={() => {}}
          >
            <View style={[styles.dragHandle, { backgroundColor: colors.border }]} />
            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              <View style={styles.rowBetween}>
                <Text style={{ fontSize: 17, fontWeight: '800', color: colors.error }}>
                  Delete Account
                </Text>
                <TouchableOpacity onPress={closeDeleteModal}>
                  <X size={20} color={colors.textMuted} />
                </TouchableOpacity>
              </View>
              <Text style={{ fontSize: 12.5, lineHeight: 18, color: colors.textSecondary, marginBottom: 12 }}>
                This permanently removes your account, sessions, profile, notifications, and drafts.
                Shared academic records are anonymized. An Admin is notified and deletion completes
                automatically within 7 days unless cancelled.
              </Text>
              {deleteErr ? (
                <View style={[styles.inlineErrBox, { backgroundColor: colors.errorSoft }]}>
                  <Text style={{ color: colors.error, fontSize: 12.5, fontWeight: '600' }}>
                    {deleteErr}
                  </Text>
                </View>
              ) : null}
              <InputField
                label="Current Password"
                required
                value={deletePw}
                onChangeText={(v) => {
                  setDeletePw(v);
                  if (deleteErr) setDeleteErr(null);
                }}
                secureTextEntry={!showDeletePw}
                autoCapitalize="none"
                error={deletePwStatus === 'invalid' ? deletePwErr : undefined}
                rightElement={
                  <TouchableOpacity
                    onPress={() => setShowDeletePw((v) => !v)}
                    hitSlop={8}
                    accessibilityLabel={showDeletePw ? 'Hide password' : 'Show password'}
                  >
                    {showDeletePw ? (
                      <EyeOff size={18} color={colors.textMuted} />
                    ) : (
                      <Eye size={18} color={colors.textMuted} />
                    )}
                  </TouchableOpacity>
                }
              />
              {deletePwStatus === 'checking' ? (
                <View style={styles.verifyRow}>
                  <ActivityIndicator size="small" color={colors.textMuted} />
                  <Text style={{ fontSize: 11.5, color: colors.textMuted }}>Verifying password...</Text>
                </View>
              ) : deletePwStatus === 'valid' ? (
                <View style={styles.verifyRow}>
                  <Check size={14} color={colors.success} />
                  <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.success }}>
                    Password verified
                  </Text>
                </View>
              ) : null}
              <SelectPickerField
                label="Reason for Deletion"
                required
                placeholder="Select a reason..."
                value={deleteReasonCategory}
                options={DELETE_REASON_OPTIONS}
                onSelect={(val) => {
                  setDeleteReasonCategory(val);
                  if (deleteErr) setDeleteErr(null);
                }}
              />
              <InputField
                label="Additional Explanation (Optional)"
                value={deleteReason}
                onChangeText={setDeleteReason}
                placeholder="Share any extra context if you wish"
                multiline
                style={{ minHeight: 62, textAlignVertical: 'top' }}
              />
              <InputField
                label="Type DELETE to Confirm"
                required
                value={deleteConfirmText}
                onChangeText={(v) => {
                  setDeleteConfirmText(v);
                  if (deleteErr) setDeleteErr(null);
                }}
                placeholder="DELETE"
                autoCapitalize="characters"
                error={deleteConfirmError || undefined}
              />
              <Button
                title="Submit Deletion Request"
                variant="danger"
                onPress={handleSubmitDeletion}
                loading={deleteBusy}
                disabled={!canSubmitDeletion}
              />
            </ScrollView>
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
  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 22,
    marginBottom: 12,
  },
  avatarRing: {
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.45)',
    borderRadius: 34,
    padding: 1,
  },
  heroName: { fontSize: 19, fontWeight: '900', color: '#ffffff' },
  heroEmail: { fontSize: 12.5, color: 'rgba(255,255,255,0.82)', marginTop: 2 },
  heroChip: {
    backgroundColor: 'rgba(255,255,255,0.22)',
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  heroChipText: { color: '#ffffff', fontSize: 11, fontWeight: '700' },
  heroChipMuted: {
    backgroundColor: 'rgba(255,255,255,0.13)',
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3,
    maxWidth: 160,
  },
  heroChipMutedText: { color: 'rgba(255,255,255,0.9)', fontSize: 11, fontWeight: '600' },
  academicCard: { marginBottom: 12 },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 },
  cardGap: { marginBottom: 14 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  inlineErrBox: { borderRadius: 10, paddingHorizontal: 11, paddingVertical: 8, marginBottom: 10 },
  segmentTrack: { flexDirection: 'row', gap: 6, padding: 5, borderRadius: 13 },
  segmentPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  switchLeft: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  switchLabel: { fontSize: 13.5, fontWeight: '600' },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  menuIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuTitle: { fontSize: 14, fontWeight: '700' },
  menuSub: { fontSize: 11.5, marginTop: 1 },
  versionText: { textAlign: 'center', fontSize: 11, marginTop: 16 },
  backdrop: { flex: 1, backgroundColor: 'rgba(2,6,23,0.55)', justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 20, paddingTop: 10, maxHeight: '86%' },
  dragHandle: { width: 38, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 10 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  rowBetweenCompact: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  verifyRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: -8, marginBottom: 10 },
});
