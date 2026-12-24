import api from '../utils/api';

const adminService = {
  getBackups: async () => {
    try {
      return await api.get('/admin/backups');
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to fetch backups',
        data: [],
      };
    }
  },

  createBackup: async (backupData = {}) => {
    try {
      return await api.post('/admin/backups', backupData);
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to create backup',
      };
    }
  },

  restoreBackup: async (backupId) => {
    try {
      return await api.post(`/admin/backups/${backupId}/restore`);
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to restore backup',
      };
    }
  },

  deleteBackup: async (backupId) => {
    try {
      return await api.delete(`/admin/backups/${backupId}`);
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to delete backup',
      };
    }
  },

  getUsers: async (params = {}) => {
    try {
      return await api.get('/admin/users', { params });
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to fetch users',
        data: [],
      };
    }
  },

  getDeletionRequests: async (params = {}) => {
    try {
      return await api.get('/admin/deletion-requests', { params });
    } catch (error) {
      return {
        success: false,
        message:
          error.response?.data?.message || 'Failed to fetch deletion requests',
        data: { requests: [], pendingCount: 0, graceDays: 7 },
      };
    }
  },

  confirmDeletionRequest: async (requestId, adminNotes = '') => {
    try {
      return await api.post(`/admin/deletion-requests/${requestId}/confirm`, {
        adminNotes,
      });
    } catch (error) {
      return {
        success: false,
        message:
          error.response?.data?.message ||
          'Failed to confirm account deletion',
      };
    }
  },

  rejectDeletionRequest: async (requestId, adminNotes = '') => {
    try {
      return await api.post(`/admin/deletion-requests/${requestId}/reject`, {
        adminNotes,
      });
    } catch (error) {
      return {
        success: false,
        message:
          error.response?.data?.message ||
          'Failed to reject account deletion request',
      };
    }
  },
};

export default adminService;
