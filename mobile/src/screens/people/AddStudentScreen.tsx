import React, { useRef, useState } from 'react';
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
  Share2,
  UserPlus,
} from 'lucide-react-native';
import { ScreenContainer, useSmartSafeInsets } from '../../components/ScreenContainer';
import { AppHeader } from '../../components/AppHeader';
import {
  Button,
  Card,
  InputField,
  InputFieldRef,
  SelectPickerField,
} from '../../components/UI';
import { useTheme } from '../../context/ThemeContext';
import { peopleService } from '../../services/peopleService';
import { getErrorMessage } from '../../utils/errorHandler';
import { VALIDATION_REGEX } from '../../utils/formatters';

type Props = NativeStackScreenProps<any, 'AddStudent'>;

const DEPARTMENTS = [
  'Computer Engineering',
  'Computer Science & Engineering',
  'Information Technology',
  'Electronics & Communication',
  'Electrical Engineering',
  'Mechanical Engineering',
  'Civil Engineering',
  'Artificial Intelligence & Data Science',
].map((d) => ({ label: d, value: d }));

const ACADEMIC_YEARS = ['2024-25', '2025-26', '2026-27', '2027-28'].map((y) => ({
  label: y,
  value: y,
}));

const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({
  label: `Semester ${n}`,
  value: `Semester ${n}`,
}));

const PHONE_REGEX = /^[+\d\s()-]{7,20}$/;

export const AddStudentScreen: React.FC<Props> = ({ navigation }) => {
  const { colors } = useTheme();
  const safe = useSmartSafeInsets();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [department, setDepartment] = useState('Computer Engineering');
  const [academicYear, setAcademicYear] = useState('2025-26');
  const [semester, setSemester] = useState('Semester 1');
  const [status, setStatus] = useState<'Active' | 'Inactive'>('Active');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [createdCreds, setCreatedCreds] = useState<{
    name: string;
    email: string;
    enrollmentNumber: string;
    password: string;
  } | null>(null);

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
    if (!phone.trim()) {
      next.phone = 'Mobile number is required.';
    } else if (!PHONE_REGEX.test(phone.trim())) {
      next.phone = 'Enter a valid mobile number (7–20 digits).';
    }
    if (!department) next.department = 'Please select a department.';
    if (!academicYear) next.academicYear = 'Please select an admission year.';
    if (!semester) next.semester = 'Please select a semester.';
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
      setBannerError(getErrorMessage(err, 'Could not register student.'));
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
        <AppHeader title="Student Registered" showBack showBell={false} />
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
        title="Add Student"
        subtitle="Auto-generates Enrollment No. (YY+DEPT+SEQ)"
        showBack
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
            onSubmitEditing={() => emailRef.current?.focus()}
          />
          <InputField
            label="Enrollment Number (Auto-generated)"
            value="Generated securely: YY + DEPT + SEQ"
            editable={false}
            style={{ opacity: 0.65 }}
          />
          <InputField
            ref={emailRef}
            label="Email Address"
            required
            value={email}
            onChangeText={(v) => { setEmail(v); clearErr('email'); }}
            error={errors.email}
            placeholder="e.g. student@university.edu"
            keyboardType="email-address"
            autoCapitalize="none"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => phoneRef.current?.focus()}
          />
          <InputField
            ref={phoneRef}
            label="Mobile Number"
            required
            value={phone}
            onChangeText={(v) => { setPhone(v); clearErr('phone'); }}
            error={errors.phone}
            placeholder="e.g. +91 98765 43210"
            keyboardType="phone-pad"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => passwordRef.current?.focus()}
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
            options={DEPARTMENTS}
          />
          <SelectPickerField
            label="Admission / Academic Year"
            required
            value={academicYear}
            onSelect={(v) => { setAcademicYear(v); clearErr('academicYear'); }}
            error={errors.academicYear}
            options={ACADEMIC_YEARS}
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
            style={{ opacity: 0.65 }}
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

          <View style={styles.actions}>
            <Button
              title="Cancel"
              variant="outline"
              onPress={() => navigation.goBack()}
              disabled={submitting}
              style={{ flex: 1 }}
            />
            <Button
              title="Register Student"
              onPress={handleSubmit}
              loading={submitting}
              icon={<UserPlus size={16} color="#ffffff" />}
              style={{ flex: 1.5 }}
            />
          </View>
        </Card>
      </ScreenContainer>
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
