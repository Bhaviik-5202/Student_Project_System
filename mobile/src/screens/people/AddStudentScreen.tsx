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
import {
  Button,
  Card,
  InputField,
  InputFieldRef,
  SelectPickerField,
} from '../../components/UI';
import { useTheme } from '../../context/ThemeContext';
import { peopleService } from '../../services/peopleService';
import { StudentRecord } from '../../types';
import { getErrorMessage } from '../../utils/errorHandler';
import { VALIDATION_REGEX } from '../../utils/formatters';

type Props = NativeStackScreenProps<any, 'AddStudent'>;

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

const BASE_ACADEMIC_YEARS = ['2024-25', '2025-26', '2026-27', '2027-28'];

const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({
  label: `Semester ${n}`,
  value: `Semester ${n}`,
}));

const PHONE_REGEX = /^[+\d\s()-]{7,20}$/;

function normalizeSemester(raw?: string): string {
  if (!raw) return 'Semester 1';
  const m = String(raw).match(/(\d)/);
  return m ? `Semester ${m[1]}` : 'Semester 1';
}

function normalizeStatus(raw?: string): 'Active' | 'Inactive' {
  return String(raw || 'active').toLowerCase() === 'inactive' ? 'Inactive' : 'Active';
}

export const AddStudentScreen: React.FC<Props> = ({ navigation, route }) => {
  const { colors } = useTheme();
  const safe = useSmartSafeInsets();
  const existing = route.params?.student as StudentRecord | undefined;
  const studentId = existing ? String(existing._id || existing.id || '') : '';
  const isEditMode = Boolean(existing && studentId);

  const [name, setName] = useState(existing?.name || '');
  const [email, setEmail] = useState(existing?.email || '');
  const [phone, setPhone] = useState(existing?.phone || '');
  const [department, setDepartment] = useState(existing?.department || 'Computer Engineering');
  const [academicYear, setAcademicYear] = useState(existing?.academicYear || '2025-26');
  const [semester, setSemester] = useState(normalizeSemester(existing?.semester));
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
    enrollmentNumber: string;
    password: string;
  } | null>(null);

  const departmentOptions = useMemo(() => {
    const list = existing?.department && !BASE_DEPARTMENTS.includes(existing.department)
      ? [existing.department, ...BASE_DEPARTMENTS]
      : BASE_DEPARTMENTS;
    return list.map((d) => ({ label: d, value: d }));
  }, [existing?.department]);

  const academicYearOptions = useMemo(() => {
    const list = existing?.academicYear && !BASE_ACADEMIC_YEARS.includes(existing.academicYear)
      ? [existing.academicYear, ...BASE_ACADEMIC_YEARS]
      : BASE_ACADEMIC_YEARS;
    return list.map((y) => ({ label: y, value: y }));
  }, [existing?.academicYear]);

  const emailRef = useRef<InputFieldRef>(null);
  const phoneRef = useRef<InputFieldRef>(null);
  const passwordRef = useRef<InputFieldRef>(null);
  const confirmRef = useRef<InputFieldRef>(null);

  const semMatch = semester.match(/(\d)/);
  const derivedYear = semMatch ? Math.ceil(Number(semMatch[1]) / 2) : 1;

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
    if (!academicYear) next.academicYear = 'Please select an admission year.';
    if (!semester) next.semester = 'Please select a semester.';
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
        const res = await peopleService.updateStudent(studentId, {
          name: name.trim(),
          phone: phone.trim(),
          department,
          academicYear,
          semester,
          year: derivedYear,
          status,
        });
        if (!res.success) {
          setBannerError(res.message || 'Could not update student profile.');
          return;
        }
        setSavedPopup(true);
        return;
      }

      const res = await peopleService.createStudent({
        name: name.trim(),
        email: cleanEmail,
        phone: phone.trim(),
        department,
        academicYear,
        semester,
        year: derivedYear,
        status,
        password,
      });
      if (!res.success) {
        setBannerError(res.message || 'Could not register student.');
        return;
      }
      setCreatedCreds({
        name: name.trim(),
        email: cleanEmail,
        enrollmentNumber: res.data?.enrollmentNumber || 'Assigned',
        password,
      });
    } catch (err) {
      setBannerError(
        getErrorMessage(err, isEditMode ? 'Could not update student.' : 'Could not register student.')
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
          'SPS Student Account Credentials',
          `Name: ${createdCreds.name}`,
          `Enrollment No.: ${createdCreds.enrollmentNumber}`,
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
        <AppHeader title="Student Registered" showBell={false} />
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
                <Text style={[styles.credLabel, { color: colors.textMuted }]}>Enrollment No.</Text>
                <Text style={[styles.credVal, { color: colors.primary }]}>
                  {createdCreds.enrollmentNumber}
                </Text>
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
              title="Done — Back to Students"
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
        title={isEditMode ? 'Edit Student Details' : 'Add Student'}
        subtitle={
          isEditMode
            ? `Full academic profile • ${existing?.enrollmentNumber || 'Student'}`
            : 'Auto-generates Enrollment No. (YY+DEPT+SEQ)'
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
          <Text style={[styles.sectionTag, { color: colors.primary }]}>STUDENT IDENTITY</Text>
          <InputField
            label="Full Name"
            required
            value={name}
            onChangeText={(v) => { setName(v); clearErr('name'); }}
            error={errors.name}
            placeholder="e.g. Aarav Patel"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => (isEditMode ? phoneRef.current?.focus() : emailRef.current?.focus())}
          />
          <InputField
            label={isEditMode ? 'Enrollment Number' : 'Enrollment Number (Auto-generated)'}
            value={
              isEditMode
                ? existing?.enrollmentNumber || 'Pending assignment'
                : 'Generated securely: YY + DEPT + SEQ'
            }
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
            placeholder="e.g. student@university.edu"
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
            returnKeyType={isEditMode ? 'done' : 'next'}
            submitBehavior={isEditMode ? 'blurAndSubmit' : 'submit'}
            onSubmitEditing={() => {
              if (!isEditMode) passwordRef.current?.focus();
            }}
          />

          <Text style={[styles.sectionTag, { color: colors.primary, marginTop: 8 }]}>
            ACADEMIC DETAILS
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
            label="Admission / Academic Year"
            required
            value={academicYear}
            onSelect={(v) => { setAcademicYear(v); clearErr('academicYear'); }}
            error={errors.academicYear}
            options={academicYearOptions}
          />
          <SelectPickerField
            label="Semester"
            required
            value={semester}
            onSelect={(v) => { setSemester(v); clearErr('semester'); }}
            error={errors.semester}
            options={SEMESTERS}
          />
          <InputField
            label="Study Year (Auto-calculated)"
            value={`Year ${derivedYear}`}
            editable={false}
            style={{ opacity: 0.7 }}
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
              title={isEditMode ? 'Save Changes' : 'Register Student'}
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
        title="Student Updated"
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
