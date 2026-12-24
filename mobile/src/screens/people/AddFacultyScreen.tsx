import React, { useMemo, useRef, useState } from 'react';
import {
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Save,
  Share2,
  UserPlus,
} from 'lucide-react-native';
import { ScreenContainer, useSmartSafeInsets } from '../../components/ScreenContainer';
import { AppHeader } from '../../components/AppHeader';
import { StatusPopup } from '../../components/StatusPopup';
import { DatePickerField, toISODate } from '../../components/DatePickerField';
import {
  Button,
  Card,
  InputField,
  InputFieldRef,
  SelectPickerField,
} from '../../components/UI';
import { useTheme } from '../../context/ThemeContext';
import { peopleService } from '../../services/peopleService';
import { StaffRecord } from '../../types';
import { getErrorMessage } from '../../utils/errorHandler';
import { VALIDATION_REGEX } from '../../utils/formatters';

type Props = NativeStackScreenProps<any, 'AddFaculty'>;

const BASE_DEPARTMENTS = [
  'Computer Engineering',
  'Computer Science & Engineering',
  'Information Technology',
  'Electronics & Communication',
  'Electrical Engineering',
  'Mechanical Engineering',
  'Civil Engineering',
  'Artificial Intelligence & Data Science',
];

const BASE_DESIGNATIONS = [
  'Assistant Professor',
  'Associate Professor',
  'Professor',
  'Head of Department (HOD)',
  'Lecturer',
  'Lab Assistant',
  'Project Coordinator',
];

const BASE_QUALIFICATIONS = [
  'Ph.D.',
  'M.Tech / M.E.',
  'M.Sc.',
  'MCA',
  'B.Tech / B.E.',
  'Other',
];

const PHONE_REGEX = /^[+\d\s()-]{7,20}$/;

function normalizeStatus(raw?: string): 'Active' | 'Inactive' {
  return String(raw || 'active').toLowerCase() === 'inactive' ? 'Inactive' : 'Active';
}

function parseJoiningDate(raw?: string): string {
  if (!raw) return toISODate(new Date());
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? toISODate(new Date()) : toISODate(d);
}

