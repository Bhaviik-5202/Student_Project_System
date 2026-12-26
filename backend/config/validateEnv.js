// Set safe defaults if core environment variables are not provided
if (!process.env.MONGO_URI) {
  process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/student_projects_db';
}

if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET =
    'dev-secret-key-student-project-management-system-2026';
}

// Provide defaults for Super Admin credentials (never hardcode real passwords in source control)
process.env.SUPER_ADMIN_EMAIL =
  process.env.SUPER_ADMIN_EMAIL ||
  process.env.ADMIN_EMAIL ||
  'er.bhavik5202@gmail.com';
process.env.SUPER_ADMIN_PASSWORD =
  process.env.SUPER_ADMIN_PASSWORD ||
  process.env.ADMIN_PASSWORD ||
  '';
process.env.ADMIN_EMAIL = process.env.SUPER_ADMIN_EMAIL;
process.env.ADMIN_PASSWORD = process.env.SUPER_ADMIN_PASSWORD;

if (process.env.NODE_ENV === 'production' && !process.env.SUPER_ADMIN_PASSWORD) {
  throw new Error(
    'FATAL: A SUPER_ADMIN_PASSWORD environment variable is required in production!'
  );
}

// Provide defaults for others if missing (especially for tests/dev)
process.env.PORT = process.env.PORT || '5000';
process.env.NODE_ENV = process.env.NODE_ENV || 'development';
process.env.CORS_ORIGIN =
  process.env.CORS_ORIGIN ||
  (process.env.NODE_ENV === 'production'
    ? 'https://student-project-system-beta.vercel.app'
    : '*');

// Ensure FRONTEND_URL is properly configured for reset password links
let frontendUrl = process.env.FRONTEND_URL || process.env.CLIENT_URL;

if (!frontendUrl || frontendUrl.includes('localhost') || frontendUrl.includes('127.0.0.1')) {
  frontendUrl = 'https://student-project-system-beta.vercel.app';
}

process.env.FRONTEND_URL = frontendUrl.replace(/\/$/, '');

if (
  process.env.NODE_ENV === 'production' &&
  process.env.JWT_SECRET ===
    'dev-secret-key-student-project-management-system-2026'
) {
  throw new Error(
    'FATAL: A custom JWT_SECRET environment variable is required in production!'
  );
}
