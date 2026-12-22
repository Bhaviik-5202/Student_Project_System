/**
 * User Display & Localization Preferences Utility
 * Persists preferences in localStorage and applies fontSize / density globally
 * to document.documentElement so changes persist across reloads and logins.
 */

export const PREFS_STORAGE_KEY = 'app_user_preferences';

export const DEFAULT_PREFERENCES = {
  language: 'English',
  timezone: 'UTC-05:00 (Eastern Time)',
  dateFormat: 'MM/DD/YYYY',
  fontSize: 'medium',
  density: 'comfortable',
};

const VALID_FONT_SIZES = ['small', 'medium', 'large'];
const VALID_DENSITIES = ['compact', 'comfortable', 'spacious'];

const LANG_CODE_MAP = {
  English: 'en',
  Spanish: 'es',
  French: 'fr',
  German: 'de',
  Hindi: 'hi',
  Gujarati: 'gu',
};

export function loadPreferences(fallback = {}) {
  let stored = {};
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (raw) stored = JSON.parse(raw) || {};
  } catch {
    stored = {};
  }
  return {
    ...DEFAULT_PREFERENCES,
    ...stored,
    ...Object.fromEntries(
      Object.entries(fallback || {}).filter(([, v]) => v !== undefined && v !== null)
    ),
  };
}

export function applyPreferences(prefs = {}) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const fontSize = VALID_FONT_SIZES.includes(prefs.fontSize)
    ? prefs.fontSize
    : 'medium';
  const density = VALID_DENSITIES.includes(prefs.density)
    ? prefs.density
    : 'comfortable';
  const langCode = LANG_CODE_MAP[prefs.language] || 'en';

  root.setAttribute('data-font-size', fontSize);
  root.setAttribute('data-density', density);
  root.setAttribute('data-date-format', prefs.dateFormat || 'MM/DD/YYYY');
  root.setAttribute('data-timezone', prefs.timezone || DEFAULT_PREFERENCES.timezone);
  root.setAttribute('lang', langCode);
}

export function savePreferences(prefs = {}) {
  const merged = {
    ...DEFAULT_PREFERENCES,
    ...prefs,
  };
  try {
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(merged));
  } catch {
    // Ignore storage quota / privacy mode failures
  }
  applyPreferences(merged);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('sps:preferences-changed', { detail: merged }));
  }
  return merged;
}

const IANA_TZ_MAP = {
  'UTC+05:30 (India Standard Time)': 'Asia/Kolkata',
  'UTC-05:00 (Eastern Time)': 'America/New_York',
  'UTC-06:00 (Central Time)': 'America/Chicago',
  'UTC-07:00 (Mountain Time)': 'America/Denver',
  'UTC-08:00 (Pacific Time)': 'America/Los_Angeles',
  'UTC+00:00 (GMT)': 'UTC',
  'UTC+01:00 (Central European Time)': 'Europe/Berlin',
};

export function formatDateWithPreferences(value, prefs = null) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);

  const effective = prefs || loadPreferences();
  const timeZone = IANA_TZ_MAP[effective.timezone] || undefined;

  const parts = new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    ...(timeZone ? { timeZone } : {}),
  }).formatToParts(d);

  const get = (t) => parts.find((p) => p.type === t)?.value || '';
  const yyyy = get('year');
  const mm = get('month');
  const dd = get('day');

  if (effective.dateFormat === 'DD/MM/YYYY') return `${dd}/${mm}/${yyyy}`;
  if (effective.dateFormat === 'YYYY-MM-DD') return `${yyyy}-${mm}-${dd}`;
  return `${mm}/${dd}/${yyyy}`;
}
