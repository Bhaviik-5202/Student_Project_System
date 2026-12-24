import { apiDelete, apiGet, apiPost, apiPut } from './api';
import { ApiResponse, Milestone, Sprint, Timeline } from '../types';

export const timelineService = {
  async getAll(): Promise<Timeline[]> {
    const res = await apiGet<ApiResponse<Timeline[]>>('/timelines');
    return Array.isArray(res.data) ? res.data : [];
  },

  async getByProject(projectId: string): Promise<Timeline | null> {
    const res = await apiGet<ApiResponse<Timeline | Timeline[]>>(
      `/timelines/project/${projectId}`
    );
    const payload = res.data;
    if (Array.isArray(payload)) {
      return payload.length > 0 ? payload[0] : null;
    }
    return payload && (payload._id || payload.id) ? payload : null;
  },

  async create(payload: {
    project: string;
    milestones?: Milestone[];
    sprints?: Sprint[];
  }): Promise<ApiResponse<Timeline>> {
    return apiPost('/timelines', payload);
  },

  async update(
    id: string,
    payload: { milestones?: Milestone[]; sprints?: Sprint[] }
  ): Promise<ApiResponse<Timeline>> {
    return apiPut(`/timelines/${id}`, payload);
  },

  async remove(id: string): Promise<ApiResponse<null>> {
    return apiDelete(`/timelines/${id}`);
  },
};
