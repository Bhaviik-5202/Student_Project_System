import React, { useState } from 'react';
import {
  Alert,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react-native';
import { ScreenContainer } from '../../components/ScreenContainer';
import { Button, Card, InputField } from '../../components/UI';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { APP_CONFIG } from '../../config/env';
import { VALIDATION_REGEX } from '../../utils/formatters';

type Props = NativeStackScreenProps<any, 'Login'>;

export const LoginScreen: React.FC<Props> = ({ navigation }) => {
  const { colors } = useTheme();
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
      <View style={styles.hero}>
        <View style={[styles.logoFrame, { backgroundColor: '#0f172a', borderColor: colors.primary }]}>
          <Image
            source={require('../../../assets/icon.png')}
            style={styles.logoImage}
            resizeMode="contain"
          />
        </View>
        <Text style={[styles.appName, { color: colors.text }]}>{APP_CONFIG.NAME}</Text>
        <Text style={[styles.tagline, { color: colors.textMuted }]}>
          {APP_CONFIG.FULL_NAME}
        </Text>
      </View>

      {(sessionMessage || errorMsg) && (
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
      )}

      <Card style={styles.card}>
        <Text style={[styles.heading, { color: colors.text }]}>Sign In</Text>
        <Text style={[styles.subheading, { color: colors.textMuted }]}>
          Access your projects, milestones, meetings, and academic resources.
        </Text>

        <InputField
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
          rightElement={<Mail size={18} color={colors.textMuted} />}
        />

        <InputField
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
          rightElement={
            <TouchableOpacity
              onPress={() => setShowPassword((prev) => !prev)}
              accessibilityLabel="Toggle password visibility"
            >
              {showPassword ? (
                <EyeOff size={18} color={colors.textMuted} />
              ) : (
                <Eye size={18} color={colors.textMuted} />
              )}
            </TouchableOpacity>
          }
        />

        <TouchableOpacity
          style={styles.forgotLink}
          onPress={() => navigation.navigate('ForgotPassword')}
        >
          <Text style={[styles.linkText, { color: colors.primary }]}>
            Forgot Password?
          </Text>
        </TouchableOpacity>

        <Button
          title="Sign In"
          onPress={handleLogin}
          loading={loading}
          icon={<Lock size={16} color="#ffffff" />}
        />

        <View style={[styles.roleNote, { backgroundColor: colors.surface }]}>
          <ShieldCheck size={16} color={colors.primary} />
          <Text style={[styles.roleNoteText, { color: colors.textSecondary }]}>
            Supports Admin, Faculty Guide, and Student accounts automatically based on your role.
          </Text>
        </View>
      </Card>

      <View style={styles.footerRow}>
        <Text style={{ color: colors.textMuted, fontSize: 13 }}>
          New student?{' '}
        </Text>
        <TouchableOpacity onPress={() => navigation.navigate('Register')}>
          <Text style={[styles.linkText, { color: colors.primary }]}>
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
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  hero: { alignItems: 'center', marginTop: 12, marginBottom: 20 },
  logoFrame: {
    width: 76,
    height: 76,
    borderRadius: 22,
    borderWidth: 1.5,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  logoImage: { width: 72, height: 72 },
  appName: { fontSize: 24, fontWeight: '900', letterSpacing: -0.4 },
  tagline: { fontSize: 13, fontWeight: '600', marginTop: 2 },
  alertBanner: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  alertText: { fontSize: 13, fontWeight: '600', textAlign: 'center' },
  card: { padding: 20 },
  heading: { fontSize: 20, fontWeight: '800' },
  subheading: { fontSize: 13, marginTop: 4, marginBottom: 18, lineHeight: 19 },
  forgotLink: { alignSelf: 'flex-end', marginBottom: 16, marginTop: -4 },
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
    marginTop: 14,
    paddingVertical: 6,
  },
});
