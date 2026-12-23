/**
 * Centralized Environment & API Configuration
 * Uses HTTPS production URLs by default; supports EXPO_PUBLIC_API_URL override
 * for staging or custom deployments without hardcoding localhost.
 */

const PRODUCTION_API_URL = 'https://student-project-system-py2b.onrender.com/api/v1';

function normalizeApiBaseUrl(rawUrl?: string): string {
  const trimmed = (rawUrl || '').trim().replace(/\/+$/, '');
  if (!trimmed) {
    return PRODUCTION_API_URL;
  }
  if (trimmed.endsWith('/api/v1')) {
    return trimmed;
  }
  return `${trimmed}/api/v1`;
}

export const API_BASE_URL = normalizeApiBaseUrl(process.env.EXPO_PUBLIC_API_URL);
export const API_ROOT_URL = API_BASE_URL.replace(/\/api\/v1$/, '');
export const WEB_APP_URL = (
  process.env.EXPO_PUBLIC_WEB_APP_URL ||
  'https://student-project-system-beta.vercel.app'
)
  .trim()
  .replace(/\/+$/, '');

export const APP_CONFIG = {
  NAME: 'SPS Academic',
  FULL_NAME: 'Student Project System',
  PACKAGE_ID: 'com.bhavik.sps',
  VERSION: '1.0.0',
  API_TIMEOUT_MS: 45000, // Accommodates cloud cold starts
  SUPPORT_EMAIL: 'er.bhavik5202@gmail.com',
  SUPPORT_PHONE: '+91 6353712057',
  PRIVACY_POLICY_URL: `${WEB_APP_URL}/privacy`,
  TERMS_URL: `${WEB_APP_URL}/terms`,
} as const;

export const STORAGE_KEYS = {
  AUTH_TOKEN: 'sps_auth_token',
  USER_DATA: 'sps_user_data',
  USER_ROLE: 'sps_user_role',
  TOKEN_TIMESTAMP: 'sps_token_timestamp',
  THEME_MODE: 'sps_theme_mode',
} as const;

export const SESSION_CONFIG = {
  TOKEN_EXPIRY_MS: 24 * 60 * 60 * 1000, // Matches backend JWT 1d expiry
  EXPIRY_WARNING_MS: 60 * 60 * 1000,
} as const;
