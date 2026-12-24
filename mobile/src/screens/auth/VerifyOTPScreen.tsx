import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { CheckCircle2, MailCheck, RotateCw } from 'lucide-react-native';
import { ScreenContainer } from '../../components/ScreenContainer';
import { AppHeader } from '../../components/AppHeader';
import { Button, Card, InputField, InputFieldRef } from '../../components/UI';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { authService } from '../../services/authService';
import { getErrorMessage } from '../../utils/errorHandler';
import { VALIDATION_REGEX } from '../../utils/formatters';

type Props = NativeStackScreenProps<any, 'VerifyOTP'>;

export const VerifyOTPScreen: React.FC<Props> = ({ route }) => {
  const { colors } = useTheme();
  const { verifyOTP } = useAuth();
  const initialEmail = route.params?.email || '';

  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(60);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const otpRef = useRef<InputFieldRef>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const handleVerify = async () => {
    setFeedback(null);
    if (!VALIDATION_REGEX.EMAIL.test(email.trim())) {
      setFeedback({ type: 'error', text: 'Please enter a valid email address.' });
      return;
    }
    if (!VALIDATION_REGEX.OTP.test(otp.trim())) {
      setFeedback({ type: 'error', text: 'Please enter the 6-digit OTP code.' });
      return;
    }

    setLoading(true);
    const res = await verifyOTP(email.trim(), otp.trim());
    setLoading(false);

    if (!res.success) {
      setFeedback({ type: 'error', text: res.message || 'Invalid or expired OTP.' });
    }
  };

  const handleResend = async () => {
    if (cooldown > 0 || resending) return;
    setFeedback(null);
    setResending(true);
    try {
      const res = await authService.resendOTP(email.trim());
      if (res.success) {
        setCooldown(60);
        setFeedback({ type: 'success', text: 'A new 6-digit OTP has been sent to your email.' });
      } else {
        setFeedback({ type: 'error', text: res.message || 'Could not resend OTP.' });
      }
    } catch (err) {
      setFeedback({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setResending(false);
    }
  };

  return (
    <ScreenContainer scroll={false}>
      <AppHeader title="Verify Email OTP" showBack showBell={false} showProfile={false} />
      <ScreenContainer edges={['left', 'right', 'bottom']}>
        <Card>
          <View style={[styles.iconBox, { backgroundColor: colors.primarySoft }]}>
            <MailCheck size={28} color={colors.primary} />
          </View>
          <Text style={[styles.title, { color: colors.text }]}>Check Your Inbox</Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            Enter the 6-digit verification code sent to your email address. Codes expire after 5 minutes.
          </Text>

          {feedback && (
            <View
              style={[
                styles.banner,
                {
                  backgroundColor:
                    feedback.type === 'error' ? colors.errorSoft : colors.successSoft,
                },
              ]}
            >
              <Text
                style={{
                  color: feedback.type === 'error' ? colors.error : colors.success,
                  fontSize: 13,
                  fontWeight: '600',
                  textAlign: 'center',
                }}
              >
                {feedback.text}
              </Text>
            </View>
          )}

          <InputField
            label="Email Address"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => otpRef.current?.focus()}
          />

          <InputField
            ref={otpRef}
            label="6-Digit OTP"
            required
            value={otp}
            onChangeText={(v) => setOtp(v.replace(/\D/g, '').slice(0, 6))}
            placeholder="000000"
            keyboardType="number-pad"
            maxLength={6}
            returnKeyType="done"
            submitBehavior="blurAndSubmit"
            onSubmitEditing={() => {
              void handleVerify();
            }}
            style={{ letterSpacing: 6, fontSize: 18, fontWeight: '800', textAlign: 'center' }}
          />

          <Button
            title="Verify & Activate Account"
            onPress={handleVerify}
            loading={loading}
            icon={<CheckCircle2 size={16} color="#ffffff" />}
          />

          <TouchableOpacity
            style={styles.resendBtn}
            onPress={handleResend}
            disabled={cooldown > 0 || resending}
          >
            <RotateCw size={14} color={cooldown > 0 ? colors.textMuted : colors.primary} />
            <Text
              style={{
                color: cooldown > 0 ? colors.textMuted : colors.primary,
                fontSize: 13,
                fontWeight: '700',
              }}
            >
              {cooldown > 0
                ? `Resend OTP in ${cooldown}s`
                : resending
                  ? 'Sending...'
                  : 'Resend Verification Code'}
            </Text>
          </TouchableOpacity>
        </Card>
      </ScreenContainer>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  iconBox: {
    width: 60,
    height: 60,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 14,
  },
  title: { fontSize: 20, fontWeight: '800', textAlign: 'center' },
  subtitle: { fontSize: 13, textAlign: 'center', marginTop: 6, marginBottom: 18, lineHeight: 19 },
  banner: { padding: 12, borderRadius: 12, marginBottom: 14 },
  resendBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 18,
    paddingVertical: 8,
  },
});
