import { apiDelete, apiGet, apiPost, apiPut } from './api';
import { ApiResponse, StaffRecord, StudentRecord, User } from '../types';

function extractList<T>(res: ApiResponse<T[] | Record<string, unknown>>, nestedKey: string): T[] {
  if (Array.isArray(res.data)) return res.data;
  const obj = res.data as Record<string, unknown> | undefined;
  if (obj && Array.isArray(obj[nestedKey])) {
    return obj[nestedKey] as T[];
  }
  return [];
}

export const peopleService = {
  // Students (Admin & Faculty read; Admin write)
  async getAllStudents(): Promise<StudentRecord[]> {
    const res = await apiGet<ApiResponse<StudentRecord[]>>('/students');
    return extractList<StudentRecord>(res, 'students');
  },

  async createStudent(
    payload: Partial<StudentRecord> & { password?: string; admissionYear?: string }
  ): Promise<ApiResponse<StudentRecord>> {
    return apiPost('/students', payload);
  },

  async updateStudent(id: string, payload: Partial<StudentRecord>): Promise<ApiResponse<StudentRecord>> {
    return apiPut(`/students/${id}`, payload);
  },

  async deleteStudent(id: string): Promise<ApiResponse<null>> {
    return apiDelete(`/students/${id}`);
  },

  // Staff / Faculty (Admin & Faculty read; Admin write)
  async getAllStaff(): Promise<StaffRecord[]> {
    const res = await apiGet<ApiResponse<StaffRecord[]>>('/staff');
    return extractList<StaffRecord>(res, 'staff');
  },

  async createStaff(
    payload: Partial<StaffRecord> & { password?: string }
  ): Promise<ApiResponse<StaffRecord>> {
    return apiPost('/staff', payload);
  },

  async updateStaff(id: string, payload: Partial<StaffRecord>): Promise<ApiResponse<StaffRecord>> {
    return apiPut(`/staff/${id}`, payload);
  },

  async deleteStaff(id: string): Promise<ApiResponse<null>> {
    return apiDelete(`/staff/${id}`);
  },

  // Users (Admin only)
  async getAllUsers(params: Record<string, string | number> = {}): Promise<User[]> {
    const res = await apiGet<ApiResponse<User[]>>('/users', { params });
    return extractList<User>(res, 'users');
  },

  async createUser(payload: Partial<User> & { password: string }): Promise<ApiResponse<User>> {
    return apiPost('/users', payload);
  },

  async updateUser(id: string, payload: Partial<User> & { password?: string }): Promise<ApiResponse<User>> {
    return apiPut(`/users/${id}`, payload);
  },

  async deleteUser(id: string): Promise<ApiResponse<null>> {
    return apiDelete(`/users/${id}`);
  },
};
