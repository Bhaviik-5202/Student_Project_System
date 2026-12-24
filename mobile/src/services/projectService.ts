import { apiDelete, apiGet, apiPatch, apiPost, apiPut } from './api';
import {
  ApiResponse,
  Project,
  ProjectDepartmentOption,
  ProjectType,
  User,
} from '../types';

export interface ProjectListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  category?: string;
  projectType?: string;
  department?: string;
  semester?: string;
  academicYear?: string;
  isArchived?: boolean;
  sort?: string;
  guide?: string;
}

export const projectService = {
  async getProjectOptions(): Promise<ProjectDepartmentOption[]> {
    const res = await apiGet<ApiResponse<ProjectDepartmentOption[]>>('/projects/options');
    return Array.isArray(res.data) ? res.data : [];
  },

  async getProjectOptionsWithMeta(): Promise<{
    options: ProjectDepartmentOption[];
    meta: {
      departments?: string[];
      categories?: string[];
      projectTypes?: string[];
      semesters?: string[];
      academicYears?: string[];
      statuses?: string[];
    } | null;
  }> {
    const res = await apiGet<ApiResponse<ProjectDepartmentOption[]>>('/projects/options');
    return {
      options: Array.isArray(res.data) ? res.data : [],
      meta: (res.meta as {
        departments?: string[];
        categories?: string[];
        projectTypes?: string[];
        semesters?: string[];
        academicYears?: string[];
        statuses?: string[];
      } | undefined) || null,
    };
  },

  async getProjectStats(): Promise<Record<string, unknown>> {
    const res = await apiGet<ApiResponse<Record<string, unknown>>>('/projects/stats');
    return (res.data as Record<string, unknown>) || {};
  },

  async getAllProjects(params: ProjectListParams = {}): Promise<{
    projects: Project[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    const query: Record<string, string | number | boolean> = {};
    if (params.page) query.page = params.page;
    if (params.limit) query.limit = params.limit;
    if (params.search) query.search = params.search;
    if (params.status && params.status !== 'All') query.status = params.status;
    if (params.category && params.category !== 'All') query.category = params.category;
    if (params.projectType && params.projectType !== 'All') query.projectType = params.projectType;
    if (params.department && params.department !== 'All') query.department = params.department;
    if (params.semester && params.semester !== 'All') query.semester = params.semester;
    if (params.academicYear && params.academicYear !== 'All') query.academicYear = params.academicYear;
    if (params.isArchived !== undefined) query.isArchived = params.isArchived;
    if (params.sort) query.sort = params.sort;
    if (params.guide) query.guide = params.guide;

    const res = await apiGet<ApiResponse<Project[]>>('/projects', { params: query });
    const list = Array.isArray(res.data) ? res.data : [];
    const metaPag = (res.meta?.pagination || res.pagination) as
      | { total?: number; page?: number; totalPages?: number }
      | undefined;

    return {
      projects: list,
      total: metaPag?.total ?? list.length,
      page: metaPag?.page ?? (params.page || 1),
      totalPages: metaPag?.totalPages ?? 1,
    };
  },

  async getProjectById(idOrSlug: string): Promise<Project> {
    const res = await apiGet<ApiResponse<Project>>(`/projects/${idOrSlug}`);
    return res.data;
  },

  async createProject(payload: Partial<Project>): Promise<Project> {
    const res = await apiPost<ApiResponse<Project>>('/projects', payload);
    return res.data;
  },

  async updateProject(idOrSlug: string, payload: Partial<Project>): Promise<Project> {
    const res = await apiPut<ApiResponse<Project>>(`/projects/${idOrSlug}`, payload);
    return res.data;
  },

  async deleteProject(idOrSlug: string): Promise<ApiResponse<null>> {
    return apiDelete(`/projects/${idOrSlug}`);
  },

  async archiveProject(idOrSlug: string): Promise<Project> {
    const res = await apiPatch<ApiResponse<Project>>(`/projects/${idOrSlug}/archive`);
    return res.data;
  },

  async restoreProject(idOrSlug: string): Promise<Project> {
    const res = await apiPatch<ApiResponse<Project>>(`/projects/${idOrSlug}/restore`);
    return res.data;
  },

  async assignStudents(idOrSlug: string, studentIds: string[]): Promise<Project> {
    const res = await apiPut<ApiResponse<Project>>(`/projects/${idOrSlug}/students`, {
      studentIds,
    });
    return res.data;
  },

  async assignGuide(idOrSlug: string, guideId: string | null): Promise<Project> {
    const res = await apiPut<ApiResponse<Project>>(`/projects/${idOrSlug}/guide`, {
      guideId,
    });
    return res.data;
  },

  async updateProgress(
    idOrSlug: string,
    payload: { progress: number; status?: string; note?: string }
  ): Promise<Project> {
    const res = await apiPatch<ApiResponse<Project>>(`/projects/${idOrSlug}/progress`, payload);
    return res.data;
  },

  async addProjectFile(
    idOrSlug: string,
    fileData: FormData | { name: string; url: string; fileType?: string; size?: string }
  ): Promise<Project> {
    const isFormData = typeof FormData !== 'undefined' && fileData instanceof FormData;
    const res = await apiPost<ApiResponse<Project>>(`/projects/${idOrSlug}/files`, fileData, {
      headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : undefined,
      timeout: isFormData ? 60000 : undefined,
    });
    return res.data;
  },

  async removeProjectFile(idOrSlug: string, fileId: string): Promise<Project> {
    const res = await apiDelete<ApiResponse<Project>>(`/projects/${idOrSlug}/files/${fileId}`);
    return res.data;
  },

  async addProjectReview(
    idOrSlug: string,
    reviewData: { rating: number; comment: string; milestone?: string }
  ): Promise<Project> {
    const res = await apiPost<ApiResponse<Project>>(`/projects/${idOrSlug}/reviews`, reviewData);
    return res.data;
  },

  async getActiveStudents(search = ''): Promise<User[]> {
    const res = await apiGet<ApiResponse<User[]>>('/projects/students/active', {
      params: { search },
    });
    return Array.isArray(res.data) ? res.data : [];
  },

  async getActiveFaculty(search = ''): Promise<User[]> {
    const res = await apiGet<ApiResponse<User[]>>('/projects/faculty/active', {
      params: { search },
    });
    return Array.isArray(res.data) ? res.data : [];
  },

  async getProjectGroups(): Promise<Project[]> {
    const res = await apiGet<ApiResponse<Project[]>>('/projects/groups');
    return Array.isArray(res.data) ? res.data : [];
  },

  async getProjectTypes(): Promise<ProjectType[]> {
    const res = await apiGet<ApiResponse<ProjectType[]>>('/projects/types');
    return Array.isArray(res.data) ? res.data : [];
  },

  async createProjectType(payload: Partial<ProjectType>): Promise<ProjectType> {
    const res = await apiPost<ApiResponse<ProjectType>>('/projects/types', payload);
    return res.data;
  },

  async updateProjectType(id: string, payload: Partial<ProjectType>): Promise<ProjectType> {
    const res = await apiPut<ApiResponse<ProjectType>>(`/projects/types/${id}`, payload);
    return res.data;
  },

  async deleteProjectType(id: string): Promise<ApiResponse<null>> {
    return apiDelete(`/projects/types/${id}`);
  },
};
