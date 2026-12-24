import { apiDelete, apiGet, apiPatch, apiPost, apiPut } from './api';
import { AcademicOptions, ApiResponse, User, UserSettings } from '../types';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  role?: 'student';
  department: string;
  semester: string;
  academicYear: string;
}

export const authService = {
  async login(payload: LoginPayload): Promise<ApiResponse<{ token: string; user: User }>> {
    return apiPost('/auth/login', payload, { skipAuth: true });
  },

  async register(payload: RegisterPayload): Promise<ApiResponse<{ email: string }>> {
    return apiPost('/auth/register', { ...payload, role: 'student' }, { skipAuth: true });
  },

  async getAcademicOptions(): Promise<ApiResponse<AcademicOptions>> {
    return apiGet('/auth/academic-options', { skipAuth: true });
  },

  async validateEmail(email: string): Promise<ApiResponse<{ valid?: boolean }>> {
    return apiPost('/auth/validate-email', { email }, { skipAuth: true });
  },

  async verifyOTP(email: string, otp: string): Promise<ApiResponse<{ token: string; user: User }>> {
    return apiPost('/auth/verify-otp', { email, otp }, { skipAuth: true });
  },

  async resendOTP(email: string): Promise<ApiResponse<null>> {
    return apiPost('/auth/resend-otp', { email }, { skipAuth: true });
  },

  async forgotPassword(email: string): Promise<ApiResponse<null>> {
    return apiPost('/auth/forgot-password', { email }, { skipAuth: true });
  },

  async resetPassword(token: string, password: string): Promise<ApiResponse<null>> {
    return apiPost('/auth/reset-password', { token, password }, { skipAuth: true });
  },

  async logout(): Promise<ApiResponse<null>> {
    return apiPost('/auth/logout');
  },

  async getProfile(): Promise<ApiResponse<User>> {
    return apiGet('/auth/profile');
  },

  async updateProfile(data: FormData | Partial<User>): Promise<ApiResponse<User>> {
    const isFormData = typeof FormData !== 'undefined' && data instanceof FormData;
    return apiPut('/auth/profile', data, {
      headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : undefined,
    });
  },

  async verifyPassword(password: string): Promise<ApiResponse<{ valid: boolean }>> {
    return apiPost('/auth/verify-password', { password });
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<ApiResponse<null>> {
    return apiPost('/auth/change-password', { currentPassword, newPassword });
  },

  async updateSettings(settings: Partial<UserSettings>): Promise<ApiResponse<UserSettings>> {
    return apiPatch('/auth/settings', settings);
  },

  async deleteAccount(): Promise<ApiResponse<null>> {
    return apiDelete('/auth/account');
  },

  async getDeletionRequestStatus(): Promise<
    ApiResponse<{
      pendingRequest: {
        _id: string;
        status: string;
        requestedAt: string;
        scheduledDeletionAt: string;
      } | null;
      latestRequest: {
        status: string;
        cancelledAt?: string;
        rejectedAt?: string;
        completedAt?: string;
        adminNotes?: string;
        reasonCategory?: string;
        reason?: string;
        updatedAt?: string;
      } | null;
      graceDays: number;
    }>
  > {
    return apiGet('/auth/deletion-request');
  },

  async submitDeletionRequest(payload: {
    password: string;
    confirmationText: string;
    reasonCategory?: string;
    reason?: string;
    source?: 'mobile' | 'in_app';
  }): Promise<ApiResponse<{ request: { _id: string; status: string; scheduledDeletionAt: string } }>> {
    return apiPost('/auth/deletion-request', { ...payload, source: payload.source || 'mobile' });
  },

  async cancelDeletionRequest(): Promise<ApiResponse<null>> {
    return apiDelete('/auth/deletion-request');
  },
};
