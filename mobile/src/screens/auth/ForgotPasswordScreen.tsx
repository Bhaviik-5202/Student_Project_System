import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { KeyRound, Send } from 'lucide-react-native';
import { ScreenContainer } from '../../components/ScreenContainer';
import { AppHeader } from '../../components/AppHeader';
import { Button, Card, InputField } from '../../components/UI';
import { useTheme } from '../../context/ThemeContext';
import { authService } from '../../services/authService';
import { getErrorMessage } from '../../utils/errorHandler';
import { VALIDATION_REGEX } from '../../utils/formatters';

type Props = NativeStackScreenProps<any, 'ForgotPassword'>;

export const ForgotPasswordScreen: React.FC<Props> = ({ navigation }) => {
  const { colors } = useTheme();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  const handleSubmit = async () => {
    setFeedback(null);
    if (!VALIDATION_REGEX.EMAIL.test(email.trim())) {
      setFeedback({ type: 'error', text: 'Please enter a valid email address.' });
      return;
    }
    setLoading(true);
    try {
      const res = await authService.forgotPassword(email.trim());
      setFeedback({
        type: 'success',
        text:
          res.message ||
          'If an account exists for that email, a password reset link and token have been sent.',
      });
    } catch (err) {
      setFeedback({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer scroll={false}>
      <AppHeader title="Forgot Password" showBack showBell={false} showProfile={false} />
      <ScreenContainer edges={['left', 'right', 'bottom']}>
        <Card>
          <View style={[styles.iconBox, { backgroundColor: colors.primarySoft }]}>
            <KeyRound size={26} color={colors.primary} />
          </View>
          <Text style={[styles.title, { color: colors.text }]}>Reset Your Password</Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            Enter your registered email address and we will send you a password reset link.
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
            required
            value={email}
            onChangeText={setEmail}
            placeholder="you@university.edu"
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <Button
            title="Send Reset Instructions"
            onPress={handleSubmit}
            loading={loading}
            icon={<Send size={16} color="#ffffff" />}
          />

          <TouchableOpacity
            style={styles.tokenLink}
            onPress={() => navigation.navigate('ResetPassword')}
          >
            <Text style={{ color: colors.primary, fontSize: 13, fontWeight: '700' }}>
              Already have a reset token? Enter it here
            </Text>
          </TouchableOpacity>
        </Card>
      </ScreenContainer>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  iconBox: {
    width: 58,
    height: 58,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 14,
  },
  title: { fontSize: 20, fontWeight: '800', textAlign: 'center' },
  subtitle: { fontSize: 13, textAlign: 'center', marginTop: 6, marginBottom: 18, lineHeight: 19 },
  banner: { padding: 12, borderRadius: 12, marginBottom: 14 },
  tokenLink: { alignItems: 'center', marginTop: 18, paddingVertical: 6 },
});
