import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Eye, EyeOff, Lock, Mail, User as UserIcon, UserPlus } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ScreenContainer } from '../../components/ScreenContainer';
import { AppHeader } from '../../components/AppHeader';
import { SelectPickerField } from '../../components/UI';
import {
  AnimatedButton,
  AnimatedInput,
  AnimatedLogo,
  AnimatedScreenTransition,
} from '../../components/animations';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { authService } from '../../services/authService';
import { AcademicOptions } from '../../types';
import { VALIDATION_REGEX } from '../../utils/formatters';

type Props = NativeStackScreenProps<any, 'Register'>;

const FALLBACK_OPTIONS: AcademicOptions = {
  departments: [
    'AI & Data Science',
    'Civil Engineering',
    'Computer Engineering',
    'Electrical Engineering',
    'Electronics & Communication',
    'Information Technology',
    'Mechanical Engineering',
  ],
  semesters: [
    'Semester 1',
    'Semester 2',
    'Semester 3',
    'Semester 4',
    'Semester 5',
    'Semester 6',
    'Semester 7',
    'Semester 8',
  ],
  academicYears: ['2024-25', '2025-26', '2026-27', '2027-28'],
};

/**
 * RegisterScreen
 * Distinct editorial onboarding layout with a brand gradient banner + 3D orbiting
 * logo, staggered animated form fields, and live backend academic options.
 */
export const RegisterScreen: React.FC<Props> = ({ navigation }) => {
  const { colors } = useTheme();
  const { register } = useAuth();

  const [options, setOptions] = useState<AcademicOptions>(FALLBACK_OPTIONS);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [department, setDepartment] = useState('');
  const [semester, setSemester] = useState('');
  const [academicYear, setAcademicYear] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    authService
      .getAcademicOptions()
      .then((res) => {
        if (res.success && res.data) {
          setOptions(res.data);
        }
      })
      .catch(() => {
        // Fallback options already populated
      });
  }, []);

  const handleRegister = async () => {
    setErrorMsg(null);
    if (!name.trim()) {
      setErrorMsg('Full name is required.');
      return;
    }
    if (!VALIDATION_REGEX.EMAIL.test(email.trim())) {
      setErrorMsg('Please provide a valid email address.');
      return;
    }
    if (!department || !semester || !academicYear) {
      setErrorMsg('Department, Semester, and Academic Year are required.');
      return;
    }
    if (password.length < VALIDATION_REGEX.PASSWORD_MIN_LENGTH) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setLoading(true);
    const res = await register({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
      role: 'student',
      department,
      semester,
      academicYear,
    });
    setLoading(false);

    if (res.success) {
      navigation.navigate('VerifyOTP', { email: email.trim().toLowerCase() });
    } else {
      setErrorMsg(res.message || 'Registration failed.');
    }
  };

  return (
    <ScreenContainer scroll={false}>
      <AppHeader
        title="Student Registration"
        subtitle="Create your academic profile"
        showBack
        showBell={false}
      />
      <ScreenContainer edges={['left', 'right', 'bottom']}>
        {/* Editorial Brand Banner with 3D Logo */}
        <AnimatedScreenTransition delay={40} offsetY={12}>
          <LinearGradient
            colors={['#2563eb', '#4f46e5', '#3730a3']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.banner}
          >
            <AnimatedLogo size="sm" variant="onDark" animateEntrance orbitDurationMs={3400} />
            <View style={{ flex: 1 }}>
              <Text style={styles.bannerEyebrow}>SPS ONBOARDING</Text>
              <Text style={styles.bannerTitle}>Start your academic journey</Text>
              <Text style={styles.bannerSub}>
                Verify your institutional email with a 6-digit OTP to activate your workspace.
              </Text>
            </View>
          </LinearGradient>
        </AnimatedScreenTransition>

        {errorMsg && (
          <AnimatedScreenTransition offsetY={6} duration={180}>
            <View style={[styles.errorBanner, { backgroundColor: colors.errorSoft }]}>
              <Text style={[styles.errorText, { color: colors.error }]}>{errorMsg}</Text>
            </View>
          </AnimatedScreenTransition>
        )}

        <AnimatedScreenTransition delay={120} offsetY={14}>
          <View
            style={[
              styles.card,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <AnimatedInput
              label="Full Name"
              required
              value={name}
              onChangeText={setName}
              placeholder="e.g. Aarav Patel"
              leftIcon={<UserIcon size={17} color={colors.textMuted} strokeWidth={1.75} />}
            />

            <AnimatedInput
              label="Institutional Email"
              required
              value={email}
              onChangeText={setEmail}
              placeholder="aarav@university.edu"
              keyboardType="email-address"
              autoCapitalize="none"
              leftIcon={<Mail size={17} color={colors.textMuted} strokeWidth={1.75} />}
            />

            <SelectPickerField
              label="Department"
              required
              placeholder="Select Department"
              value={department}
              onSelect={setDepartment}
              options={options.departments.map((d) => ({ label: d, value: d }))}
            />

            <SelectPickerField
              label="Semester"
              required
              placeholder="Select Semester"
              value={semester}
              onSelect={setSemester}
              options={options.semesters.map((s) => ({ label: s, value: s }))}
            />

            <SelectPickerField
              label="Academic Year"
              required
              placeholder="Select Academic Year"
              value={academicYear}
              onSelect={setAcademicYear}
              options={options.academicYears.map((y) => ({ label: y, value: y }))}
            />

            <AnimatedInput
              label="Password"
              required
              value={password}
              onChangeText={setPassword}
              placeholder="Minimum 6 characters"
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              leftIcon={<Lock size={17} color={colors.textMuted} strokeWidth={1.75} />}
              rightElement={
                <TouchableOpacity onPress={() => setShowPassword((p) => !p)}>
                  {showPassword ? (
                    <EyeOff size={18} color={colors.textMuted} strokeWidth={1.75} />
                  ) : (
                    <Eye size={18} color={colors.textMuted} strokeWidth={1.75} />
                  )}
                </TouchableOpacity>
              }
            />

            <AnimatedInput
              label="Confirm Password"
              required
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Re-enter password"
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              leftIcon={<Lock size={17} color={colors.textMuted} strokeWidth={1.75} />}
            />

            <AnimatedButton
              title="Send Verification OTP"
              onPress={handleRegister}
              loading={loading}
              icon={<UserPlus size={16} color="#ffffff" />}
              style={{ marginTop: 6 }}
            />
          </View>
        </AnimatedScreenTransition>

        <AnimatedScreenTransition delay={220} offsetY={8}>
          <View style={styles.footerRow}>
            <Text style={{ color: colors.textMuted, fontSize: 13 }}>
              Already registered?{' '}
            </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Login')}>
              <Text style={{ color: colors.indigo, fontSize: 13, fontWeight: '700' }}>
                Sign In
              </Text>
            </TouchableOpacity>
          </View>
        </AnimatedScreenTransition>
      </ScreenContainer>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  banner: {
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  bannerEyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    color: 'rgba(219,234,254,0.9)',
  },
  bannerTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#ffffff',
    marginTop: 3,
    letterSpacing: -0.2,
  },
  bannerSub: {
    fontSize: 11.5,
    lineHeight: 16,
    color: 'rgba(224,231,255,0.9)',
    marginTop: 3,
  },
  errorBanner: { padding: 12, borderRadius: 12, marginBottom: 14 },
  errorText: { fontSize: 13, fontWeight: '600', textAlign: 'center' },
  card: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 18,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 18,
    marginBottom: 10,
  },
});
