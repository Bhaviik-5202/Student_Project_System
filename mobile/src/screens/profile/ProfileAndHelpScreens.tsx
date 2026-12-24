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
  BadgeCheck,
  Bell,
  Briefcase,
  Building2,
  Calendar,
  CalendarClock,
  Check,
  ChevronRight,
  Compass,
  Eye,
  EyeOff,
  FileCheck,
  GraduationCap,
  Hash,
  HelpCircle,
  Info,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  MessageSquare,
  Monitor,
  Moon,
  Phone,
  RefreshCw,
  Server,
  Settings,
  Star,
  Sun,
  Trash2,
  User as UserIcon,
  X,
} from 'lucide-react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { ScreenContainer, useSmartSafeInsets } from '../../components/ScreenContainer';
import { KeyboardModalSheet } from '../../components/KeyboardModalBackdrop';
import { AppHeader } from '../../components/AppHeader';
import {
  Avatar,
  Badge,
  Button,
  Card,
  InputField,
  SectionHeader,
  SelectPickerField,
  StatusBadge,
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
import { formatDate, getAdminId } from '../../utils/formatters';

const SEMESTER_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({
  label: `Semester ${n}`,
  value: `Semester ${n}`,
}));

const ACADEMIC_YEAR_OPTIONS = ['2024-25', '2025-26', '2026-27', '2027-28'].map((y) => ({
  label: y,
  value: y,
}));

const DEPARTMENT_OPTIONS = [
  'Computer Engineering',
  'Computer Science & Engineering',
  'Information Technology',
  'Electronics & Communication',
  'Electrical Engineering',
  'Mechanical Engineering',
  'Civil Engineering',
  'Artificial Intelligence & Data Science',
].map((d) => ({ label: d, value: d }));

