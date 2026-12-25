import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { authService, RegisterPayload } from '../services/authService';
import { registerUnauthorizedHandler } from '../services/api';
import { isJwtExpired, secureStorage } from '../utils/secureStorage';
import { getErrorMessage, NormalizedApiError } from '../utils/errorHandler';
import { normalizeUserByRole } from '../utils/formatters';
import { User, UserRole, UserSettings } from '../types';
import { SESSION_CONFIG } from '../config/env';
import { ExitConfirmModal } from '../components/animations';

interface AuthActionResult {
  success: boolean;
  message?: string;
  user?: User;
  isUnverified?: boolean;
}

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isInitializing: boolean;
  sessionMessage: string | null;
  clearSessionMessage: () => void;
  login: (email: string, password: string) => Promise<AuthActionResult>;
  register: (payload: RegisterPayload) => Promise<AuthActionResult>;
  verifyOTP: (email: string, otp: string) => Promise<AuthActionResult>;
  logout: (reason?: string, options?: { skipConfirm?: boolean }) => Promise<void>;
  refreshProfile: () => Promise<User | null>;
  updateProfile: (data: FormData | Partial<User>) => Promise<AuthActionResult>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<AuthActionResult>;
  updateSettings: (settings: Partial<UserSettings>) => Promise<AuthActionResult>;
  deleteAccount: () => Promise<AuthActionResult>;
  hasRole: (role: UserRole) => boolean;
  hasAnyRole: (roles: UserRole[]) => boolean;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [sessionMessage, setSessionMessage] = useState<string | null>(null);
  const [exitPrompt, setExitPrompt] = useState<{ visible: boolean; reason?: string }>({
    visible: false,
  });

  const clearSessionMessage = useCallback(() => setSessionMessage(null), []);

  const executeLogout = useCallback(async (reason?: string) => {
    try {
      const token = await secureStorage.getToken();
      if (token && !isJwtExpired(token)) {
        await authService.logout().catch(() => {});
      }
    } finally {
      await secureStorage.clearAuthSession();
      setUser(null);
      if (reason) {
        setSessionMessage(reason);
      }
    }
  }, []);

  const logout = useCallback(
    async (reason?: string, options?: { skipConfirm?: boolean }) => {
      if (options?.skipConfirm) {
        await executeLogout(reason);
        return;
      }
      setExitPrompt({ visible: true, reason });
    },
    [executeLogout]
  );

  const handleCancelExit = useCallback(() => {
    setExitPrompt({ visible: false });
  }, []);

  const handleConfirmExit = useCallback(async () => {
    const reason = exitPrompt.reason;
    setExitPrompt({ visible: false });
    await executeLogout(reason);
  }, [executeLogout, exitPrompt.reason]);

  // Register global 401 handler from Axios interceptor
  useEffect(() => {
    registerUnauthorizedHandler(() => {
      setUser(null);
      setSessionMessage('Your session expired. Please sign in again.');
    });
  }, []);

  const restoreSession = useCallback(async () => {
    try {
      const [token, storedUser, timestamp] = await Promise.all([
        secureStorage.getToken(),
        secureStorage.getUser(),
        secureStorage.getTokenTimestamp(),
      ]);

      const timestampExpired =
        !timestamp || Date.now() - timestamp > SESSION_CONFIG.TOKEN_EXPIRY_MS;

      if (!token || !storedUser || isJwtExpired(token) || timestampExpired) {
        await secureStorage.clearAuthSession();
        setUser(null);
        return;
      }

      setUser(normalizeUserByRole(storedUser));

      // Sync latest profile & role in background
      authService
        .getProfile()
        .then(async (res) => {
          if (res.success && res.data) {
            const normalized = normalizeUserByRole(res.data);
            setUser(normalized);
            await secureStorage.saveUser(normalized);
          }
        })
        .catch(() => {
          // Keep cached user if offline; 401 is handled by interceptor
        });
    } catch {
      await secureStorage.clearAuthSession();
      setUser(null);
    } finally {
      setIsInitializing(false);
    }
  }, []);

  useEffect(() => {
    restoreSession();
  }, [restoreSession]);

  // Re-verify token expiry when app returns to foreground
  useEffect(() => {
    const subscription = AppState.addEventListener('change', async (nextState: AppStateStatus) => {
      if (nextState === 'active' && user) {
        const token = await secureStorage.getToken();
        if (!token || isJwtExpired(token)) {
          await logout('Your session has expired. Please sign in again.', { skipConfirm: true });
        }
      }
    });
    return () => subscription.remove();
  }, [user, logout]);

  const login = useCallback(async (email: string, password: string): Promise<AuthActionResult> => {
    try {
      setSessionMessage(null);
      const res = await authService.login({ email: email.trim(), password });
      if (res.success && res.data?.token && res.data?.user) {
        const normalized = normalizeUserByRole(res.data.user);
        await secureStorage.saveAuthSession(res.data.token, normalized);
        setUser(normalized);
        return { success: true, user: normalized };
      }
      return {
        success: false,
        message: res.message || 'Invalid credentials.',
        isUnverified: res.isUnverified,
      };
    } catch (error) {
      const normalized = error as NormalizedApiError;
      return {
        success: false,
        message: getErrorMessage(error, 'Login failed. Please try again.'),
        isUnverified: normalized?.isUnverified,
      };
    }
  }, []);

  const register = useCallback(async (payload: RegisterPayload): Promise<AuthActionResult> => {
    try {
      const res = await authService.register(payload);
      if (res.success) {
        return { success: true, message: res.message || 'Verification OTP sent to your email.' };
      }
      return { success: false, message: res.message || 'Registration failed.' };
    } catch (error) {
      return {
        success: false,
        message: getErrorMessage(error, 'Registration failed. Please try again.'),
      };
    }
  }, []);

  const verifyOTP = useCallback(async (email: string, otp: string): Promise<AuthActionResult> => {
    try {
      const res = await authService.verifyOTP(email.trim(), otp.trim());
      if (res.success && res.data?.token && res.data?.user) {
        const normalized = normalizeUserByRole(res.data.user);
        await secureStorage.saveAuthSession(res.data.token, normalized);
        setUser(normalized);
        return { success: true, user: normalized };
      }
      return { success: false, message: res.message || 'OTP verification failed.' };
    } catch (error) {
      return {
        success: false,
        message: getErrorMessage(error, 'Verification failed. Please check the code.'),
      };
    }
  }, []);

  const refreshProfile = useCallback(async (): Promise<User | null> => {
    try {
      const res = await authService.getProfile();
      if (res.success && res.data) {
        const normalized = normalizeUserByRole(res.data);
        setUser(normalized);
        await secureStorage.saveUser(normalized);
        return normalized;
      }
      return null;
    } catch {
      return null;
    }
  }, []);

  const updateProfile = useCallback(
    async (data: FormData | Partial<User>): Promise<AuthActionResult> => {
      try {
        const res = await authService.updateProfile(data);
        if (res.success && res.data) {
          const normalized = normalizeUserByRole(res.data);
          setUser(normalized);
          await secureStorage.saveUser(normalized);
          return { success: true, user: normalized, message: 'Profile updated successfully.' };
        }
        return { success: false, message: res.message || 'Failed to update profile.' };
      } catch (error) {
        return { success: false, message: getErrorMessage(error, 'Failed to update profile.') };
      }
    },
    []
  );

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string): Promise<AuthActionResult> => {
      try {
        const res = await authService.changePassword(currentPassword, newPassword);
        return {
          success: res.success,
          message: res.message || (res.success ? 'Password updated successfully.' : 'Failed to update password.'),
        };
      } catch (error) {
        return { success: false, message: getErrorMessage(error, 'Failed to update password.') };
      }
    },
    []
  );

  const updateSettings = useCallback(
    async (settings: Partial<UserSettings>): Promise<AuthActionResult> => {
      try {
        const res = await authService.updateSettings(settings);
        if (res.success && user) {
          const mergedSettings: UserSettings = {
            ...(user.settings || {}),
            ...(res.data || {}),
            ...settings,
          };
          const updated = { ...user, settings: mergedSettings };
          setUser(updated);
          await secureStorage.saveUser(updated);
          return { success: true, user: updated, message: 'Settings saved.' };
        }
        return { success: false, message: res.message || 'Failed to save settings.' };
      } catch (error) {
        return { success: false, message: getErrorMessage(error, 'Failed to save settings.') };
      }
    },
    [user]
  );

  const deleteAccount = useCallback(async (): Promise<AuthActionResult> => {
    try {
      const res = await authService.deleteAccount();
      if (res.success) {
        await secureStorage.clearAuthSession();
        setUser(null);
        return { success: true, message: 'Account deleted permanently.' };
      }
      return { success: false, message: res.message || 'Failed to delete account.' };
    } catch (error) {
      return { success: false, message: getErrorMessage(error, 'Failed to delete account.') };
    }
  }, []);

  const hasRole = useCallback((role: UserRole) => user?.role === role, [user]);
  const hasAnyRole = useCallback(
    (roles: UserRole[]) => Boolean(user?.role && roles.includes(user.role)),
    [user]
  );

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isInitializing,
      sessionMessage,
      clearSessionMessage,
      login,
      register,
      verifyOTP,
      logout,
      refreshProfile,
      updateProfile,
      changePassword,
      updateSettings,
      deleteAccount,
      hasRole,
      hasAnyRole,
    }),
    [
      user,
      isInitializing,
      sessionMessage,
      clearSessionMessage,
      login,
      register,
      verifyOTP,
      logout,
      refreshProfile,
      updateProfile,
      changePassword,
      updateSettings,
      deleteAccount,
      hasRole,
      hasAnyRole,
    ]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
      <ExitConfirmModal
        visible={exitPrompt.visible}
        onCancel={handleCancelExit}
        onConfirm={handleConfirmExit}
        variant="logout"
        title="Log Out?"
        description="You will be signed out and returned to the login screen."
        cancelLabel="Cancel"
        confirmLabel="Yes, Log Out"
      />
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
