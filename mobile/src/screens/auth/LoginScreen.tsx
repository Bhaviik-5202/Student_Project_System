import React, { useCallback, useRef, useState } from 'react';
import {
  Alert,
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
import { LinearGradient } from 'expo-linear-gradient';
import {
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  UserPlus,
} from 'lucide-react-native';
import { useSmartSafeInsets } from '../../components/ScreenContainer';
import { useAutoScrollToFocusedInput } from '../../hooks/useKeyboard';
import {
  AnimatedButton,
  AnimatedInput,
  AnimatedLogo,
  AnimatedScreenTransition,
  ExitConfirmModal,
} from '../../components/animations';
import type { AnimatedButtonHandle } from '../../components/animations/AnimatedButton';
import type { AnimatedInputRef } from '../../components/animations/AnimatedInput';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { APP_CONFIG } from '../../config/env';
import { VALIDATION_REGEX } from '../../utils/formatters';

type Props = NativeStackScreenProps<any, 'Login'>;

interface LoginErrors {
  email?: string;
  password?: string;
  form?: string;
}

/**
 * LoginScreen
 * Compact, viewport-fitted native Android login screen with simultaneous
 * multi-field validation rendered directly under each invalid input.
 */
export const LoginScreen: React.FC<Props> = ({ navigation }) => {
  const { colors, isDark } = useTheme();
  const { login, sessionMessage, clearSessionMessage } = useAuth();
  const safe = useSmartSafeInsets();
  const { scrollViewRef, onScroll, keyboard } = useAutoScrollToFocusedInput();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<LoginErrors>({});
  const [loginBtnFocused, setLoginBtnFocused] = useState(false);
  const [exitModalVisible, setExitModalVisible] = useState(false);
  const exitDialogOpenRef = useRef(false);

  const passwordInputRef = useRef<AnimatedInputRef>(null);
  const loginButtonRef = useRef<AnimatedButtonHandle>(null);

  const handleCancelExit = useCallback(() => {
    exitDialogOpenRef.current = false;
    setExitModalVisible(false);
  }, []);

  const handleConfirmExit = useCallback(() => {
    exitDialogOpenRef.current = false;
    setExitModalVisible(false);
    BackHandler.exitApp();
  }, []);

  // Android hardware back on Login shows a single exit confirmation dialog
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'android') return undefined;

      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        if (exitDialogOpenRef.current) {
          return true;
        }
        exitDialogOpenRef.current = true;
        setExitModalVisible(true);
        return true;
      });

      return () => {
        subscription.remove();
        exitDialogOpenRef.current = false;
      };
    }, [])
  );

  const validateLogin = (rawEmail: string, rawPassword: string): LoginErrors => {
    const errors: LoginErrors = {};
    const trimmedEmail = rawEmail.trim();

    if (!trimmedEmail) {
      errors.email = 'Email address is required.';
    } else if (!VALIDATION_REGEX.EMAIL.test(trimmedEmail)) {
      errors.email = 'Please enter a valid email address.';
    }

    if (!rawPassword) {
      errors.password = 'Password is required.';
    }

    return errors;
  };

  const handleEmailChange = (text: string) => {
    setEmail(text);
    setErrorMsg((prev) => {
      if (!prev.email && !prev.form) return prev;
      const next: LoginErrors = { ...prev };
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
      if (!prev.password && !prev.form) return prev;
      const next: LoginErrors = { ...prev };
      delete next.form;
      if (prev.password && text.length > 0) {
        delete next.password;
      }
      return next;
    });
  };

  const handleLogin = async () => {
    setLoginBtnFocused(false);
    clearSessionMessage();
    const validationErrors = validateLogin(email, password);
    setErrorMsg(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setLoading(true);
    const res = await login(email.trim(), password);
    setLoading(false);

    if (!res.success) {
      if (res.isUnverified) {
        Alert.alert(
          'Email Verification Pending',
          'Your account requires OTP verification before signing in.',
          [
            {
              text: 'Verify Now',
              onPress: () => navigation.navigate('VerifyOTP', { email: email.trim() }),
            },
            { text: 'Cancel', style: 'cancel' },
          ]
        );
        return;
      }
      setErrorMsg({ form: res.message || 'Invalid email or password.' });
    }
  };

  const bannerMessage = errorMsg.form || sessionMessage;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView
        ref={scrollViewRef}
        style={[styles.flex, { backgroundColor: colors.background }]}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingBottom:
              Math.max(18, safe.bottom + 10) +
              (keyboard.isKeyboardVisible ? keyboard.effectiveInset + 28 : 0),
          },
        ]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'none'}
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        bounces={false}
        overScrollMode="never"
      >
          {/* Compact Top Brand Header (logo positioned higher) */}
          <LinearGradient
            colors={
              isDark
                ? ['#0f172a', '#172554', '#1e1b4b']
                : ['#1d4ed8', '#2563eb', '#4f46e5']
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.hero, { paddingTop: safe.top + 8 }]}
          >
            <AnimatedScreenTransition delay={20} offsetY={8} style={styles.heroInner}>
              <AnimatedLogo
                size="sm"
                variant="onDark"
                animateEntrance
                orbitDurationMs={3400}
              />
              <Text style={styles.appName}>{APP_CONFIG.NAME}</Text>
              <Text style={styles.tagline}>{APP_CONFIG.FULL_NAME}</Text>
            </AnimatedScreenTransition>
          </LinearGradient>

          {/* Elevated Native Form Card */}
          <AnimatedScreenTransition delay={90} offsetY={12} style={styles.sheetWrap}>
            <View
              style={[
                styles.sheet,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <View style={styles.headingWrap}>
                <Text style={[styles.heading, { color: colors.text }]}>
                  Welcome Back!
                </Text>
                <Text style={[styles.subheading, { color: colors.textMuted }]}>
                  Sign in with your email and password
                </Text>
              </View>

              {bannerMessage ? (
                <View
                  style={[
                    styles.alertBanner,
                    { backgroundColor: colors.errorSoft, borderColor: colors.error + '45' },
                  ]}
                >
                  <Text style={[styles.alertText, { color: colors.error }]}>
                    {bannerMessage}
                  </Text>
                </View>
              ) : null}

              <AnimatedInput
                label="Email Address"
                required
                compact
                value={email}
                onFocus={() => setLoginBtnFocused(false)}
                onChangeText={handleEmailChange}
                error={errorMsg.email}
                placeholder="student@university.edu"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="next"
                submitBehavior="submit"
                onSubmitEditing={() => passwordInputRef.current?.focus()}
                leftIcon={<Mail size={16} color={colors.textMuted} strokeWidth={1.9} />}
              />

              <AnimatedInput
                ref={passwordInputRef}
                label="Password"
                required
                compact
                value={password}
                onFocus={() => setLoginBtnFocused(false)}
                onChangeText={handlePasswordChange}
                error={errorMsg.password}
                placeholder="Enter your password"
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                returnKeyType="done"
                submitBehavior="blurAndSubmit"
                onSubmitEditing={() => {
                  setLoginBtnFocused(true);
                  loginButtonRef.current?.focus();
                }}
                leftIcon={<Lock size={16} color={colors.textMuted} strokeWidth={1.9} />}
                rightElement={
                  <TouchableOpacity
                    onPress={() => setShowPassword((prev) => !prev)}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <EyeOff size={17} color={colors.textMuted} strokeWidth={1.9} />
                    ) : (
                      <Eye size={17} color={colors.textMuted} strokeWidth={1.9} />
                    )}
                  </TouchableOpacity>
                }
              />

              <TouchableOpacity
                style={styles.forgotLink}
                onPress={() => navigation.navigate('ForgotPassword')}
                hitSlop={{ top: 6, bottom: 6, left: 8, right: 8 }}
              >
                <Text style={[styles.linkText, { color: colors.primary }]}>
                  Forgot Password?
                </Text>
              </TouchableOpacity>

              <AnimatedButton
                ref={loginButtonRef}
                title="Login"
                compact
                focused={loginBtnFocused}
                onPress={handleLogin}
                loading={loading}
                icon={<ArrowRight size={17} color="#ffffff" />}
              />

              <View style={styles.dividerRow}>
                <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
                <Text style={[styles.dividerText, { color: colors.textMuted }]}>
                  New student?
                </Text>
                <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
              </View>

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => navigation.navigate('Register')}
                style={[
                  styles.createBtn,
                  {
                    borderColor: colors.primary + '55',
                    backgroundColor: colors.primarySoft,
                  },
                ]}
                accessibilityRole="button"
              >
                <UserPlus size={16} color={colors.primary} strokeWidth={2.1} />
                <Text style={[styles.createBtnText, { color: colors.primary }]}>
                  Create Account
                </Text>
              </TouchableOpacity>

              <Text style={[styles.roleCaption, { color: colors.textMuted }]}>
                Student, Faculty &amp; Admin accounts sign in here
              </Text>
            </View>

            <TouchableOpacity
              style={styles.privacyRow}
              onPress={() => navigation.navigate('HelpPublic')}
            >
              <Text style={{ color: colors.textMuted, fontSize: 12, fontWeight: '500' }}>
                Help Center &amp; Privacy Policy
              </Text>
            </TouchableOpacity>
          </AnimatedScreenTransition>
        </ScrollView>

      <ExitConfirmModal
        visible={exitModalVisible}
        onCancel={handleCancelExit}
        onConfirm={handleConfirmExit}
        title="Exit app?"
        description="Close the application now?"
        cancelLabel="Cancel"
        confirmLabel="Exit"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  hero: {
    paddingHorizontal: 20,
    paddingBottom: 28,
    borderBottomLeftRadius: 26,
    borderBottomRightRadius: 26,
  },
  heroInner: {
    alignItems: 'center',
  },
  appName: {
    color: '#ffffff',
    fontSize: 19,
    fontWeight: '900',
    letterSpacing: -0.25,
    marginTop: 2,
  },
  tagline: {
    color: 'rgba(224,231,255,0.88)',
    fontSize: 11.5,
    fontWeight: '600',
    marginTop: 1,
    textAlign: 'center',
  },
  sheetWrap: {
    paddingHorizontal: 16,
    marginTop: -18,
  },
  sheet: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 22,
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 15,
    shadowColor: '#0f172a',
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  headingWrap: {
    marginBottom: 12,
  },
  heading: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.35,
  },
  subheading: {
    fontSize: 12.5,
    marginTop: 2,
  },
  alertBanner: {
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 9,
    paddingHorizontal: 11,
    marginBottom: 10,
  },
  alertText: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  forgotLink: {
    alignSelf: 'flex-end',
    marginTop: -2,
    marginBottom: 12,
  },
  linkText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 12,
  },
  dividerLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
  },
  dividerText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  createBtn: {
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  createBtnText: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.1,
  },
  roleCaption: {
    fontSize: 11,
    textAlign: 'center',
    marginTop: 10,
  },
  privacyRow: {
    alignItems: 'center',
    marginTop: 10,
    paddingVertical: 6,
  },
});