function normalizeSemester(raw?: string): string {
  if (!raw) return 'Semester 1';
  const match = raw.match(/(\d)/);
  if (match) return `Semester ${match[1]}`;
  return SEMESTER_OPTIONS.some((s) => s.value === raw) ? raw : 'Semester 1';
}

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
  const [designation, setDesignation] = useState(user?.designation || '');
  const [department, setDepartment] = useState(user?.department || '');
  const [semester, setSemester] = useState(normalizeSemester(user?.semester));
  const [academicYear, setAcademicYear] = useState(user?.academicYear || '2025-26');
  const [profileErr, setProfileErr] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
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
    setDesignation(user?.designation || '');
    setDepartment(user?.department || '');
    setSemester(normalizeSemester(user?.semester));
    setAcademicYear(user?.academicYear || '2025-26');
  }, [
    user?.name,
    user?.phone,
    user?.bio,
    user?.designation,
    user?.department,
    user?.semester,
    user?.academicYear,
  ]);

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

  const resetProfileForm = () => {
    setName(user?.name || '');
    setPhone(user?.phone || '');
    setBio(user?.bio || '');
    setDesignation(user?.designation || '');
    setDepartment(user?.department || '');
    setSemester(normalizeSemester(user?.semester));
    setAcademicYear(user?.academicYear || '2025-26');
    setProfileErr(null);
    setFieldErrors({});
  };

  const handleSaveProfile = async () => {
    setProfileErr(null);
    const errs: Record<string, string> = {};
    const cleanName = name.trim();
    if (!cleanName) errs.name = 'Full name is required.';
    else if (cleanName.length < 2) errs.name = 'Name must be at least 2 characters.';

    const cleanPhone = phone.trim();
    if (cleanPhone && !/^[+\d\s()-]{7,20}$/.test(cleanPhone)) {
      errs.phone = 'Enter a valid phone number.';
    }
    if (bio.trim().length > 300) {
      errs.bio = 'Bio cannot exceed 300 characters.';
    }
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const payload: Record<string, string> = {
      name: cleanName,
      phone: cleanPhone,
      bio: bio.trim(),
    };
    if (isAdmin) {
      if (designation.trim()) payload.designation = designation.trim();
    } else if (user?.role === 'faculty') {
      if (department) payload.department = department;
      if (designation.trim()) payload.designation = designation.trim();
    }

    setSaving(true);
    const res = await updateProfile(payload);
    setSaving(false);
    if (res.success) {
      setEditing(false);
      setFieldErrors({});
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
        showBell
        showProfile={false}
      />

      <ScreenContainer
        edges={['left', 'right', 'bottom']}
        refreshing={refreshing}
        onRefresh={handleRefresh}
        contentStyle={{ paddingBottom: Math.max(28, safe.bottom + 18) }}
      >
        {/* Clean Native Profile Header Card */}
        <View
          style={[
            styles.profileHeaderCard,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
            },
          ]}
        >
          <View
            style={[
              styles.profileAvatarRing,
              {
                borderColor: isDark ? 'rgba(96,165,250,0.35)' : colors.primarySoft,
                backgroundColor: colors.card,
              },
            ]}
          >
            <Avatar name={user?.name} uri={user?.avatar} role={user?.role} size={80} />
          </View>

          <Text style={[styles.profileName, { color: colors.text }]}>
            {user?.name || 'User'}
          </Text>
          <Text style={[styles.profileEmail, { color: colors.textMuted }]}>
            {user?.email || ''}
          </Text>

          <View style={styles.profileChipRow}>
            <Badge label={user ? ROLE_LABELS[user.role] : 'Member'} tone="primary" />
            {user?.status ? <StatusBadge status={user.status} /> : null}
          </View>

          <View style={[styles.profileMetaWrap, { borderTopColor: colors.divider, backgroundColor: colors.surface }]}>
            {isAdmin ? (
              <View style={styles.profileMetaStrip}>
                <View style={styles.profileMetaCell}>
                  <Text style={[styles.profileMetaLabel, { color: colors.textMuted }]}>Admin ID</Text>
                  <Text style={[styles.profileMetaVal, { color: colors.text }]}>
                    {getAdminId(user)}
                  </Text>
                </View>
                <View style={[styles.profileMetaDivider, { backgroundColor: colors.divider }]} />
                <View style={styles.profileMetaCell}>
                  <Text style={[styles.profileMetaLabel, { color: colors.textMuted }]}>Access</Text>
                  <Text style={[styles.profileMetaVal, { color: colors.text }]}>
                    Full Control
                  </Text>
                </View>
                <View style={[styles.profileMetaDivider, { backgroundColor: colors.divider }]} />
                <View style={styles.profileMetaCell}>
                  <Text style={[styles.profileMetaLabel, { color: colors.textMuted }]}>Joined</Text>
                  <Text style={[styles.profileMetaVal, { color: colors.text }]}>
                    {formatDate(user?.joiningDate || user?.createdAt)}
                  </Text>
                </View>
              </View>
            ) : user?.role === 'faculty' ? (
              <View style={styles.profileMetaStacked}>
                <View style={styles.profileMetaStrip}>
                  <View style={styles.profileMetaCell}>
                    <Text style={[styles.profileMetaLabel, { color: colors.textMuted }]}>Faculty ID</Text>
                    <Text style={[styles.profileMetaVal, { color: colors.text }]}>
                      {user?.facultyId || 'N/A'}
                    </Text>
                  </View>
                  <View style={[styles.profileMetaDivider, { backgroundColor: colors.divider }]} />
                  <View style={styles.profileMetaCell}>
                    <Text style={[styles.profileMetaLabel, { color: colors.textMuted }]}>Joined</Text>
                    <Text style={[styles.profileMetaVal, { color: colors.text }]}>
                      {formatDate(user?.joiningDate || user?.createdAt)}
                    </Text>
                  </View>
                </View>
                <View style={[styles.profileMetaWideRow, { borderTopColor: colors.divider }]}>
                  <Text style={[styles.profileMetaLabel, { color: colors.textMuted }]}>Department</Text>
                  <Text style={[styles.profileMetaWideVal, { color: colors.text }]}>
                    {user?.department || 'Not assigned'}
                  </Text>
                </View>
                <View style={[styles.profileMetaWideRow, { borderTopColor: colors.divider }]}>
                  <Text style={[styles.profileMetaLabel, { color: colors.textMuted }]}>Role / Designation</Text>
                  <Text style={[styles.profileMetaWideVal, { color: colors.text }]}>
                    {user?.designation || 'Faculty Member'}
                  </Text>
                </View>
              </View>
            ) : (
              <View style={styles.profileMetaStacked}>
                <View style={styles.profileMetaStrip}>
                  <View style={styles.profileMetaCell}>
                    <Text style={[styles.profileMetaLabel, { color: colors.textMuted }]}>Enrollment</Text>
                    <Text style={[styles.profileMetaVal, { color: colors.text }]}>
                      {user?.enrollmentNumber || 'Pending'}
                    </Text>
                  </View>
                  <View style={[styles.profileMetaDivider, { backgroundColor: colors.divider }]} />
                  <View style={styles.profileMetaCell}>
                    <Text style={[styles.profileMetaLabel, { color: colors.textMuted }]}>Semester</Text>
                    <Text style={[styles.profileMetaVal, { color: colors.text }]}>
                      {user?.semester || 'N/A'}
                    </Text>
                  </View>
                  <View style={[styles.profileMetaDivider, { backgroundColor: colors.divider }]} />
                  <View style={styles.profileMetaCell}>
                    <Text style={[styles.profileMetaLabel, { color: colors.textMuted }]}>Year</Text>
                    <Text style={[styles.profileMetaVal, { color: colors.text }]}>
                      {user?.academicYear || 'N/A'}
                    </Text>
                  </View>
                </View>
                {user?.department ? (
                  <View style={[styles.profileMetaWideRow, { borderTopColor: colors.divider }]}>
                    <Text style={[styles.profileMetaLabel, { color: colors.textMuted }]}>Department</Text>
                    <Text style={[styles.profileMetaWideVal, { color: colors.text }]}>
                      {user.department}
                    </Text>
                  </View>
                ) : null}
              </View>
            )}
          </View>
        </View>

        {/* Personal Details */}
        <SectionHeader
          title="Personal Details"
          actionText={editing ? 'Cancel' : 'Edit'}
          onAction={() => {
            if (editing) resetProfileForm();
            else {
              setProfileErr(null);
              setFieldErrors({});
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
                  setFieldErrors((p) => { const n = { ...p }; delete n.name; return n; });
                }}
                error={fieldErrors.name}
                placeholder="Enter full name"
              />
              <InputField
                label="Email Address (Read-only)"
                value={user?.email || ''}
                editable={false}
                style={{ opacity: 0.65 }}
              />
              <InputField
                label="Phone Number"
                value={phone}
                onChangeText={(v) => {
                  setPhone(v);
                  setFieldErrors((p) => { const n = { ...p }; delete n.phone; return n; });
                }}
                error={fieldErrors.phone}
                keyboardType="phone-pad"
                placeholder="e.g. +91 98765 43210"
              />
              {(isAdmin || user?.role === 'faculty') && (
                <InputField
                  label="Designation"
                  value={designation}
                  onChangeText={setDesignation}
                  placeholder={isAdmin ? 'e.g. System Administrator' : 'e.g. Assistant Professor'}
                />
              )}
              {user?.role === 'faculty' && (
                <SelectPickerField
                  label="Department"
                  value={department}
                  onSelect={setDepartment}
                  options={DEPARTMENT_OPTIONS}
                />
              )}
              {user?.role === 'student' && (
                <View style={styles.twoColFields}>
                  <View style={{ flex: 1 }}>
                    <InputField
                      label="Semester (Read-only)"
                      value={user?.semester || semester}
                      editable={false}
                      style={{ opacity: 0.65 }}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <InputField
                      label="Academic Year (Read-only)"
                      value={user?.academicYear || academicYear}
                      editable={false}
                      style={{ opacity: 0.65 }}
                    />
                  </View>
                </View>
              )}
              <InputField
                label={`Bio (${bio.trim().length}/300)`}
                value={bio}
                onChangeText={(v) => {
                  setBio(v);
                  setFieldErrors((p) => { const n = { ...p }; delete n.bio; return n; });
                }}
                error={fieldErrors.bio}
                maxLength={300}
                placeholder="Short bio about your academic focus"
                multiline
                style={{ minHeight: 74, textAlignVertical: 'top' }}
              />
              <Button title="Save Profile" onPress={handleSaveProfile} loading={saving} />
            </>
          ) : (
            <View>
              {([
                {
                  key: 'name',
                  label: 'Full Name',
                  value: user?.name || 'Not set',
                  Icon: UserIcon,
                },
                {
                  key: 'email',
                  label: 'Email Address',
                  value: user?.email || 'Not set',
                  Icon: Mail,
                },
                {
                  key: 'phone',
                  label: 'Phone Number',
                  value: user?.phone || 'Not added yet',
                  Icon: Phone,
                },
                ...(isAdmin
                  ? [
                    {
                      key: 'adminId',
                      label: 'Admin ID',
                      value: getAdminId(user),
                      Icon: BadgeCheck,
                    },
                    ...(user?.designation
                      ? [
                        {
                          key: 'designation',
                          label: 'Designation',
                          value: user.designation,
                          Icon: Briefcase,
                        },
                      ]
                      : []),
                  ]
                  : user?.role === 'faculty'
                    ? [
                      {
                        key: 'facultyId',
                        label: 'Faculty ID',
                        value: user?.facultyId || 'Pending Assignment',
                        Icon: Hash,
                      },
                      {
                        key: 'department',
                        label: 'Department',
                        value: user?.department || 'Not assigned',
                        Icon: Building2,
                      },
                      {
                        key: 'designation',
                        label: 'Designation',
                        value: user?.designation || 'Faculty',
                        Icon: Briefcase,
                      },
                    ]
                    : [
                      {
                        key: 'enrollment',
                        label: 'Enrollment Number',
                        value: user?.enrollmentNumber || 'Pending Assignment',
                        Icon: Hash,
                      },
                      {
                        key: 'department',
                        label: 'Department',
                        value: user?.department || 'Not assigned',
                        Icon: Building2,
                      },
                      {
                        key: 'semester',
                        label: 'Semester & Year',
                        value: [user?.semester, user?.academicYear].filter(Boolean).join(' • ') || 'Not set',
                        Icon: GraduationCap,
                      },
                    ]),
                {
                  key: 'joined',
                  label: 'Member Since',
                  value: formatDate(user?.joiningDate || user?.createdAt),
                  Icon: Calendar,
                },
              ]).map((row, idx, arr) => {
                const RowIcon = row.Icon;
                return (
                  <View
                    key={row.key}
                    style={[
                      styles.detailRow,
                      idx < arr.length && {
                        borderBottomWidth: StyleSheet.hairlineWidth,
                        borderBottomColor: colors.divider,
                      },
                    ]}
                  >
                    <View style={[styles.detailIconBox, { backgroundColor: colors.surface }]}>
                      <RowIcon size={15} color={colors.primary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.detailLabel, { color: colors.textMuted }]}>
                        {row.label}
                      </Text>
                      <Text style={[styles.detailValue, { color: colors.text }]} numberOfLines={2}>
                        {row.value}
                      </Text>
                    </View>
                    {row.key === 'name' && user?.status ? (
                      <StatusBadge status={user.status} />
                    ) : null}
                  </View>
                );
              })}

              <View style={styles.bioBlock}>
                <Text style={[styles.detailLabel, { color: colors.textMuted }]}>Bio / About</Text>
                <Text style={{ color: colors.textSecondary, fontSize: 13.5, lineHeight: 19, marginTop: 3 }}>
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
        <KeyboardModalSheet onClose={closePasswordModal}>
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
        </KeyboardModalSheet>
      </Modal>

      {/* Delete Account Modal (non-admin only) */}
      <Modal
        visible={deleteModal}
        transparent
        animationType="slide"
        onRequestClose={closeDeleteModal}
      >
        <KeyboardModalSheet onClose={closeDeleteModal}>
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
        </KeyboardModalSheet>
      </Modal>
    </ScreenContainer>
  );
};

