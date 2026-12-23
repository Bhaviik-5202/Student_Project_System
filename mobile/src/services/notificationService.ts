import { apiDelete, apiGet, apiPatch, apiPost } from './api';
import { ApiResponse, AppNotification } from '../types';

export const notificationService = {
  async getAll(limit = 50, page = 1): Promise<AppNotification[]> {
    const res = await apiGet<ApiResponse<AppNotification[]>>('/notifications', {
      params: { limit, page },
    });
    if (Array.isArray(res.data)) return res.data;
    const nested = res.data as unknown as { notifications?: AppNotification[] };
    return Array.isArray(nested?.notifications) ? nested.notifications : [];
  },

  async getUnread(): Promise<AppNotification[]> {
    const res = await apiGet<ApiResponse<AppNotification[]>>('/notifications/unread');
    return Array.isArray(res.data) ? res.data : [];
  },

  async create(payload: {
    user: string;
    message: string;
    type?: 'info' | 'success' | 'warning' | 'error';
  }): Promise<ApiResponse<AppNotification>> {
    return apiPost('/notifications', payload);
  },

  async markAsRead(id: string): Promise<ApiResponse<AppNotification>> {
    return apiPatch(`/notifications/${id}/read`);
  },

  async markAllAsRead(): Promise<ApiResponse<null>> {
    return apiPatch('/notifications/mark-all-read');
  },

  async deleteNotification(id: string): Promise<ApiResponse<null>> {
    return apiDelete(`/notifications/${id}`);
  },

  async clearAll(): Promise<ApiResponse<null>> {
    return apiDelete('/notifications/clear-all');
  },
};
