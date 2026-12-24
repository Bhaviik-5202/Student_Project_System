import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BackHandler,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  AlertCircle,
  Eye,
  EyeOff,
  Lock,
  Mail,
  User as UserIcon,
  UserPlus,
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSmartSafeInsets } from '../../components/ScreenContainer';
import { useAutoScrollToFocusedInput } from '../../hooks/useKeyboard';
import { SelectPickerField } from '../../components/UI';
import {
  AnimatedButton,
  AnimatedInput,
  AnimatedLogo,
  AnimatedScreenTransition,
} from '../../components/animations';
import type { AnimatedButtonHandle } from '../../components/animations/AnimatedButton';
import type { AnimatedInputRef } from '../../components/animations/AnimatedInput';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { authService } from '../../services/authService';
import { AcademicOptions } from '../../types';
import { VALIDATION_REGEX } from '../../utils/formatters';

type Props = NativeStackScreenProps<any, 'Register'>;

interface RegisterErrors {
  name?: string;
  email?: string;
  department?: string;
  semester?: string;
  academicYear?: string;
  password?: string;
  confirmPassword?: string;
  form?: string;
}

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
 * Matches the Login screen's gradient hero + overlapping rounded card style.
 * Validates all 7 required fields simultaneously and renders individual error
 * messages directly below each invalid input.
 */