/* ─── Help, FAQs, Guide, Feedback, Status, Contact, About & Legal ─ */
type HelpSectionKey =
  | 'help'
  | 'faqs'
  | 'guide'
  | 'feedback'
  | 'status'
  | 'contact'
  | 'about'
  | 'privacy'
  | 'terms';

const HELP_SECTIONS: Array<{
  key: HelpSectionKey;
  label: string;
  Icon: React.ComponentType<{ size?: number; color?: string }>;
}> = [
  { key: 'help', label: 'Help', Icon: HelpCircle },
  { key: 'faqs', label: 'FAQs', Icon: HelpCircle },
  { key: 'guide', label: 'Guide', Icon: Compass },
  { key: 'feedback', label: 'Feedback', Icon: MessageSquare },
  { key: 'status', label: 'Status', Icon: Server },
  { key: 'contact', label: 'Contact', Icon: Mail },
  { key: 'about', label: 'About', Icon: Info },
  { key: 'privacy', label: 'Privacy', Icon: Lock },
  { key: 'terms', label: 'Terms', Icon: FileCheck },
];

const HELP_TITLES: Record<HelpSectionKey, string> = {
  help: 'Help Center',
  faqs: 'FAQs',
  guide: 'User Guide',
  feedback: 'Send Feedback',
  status: 'System Status',
  contact: 'Contact Us',
  about: 'About Us',
  privacy: 'Privacy Policy',
  terms: 'Terms & Conditions',
};

