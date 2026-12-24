import React, { useRef, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { CheckCircle2 } from 'lucide-react-native';
import { ScreenContainer } from '../../components/ScreenContainer';
import { AppHeader } from '../../components/AppHeader';
import { Button, Card, InputField, InputFieldRef } from '../../components/UI';
import { useTheme } from '../../context/ThemeContext';
import { authService } from '../../services/authService';
import { getErrorMessage } from '../../utils/errorHandler';
import { VALIDATION_REGEX } from '../../utils/formatters';

type Props = NativeStackScreenProps<any, 'ResetPassword'>;

export const ResetPasswordScreen: React.FC<Props> = ({ route, navigation }) => {
  const { colors } = useTheme();
  const [token, setToken] = useState(route.params?.token || '');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const passwordRef = useRef<InputFieldRef>(null);
  const confirmRef = useRef<InputFieldRef>(null);

  const handleReset = async () => {
    setErrorMsg(null);
    if (!token.trim()) {
      setErrorMsg('Reset token is required.');
      return;
    }
    if (password.length < VALIDATION_REGEX.PASSWORD_MIN_LENGTH) {
      setErrorMsg('New password must be at least 6 characters.');
      return;
    }
    if (password !== confirm) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await authService.resetPassword(token.trim(), password);
      if (res.success) {
        Alert.alert('Password Reset', 'Your password has been updated. Please sign in.', [
          { text: 'Go to Login', onPress: () => navigation.navigate('Login') },
        ]);
      } else {
        setErrorMsg(res.message || 'Failed to reset password.');
      }
    } catch (err) {
      setErrorMsg(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer scroll={false}>
      <AppHeader title="Reset Password" showBack showBell={false} showProfile={false} />
      <ScreenContainer edges={['left', 'right', 'bottom']}>
        <Card>
          {errorMsg && (
            <View style={[styles.banner, { backgroundColor: colors.errorSoft }]}>
              <Text style={{ color: colors.error, fontSize: 13, fontWeight: '600', textAlign: 'center' }}>
                {errorMsg}
              </Text>
            </View>
          )}

          <InputField
            label="Reset Token"
            required
            value={token}
            onChangeText={setToken}
            placeholder="Paste reset token from email"
            autoCapitalize="none"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => passwordRef.current?.focus()}
          />

          <InputField
            ref={passwordRef}
            label="New Password"
            required
            value={password}
            onChangeText={setPassword}
            placeholder="Minimum 6 characters"
            secureTextEntry
            autoCapitalize="none"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => confirmRef.current?.focus()}
          />

          <InputField
            ref={confirmRef}
            label="Confirm New Password"
            required
            value={confirm}
            onChangeText={setConfirm}
            placeholder="Re-enter new password"
            secureTextEntry
            autoCapitalize="none"
            returnKeyType="done"
            submitBehavior="blurAndSubmit"
            onSubmitEditing={() => {
              void handleReset();
            }}
          />

          <Button
            title="Update Password"
            onPress={handleReset}
            loading={loading}
            icon={<CheckCircle2 size={16} color="#ffffff" />}
          />
        </Card>
      </ScreenContainer>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  banner: { padding: 12, borderRadius: 12, marginBottom: 14 },
});
