import { API_BASE_URL, API_ROOT_URL, APP_CONFIG } from '../src/config/env';
import { formatStatusLabel, getInitials, resolveMediaUrl } from '../src/utils/formatters';

describe('Production API Configuration & Formatters', () => {
  test('uses HTTPS production API URL and never hardcodes localhost', () => {
    expect(API_BASE_URL).toMatch(/^https:\/\//);
    expect(API_BASE_URL).not.toContain('localhost');
    expect(API_BASE_URL).not.toContain('127.0.0.1');
    expect(API_BASE_URL.endsWith('/api/v1')).toBe(true);
    expect(APP_CONFIG.PACKAGE_ID).toBe('com.bhavik.sps');
    expect(APP_CONFIG.NAME).toBe('SPS Academic');
  });

  test('resolves uploaded media paths cleanly', () => {
    expect(resolveMediaUrl('https://cdn.example.com/a.png')).toBe('https://cdn.example.com/a.png');
    expect(resolveMediaUrl('/var/task/uploads/avatar.png')).toBe(
      `${API_ROOT_URL}/uploads/avatar.png`
    );
    expect(resolveMediaUrl(null)).toBeNull();
  });

  test('formats status labels and initials cleanly', () => {
    expect(formatStatusLabel('in_progress')).toBe('In Progress');
    expect(getInitials('Bhavik Parmar')).toBe('BP');
  });
});
