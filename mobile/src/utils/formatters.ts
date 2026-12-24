import { API_ROOT_URL } from '../config/env';

export const VALIDATION_REGEX = {
  EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  PASSWORD_MIN_LENGTH: 6,
  OTP: /^\d{6}$/,
  URL: /^https?:\/\/.+/i,
};

export function formatDate(value?: string | Date | null): string {
  if (!value) return 'N/A';
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return 'N/A';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(value?: string | Date | null): string {
  if (!value) return 'N/A';
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return 'N/A';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function timeAgo(value?: string | Date | null): string {
  if (!value) return '';
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return '';
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return formatDate(date);
}

export function formatStatusLabel(status?: string | null): string {
  if (!status) return 'Unknown';
  return status
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function resolveMediaUrl(rawPath?: string | null): string | null {
  if (!rawPath) return null;
  const normalized = rawPath.replace(/\\/g, '/').trim();
  if (normalized.startsWith('http://') || normalized.startsWith('https://')) {
    return normalized;
  }
  const uploadsIdx = normalized.indexOf('/uploads/');
  if (uploadsIdx !== -1) {
    return `${API_ROOT_URL}${normalized.slice(uploadsIdx)}`;
  }
  if (normalized.startsWith('uploads/')) {
    return `${API_ROOT_URL}/${normalized}`;
  }
  return null;
}

export function getInitials(name?: string | null): string {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
}

export function getAdminId(user?: {
  adminId?: string;
  _id?: string;
  id?: string;
} | null): string {
  if (user?.adminId && user.adminId.trim()) {
    return user.adminId.trim().toUpperCase();
  }
  const rawId = String(user?._id || user?.id || '').replace(/[^a-zA-Z0-9]/g, '');
  if (rawId.length >= 6) {
    return `ADM-${rawId.slice(-6).toUpperCase()}`;
  }
  return 'ADM-0001';
}

export function normalizeUserByRole<
  T extends {
    role?: string;
    _id?: string;
    id?: string;
    adminId?: string;
    department?: string;
    year?: string;
    semester?: string;
    academicYear?: string;
    enrollmentNumber?: string;
    facultyId?: string;
  }
>(rawUser: T): T {
  if (rawUser.role !== 'admin') return rawUser;
  return {
    ...rawUser,
    adminId: getAdminId(rawUser),
    department: undefined,
    year: undefined,
    semester: undefined,
    academicYear: undefined,
    enrollmentNumber: undefined,
    facultyId: undefined,
  };
}
