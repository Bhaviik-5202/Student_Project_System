import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Eye, EyeOff, UserPlus } from 'lucide-react-native';
import { ScreenContainer } from '../../components/ScreenContainer';
import { AppHeader } from '../../components/AppHeader';
import { Button, Card, InputField, SelectPickerField } from '../../components/UI';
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
        {errorMsg && (
          <View style={[styles.errorBanner, { backgroundColor: colors.errorSoft }]}>
            <Text style={[styles.errorText, { color: colors.error }]}>{errorMsg}</Text>
          </View>
        )}

        <Card>
          <InputField
            label="Full Name"
            required
            value={name}
            onChangeText={setName}
            placeholder="e.g. Aarav Patel"
          />

          <InputField
            label="Institutional Email"
            required
            value={email}
            onChangeText={setEmail}
            placeholder="aarav@university.edu"
            keyboardType="email-address"
            autoCapitalize="none"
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

          <InputField
            label="Password"
            required
            value={password}
            onChangeText={setPassword}
            placeholder="Minimum 6 characters"
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            rightElement={
              <TouchableOpacity onPress={() => setShowPassword((p) => !p)}>
                {showPassword ? (
                  <EyeOff size={18} color={colors.textMuted} />
                ) : (
                  <Eye size={18} color={colors.textMuted} />
                )}
              </TouchableOpacity>
            }
          />

          <InputField
            label="Confirm Password"
            required
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            placeholder="Re-enter password"
            secureTextEntry={!showPassword}
            autoCapitalize="none"
          />

          <Button
            title="Send Verification OTP"
            onPress={handleRegister}
            loading={loading}
            icon={<UserPlus size={16} color="#ffffff" />}
            style={{ marginTop: 6 }}
          />
        </Card>

        <View style={styles.footerRow}>
          <Text style={{ color: colors.textMuted, fontSize: 13 }}>
            Already registered?{' '}
          </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Login')}>
            <Text style={{ color: colors.primary, fontSize: 13, fontWeight: '700' }}>
              Sign In
            </Text>
          </TouchableOpacity>
        </View>
      </ScreenContainer>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  errorBanner: { padding: 12, borderRadius: 12, marginBottom: 14 },
  errorText: { fontSize: 13, fontWeight: '600', textAlign: 'center' },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 18,
  },
});
