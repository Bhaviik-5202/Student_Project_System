import React, { useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ArrowRight, Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react-native';
import { ScreenContainer } from '../../components/ScreenContainer';
import {
  AnimatedButton,
  AnimatedInput,
  AnimatedLogo,
  AnimatedScreenTransition,
} from '../../components/animations';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { APP_CONFIG } from '../../config/env';
import { VALIDATION_REGEX } from '../../utils/formatters';

type Props = NativeStackScreenProps<any, 'Login'>;

/**
 * LoginScreen
 * Native animated authentication screen featuring the 3D orbiting official logo,
 * staggered field entrances, animated focus/floating labels, tactile CTA,
 * and full Light/Dark theme support backed by the existing REST API.
 */
export const LoginScreen: React.FC<Props> = ({ navigation }) => {
  const { colors, isDark } = useTheme();
  const { login, sessionMessage, clearSessionMessage } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleLogin = async () => {
    setErrorMsg(null);
    clearSessionMessage();

    if (!email.trim() || !VALIDATION_REGEX.EMAIL.test(email.trim())) {
      setErrorMsg('Please enter a valid institutional email address.');
      return;
    }
    if (!password) {
      setErrorMsg('Please enter your password.');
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
      setErrorMsg(res.message || 'Invalid email or password.');
    }
  };

  return (
    <ScreenContainer>
      {/* Animated Brand Logo Showcase */}
      <AnimatedScreenTransition delay={40} offsetY={12} style={styles.hero}>
        <AnimatedLogo
          size="md"
          variant={isDark ? 'onDark' : 'default'}
          animateEntrance
          orbitDurationMs={3600}
        />
        <Text style={[styles.appName, { color: colors.text }]}>{APP_CONFIG.NAME}</Text>
        <Text style={[styles.tagline, { color: colors.textMuted }]}>
          {APP_CONFIG.FULL_NAME}
        </Text>
      </AnimatedScreenTransition>

      {(sessionMessage || errorMsg) && (
        <AnimatedScreenTransition offsetY={6} duration={200}>
          <View
            style={[
              styles.alertBanner,
              { backgroundColor: colors.errorSoft, borderColor: colors.error },
            ]}
          >
            <Text style={[styles.alertText, { color: colors.error }]}>
              {errorMsg || sessionMessage}
            </Text>
          </View>
        </AnimatedScreenTransition>
      )}

      {/* Main Form Card */}
      <AnimatedScreenTransition delay={120} offsetY={18}>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <View style={styles.headingWrap}>
            <View
              style={[
                styles.eyebrow,
                { backgroundColor: colors.indigoSoft },
              ]}
            >
              <Text style={[styles.eyebrowText, { color: colors.indigo }]}>
                ACADEMIC WORKSPACE
              </Text>
            </View>
            <Text style={[styles.heading, { color: colors.text }]}>Sign in to SPS</Text>
            <Text style={[styles.subheading, { color: colors.textMuted }]}>
              Access your projects, milestones, meetings, and faculty reviews.
            </Text>
          </View>

          <AnimatedScreenTransition delay={190} offsetY={10}>
            <AnimatedInput
              label="Email Address"
              required
              value={email}
              onChangeText={(t) => {
                setEmail(t);
                if (errorMsg) setErrorMsg(null);
              }}
              placeholder="student@university.edu"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              leftIcon={<Mail size={17} color={colors.textMuted} strokeWidth={1.75} />}
            />
          </AnimatedScreenTransition>

          <AnimatedScreenTransition delay={250} offsetY={10}>
            <AnimatedInput
              label="Password"
              required
              value={password}
              onChangeText={(t) => {
                setPassword(t);
                if (errorMsg) setErrorMsg(null);
              }}
              placeholder="Enter your password"
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              leftIcon={<Lock size={17} color={colors.textMuted} strokeWidth={1.75} />}
              rightElement={
                <TouchableOpacity
                  onPress={() => setShowPassword((prev) => !prev)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <EyeOff size={18} color={colors.textMuted} strokeWidth={1.75} />
                  ) : (
                    <Eye size={18} color={colors.textMuted} strokeWidth={1.75} />
                  )}
                </TouchableOpacity>
              }
            />
          </AnimatedScreenTransition>

          <AnimatedScreenTransition delay={300} offsetY={8}>
            <TouchableOpacity
              style={styles.forgotLink}
              onPress={() => navigation.navigate('ForgotPassword')}
            >
              <Text style={[styles.linkText, { color: colors.indigo }]}>
                Forgot Password?
              </Text>
            </TouchableOpacity>

            <AnimatedButton
              title="Continue to Portal"
              onPress={handleLogin}
              loading={loading}
              icon={<ArrowRight size={17} color="#ffffff" />}
            />
          </AnimatedScreenTransition>

          <View style={[styles.roleNote, { backgroundColor: colors.surface }]}>
            <ShieldCheck size={16} color={colors.primary} strokeWidth={1.75} />
            <Text style={[styles.roleNoteText, { color: colors.textSecondary }]}>
              Admin, Faculty Guide, and Student access is routed automatically from your account role.
            </Text>
          </View>
        </View>
      </AnimatedScreenTransition>

      {/* Secondary Links */}
      <AnimatedScreenTransition delay={360} offsetY={10}>
        <View style={styles.footerRow}>
          <Text style={{ color: colors.textMuted, fontSize: 13 }}>
            New student?{' '}
          </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Register')}>
            <Text style={[styles.linkText, { color: colors.indigo }]}>
              Create Student Account
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.privacyRow}
          onPress={() => navigation.navigate('HelpPublic')}
        >
          <Text style={{ color: colors.textMuted, fontSize: 12 }}>
            Need help or want to review our Privacy Policy?
          </Text>
        </TouchableOpacity>
      </AnimatedScreenTransition>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  hero: { alignItems: 'center', marginTop: 10, marginBottom: 16 },
  appName: { fontSize: 22, fontWeight: '800', letterSpacing: -0.4, marginTop: 8 },
  tagline: { fontSize: 12.5, fontWeight: '600', marginTop: 2 },
  alertBanner: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  alertText: { fontSize: 13, fontWeight: '600', textAlign: 'center' },
  card: {
    borderWidth: 1,
    borderRadius: 20,
    padding: 20,
  },
  headingWrap: { marginBottom: 18 },
  eyebrow: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginBottom: 10,
  },
  eyebrowText: { fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  heading: { fontSize: 22, fontWeight: '800', letterSpacing: -0.3 },
  subheading: { fontSize: 13, marginTop: 4, lineHeight: 19 },
  forgotLink: { alignSelf: 'flex-end', marginBottom: 16, marginTop: -2 },
  linkText: { fontSize: 13, fontWeight: '700' },
  roleNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 16,
    padding: 10,
    borderRadius: 10,
  },
  roleNoteText: { fontSize: 12, flex: 1, lineHeight: 16 },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
  },
  privacyRow: {
    alignItems: 'center',
    marginTop: 12,
    paddingVertical: 6,
  },
});
