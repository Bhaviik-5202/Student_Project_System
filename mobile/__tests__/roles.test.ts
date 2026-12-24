import { hasPermission, hasRole, ROLE_COMBINATIONS, ROLES } from '../src/config/roles';

describe('Role-Based Access Control (RBAC)', () => {
  test('Admin has full administrative and project permissions', () => {
    expect(hasRole(ROLES.ADMIN, ROLE_COMBINATIONS.ADMIN_ONLY)).toBe(true);
    expect(hasPermission('admin', 'create_project')).toBe(true);
    expect(hasPermission('admin', 'delete_project')).toBe(true);
    expect(hasPermission('admin', 'manage_users')).toBe(true);
    expect(hasPermission('admin', 'assign_guide')).toBe(true);
    expect(hasPermission('admin', 'upload_resource')).toBe(true);
    expect(hasPermission('admin', 'view_audit_logs')).toBe(true);
    expect(hasPermission('admin', 'manage_backups')).toBe(true);
  });

  test('Faculty cannot access Admin-only actions or screens', () => {
    expect(hasRole('faculty', ROLE_COMBINATIONS.ADMIN_ONLY)).toBe(false);
    expect(hasRole('faculty', ROLE_COMBINATIONS.ADMIN_FACULTY)).toBe(true);
    expect(hasPermission('faculty', 'create_project')).toBe(false);
    expect(hasPermission('faculty', 'edit_project')).toBe(false);
    expect(hasPermission('faculty', 'manage_users')).toBe(false);
    expect(hasPermission('faculty', 'manage_students')).toBe(false);
    expect(hasPermission('faculty', 'view_students')).toBe(true);
    expect(hasPermission('faculty', 'view_audit_logs')).toBe(false);
    expect(hasPermission('faculty', 'update_project_progress')).toBe(false);
    expect(hasPermission('faculty', 'attach_project_file')).toBe(true);
    expect(hasPermission('faculty', 'remove_project_file')).toBe(false);
    expect(hasPermission('faculty', 'review_project')).toBe(true);
    expect(hasPermission('faculty', 'schedule_meeting')).toBe(false);
    expect(hasPermission('faculty', 'edit_meeting')).toBe(false);
    expect(hasPermission('faculty', 'delete_meeting')).toBe(false);
  });

  test('Student is strictly scoped to student permissions', () => {
    expect(hasRole('student', ROLE_COMBINATIONS.ADMIN_ONLY)).toBe(false);
    expect(hasRole('student', ROLE_COMBINATIONS.ADMIN_FACULTY)).toBe(false);
    expect(hasRole('student', ROLE_COMBINATIONS.ALL)).toBe(true);
    expect(hasPermission('student', 'attach_project_file')).toBe(false);
    expect(hasPermission('student', 'review_project')).toBe(true);
    expect(hasPermission('student', 'schedule_meeting')).toBe(false);
    expect(hasPermission('student', 'delete_project')).toBe(false);
    expect(hasPermission('student', 'view_students')).toBe(false);
  });

  test('Unauthenticated / null roles are denied all permissions', () => {
    expect(hasRole(null, ROLE_COMBINATIONS.ALL)).toBe(false);
    expect(hasPermission(undefined, 'attach_project_file')).toBe(false);
  });
});