const FEEDBACK_CATEGORIES = [
  { label: 'General Experience', value: 'General' },
  { label: 'Feature Suggestion', value: 'Feature Request' },
  { label: 'Bug Report', value: 'Bug Report' },
  { label: 'UI / Usability', value: 'Usability' },
];

export const HelpAndLegalScreen: React.FC = () => {
  const { user } = useAuth();
  const { colors } = useTheme();
  const safe = useSmartSafeInsets();
  const route = useRoute<any>();
  const initialSection: HelpSectionKey =
    (route.params?.section as HelpSectionKey) || 'help';

  const [section, setSection] = useState<HelpSectionKey>(initialSection);
  const [faqs, setFaqs] = useState<Array<{ question: string; answer: string; category?: string }>>([]);
  const [expandedFaq, setExpandedFaq] = useState<number | null>(0);
  const [guide, setGuide] = useState<
    Array<{ id: number; title: string; sections: Array<{ title: string; content: string }> }>
  >([]);
  const [supportContact, setSupportContact] = useState<{
    email?: string;
    phone?: string;
    hours?: string;
  }>({});
  const [health, setHealth] = useState<{ ok: boolean; latencyMs: number; message: string } | null>(null);
  const [checkingHealth, setCheckingHealth] = useState(false);

  // Contact form
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [sending, setSending] = useState(false);

  // Feedback form
  const [rating, setRating] = useState(5);
  const [fbCategory, setFbCategory] = useState('General');
  const [fbMessage, setFbMessage] = useState('');
  const [sendingFb, setSendingFb] = useState(false);

  useEffect(() => {
    if (route.params?.section && HELP_TITLES[route.params.section as HelpSectionKey]) {
      setSection(route.params.section as HelpSectionKey);
    }
  }, [route.params?.section]);

  const runHealthCheck = useCallback(async () => {
    setCheckingHealth(true);
    try {
      const res = await adminService.checkHealth();
      setHealth(res);
    } finally {
      setCheckingHealth(false);
    }
  }, []);

  useEffect(() => {
    adminService.getHelpFaqs().then((list) => {
      const isStudent = user?.role === 'student';
      const filtered = isStudent
        ? list.filter(
            (f) =>
              !/admin dashboard|audit|database|system config|permissions/i.test(
                `${f.question} ${f.category || ''}`
              )
          )
        : list;
      setFaqs(filtered);
    }).catch(() => {});
    adminService.getHelpOverview().then((ov) => {
      if (ov && typeof ov === 'object' && ov.supportContact) {
        setSupportContact(ov.supportContact as { email?: string; phone?: string; hours?: string });
      }
    }).catch(() => {});
    adminService.getHelpGuide().then((chapters) => {
      const isStudent = user?.role === 'student';
      const filtered = isStudent
        ? chapters.filter((c) => !/guide allocation|reports & export/i.test(c.title))
        : chapters;
      setGuide(filtered);
    }).catch(() => {});
  }, [user?.role]);

  useEffect(() => {
    if (section === 'status' && !health) {
      void runHealthCheck();
    }
  }, [section, health, runHealthCheck]);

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

  const handleFeedback = async () => {
    if (!name.trim() || !email.trim() || !fbMessage.trim()) {
      Alert.alert('Validation', 'Please provide your name, email, and feedback message.');
      return;
    }
    setSendingFb(true);
    try {
      await adminService.submitFeedback({
        name: name.trim(),
        email: email.trim(),
        rating,
        category: fbCategory,
        message: fbMessage.trim(),
      });
      setFbMessage('');
      setRating(5);
      Alert.alert('Thank You', 'Your feedback has been submitted.');
    } catch (err) {
      Alert.alert('Error', getErrorMessage(err));
    } finally {
      setSendingFb(false);
    }
  };

  return (
    <ScreenContainer scroll={false}>
      <AppHeader title={HELP_TITLES[section]} showBell={false} />
      <View
        style={{
          backgroundColor: colors.card,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: colors.border,
        }}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 14, paddingVertical: 10, gap: 8 }}
        >
          {HELP_SECTIONS.map(({ key, label, Icon }) => {
            const active = section === key;
            return (
              <TouchableOpacity
                key={key}
                onPress={() => setSection(key)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 5,
                  borderWidth: 1,
                  borderRadius: 999,
                  paddingHorizontal: 12,
                  paddingVertical: 7,
                  backgroundColor: active ? colors.primary : colors.surface,
                  borderColor: active ? colors.primary : colors.border,
                }}
              >
                <Icon size={13} color={active ? '#ffffff' : colors.textSecondary} />
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '700',
                    color: active ? '#ffffff' : colors.textSecondary,
                  }}
                >
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <ScreenContainer
        edges={['left', 'right', 'bottom']}
        contentStyle={{ paddingBottom: Math.max(28, safe.bottom + 16) }}
      >
        {section === 'help' && (
          <View style={{ gap: 12 }}>
            <Card style={{ gap: 8 }}>
              <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text }}>
                How can we help?
              </Text>
              <Text style={{ fontSize: 13, color: colors.textSecondary, lineHeight: 19 }}>
                {user?.role === 'admin'
                  ? 'Access governance guides, system health checks, user management tips, and support channels.'
                  : user?.role === 'faculty'
                    ? 'Guidance for mentoring projects, reviewing milestones, and scheduling review meetings.'
                    : 'Guides for tracking your assigned project, team collaboration, milestones, and resources.'}
              </Text>
            </Card>
            <Card style={{ padding: 0, overflow: 'hidden' }}>
              {([
                { target: 'faqs' as HelpSectionKey, title: 'Frequently Asked Questions', sub: `${faqs.length || 6}+ helpful answers` },
                { target: 'guide' as HelpSectionKey, title: 'User Guide', sub: 'Step-by-step system walkthrough' },
                { target: 'status' as HelpSectionKey, title: 'System Status', sub: 'Live API health & latency check' },
                { target: 'feedback' as HelpSectionKey, title: 'Submit Feedback', sub: 'Suggest improvements or report bugs' },
                { target: 'contact' as HelpSectionKey, title: 'Contact Support', sub: supportContact.email || 'Reach institutional support' },
              ]).map((row, idx, arr) => (
                <TouchableOpacity
                  key={row.target}
                  onPress={() => setSection(row.target)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingHorizontal: 14,
                    paddingVertical: 13,
                    borderBottomWidth: idx < arr.length - 1 ? StyleSheet.hairlineWidth : 0,
                    borderBottomColor: colors.divider,
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: colors.text }}>{row.title}</Text>
                    <Text style={{ fontSize: 12, color: colors.textMuted, marginTop: 1 }}>{row.sub}</Text>
                  </View>
                  <ChevronRight size={17} color={colors.textMuted} />
                </TouchableOpacity>
              ))}
            </Card>
          </View>
        )}

        {section === 'faqs' && (
          <View style={{ gap: 10 }}>
            <SectionHeader title={`Frequently Asked Questions (${faqs.length})`} />
            {faqs.length === 0 ? (
              <Card>
                <Text style={{ fontSize: 13, color: colors.textMuted }}>Loading FAQs...</Text>
              </Card>
            ) : (
              faqs.map((f, idx) => {
                const open = expandedFaq === idx;
                return (
                  <Card
                    key={idx}
                    style={{ gap: 6 }}
                    onPress={() => setExpandedFaq(open ? null : idx)}
                  >
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
                      <Text style={{ fontSize: 14, fontWeight: '800', color: colors.text, flex: 1 }}>
                        {f.question}
                      </Text>
                      <Badge label={open ? 'Hide' : 'View'} tone="primary" />
                    </View>
                    {f.category ? (
                      <Text style={{ fontSize: 11, fontWeight: '700', color: colors.primary }}>
                        {f.category}
                      </Text>
                    ) : null}
                    {open && (
                      <Text style={{ fontSize: 13, color: colors.textSecondary, lineHeight: 19, marginTop: 4 }}>
                        {f.answer}
                      </Text>
                    )}
                  </Card>
                );
              })
            )}
          </View>
        )}

        {section === 'guide' && (
          <View style={{ gap: 10 }}>
            <SectionHeader title="User Guide" />
            {guide.length === 0 ? (
              <Card>
                <Text style={{ fontSize: 13, color: colors.textMuted }}>Loading guide chapters...</Text>
              </Card>
            ) : (
              guide.map((ch) => (
                <Card key={ch.id} style={{ gap: 8 }}>
                  <Text style={{ fontSize: 15, fontWeight: '800', color: colors.text }}>
                    {ch.title}
                  </Text>
                  {ch.sections.map((s, sIdx) => (
                    <View key={sIdx} style={{ gap: 3 }}>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: colors.primary }}>
                        {s.title}
                      </Text>
                      <Text style={{ fontSize: 13, color: colors.textSecondary, lineHeight: 19 }}>
                        {s.content}
                      </Text>
                    </View>
                  ))}
                </Card>
              ))
            )}
          </View>
        )}

        {section === 'feedback' && (
          <Card>
            <Text style={{ fontSize: 15.5, fontWeight: '800', color: colors.text, marginBottom: 4 }}>
              Share Your Feedback
            </Text>
            <Text style={{ fontSize: 12.5, color: colors.textMuted, marginBottom: 12 }}>
              Rate your experience and help us improve SPS Academic.
            </Text>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
              {[1, 2, 3, 4, 5].map((n) => (
                <TouchableOpacity
                  key={n}
                  onPress={() => setRating(n)}
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 12,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: n <= rating ? colors.warningSoft : colors.surface,
                    borderWidth: 1,
                    borderColor: n <= rating ? colors.warning : colors.border,
                  }}
                >
                  <Star
                    size={18}
                    color={n <= rating ? colors.warning : colors.textMuted}
                    fill={n <= rating ? colors.warning : 'transparent'}
                  />
                </TouchableOpacity>
              ))}
            </View>
            <InputField label="Your Name" required value={name} onChangeText={setName} />
            <InputField label="Email" required value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
            <SelectPickerField
              label="Category"
              value={fbCategory}
              onSelect={setFbCategory}
              options={FEEDBACK_CATEGORIES}
            />
            <InputField
              label="Feedback Message"
              required
              value={fbMessage}
              onChangeText={setFbMessage}
              multiline
              placeholder="Tell us what works well or what could be better..."
              style={{ minHeight: 90, textAlignVertical: 'top' }}
            />
            <Button title="Submit Feedback" onPress={handleFeedback} loading={sendingFb} />
          </Card>
        )}

        {section === 'status' && (
          <View style={{ gap: 12 }}>
            <Card
              style={{
                gap: 10,
                borderColor: health ? (health.ok ? colors.success : colors.error) : colors.border,
                backgroundColor: health
                  ? health.ok
                    ? colors.successSoft
                    : colors.errorSoft
                  : colors.card,
              }}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text }}>
                  {checkingHealth
                    ? 'Checking Services...'
                    : health?.ok
                      ? 'Core API Operational'
                      : 'Connectivity Issue'}
                </Text>
                <Badge
                  label={health ? (health.ok ? (health.latencyMs > 800 ? 'Slow' : 'Healthy') : 'Down') : 'Idle'}
                  tone={health ? (health.ok ? (health.latencyMs > 800 ? 'warning' : 'success') : 'error') : 'neutral'}
                />
              </View>
              <Text style={{ fontSize: 13, color: colors.textSecondary }}>
                {health?.message || 'Tap refresh to run a live connectivity check.'}
              </Text>
              <Text style={{ fontSize: 12.5, fontWeight: '700', color: colors.text }}>
                Latency: {health ? `${health.latencyMs} ms` : '—'}
              </Text>
              <Button
                title="Refresh Health Check"
                variant="outline"
                loading={checkingHealth}
                onPress={runHealthCheck}
                icon={<RefreshCw size={15} color={colors.primary} />}
              />
            </Card>
            <Card style={{ gap: 8 }}>
              <Text style={{ fontSize: 14, fontWeight: '800', color: colors.text }}>
                Connection Details
              </Text>
              <Text style={{ fontSize: 12.5, color: colors.textSecondary }}>
                Transport: Encrypted HTTPS / TLS
              </Text>
              <Text style={{ fontSize: 12.5, color: colors.textSecondary }}>
                Token Storage: Android Keystore / SecureStore
              </Text>
              <Text style={{ fontSize: 12.5, color: colors.textSecondary }}>
                App Version: {APP_CONFIG.VERSION}
              </Text>
            </Card>
          </View>
        )}

        {section === 'contact' && (
          <View style={{ gap: 12 }}>
            <Card style={{ gap: 10 }}>
              <Text style={{ fontSize: 15, fontWeight: '800', color: colors.text }}>
                Support Desk
              </Text>
              <Text style={{ fontSize: 12.5, color: colors.textSecondary, lineHeight: 18 }}>
                Reach out for account access, enrollment numbers, or technical assistance.
              </Text>
              <TouchableOpacity
                onPress={() => Linking.openURL('mailto:er.bhavik5202@gmail.com')}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 9, paddingVertical: 6 }}
                accessibilityRole="link"
              >
                <Mail size={16} color={colors.primary} />
                <Text style={{ fontSize: 13.5, fontWeight: '700', color: colors.primary }}>
                  {supportContact.email || 'er.bhavik5202@gmail.com'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => Linking.openURL('tel:1234567890')}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 9, paddingVertical: 6 }}
                accessibilityRole="link"
              >
                <Phone size={16} color={colors.primary} />
                <Text style={{ fontSize: 13.5, fontWeight: '700', color: colors.primary }}>
                  {supportContact.phone || '1234567890'}
                </Text>
              </TouchableOpacity>
              <Text style={{ fontSize: 12, color: colors.textMuted }}>
                Hours: {supportContact.hours || 'Mon - Fri, 9:00 AM - 5:00 PM'}
              </Text>
            </Card>
            <Card>
              <InputField label="Your Name" required value={name} onChangeText={setName} />
              <InputField label="Email" required value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
              <InputField label="Subject" required value={subject} onChangeText={setSubject} />
              <InputField
                label="Message"
                required
                value={message}
                onChangeText={setMessage}
                multiline
                style={{ minHeight: 85, textAlignVertical: 'top' }}
              />
              <Button title="Submit Inquiry" onPress={handleInquiry} loading={sending} />
            </Card>
          </View>
        )}

        {section === 'about' && (
          <View style={{ gap: 12 }}>
            <Card style={{ gap: 10 }}>
              <Text style={{ fontSize: 17, fontWeight: '900', color: colors.text }}>
                {APP_CONFIG.NAME}
              </Text>
              <Badge label={`Version ${APP_CONFIG.VERSION}`} tone="primary" />
              <Text style={{ fontSize: 13.5, color: colors.textSecondary, lineHeight: 20 }}>
                The Student Project Management System (SPS) unifies Administrators, Faculty Guides, and Students in one structured academic workflow for project proposals, team formation, guide allocation, milestone tracking, meeting calendars, resource sharing, and authorized reporting.
              </Text>
            </Card>
            <Card style={{ gap: 8 }}>
              {[
                ['Project Management', 'Submit proposals, track codes, categories, teams, and statuses from planning through completion.'],
                ['Student–Faculty Collaboration', 'Assign faculty guides, exchange evaluation reviews, and coordinate team progress with role-based permissions.'],
                ['Tracking, Meetings & Resources', 'Follow timelines and milestones, browse Month/Week/Day calendars, record notes and outcomes, and share templates.'],
              ].map(([t, d]) => (
                <View key={t} style={{ gap: 2 }}>
                  <Text style={{ fontSize: 13.5, fontWeight: '800', color: colors.text }}>{t}</Text>
                  <Text style={{ fontSize: 12.5, color: colors.textSecondary, lineHeight: 18 }}>{d}</Text>
                </View>
              ))}
            </Card>
          </View>
        )}

        {section === 'privacy' && (
          <View style={{ gap: 12 }}>
            <Card style={{ gap: 10 }}>
              <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text }}>
                Privacy Policy
              </Text>
              {[
                ['Information Collected', 'Collects name, email, phone, department, semester, academic year, enrollment number (students), faculty ID/designation (faculty), admin identifiers, project records, meetings, and uploaded files.'],
                ['Account & Academic Data', 'Enrollment numbers and faculty IDs are generated securely on the backend; students cannot modify locked academic fields.'],
                ['Storage & Usage', 'Records are stored in MongoDB and configured server storage solely for academic project workflows, meetings, resources, notifications, and authorized reporting.'],
                ['Authentication & Security', 'Passwords use salted cryptographic hashes; sessions use signed JWT tokens stored in secure device storage, with RBAC enforced on backend APIs.'],
                ['Sharing & Access', 'Data is never sold. Access is scoped by role across Student, Faculty, and Admin views.'],
                ['Account Deletion', 'Students and Faculty can request permanent deletion from Profile → Delete Account or /delete-account. Pending requests can be cancelled and complete automatically after 7 days unless reviewed sooner. Collaborative records remain anonymized.'],
                ['Privacy Rights', 'Users can view profile records, update editable fields, change passwords, manage notification settings, and contact support for corrections.'],
              ].map(([t, d]) => (
                <View key={t} style={{ gap: 2 }}>
                  <Text style={{ fontSize: 13, fontWeight: '800', color: colors.text }}>{t}</Text>
                  <Text style={{ fontSize: 12.5, color: colors.textSecondary, lineHeight: 18 }}>{d}</Text>
                </View>
              ))}
              <Button
                title="Open Full Privacy Policy"
                variant="outline"
                onPress={() => Linking.openURL(APP_CONFIG.PRIVACY_POLICY_URL)}
              />
            </Card>
          </View>
        )}

        {section === 'terms' && (
          <View style={{ gap: 12 }}>
            <Card style={{ gap: 10 }}>
              <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text }}>
                Terms &amp; Conditions
              </Text>
              {[
                ['User Responsibilities', 'Provide accurate details and use only the features permitted for your assigned role.'],
                ['Account Security', 'Keep credentials and OTP codes confidential. Only Administrators may register Faculty accounts.'],
                ['Acceptable Usage', 'Do not bypass role permissions, probe restricted endpoints, upload prohibited files, or disrupt the system.'],
                ['Project Submissions', 'Submit authentic team work following configured file size and format rules.'],
                ['Faculty & Student Roles', 'Students track milestones, attend meetings, and review assigned projects; Faculty manage notes, outcomes, milestones, and evaluations.'],
                ['Intellectual Property', 'Students retain ownership of original work subject to institutional policies, with proper attribution for third-party content.'],
                ['Suspension & Termination', 'Admins may deactivate violating accounts. Non-admin users may request permanent self-deletion.'],
                ['Availability & Limitations', 'Provided on a best-effort basis; write actions may pause during scheduled maintenance windows. Keep personal copies of critical submissions.'],
              ].map(([t, d]) => (
                <View key={t} style={{ gap: 2 }}>
                  <Text style={{ fontSize: 13, fontWeight: '800', color: colors.text }}>{t}</Text>
                  <Text style={{ fontSize: 12.5, color: colors.textSecondary, lineHeight: 18 }}>{d}</Text>
                </View>
              ))}
              <Button
                title="Open Full Terms & Conditions"
                variant="outline"
                onPress={() => Linking.openURL(APP_CONFIG.TERMS_URL)}
              />
            </Card>
          </View>
        )}
      </ScreenContainer>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  profileHeaderCard: {
    alignItems: 'center',
    borderRadius: 20,
    borderWidth: 1,
    paddingTop: 22,
    marginBottom: 14,
    overflow: 'hidden',
  },
  profileAvatarRing: {
    padding: 4,
    borderRadius: 48,
    borderWidth: 3,
    marginBottom: 11,
  },
  profileName: {
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: -0.2,
    paddingHorizontal: 18,
  },
  profileEmail: {
    fontSize: 13,
    marginTop: 2,
    paddingHorizontal: 18,
  },
  profileChipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 10,
    marginBottom: 16,
  },
  profileMetaWrap: {
    width: '100%',
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  profileMetaStacked: {
    width: '100%',
  },
  profileMetaStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  profileMetaWideRow: {
    width: '100%',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingVertical: 10,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  profileMetaCell: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  profileMetaDivider: {
    width: StyleSheet.hairlineWidth,
    height: 28,
  },
  profileMetaLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.35,
  },
  profileMetaVal: {
    fontSize: 12.5,
    fontWeight: '800',
    marginTop: 2,
    textAlign: 'center',
  },
  profileMetaWideVal: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 3,
    textAlign: 'center',
    lineHeight: 18,
  },
  cardGap: { marginBottom: 14 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  twoColFields: { flexDirection: 'row', gap: 10 },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 10,
  },
  detailIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  detailValue: {
    fontSize: 13.5,
    fontWeight: '700',
    marginTop: 1,
  },
  bioBlock: {
    paddingTop: 11,
  },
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
