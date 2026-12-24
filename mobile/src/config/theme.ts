export type ThemeMode = 'light' | 'dark' | 'system';

export interface AppColors {
  primary: string;
  primaryDark: string;
  primaryLight: string;
  primarySoft: string;
  indigo: string;
  indigoSoft: string;
  background: string;
  surface: string;
  surfaceMuted: string;
  card: string;
  cardElevated: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  divider: string;
  overlay: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  error: string;
  errorSoft: string;
  info: string;
  infoSoft: string;
  purple: string;
  purpleSoft: string;
  tabBar: string;
  tabBarBorder: string;
  inputBg: string;
  statusBarStyle: 'dark' | 'light';
}

export const LIGHT_COLORS: AppColors = {
  primary: '#2563eb',
  primaryDark: '#1d4ed8',
  primaryLight: '#3b82f6',
  primarySoft: '#e8f0fe',
  indigo: '#4f46e5',
  indigoSoft: '#eef2ff',
  background: '#f3f5f9',
  surface: '#eef1f6',
  surfaceMuted: '#e6eaf2',
  card: '#ffffff',
  cardElevated: '#ffffff',
  text: '#0f172a',
  textSecondary: '#334155',
  textMuted: '#64748b',
  border: '#e2e7f0',
  divider: '#eef1f6',
  overlay: 'rgba(15, 23, 42, 0.48)',
  success: '#16a34a',
  successSoft: '#ecfdf5',
  warning: '#d97706',
  warningSoft: '#fffbeb',
  error: '#dc2626',
  errorSoft: '#fef2f2',
  info: '#0284c7',
  infoSoft: '#f0f9ff',
  purple: '#7c3aed',
  purpleSoft: '#f5f3ff',
  tabBar: '#ffffff',
  tabBarBorder: '#e2e7f0',
  inputBg: '#f4f6fa',
  statusBarStyle: 'dark',
};

export const DARK_COLORS: AppColors = {
  primary: '#60a5fa',
  primaryDark: '#3b82f6',
  primaryLight: '#93c5fd',
  primarySoft: 'rgba(96, 165, 250, 0.16)',
  indigo: '#818cf8',
  indigoSoft: 'rgba(129, 140, 248, 0.18)',
  background: '#080d18',
  surface: '#111827',
  surfaceMuted: '#1e293b',
  card: '#111827',
  cardElevated: '#1a2335',
  text: '#f8fafc',
  textSecondary: '#cbd5e1',
  textMuted: '#94a3b8',
  border: '#1f2a3d',
  divider: '#1a2335',
  overlay: 'rgba(0, 0, 0, 0.64)',
  success: '#34d399',
  successSoft: 'rgba(52, 211, 153, 0.16)',
  warning: '#fbbf24',
  warningSoft: 'rgba(251, 191, 36, 0.16)',
  error: '#f87171',
  errorSoft: 'rgba(248, 113, 113, 0.16)',
  info: '#38bdf8',
  infoSoft: 'rgba(56, 189, 248, 0.16)',
  purple: '#a78bfa',
  purpleSoft: 'rgba(167, 139, 250, 0.16)',
  tabBar: '#0f172a',
  tabBarBorder: '#1f2a3d',
  inputBg: '#182235',
  statusBarStyle: 'light',
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export const RADIUS = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  full: 9999,
} as const;