export const AddFacultyScreen: React.FC<Props> = ({ navigation, route }) => {
  const { colors } = useTheme();
  const safe = useSmartSafeInsets();
  const existing = route.params?.faculty as StaffRecord | undefined;
  const facultyRecordId = existing ? String(existing._id || existing.id || '') : '';
  const isEditMode = Boolean(existing && facultyRecordId);

  const [name, setName] = useState(existing?.name || '');
  const [email, setEmail] = useState(existing?.email || '');
  const [phone, setPhone] = useState(existing?.phone || '');
  const [department, setDepartment] = useState(existing?.department || 'Computer Engineering');
  const [designation, setDesignation] = useState(existing?.designation || 'Assistant Professor');
  const [qualification, setQualification] = useState(existing?.qualification || 'M.Tech / M.E.');
  const [specialization, setSpecialization] = useState(existing?.specialization || '');
  const [joiningDate, setJoiningDate] = useState(() => parseJoiningDate(existing?.joiningDate));
  const [status, setStatus] = useState<'Active' | 'Inactive'>(normalizeStatus(existing?.status));
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [savedPopup, setSavedPopup] = useState(false);
  const [createdCreds, setCreatedCreds] = useState<{
    name: string;
    email: string;
    facultyId: string;
    password: string;
  } | null>(null);

  const departmentOptions = useMemo(() => {
    const list = existing?.department && !BASE_DEPARTMENTS.includes(existing.department)
      ? [existing.department, ...BASE_DEPARTMENTS]
      : BASE_DEPARTMENTS;
    return list.map((d) => ({ label: d, value: d }));
  }, [existing?.department]);

  const designationOptions = useMemo(() => {
    const list = existing?.designation && !BASE_DESIGNATIONS.includes(existing.designation)
      ? [existing.designation, ...BASE_DESIGNATIONS]
      : BASE_DESIGNATIONS;
    return list.map((d) => ({ label: d, value: d }));
  }, [existing?.designation]);

  const qualificationOptions = useMemo(() => {
    const list = existing?.qualification && !BASE_QUALIFICATIONS.includes(existing.qualification)
      ? [existing.qualification, ...BASE_QUALIFICATIONS]
      : BASE_QUALIFICATIONS;
    return list.map((q) => ({ label: q, value: q }));
  }, [existing?.qualification]);

  const emailRef = useRef<InputFieldRef>(null);
  const phoneRef = useRef<InputFieldRef>(null);
  const specRef = useRef<InputFieldRef>(null);
  const passwordRef = useRef<InputFieldRef>(null);
  const confirmRef = useRef<InputFieldRef>(null);

  const clearErr = (key: string) => {
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const validateAll = (): boolean => {
    const next: Record<string, string> = {};
    if (!name.trim() || name.trim().length < 2) {
      next.name = 'Full name is required (min 2 characters).';
    }
    if (!email.trim()) {
      next.email = 'Email address is required.';
    } else if (!VALIDATION_REGEX.EMAIL.test(email.trim())) {
      next.email = 'Enter a valid email address.';
    }
    if (!isEditMode || phone.trim()) {
      if (!phone.trim()) {
        next.phone = 'Mobile number is required.';
      } else if (!PHONE_REGEX.test(phone.trim())) {
        next.phone = 'Enter a valid mobile number (7–20 digits).';
      }
    }
    if (!department) next.department = 'Please select a department.';
    if (!designation) next.designation = 'Please select a designation.';
    if (!isEditMode) {
      if (!password) {
        next.password = 'Initial password is required.';
      } else if (password.length < 6) {
        next.password = 'Password must be at least 6 characters.';
      }
      if (!confirmPassword) {
        next.confirmPassword = 'Please confirm the password.';
      } else if (confirmPassword !== password) {
        next.confirmPassword = 'Passwords do not match.';
      }
    }

    setErrors(next);
    if (Object.keys(next).length > 0) {
      setBannerError('Please fix the highlighted fields below.');
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (submitting) return;
    setBannerError(null);
    if (!validateAll()) return;

    setSubmitting(true);
    try {
      const cleanEmail = email.trim().toLowerCase();
      if (isEditMode) {
        const res = await peopleService.updateStaff(facultyRecordId, {
          name: name.trim(),
          phone: phone.trim(),
          department,
          designation,
          qualification,
          specialization: specialization.trim(),
          joiningDate,
          status,
        });
        if (!res.success) {
          setBannerError(res.message || 'Could not update faculty profile.');
          return;
        }
        setSavedPopup(true);
        return;
      }

      const res = await peopleService.createStaff({
        name: name.trim(),
        email: cleanEmail,
        phone: phone.trim(),
        department,
        designation,
        qualification,
        specialization: specialization.trim(),
        joiningDate,
        status,
        password,
        role: 'faculty',
      });
      if (!res.success) {
        setBannerError(res.message || 'Could not register faculty member.');
        return;
      }
      setCreatedCreds({
        name: name.trim(),
        email: cleanEmail,
        facultyId: res.data?.facultyId || 'Assigned',
        password,
      });
    } catch (err) {
      setBannerError(
        getErrorMessage(err, isEditMode ? 'Could not update faculty member.' : 'Could not register faculty member.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleShare = async () => {
    if (!createdCreds) return;
    try {
      await Share.share({
        message: [
          'SPS Faculty Account Credentials',
          `Name: ${createdCreds.name}`,
          `Faculty ID: ${createdCreds.facultyId}`,
          `Email: ${createdCreds.email}`,
          `Initial Password: ${createdCreds.password}`,
        ].join('\n'),
      });
    } catch {
      // Cancelled by user
    }
  };

  if (createdCreds) {
    return (
      <ScreenContainer scroll={false}>
        <AppHeader title="Faculty Registered" showBell={false} />
        <ScreenContainer edges={['left', 'right', 'bottom']} contentStyle={{ paddingBottom: Math.max(28, safe.bottom + 18) }}>
          <Card style={{ gap: 14, borderColor: colors.success }}>
            <View style={styles.successHeader}>
              <View style={[styles.successIcon, { backgroundColor: colors.successSoft }]}>
                <CheckCircle2 size={28} color={colors.success} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 17, fontWeight: '900', color: colors.text }}>
                  Account Ready
                </Text>
                <Text style={{ fontSize: 12.5, color: colors.textSecondary, marginTop: 2 }}>
                  Share these credentials securely with {createdCreds.name}.
                </Text>
              </View>
            </View>

            <View style={[styles.credBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.credRow}>
                <Text style={[styles.credLabel, { color: colors.textMuted }]}>Faculty ID</Text>
                <Text style={[styles.credVal, { color: colors.primary }]}>{createdCreds.facultyId}</Text>
              </View>
              <View style={styles.credRow}>
                <Text style={[styles.credLabel, { color: colors.textMuted }]}>Email</Text>
                <Text style={[styles.credVal, { color: colors.text }]}>{createdCreds.email}</Text>
              </View>
              <View style={styles.credRow}>
                <Text style={[styles.credLabel, { color: colors.textMuted }]}>Initial Password</Text>
                <Text style={[styles.credVal, { color: colors.text }]}>{createdCreds.password}</Text>
              </View>
            </View>

            <Button
              title="Share Credentials"
              variant="outline"
              onPress={handleShare}
              icon={<Share2 size={16} color={colors.primary} />}
            />
            <Button
              title="Done — Back to Staff"
              onPress={() => navigation.goBack()}
            />
          </Card>
        </ScreenContainer>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer scroll={false}>
      <AppHeader
        title={isEditMode ? 'Edit Faculty Details' : 'Add Faculty Member'}
        subtitle={
          isEditMode
            ? `Full faculty profile • ${existing?.facultyId || 'Faculty'}`
            : 'Admin-only registration & Faculty ID generation'
        }
        showBell={false}
      />
      <ScreenContainer edges={['left', 'right', 'bottom']} contentStyle={{ paddingBottom: Math.max(30, safe.bottom + 18) }}>
        {bannerError ? (
          <View style={[styles.banner, { backgroundColor: colors.errorSoft }]}>
            <Text style={{ color: colors.error, fontSize: 13, fontWeight: '600' }}>
              {bannerError}
            </Text>
          </View>
        ) : null}

        <Card style={{ gap: 2 }}>
          <Text style={[styles.sectionTag, { color: colors.primary }]}>FACULTY IDENTITY</Text>
          <InputField
            label="Full Name"
            required
            value={name}
            onChangeText={(v) => { setName(v); clearErr('name'); }}
            error={errors.name}
            placeholder="e.g. Dr. Sarah Connor"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => (isEditMode ? phoneRef.current?.focus() : emailRef.current?.focus())}
          />
          <InputField
            label={isEditMode ? 'Faculty ID' : 'Faculty ID (Auto-generated)'}
            value={isEditMode ? existing?.facultyId || 'Assigned' : 'Generated securely by backend'}
            editable={false}
            style={{ opacity: 0.7 }}
          />
          <InputField
            ref={emailRef}
            label="Email Address"
            required
            value={email}
            onChangeText={(v) => { setEmail(v); clearErr('email'); }}
            error={errors.email}
            editable={!isEditMode}
            placeholder="e.g. faculty@university.edu"
            keyboardType="email-address"
            autoCapitalize="none"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => phoneRef.current?.focus()}
            style={isEditMode ? { opacity: 0.7 } : undefined}
          />
          <InputField
            ref={phoneRef}
            label="Mobile Number"
            required={!isEditMode}
            value={phone}
            onChangeText={(v) => { setPhone(v); clearErr('phone'); }}
            error={errors.phone}
            placeholder="e.g. +91 98765 43210"
            keyboardType="phone-pad"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => specRef.current?.focus()}
          />

          <Text style={[styles.sectionTag, { color: colors.primary, marginTop: 8 }]}>
            DEPARTMENT & PROFILE
          </Text>
          <SelectPickerField
            label="Department"
            required
            value={department}
            onSelect={(v) => { setDepartment(v); clearErr('department'); }}
            error={errors.department}
            options={departmentOptions}
          />
          <SelectPickerField
            label="Designation"
            required
            value={designation}
            onSelect={(v) => { setDesignation(v); clearErr('designation'); }}
            error={errors.designation}
            options={designationOptions}
          />
          <SelectPickerField
            label="Qualification"
            value={qualification}
            onSelect={setQualification}
            options={qualificationOptions}
          />
          <InputField
            ref={specRef}
            label="Specialization (Optional)"
            value={specialization}
            onChangeText={setSpecialization}
            placeholder="e.g. AI, Cloud Computing"
            returnKeyType={isEditMode ? 'done' : 'next'}
            submitBehavior={isEditMode ? 'blurAndSubmit' : 'submit'}
            onSubmitEditing={() => {
              if (!isEditMode) passwordRef.current?.focus();
            }}
          />
          <DatePickerField
            label="Joining Date"
            value={joiningDate}
            onChange={setJoiningDate}
            minDate={new Date(2000, 0, 1)}
            allowClear={false}
          />
          <SelectPickerField
            label="Account Status"
            value={status}
            onSelect={(v) => setStatus(v as 'Active' | 'Inactive')}
            options={[
              { label: 'Active', value: 'Active' },
              { label: 'Inactive', value: 'Inactive' },
            ]}
          />

          {!isEditMode && (
            <>
              <Text style={[styles.sectionTag, { color: colors.primary, marginTop: 8 }]}>
                INITIAL LOGIN CREDENTIALS
              </Text>
              <InputField
                ref={passwordRef}
                label="Initial Password"
                required
                value={password}
                onChangeText={(v) => { setPassword(v); clearErr('password'); }}
                error={errors.password}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                placeholder="Minimum 6 characters"
                returnKeyType="next"
                submitBehavior="submit"
                onSubmitEditing={() => confirmRef.current?.focus()}
                rightElement={
                  <TouchableOpacity onPress={() => setShowPassword((v) => !v)} hitSlop={8}>
                    {showPassword ? <EyeOff size={18} color={colors.textMuted} /> : <Eye size={18} color={colors.textMuted} />}
                  </TouchableOpacity>
                }
              />
              <InputField
                ref={confirmRef}
                label="Confirm Password"
                required
                value={confirmPassword}
                onChangeText={(v) => { setConfirmPassword(v); clearErr('confirmPassword'); }}
                error={errors.confirmPassword}
                secureTextEntry={!showConfirm}
                autoCapitalize="none"
                placeholder="Re-enter initial password"
                returnKeyType="done"
                submitBehavior="blurAndSubmit"
                onSubmitEditing={() => {
                  void handleSubmit();
                }}
                rightElement={
                  <TouchableOpacity onPress={() => setShowConfirm((v) => !v)} hitSlop={8}>
                    {showConfirm ? <EyeOff size={18} color={colors.textMuted} /> : <Eye size={18} color={colors.textMuted} />}
                  </TouchableOpacity>
                }
              />
            </>
          )}

          <View style={styles.actions}>
            <Button
              title="Cancel"
              variant="outline"
              onPress={() => navigation.goBack()}
              disabled={submitting}
              style={{ flex: 1 }}
            />
            <Button
              title={isEditMode ? 'Save Changes' : 'Register Faculty'}
              onPress={handleSubmit}
              loading={submitting}
              icon={isEditMode ? <Save size={16} color="#ffffff" /> : <UserPlus size={16} color="#ffffff" />}
              style={{ flex: 1.5 }}
            />
          </View>
        </Card>
      </ScreenContainer>

      <StatusPopup
        visible={savedPopup}
        type="success"
        title="Faculty Updated"
        message={`All details for ${name.trim()} have been saved.`}
        confirmLabel="Done"
        onConfirm={() => {
          setSavedPopup(false);
          navigation.goBack();
        }}
        onClose={() => {
          setSavedPopup(false);
          navigation.goBack();
        }}
      />
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  banner: { padding: 12, borderRadius: 12, marginBottom: 12 },
  sectionTag: { fontSize: 11, fontWeight: '800', letterSpacing: 0.7, marginBottom: 10 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 8 },
  successHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  successIcon: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  credBox: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 10 },
  credRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  credLabel: { fontSize: 12.5, fontWeight: '600' },
  credVal: { fontSize: 13.5, fontWeight: '800', flexShrink: 1, textAlign: 'right' },
});