export const RegisterScreen: React.FC<Props> = ({ navigation }) => {
  const { colors, isDark } = useTheme();
  const { register } = useAuth();
  const safe = useSmartSafeInsets();
  const { scrollViewRef, onScroll, keyboard } = useAutoScrollToFocusedInput();

  const [options, setOptions] = useState<AcademicOptions>(FALLBACK_OPTIONS);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [department, setDepartment] = useState('');
  const [semester, setSemester] = useState('');
  const [academicYear, setAcademicYear] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<RegisterErrors>({});
  const [submitBtnFocused, setSubmitBtnFocused] = useState(false);

  const emailInputRef = useRef<AnimatedInputRef>(null);
  const passwordInputRef = useRef<AnimatedInputRef>(null);
  const confirmPasswordInputRef = useRef<AnimatedInputRef>(null);
  const submitButtonRef = useRef<AnimatedButtonHandle>(null);

  const handleBackToLogin = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
    }
  }, [navigation]);

  // Android hardware back always returns cleanly to Login (never Welcome/Intro)
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'android') return undefined;

      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        handleBackToLogin();
        return true;
      });

      return () => subscription.remove();
    }, [handleBackToLogin])
  );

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

  const clearFieldError = (field: keyof RegisterErrors) => {
    setErrorMsg((prev) => {
      if (!prev[field] && !prev.form) return prev;
      const next: RegisterErrors = { ...prev };
      delete next[field];
      delete next.form;
      return next;
    });
  };

  const handleNameChange = (text: string) => {
    setName(text);
    if (text.trim().length > 0) {
      clearFieldError('name');
    } else if (errorMsg.form) {
      clearFieldError('form');
    }
  };

  const handleEmailChange = (text: string) => {
    setEmail(text);
    setErrorMsg((prev) => {
      if (!prev.email && !prev.form) return prev;
      const next: RegisterErrors = { ...prev };
      delete next.form;
      if (prev.email) {
        const trimmed = text.trim();
        if (prev.email === 'Email address is required.' && trimmed.length > 0) {
          delete next.email;
        } else if (trimmed.length > 0 && VALIDATION_REGEX.EMAIL.test(trimmed)) {
          delete next.email;
        }
      }
      return next;
    });
  };

  const handlePasswordChange = (text: string) => {
    setPassword(text);
    setErrorMsg((prev) => {
      if (!prev.password && !prev.confirmPassword && !prev.form) return prev;
      const next: RegisterErrors = { ...prev };
      delete next.form;

      if (prev.password) {
        if (prev.password === 'Password is required.' && text.length > 0) {
          delete next.password;
        } else if (text.length >= VALIDATION_REGEX.PASSWORD_MIN_LENGTH) {
          delete next.password;
        }
      }
      if (
        prev.confirmPassword === 'Passwords do not match.' &&
        confirmPassword.length > 0 &&
        confirmPassword === text
      ) {
        delete next.confirmPassword;
      }
      return next;
    });
  };

  const handleConfirmPasswordChange = (text: string) => {
    setConfirmPassword(text);
    setErrorMsg((prev) => {
      if (!prev.confirmPassword && !prev.form) return prev;
      const next: RegisterErrors = { ...prev };
      delete next.form;
      if (prev.confirmPassword) {
        if (prev.confirmPassword === 'Please confirm your password.' && text.length > 0) {
          delete next.confirmPassword;
        } else if (text.length > 0 && text === password) {
          delete next.confirmPassword;
        }
      }
      return next;
    });
  };

  const validateRegister = (): RegisterErrors => {
    const errors: RegisterErrors = {};
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      errors.name = 'Full name is required.';
    }

    if (!trimmedEmail) {
      errors.email = 'Email address is required.';
    } else if (!VALIDATION_REGEX.EMAIL.test(trimmedEmail)) {
      errors.email = 'Please enter a valid email address.';
    }

    if (!department) {
      errors.department = 'Please select your department.';
    }

    if (!semester) {
      errors.semester = 'Select semester.';
    }

    if (!academicYear) {
      errors.academicYear = 'Select academic year.';
    }

    if (!password) {
      errors.password = 'Password is required.';
    } else if (password.length < VALIDATION_REGEX.PASSWORD_MIN_LENGTH) {
      errors.password = `Password must be at least ${VALIDATION_REGEX.PASSWORD_MIN_LENGTH} characters.`;
    }

    if (!confirmPassword) {
      errors.confirmPassword = 'Please confirm your password.';
    } else if (password !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }

    return errors;
  };

  const handleRegister = async () => {
    setSubmitBtnFocused(false);
    const validationErrors = validateRegister();
    setErrorMsg(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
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
      setErrorMsg({ form: res.message || 'Registration failed.' });
    }
  };

  return (
    <View
      ref={keyboard.containerRef}
      onLayout={keyboard.onContainerLayout}
      collapsable={false}
      style={[styles.root, { backgroundColor: colors.background }]}
    >
      <ScrollView
        ref={scrollViewRef}
        style={[styles.flex, { backgroundColor: colors.background }]}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingBottom: keyboard.isKeyboardVisible
              ? keyboard.effectiveInset > 0
                ? keyboard.effectiveInset + 14
                : 12
              : Math.max(12, safe.bottom + 8),
          },
        ]}
        scrollEnabled={keyboard.isKeyboardVisible || Object.keys(errorMsg).length > 0}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'none'}
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        bounces={false}
        overScrollMode="never"
      >
        {/* Compact Gradient Header (no back arrow) */}
        <LinearGradient
          colors={
            isDark
              ? ['#0b132b', '#172554', '#1e1b4b']
              : ['#1d4ed8', '#2563eb', '#4338ca']
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.hero, { paddingTop: safe.top + 14 }]}
        >
          <View pointerEvents="none" style={styles.heroGlowTop} />
          <AnimatedScreenTransition delay={20} offsetY={6} style={styles.heroRow}>
            <AnimatedLogo
              size="md"
              variant="onDark"
              animateEntrance
              orbitDurationMs={3400}
            />
            <View style={styles.heroTextCol}>
              <Text style={styles.heroTitle}>Create Account</Text>
              <Text style={styles.heroSub}>Student registration via email OTP</Text>
            </View>
          </AnimatedScreenTransition>
        </LinearGradient>

        {/* Elevated Native Form Card */}
        <AnimatedScreenTransition delay={70} offsetY={10} style={styles.sheetWrap}>
          <View
            style={[
              styles.sheet,
              {
                backgroundColor: colors.card,
                borderColor: isDark ? 'rgba(148,163,184,0.18)' : 'rgba(226,232,240,0.95)',
              },
            ]}
          >
            {errorMsg.form ? (
              <View
                style={[
                  styles.errorBanner,
                  { backgroundColor: colors.errorSoft, borderColor: colors.error + '45' },
                ]}
              >
                <AlertCircle size={14} color={colors.error} strokeWidth={2.2} />
                <Text style={[styles.errorText, { color: colors.error }]}>
                  {errorMsg.form}
                </Text>
              </View>
            ) : null}

            <AnimatedInput
              label="Full Name"
              required
              compact
              value={name}
              onFocus={() => setSubmitBtnFocused(false)}
              onChangeText={handleNameChange}
              error={errorMsg.name}
              placeholder="e.g. Aarav Patel"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => emailInputRef.current?.focus()}
              leftIcon={<UserIcon size={16} color={colors.textMuted} strokeWidth={1.9} />}
            />

            <AnimatedInput
              ref={emailInputRef}
              label="Institutional Email"
              required
              compact
              value={email}
              onFocus={() => setSubmitBtnFocused(false)}
              onChangeText={handleEmailChange}
              error={errorMsg.email}
              placeholder="aarav@university.edu"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => passwordInputRef.current?.focus()}
              leftIcon={<Mail size={16} color={colors.textMuted} strokeWidth={1.9} />}
            />

            <SelectPickerField
              label="Department"
              required
              compact
              placeholder="Select Department"
              value={department}
              onSelect={(val) => {
                setDepartment(val);
                clearFieldError('department');
              }}
              error={errorMsg.department}
              options={options.departments.map((d) => ({ label: d, value: d }))}
            />

            <View style={styles.twoCol}>
              <SelectPickerField
                label="Semester"
                required
                compact
                style={styles.colItem}
                placeholder="Semester"
                value={semester}
                onSelect={(val) => {
                  setSemester(val);
                  clearFieldError('semester');
                }}
                error={errorMsg.semester}
                options={options.semesters.map((s) => ({ label: s, value: s }))}
              />
              <SelectPickerField
                label="Academic Year"
                required
                compact
                style={styles.colItem}
                placeholder="Year"
                value={academicYear}
                onSelect={(val) => {
                  setAcademicYear(val);
                  clearFieldError('academicYear');
                }}
                error={errorMsg.academicYear}
                options={options.academicYears.map((y) => ({ label: y, value: y }))}
              />
            </View>

            <View style={styles.twoCol}>
              <View style={styles.colItem}>
                <AnimatedInput
                  ref={passwordInputRef}
                  label="Password"
                  required
                  compact
                  value={password}
                  onFocus={() => setSubmitBtnFocused(false)}
                  onChangeText={handlePasswordChange}
                  error={errorMsg.password}
                  placeholder="Min 6 chars"
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  returnKeyType="next"
                  submitBehavior="submit"
                  onSubmitEditing={() => confirmPasswordInputRef.current?.focus()}
                  leftIcon={<Lock size={14} color={colors.textMuted} strokeWidth={1.9} />}
                  rightElement={
                    <TouchableOpacity
                      onPress={() => setShowPassword((p) => !p)}
                      hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                      accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? (
                        <EyeOff size={15} color={colors.textMuted} strokeWidth={1.9} />
                      ) : (
                        <Eye size={15} color={colors.textMuted} strokeWidth={1.9} />
                      )}
                    </TouchableOpacity>
                  }
                />
              </View>

              <View style={styles.colItem}>
                <AnimatedInput
                  ref={confirmPasswordInputRef}
                  label="Confirm"
                  required
                  compact
                  value={confirmPassword}
                  onFocus={() => setSubmitBtnFocused(false)}
                  onChangeText={handleConfirmPasswordChange}
                  error={errorMsg.confirmPassword}
                  placeholder="Re-enter"
                  secureTextEntry={!showConfirmPassword}
                  autoCapitalize="none"
                  returnKeyType="done"
                  submitBehavior="blurAndSubmit"
                  onSubmitEditing={() => {
                    setSubmitBtnFocused(true);
                    submitButtonRef.current?.focus();
                  }}
                  leftIcon={<Lock size={14} color={colors.textMuted} strokeWidth={1.9} />}
                  rightElement={
                    <TouchableOpacity
                      onPress={() => setShowConfirmPassword((p) => !p)}
                      hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                      accessibilityLabel={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                    >
                      {showConfirmPassword ? (
                        <EyeOff size={15} color={colors.textMuted} strokeWidth={1.9} />
                      ) : (
                        <Eye size={15} color={colors.textMuted} strokeWidth={1.9} />
                      )}
                    </TouchableOpacity>
                  }
                />
              </View>
            </View>

            <AnimatedButton
              ref={submitButtonRef}
              title="Create Account & Verify OTP"
              compact
              focused={submitBtnFocused}
              onPress={handleRegister}
              loading={loading}
              icon={<UserPlus size={16} color="#ffffff" />}
              style={{ marginTop: 2 }}
            />
          </View>

          <View style={styles.footerRow}>
            <Text style={{ color: colors.textMuted, fontSize: 12.5 }}>
              Already have an account?{' '}
            </Text>
            <TouchableOpacity
              onPress={handleBackToLogin}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <Text style={{ color: colors.primary, fontSize: 12.5, fontWeight: '800' }}>
                Sign In
              </Text>
            </TouchableOpacity>
          </View>
        </AnimatedScreenTransition>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  hero: {
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 28,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    overflow: 'hidden',
  },
  heroGlowTop: {
    position: 'absolute',
    top: -36,
    right: -30,
    width: 136,
    height: 136,
    borderRadius: 68,
    backgroundColor: 'rgba(147,197,253,0.18)',
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  heroTextCol: {
    flex: 1,
  },
  heroTitle: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.35,
  },
  heroSub: {
    color: 'rgba(238,242,255,0.92)',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 3,
  },
  sheetWrap: {
    paddingHorizontal: 16,
    marginTop: -18,
  },
  sheet: {
    borderWidth: 1,
    borderRadius: 24,
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 18,
    shadowColor: '#0f172a',
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 10,
    marginBottom: 8,
  },
  errorText: {
    fontSize: 11.5,
    fontWeight: '600',
    flexShrink: 1,
  },
  twoCol: {
    flexDirection: 'row',
    gap: 11,
  },
  colItem: {
    flex: 1,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 14,
    paddingVertical: 4,
  },
});