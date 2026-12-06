import { UserRole } from '../types';

export const ROLES: Record<'ADMIN' | 'FACULTY' | 'STUDENT', UserRole> = {
  ADMIN: 'admin',
  FACULTY: 'faculty',
  STUDENT: 'student',
};

export const ROLE_COMBINATIONS = {
  ALL: ['admin', 'faculty', 'student'] as UserRole[],
  ADMIN_ONLY: ['admin'] as UserRole[],
  FACULTY_ONLY: ['faculty'] as UserRole[],
  STUDENT_ONLY: ['student'] as UserRole[],
  ADMIN_FACULTY: ['admin', 'faculty'] as UserRole[],
  FACULTY_STUDENT: ['faculty', 'student'] as UserRole[],
};

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Administrator',
  faculty: 'Faculty Guide',
  student: 'Student',
};

export type AppPermission =
  | 'view_admin_dashboard'
  | 'manage_users'
  | 'manage_staff'
  | 'manage_students'
  | 'view_students'
  | 'create_project'
  | 'edit_project'
  | 'delete_project'
  | 'archive_project'
  | 'assign_guide'
  | 'assign_students'
  | 'update_project_progress'
  | 'review_project'
  | 'attach_project_file'
  | 'remove_project_file'
  | 'manage_project_types'
  | 'schedule_meeting'
  | 'edit_meeting'
  | 'delete_meeting'
  | 'upload_resource'
  | 'edit_resource'
  | 'delete_resource'
  | 'manage_timelines'
  | 'view_analytics'
  | 'view_audit_logs'
  | 'manage_settings'
  | 'manage_backups'
  | 'batch_operations';

const ROLE_PERMISSIONS: Record<UserRole, AppPermission[]> = {
  admin: [
    'view_admin_dashboard',
    'manage_users',
    'manage_staff',
    'manage_students',
    'view_students',
    'create_project',
    'edit_project',
    'delete_project',
    'archive_project',
    'assign_guide',
    'assign_students',
    'update_project_progress',
    'review_project',
    'attach_project_file',
    'remove_project_file',
    'manage_project_types',
    'schedule_meeting',
    'edit_meeting',
    'delete_meeting',
    'upload_resource',
    'edit_resource',
    'delete_resource',
    'manage_timelines',
    'view_analytics',
    'view_audit_logs',
    'manage_settings',
    'manage_backups',
    'batch_operations',
  ],
  faculty: [
    'view_students',
    'update_project_progress',
    'review_project',
    'attach_project_file',
    'remove_project_file',
    'schedule_meeting',
    'edit_meeting',
    'manage_timelines',
  ],
  student: ['attach_project_file'],
};

export function hasRole(role: UserRole | undefined | null, allowed: UserRole[]): boolean {
  if (!role) return false;
  return allowed.includes(role);
}

export function hasPermission(
  role: UserRole | undefined | null,
  permission: AppPermission
): boolean {
  if (!role) return false;
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}
