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
  card: string;
  cardElevated: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  divider: string;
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
  primarySoft: '#eff6ff',
  indigo: '#4f46e5',
  indigoSoft: '#eef2ff',
  background: '#f8fafc',
  surface: '#f1f5f9',
  card: '#ffffff',
  cardElevated: '#ffffff',
  text: '#0f172a',
  textSecondary: '#475569',
  textMuted: '#64748b',
  border: '#e2e8f0',
  divider: '#f1f5f9',
  success: '#16a34a',
  successSoft: '#f0fdf4',
  warning: '#d97706',
  warningSoft: '#fffbeb',
  error: '#dc2626',
  errorSoft: '#fef2f2',
  info: '#0284c7',
  infoSoft: '#f0f9ff',
  purple: '#7c3aed',
  purpleSoft: '#f5f3ff',
  tabBar: '#ffffff',
  tabBarBorder: '#e2e8f0',
  inputBg: '#f8fafc',
  statusBarStyle: 'dark',
};

export const DARK_COLORS: AppColors = {
  primary: '#3b82f6',
  primaryDark: '#2563eb',
  primaryLight: '#60a5fa',
  primarySoft: 'rgba(59, 130, 246, 0.14)',
  indigo: '#6366f1',
  indigoSoft: 'rgba(99, 102, 241, 0.16)',
  background: '#030712',
  surface: '#0f172a',
  card: '#0f172a',
  cardElevated: '#1e293b',
  text: '#f8fafc',
  textSecondary: '#cbd5e1',
  textMuted: '#94a3b8',
  border: '#1e293b',
  divider: '#1e293b',
  success: '#22c55e',
  successSoft: 'rgba(34, 197, 94, 0.14)',
  warning: '#f59e0b',
  warningSoft: 'rgba(245, 158, 11, 0.14)',
  error: '#ef4444',
  errorSoft: 'rgba(239, 68, 68, 0.14)',
  info: '#38bdf8',
  infoSoft: 'rgba(56, 189, 248, 0.14)',
  purple: '#a78bfa',
  purpleSoft: 'rgba(167, 139, 250, 0.14)',
  tabBar: '#0f172a',
  tabBarBorder: '#1e293b',
  inputBg: '#1e293b',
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
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 9999,
} as const;
