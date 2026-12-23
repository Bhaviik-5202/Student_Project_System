import { apiDelete, apiGet, apiPost, apiPut } from './api';
import { ApiResponse, Meeting } from '../types';

export const meetingService = {
  async getAllMeetings(params: Record<string, string | number> = {}): Promise<Meeting[]> {
    const res = await apiGet<ApiResponse<Meeting[]>>('/meetings', { params });
    return Array.isArray(res.data) ? res.data : [];
  },

  async getMeetingById(id: string): Promise<Meeting> {
    const res = await apiGet<ApiResponse<Meeting>>(`/meetings/${id}`);
    return res.data;
  },

  async createMeeting(payload: Partial<Meeting>): Promise<ApiResponse<Meeting>> {
    return apiPost('/meetings', payload);
  },

  async updateMeeting(id: string, payload: Partial<Meeting>): Promise<ApiResponse<Meeting>> {
    return apiPut(`/meetings/${id}`, payload);
  },

  async deleteMeeting(id: string): Promise<ApiResponse<null>> {
    return apiDelete(`/meetings/${id}`);
  },

  async joinMeeting(id: string): Promise<ApiResponse<Meeting>> {
    return apiPost(`/meetings/${id}/join`);
  },
};
