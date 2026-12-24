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
  AlertCircle,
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
                ? keyboard.effectiveInset + 16
                : 14
              : Math.max(18, safe.bottom + 10),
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
          {/* Modern Brand Hero Header */}
          <LinearGradient
            colors={
              isDark
                ? ['#0b132b', '#172554', '#1e1b4b']
                : ['#1d4ed8', '#2563eb', '#4338ca']
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.hero, { paddingTop: safe.top + 18 }]}
          >
            <View pointerEvents="none" style={styles.heroGlowTop} />
            <View pointerEvents="none" style={styles.heroGlowBottom} />
            <AnimatedScreenTransition delay={20} offsetY={8} style={styles.heroInner}>
              <AnimatedLogo
                size="md"
                variant="onDark"
                animateEntrance
                orbitDurationMs={3400}
              />
              <Text style={styles.appName}>{APP_CONFIG.NAME}</Text>
              <View style={styles.taglinePill}>
                <Text style={styles.tagline}>{APP_CONFIG.FULL_NAME}</Text>
              </View>
            </AnimatedScreenTransition>
          </LinearGradient>

          {/* Elevated Native Form Card */}
          <AnimatedScreenTransition delay={80} offsetY={12} style={styles.sheetWrap}>
            <View
              style={[
                styles.sheet,
                {
                  backgroundColor: colors.card,
                  borderColor: isDark ? 'rgba(148,163,184,0.18)' : 'rgba(226,232,240,0.95)',
                },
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
                  <AlertCircle size={15} color={colors.error} strokeWidth={2.2} />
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
    paddingBottom: 42,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    overflow: 'hidden',
  },
  heroGlowTop: {
    position: 'absolute',
    top: -40,
    right: -36,
    width: 148,
    height: 148,
    borderRadius: 74,
    backgroundColor: 'rgba(147,197,253,0.18)',
  },
  heroGlowBottom: {
    position: 'absolute',
    bottom: -36,
    left: -30,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(129,140,248,0.2)',
  },
  heroInner: {
    alignItems: 'center',
  },
  appName: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.3,
    marginTop: 8,
  },
  taglinePill: {
    marginTop: 6,
    paddingHorizontal: 12,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  tagline: {
    color: 'rgba(238,242,255,0.95)',
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.25,
    textAlign: 'center',
  },
  sheetWrap: {
    paddingHorizontal: 18,
    marginTop: -24,
  },
  sheet: {
    borderWidth: 1,
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 20,
    shadowColor: '#0f172a',
    shadowOpacity: 0.09,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 5,
  },
  headingWrap: {
    marginBottom: 18,
  },
  heading: {
    fontSize: 23,
    fontWeight: '900',
    letterSpacing: -0.4,
  },
  subheading: {
    fontSize: 12.5,
    marginTop: 3,
  },
  alertBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 9,
    paddingHorizontal: 12,
    marginBottom: 12,
  },
  alertText: {
    fontSize: 12,
    fontWeight: '600',
    flexShrink: 1,
  },
  forgotLink: {
    alignSelf: 'flex-end',
    marginTop: -2,
    marginBottom: 14,
  },
  linkText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 14,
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
    minHeight: 46,
    borderRadius: 14,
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
    marginTop: 12,
  },
  privacyRow: {
    alignItems: 'center',
    marginTop: 18,
    paddingVertical: 8,
  },
});
