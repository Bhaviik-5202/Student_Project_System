import * as SecureStore from 'expo-secure-store';
import { decodeJwtPayload, isJwtExpired, secureStorage } from '../src/utils/secureStorage';

jest.mock('expo-secure-store', () => {
  const store: Record<string, string> = {};
  return {
    WHEN_UNLOCKED_THIS_DEVICE_ONLY: 'WHEN_UNLOCKED_THIS_DEVICE_ONLY',
    setItemAsync: jest.fn(async (k: string, v: string) => {
      store[k] = v;
    }),
    getItemAsync: jest.fn(async (k: string) => store[k] ?? null),
    deleteItemAsync: jest.fn(async (k: string) => {
      delete store[k];
    }),
  };
});

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => null),
  setItem: jest.fn(async () => {}),
}));

function toBase64Url(input: string): string {
  return btoa(input).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function makeFakeJwt(expSecondsFromNow: number): string {
  const header = toBase64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = toBase64Url(
    JSON.stringify({
      id: 'u123',
      role: 'student',
      exp: Math.floor(Date.now() / 1000) + expSecondsFromNow,
    })
  );
  return `${header}.${payload}.signature`;
}

describe('Secure Credential Storage & JWT Helpers', () => {
  test('decodes valid JWT and checks expiry accurately', () => {
    const validToken = makeFakeJwt(3600);
    const expiredToken = makeFakeJwt(-60);

    expect(decodeJwtPayload(validToken)?.id).toBe('u123');
    expect(isJwtExpired(validToken)).toBe(false);
    expect(isJwtExpired(expiredToken)).toBe(true);
    expect(isJwtExpired('malformed')).toBe(true);
  });

  test('saves, reads, and clears session in SecureStore', async () => {
    const token = makeFakeJwt(3600);
    const user: any = {
      _id: 'u123',
      name: 'Test Student',
      email: 'student@uni.edu',
      role: 'student',
      status: 'active',
    };

    await secureStorage.saveAuthSession(token, user);
    expect(SecureStore.setItemAsync).toHaveBeenCalled();

    const loadedToken = await secureStorage.getToken();
    const loadedUser = await secureStorage.getUser();
    const loadedRole = await secureStorage.getRole();

    expect(loadedToken).toBe(token);
    expect(loadedUser?.email).toBe('student@uni.edu');
    expect(loadedRole).toBe('student');

    await secureStorage.clearAuthSession();
    expect(await secureStorage.getToken()).toBeNull();
    expect(await secureStorage.getUser()).toBeNull();
  });
});
