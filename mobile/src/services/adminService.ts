import { apiDelete, apiGet, apiPost, apiPut } from './api';
import {
  AdminDashboardData,
  ApiResponse,
  AuditLogEntry,
  BackupEntry,
  FacultyDashboardData,
  StudentDashboardData,
} from '../types';

export const adminService = {
  // Role-specific dashboards
  async getAdminDashboard(): Promise<AdminDashboardData> {
    const res = await apiGet<ApiResponse<AdminDashboardData>>('/analytics/dashboard');
    return res.data;
  },

  async getFacultyDashboard(): Promise<FacultyDashboardData> {
    const res = await apiGet<ApiResponse<FacultyDashboardData>>('/analytics/faculty-dashboard');
    return res.data;
  },

  async getStudentDashboard(): Promise<StudentDashboardData> {
    const res = await apiGet<ApiResponse<StudentDashboardData>>('/analytics/student-dashboard');
    return res.data;
  },

  // Analytics & Reports
  async getPerformanceMetrics(): Promise<Record<string, unknown>> {
    const res = await apiGet<ApiResponse<Record<string, unknown>>>('/analytics/performance');
    return res.data || {};
  },

  async getReportsAnalytics(): Promise<Record<string, unknown>> {
    const res = await apiGet<ApiResponse<Record<string, unknown>>>('/analytics/reports');
    return res.data || {};
  },

  async getGradeDistribution(): Promise<Array<Record<string, unknown>>> {
    const res = await apiGet<ApiResponse<Array<Record<string, unknown>>>>('/analytics/grades');
    return Array.isArray(res.data) ? res.data : [];
  },

  async getUsageStatistics(): Promise<Record<string, unknown>> {
    const res = await apiGet<ApiResponse<Record<string, unknown>>>('/analytics/usage');
    return res.data || {};
  },

  async getUserAnalytics(): Promise<Record<string, unknown>> {
    const res = await apiGet<ApiResponse<Record<string, unknown>>>('/analytics/users');
    return res.data || {};
  },

  async getProjectAnalytics(): Promise<Record<string, unknown>> {
    const res = await apiGet<ApiResponse<Record<string, unknown>>>('/analytics/projects');
    return res.data || {};
  },

  // Account Deletion Requests (Admin)
  async getDeletionRequests(): Promise<Array<Record<string, unknown>>> {
    const res = await apiGet<ApiResponse<Array<Record<string, unknown>>>>('/admin/deletion-requests');
    return Array.isArray(res.data) ? res.data : [];
  },

  async confirmDeletionRequest(id: string): Promise<ApiResponse<unknown>> {
    return apiPost(`/admin/deletion-requests/${id}/confirm`);
  },

  async rejectDeletionRequest(id: string, adminNotes = ''): Promise<ApiResponse<unknown>> {
    return apiPost(`/admin/deletion-requests/${id}/reject`, { adminNotes });
  },

  // Live Health Check
  async checkHealth(): Promise<{ ok: boolean; latencyMs: number; message: string }> {
    const started = Date.now();
    try {
      const res = await apiGet<ApiResponse<unknown>>('/health', { skipAuth: true });
      return {
        ok: res.success !== false,
        latencyMs: Date.now() - started,
        message: res.message || 'Health OK',
      };
    } catch {
      return {
        ok: false,
        latencyMs: Date.now() - started,
        message: 'Unable to reach API health endpoint',
      };
    }
  },

  // Audit Logs (Backend mounts at /api/v1/auditlogs)
  async getAuditLogs(params: Record<string, string | number> = {}): Promise<AuditLogEntry[]> {
    const res = await apiGet<ApiResponse<AuditLogEntry[]>>('/auditlogs', { params });
    if (Array.isArray(res.data)) return res.data;
    const nested = res.data as unknown as { logs?: AuditLogEntry[]; auditLogs?: AuditLogEntry[] };
    return nested?.logs || nested?.auditLogs || [];
  },

  // System Settings
  async getSystemSettings(): Promise<Record<string, unknown>> {
    const res = await apiGet<ApiResponse<Array<{ key: string; value: unknown }> | Record<string, unknown>>>('/settings');
    if (Array.isArray(res.data)) {
      const map: Record<string, unknown> = {};
      res.data.forEach((item) => {
        if (item.key) map[item.key] = item.value;
      });
      return map;
    }
    return (res.data as Record<string, unknown>) || {};
  },

  async bulkUpdateSystemSettings(settings: Record<string, unknown>): Promise<ApiResponse<unknown>> {
    return apiPut('/settings', settings);
  },

  // Backups
  async getBackups(): Promise<BackupEntry[]> {
    const res = await apiGet<ApiResponse<BackupEntry[]>>('/admin/backups');
    return Array.isArray(res.data) ? res.data : [];
  },

  async createBackup(payload: { name?: string; type?: string } = {}): Promise<ApiResponse<BackupEntry>> {
    return apiPost('/admin/backups', payload);
  },

  async restoreBackup(id: string): Promise<ApiResponse<null>> {
    return apiPost(`/admin/backups/${id}/restore`);
  },

  async deleteBackup(id: string): Promise<ApiResponse<null>> {
    return apiDelete(`/admin/backups/${id}`);
  },

  // Batch Operations
  async executeBatchOperation(payload: {
    operation: 'email' | 'notification' | 'export';
    selectedUsers: string[];
    message?: string;
  }): Promise<ApiResponse<null>> {
    return apiPost('/admin/batch-operation', payload);
  },

  // Help & Contact (Public)
  async getHelpOverview(): Promise<Record<string, unknown>> {
    const res = await apiGet<ApiResponse<Record<string, unknown>>>('/help/overview', {
      skipAuth: true,
    });
    return res.data || {};
  },

  async getHelpFaqs(): Promise<Array<{ question: string; answer: string; category?: string }>> {
    const res = await apiGet<ApiResponse<Array<{ question: string; answer: string; category?: string }>>>(
      '/help/faqs',
      { skipAuth: true }
    );
    return Array.isArray(res.data) ? res.data : [];
  },

  async getHelpGuide(): Promise<
    Array<{ id: number; title: string; sections: Array<{ title: string; content: string }> }>
  > {
    const res = await apiGet<
      ApiResponse<
        Array<{ id: number; title: string; sections: Array<{ title: string; content: string }> }>
      >
    >('/help/guide', { skipAuth: true });
    return Array.isArray(res.data) ? res.data : [];
  },

  async submitContactInquiry(payload: {
    name: string;
    email: string;
    subject: string;
    message: string;
  }): Promise<ApiResponse<null>> {
    return apiPost('/contact/inquiry', payload, { skipAuth: true });
  },

  async submitFeedback(payload: {
    name: string;
    email: string;
    rating: number;
    category: string;
    message: string;
  }): Promise<ApiResponse<null>> {
    return apiPost('/contact/feedback', payload, { skipAuth: true });
  },
};
