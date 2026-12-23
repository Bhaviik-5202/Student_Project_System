import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '../config/env';
import { User, UserRole } from '../types';

const SECURE_OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

const isWeb = Platform.OS === 'web';

async function setCredentialItem(key: string, value: string): Promise<void> {
  if (isWeb && typeof sessionStorage !== 'undefined') {
    sessionStorage.setItem(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value, SECURE_OPTIONS);
}

async function getCredentialItem(key: string): Promise<string | null> {
  if (isWeb && typeof sessionStorage !== 'undefined') {
    return sessionStorage.getItem(key);
  }
  return SecureStore.getItemAsync(key, SECURE_OPTIONS);
}

async function deleteCredentialItem(key: string): Promise<void> {
  if (isWeb && typeof sessionStorage !== 'undefined') {
    sessionStorage.removeItem(key);
    return;
  }
  await SecureStore.deleteItemAsync(key, SECURE_OPTIONS);
}

/**
 * Decode a JWT payload without verification (for client-side exp check only).
 * Backend remains the source of truth for token verification.
 */
export function decodeJwtPayload(token: string): { exp?: number; id?: string; role?: string } | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const jsonPayload = decodeURIComponent(
      atob(padded)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

export function isJwtExpired(token: string | null | undefined): boolean {
  if (!token) return true;
  const payload = decodeJwtPayload(token);
  if (!payload) return true;
  if (typeof payload.exp === 'number') {
    return payload.exp * 1000 <= Date.now();
  }
  return false;
}

export const secureStorage = {
  async saveAuthSession(token: string, user: User): Promise<void> {
    await Promise.all([
      setCredentialItem(STORAGE_KEYS.AUTH_TOKEN, token),
      setCredentialItem(STORAGE_KEYS.USER_DATA, JSON.stringify(user)),
      setCredentialItem(STORAGE_KEYS.USER_ROLE, user.role),
      setCredentialItem(STORAGE_KEYS.TOKEN_TIMESTAMP, Date.now().toString()),
    ]);
  },

  async saveUser(user: User): Promise<void> {
    await Promise.all([
      setCredentialItem(STORAGE_KEYS.USER_DATA, JSON.stringify(user)),
      setCredentialItem(STORAGE_KEYS.USER_ROLE, user.role),
    ]);
  },

  async getToken(): Promise<string | null> {
    try {
      return await getCredentialItem(STORAGE_KEYS.AUTH_TOKEN);
    } catch {
      return null;
    }
  },

  async getUser(): Promise<User | null> {
    try {
      const raw = await getCredentialItem(STORAGE_KEYS.USER_DATA);
      return raw ? (JSON.parse(raw) as User) : null;
    } catch {
      return null;
    }
  },

  async getRole(): Promise<UserRole | null> {
    try {
      const role = await getCredentialItem(STORAGE_KEYS.USER_ROLE);
      return (role as UserRole) || null;
    } catch {
      return null;
    }
  },

  async getTokenTimestamp(): Promise<number | null> {
    try {
      const raw = await getCredentialItem(STORAGE_KEYS.TOKEN_TIMESTAMP);
      return raw ? parseInt(raw, 10) : null;
    } catch {
      return null;
    }
  },

  async clearAuthSession(): Promise<void> {
    await Promise.allSettled([
      deleteCredentialItem(STORAGE_KEYS.AUTH_TOKEN),
      deleteCredentialItem(STORAGE_KEYS.USER_DATA),
      deleteCredentialItem(STORAGE_KEYS.USER_ROLE),
      deleteCredentialItem(STORAGE_KEYS.TOKEN_TIMESTAMP),
    ]);
  },
};

export const appPreferences = {
  async getThemeMode(): Promise<'light' | 'dark' | 'system'> {
    try {
      const val = await AsyncStorage.getItem(STORAGE_KEYS.THEME_MODE);
      if (val === 'light' || val === 'dark' || val === 'system') {
        return val;
      }
      return 'system';
    } catch {
      return 'system';
    }
  },

  async setThemeMode(mode: 'light' | 'dark' | 'system'): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.THEME_MODE, mode);
    } catch {
      // Non-critical preference storage failure
    }
  },
};
