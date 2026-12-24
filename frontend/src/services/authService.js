import api from '../utils/api';
import { LOCAL_STORAGE_KEYS, ROLES } from '../utils/constants';

/**
 * Authentication Service
 * Handles all authentication-related API calls and user state management
 */
const authService = {
  /**
   * Login user with email and password
   * @param {string} email - User email
   * @param {string} password - User password
   * @returns {Promise<Object>} Login response
   */
  login: async (email, password) => {
    try {
      const response = await api.post('/auth/login', { email, password });

      // The interceptor now returns the standardized object { success, message, data }
      if (response.success && response.data) {
        const { token, user } = response.data;
        localStorage.setItem(LOCAL_STORAGE_KEYS.TOKEN, token);
        localStorage.setItem(LOCAL_STORAGE_KEYS.USER, JSON.stringify(user));
        localStorage.setItem(LOCAL_STORAGE_KEYS.USER_ROLE, user.role);
      }

      return response;
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Login failed',
      };
    }
  },

  /**
   * Register new user
   * @param {Object} formData - Registration form data
   * @returns {Promise<Object>} Registration response
   */
  register: async (formData) => {
    try {
      return await api.post('/auth/register', formData);
    } catch (error) {
      return {
        success: false,
        message:
          error.response?.data?.message ||
          error.message ||
          'Registration failed',
      };
    }
  },

  validateEmail: async (email) => {
    try {
      return await api.post('/auth/validate-email', { email });
    } catch (error) {
      return {
        success: false,
        message:
          error.response?.data?.message ||
          error.message ||
          'Email validation failed',
      };
    }
  },

  verifyOTP: async (email, otp) => {
    try {
      const response = await api.post('/auth/verify-otp', { email, otp });
      if (response.success && response.data) {
        const { token, user } = response.data;
        localStorage.setItem(LOCAL_STORAGE_KEYS.TOKEN, token);
        localStorage.setItem(LOCAL_STORAGE_KEYS.USER, JSON.stringify(user));
        localStorage.setItem(LOCAL_STORAGE_KEYS.USER_ROLE, user.role);
      }
      return response;
    } catch (error) {
      return {
        success: false,
        message:
          error.response?.data?.message ||
          error.message ||
          'Verification failed',
      };
    }
  },

  resendOTP: async (email) => {
    try {
      return await api.post('/auth/resend-otp', { email });
    } catch (error) {
      return {
        success: false,
        message:
          error.response?.data?.message ||
          error.message ||
          'Failed to resend code',
      };
    }
  },

  /**
   * Logout user
   */
  logout: () => {
    localStorage.removeItem(LOCAL_STORAGE_KEYS.TOKEN);
    localStorage.removeItem(LOCAL_STORAGE_KEYS.USER);
    localStorage.removeItem(LOCAL_STORAGE_KEYS.USER_ROLE);
    localStorage.removeItem(LOCAL_STORAGE_KEYS.REFRESH_TOKEN);
  },

  /**
   * Get current logged-in user
   * @returns {Object|null} Current user object or null
   */
  getCurrentUser: () => {
    const user = localStorage.getItem(LOCAL_STORAGE_KEYS.USER);
    return user ? JSON.parse(user) : null;
  },

  /**
   * Get authentication token
   * @returns {string|null} Auth token or null
   */
  getToken: () => {
    return localStorage.getItem(LOCAL_STORAGE_KEYS.TOKEN);
  },

  /**
   * Get refresh token
   * @returns {string|null} Refresh token or null
   */
  getRefreshToken: () => {
    return localStorage.getItem(LOCAL_STORAGE_KEYS.REFRESH_TOKEN);
  },

  /**
   * Check if token is valid
   * @param {string} token - Token to validate
   * @returns {boolean} True if token is valid
   */
  isTokenValid: (token) => {
    if (!token) return false;
    try {
      // Decode JWT token (basic check)
      const parts = token.split('.');
      if (parts.length !== 3) return false;
      const decoded = JSON.parse(atob(parts[1]));
      // Check if token is expired
      if (decoded.exp) {
        return decoded.exp * 1000 > Date.now();
      }
      return true;
    } catch (error) {
      console.error('Token validation error:', error);
      return false;
    }
  },

  /**
   * Check if user is authenticated
   * @returns {boolean} True if user has valid token
   */
  isAuthenticated: () => {
    const token = localStorage.getItem(LOCAL_STORAGE_KEYS.TOKEN);
    return !!token && authService.isTokenValid(token);
  },

  /**
   * Check if user has specific role
   * @param {string|Array} role - Role(s) to check
   * @returns {boolean} True if user has the role
   */
  hasRole: (role) => {
    const userRole = localStorage.getItem(LOCAL_STORAGE_KEYS.USER_ROLE);
    if (!userRole) return false;
    if (Array.isArray(role)) {
      return role.includes(userRole);
    }
    return userRole === role;
  },

  /**
   * Check if user has specific permission
   * @param {string} userRole - User role
   * @param {string} permission - Permission to check
   * @returns {boolean} True if user has the permission
   */
  hasPermission: (userRole, permission) => {
    // Define role-based permissions
    const rolePermissions = {
      [ROLES.ADMIN]: [
        'view_all_projects',
        'create_project',
        'edit_project',
        'delete_project',
        'view_all_students',
        'manage_users',
        'view_reports',
        'export_data',
      ],
      [ROLES.FACULTY]: [
        'view_assigned_projects',
        'view_assigned_students',
        'create_project',
        'edit_assigned_project',
        'view_reports',
        'schedule_meetings',
      ],
      [ROLES.STUDENT]: [
        'view_assigned_projects',
        'submit_project',
        'view_meetings',
        'view_grades',
        'edit_profile',
      ],
    };

    return rolePermissions[userRole]?.includes(permission) || false;
  },

  /**
   * Get user profile from backend
   * @returns {Promise<Object>} Profile response
   */
  getProfile: async () => {
    try {
      const response = await api.get('/auth/profile');
      if (response.success && response.data) {
        localStorage.setItem(
          LOCAL_STORAGE_KEYS.USER,
          JSON.stringify(response.data)
        );
      }
      return response;
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to fetch profile',
      };
    }
  },

  /**
   * Update user profile
   * @param {Object} userData - Updated user data
   * @returns {Promise<Object>} Update response
   */
  updateProfile: async (userData) => {
    try {
      // If we are sending a file, userData will be FormData.
      // Axios automatically sets headers for FormData.
      const response = await api.put('/auth/profile', userData);
      if (response.success && response.data) {
        localStorage.setItem(
          LOCAL_STORAGE_KEYS.USER,
          JSON.stringify(response.data)
        );
      }
      return response;
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Update failed',
      };
    }
  },

  /**
   * Change user password
   * @param {string} currentPassword - Current password
   * @param {string} newPassword - New password
   * @returns {Promise<Object>} Change password response
   */
  changePassword: async (currentPassword, newPassword) => {
    try {
      return await api.post('/auth/change-password', {
        currentPassword,
        newPassword,
      });
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Password change failed',
      };
    }
  },

  /**
   * Refresh authentication token
   * @returns {Promise<Object>} Refresh response
   */
  refreshToken: async () => {
    try {
      const refreshToken = authService.getRefreshToken();
      if (!refreshToken) {
        return { success: false, message: 'No refresh token available' };
      }

      const response = await api.post('/auth/refresh-token', {
        refreshToken,
      });

      if (response.success && response.data) {
        const { token, refreshToken: newRefreshToken } = response.data;
        if (token) {
          localStorage.setItem(LOCAL_STORAGE_KEYS.TOKEN, token);
        }
        if (newRefreshToken) {
          localStorage.setItem(
            LOCAL_STORAGE_KEYS.REFRESH_TOKEN,
            newRefreshToken
          );
        }
      }

      return response;
    } catch (error) {
      localStorage.removeItem(LOCAL_STORAGE_KEYS.TOKEN);
      localStorage.removeItem(LOCAL_STORAGE_KEYS.REFRESH_TOKEN);
      return {
        success: false,
        message: error.response?.data?.message || 'Token refresh failed',
      };
    }
  },

  /**
   * Request password reset
   * @param {string} email - User email
   * @returns {Promise<Object>} Reset request response
   */
  requestPasswordReset: async (email) => {
    try {
      return await api.post('/auth/forgot-password', { email });
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Request failed',
      };
    }
  },

  /**
   * Reset password with token
   * @param {string} token - Reset token
   * @param {string} newPassword - New password
   * @returns {Promise<Object>} Reset response
   */
  resetPassword: async (token, newPassword) => {
    try {
      return await api.post('/auth/reset-password', {
        token,
        password: newPassword,
      });
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Reset failed',
      };
    }
  },
  /**
   * Update current user settings
   * @param {Object} settings - Settings object to update
   * @returns {Promise<Object>} Update response
   */
  updateSettings: async (settings) => {
    try {
      const response = await api.patch('/auth/settings', settings);
      if (response.success && response.data) {
        const user = JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEYS.USER));
        const updatedUser = { ...user, settings: response.data };
        localStorage.setItem(
          LOCAL_STORAGE_KEYS.USER,
          JSON.stringify(updatedUser)
        );
      }
      return response;
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Settings update failed',
      };
    }
  },

  /**
   * Delete current user account (legacy immediate endpoint)
   * @returns {Promise<Object>} Delete response
   */
  deleteAccount: async () => {
    try {
      const response = await api.delete('/auth/account');
      if (response.success) {
        authService.logout();
      }
      return response;
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Account deletion failed',
      };
    }
  },

  /**
   * Get current user's account deletion request status
   */
  getDeletionRequestStatus: async () => {
    try {
      return await api.get('/auth/deletion-request');
    } catch (error) {
      return {
        success: false,
        message:
          error.response?.data?.message || 'Failed to load deletion status',
      };
    }
  },

  /**
   * Verify current password securely against backend
   */
  verifyPassword: async (password) => {
    try {
      return await api.post('/auth/verify-password', { password });
    } catch (error) {
      return {
        success: false,
        message:
          error.response?.data?.message || 'Current password is incorrect',
        data: { valid: false },
      };
    }
  },

  /**
   * Submit authenticated permanent account deletion request
   */
  submitDeletionRequest: async ({
    password,
    confirmationText,
    reason,
    reasonCategory,
    source = 'in_app',
  }) => {
    try {
      return await api.post('/auth/deletion-request', {
        password,
        confirmationText,
        reason,
        reasonCategory,
        source,
      });
    } catch (error) {
      return {
        success: false,
        message:
          error.response?.data?.message || 'Failed to submit deletion request',
        data: error.response?.data?.data || null,
      };
    }
  },

  /**
   * Cancel current user's pending account deletion request
   */
  cancelDeletionRequest: async () => {
    try {
      return await api.delete('/auth/deletion-request');
    } catch (error) {
      return {
        success: false,
        message:
          error.response?.data?.message || 'Failed to cancel deletion request',
      };
    }
  },

  /**
   * Public web deletion: send 6-digit email OTP (no login required)
   */
  sendPublicDeletionOtp: async (email) => {
    try {
      return await api.post('/auth/deletion-request/public/send-otp', { email });
    } catch (error) {
      return {
        success: false,
        message:
          error.response?.data?.message || 'Failed to send verification code',
      };
    }
  },

  /**
   * Public web deletion: submit request with email + password or OTP
   */
  submitPublicDeletionRequest: async ({
    email,
    password,
    otp,
    confirmationText,
    reason,
  }) => {
    try {
      return await api.post('/auth/deletion-request/public', {
        email,
        password,
        otp,
        confirmationText,
        reason,
      });
    } catch (error) {
      return {
        success: false,
        message:
          error.response?.data?.message || 'Failed to submit deletion request',
        data: error.response?.data?.data || null,
      };
    }
  },

  /**
   * Public web deletion: check status with email + password or OTP
   */
  checkPublicDeletionStatus: async ({ email, password, otp }) => {
    try {
      return await api.post('/auth/deletion-request/public/status', {
        email,
        password,
        otp,
      });
    } catch (error) {
      return {
        success: false,
        message:
          error.response?.data?.message || 'Failed to check deletion status',
      };
    }
  },

  /**
   * Public web deletion: cancel pending request with email + password or OTP
   */
  cancelPublicDeletionRequest: async ({ email, password, otp }) => {
    try {
      return await api.post('/auth/deletion-request/public/cancel', {
        email,
        password,
        otp,
      });
    } catch (error) {
      return {
        success: false,
        message:
          error.response?.data?.message || 'Failed to cancel deletion request',
      };
    }
  },
};

export default authService;
