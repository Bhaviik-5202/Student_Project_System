export const ROLE_COMBINATIONS = Object.freeze({
  ALL: ['admin', 'faculty', 'student'],
  ADMIN_ONLY: ['admin'],
  FACULTY_ONLY: ['faculty'],
  STUDENT_ONLY: ['student'],
  ADMIN_FACULTY: ['admin', 'faculty'],
  FACULTY_STUDENT: ['faculty', 'student'],
  STAFF_ADMIN: ['admin', 'faculty'],
});

export const SUPER_ADMIN_EMAIL = 'er.bhavik5202@gmail.com';

export const isAdminOrSuperAdmin = (user) => {
  if (!user) return false;
  const role = String(user.role || '')
    .toLowerCase()
    .trim();
  const email = String(user.email || '')
    .toLowerCase()
    .trim();
  return (
    role === 'admin' ||
    role === 'super_admin' ||
    role === 'superadmin' ||
    email === SUPER_ADMIN_EMAIL
  );
};
