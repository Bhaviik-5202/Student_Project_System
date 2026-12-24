/**
 * Admin Service
 * Business logic layer for administrative tasks like roles, permissions,
 * real MongoDB snapshot backups/restores, and batch operations.
 */
const mongoose = require('mongoose');
const Backup = require('../models/backup.model');
const userRepository = require('../repositories/user.repository');
const auditLogService = require('./auditlog.service');
const notificationService = require('./notification.service');

const BACKUP_COLLECTIONS = [
  'users',
  'students',
  'staff',
  'projects',
  'projecttypes',
  'meetings',
  'timelines',
  'resources',
  'settings',
  'enrollmentcounters',
];

function getEJSON() {
  return mongoose.mongo?.BSON?.EJSON || null;
}

function formatBytes(bytes) {
  const num = Number(bytes) || 0;
  if (num >= 1024 * 1024) return `${(num / (1024 * 1024)).toFixed(2)} MB`;
  if (num >= 1024) return `${Math.max(1, Math.round(num / 1024))} KB`;
  return `${num} B`;
}

function serializeSnapshot(obj) {
  const ejson = getEJSON();
  if (ejson && typeof ejson.stringify === 'function') {
    return ejson.stringify(obj, { relaxed: false });
  }
  return JSON.stringify(obj);
}

function parseSnapshot(raw) {
  const ejson = getEJSON();
  if (ejson && typeof ejson.parse === 'function') {
    return ejson.parse(raw, { relaxed: false });
  }
  return JSON.parse(raw);
}

function formatBackupDoc(doc) {
  const plain = doc.toObject ? doc.toObject() : doc;
  return {
    id: String(plain._id),
    _id: String(plain._id),
    name: plain.name,
    type: plain.type,
    status: plain.status || 'Completed',
    sizeBytes: plain.sizeBytes || 0,
    size: plain.size || formatBytes(plain.sizeBytes || 0),
    totalDocuments: plain.totalDocuments || 0,
    collections: Array.isArray(plain.collections) ? plain.collections : [],
    date: plain.createdAt ? new Date(plain.createdAt).toLocaleString() : '',
    createdAt: plain.createdAt,
    restoredAt: plain.restoredAt || null,
  };
}

const adminService = {
  /**
   * Get system roles
   */
  getRoles: async () => {
    try {
      const roles = [
        {
          id: '1',
          name: 'Admin',
          description: 'Full system access',
          users: await userRepository.count({ role: 'admin' }),
        },
        {
          id: '2',
          name: 'Faculty',
          description: 'Project and student management',
          users: await userRepository.count({ role: 'faculty' }),
        },
        {
          id: '3',
          name: 'Student',
          description: 'Project participation and submissions',
          users: await userRepository.count({ role: 'student' }),
        },
      ];
      return { success: true, data: roles };
    } catch (error) {
      return { success: false, message: error.message };
    }
  },

  /**
   * Get permissions for a specific role
   */
  getPermissions: async (roleName) => {
    try {
      const permissions = {
        admin: {
          userManagement: true,
          projectManagement: true,
          courseManagement: true,
          systemSettings: true,
          reporting: true,
          backupRestore: true,
        },
        faculty: {
          userManagement: false,
          projectManagement: true,
          courseManagement: true,
          systemSettings: false,
          reporting: true,
          backupRestore: false,
        },
        student: {
          userManagement: false,
          projectManagement: true,
          courseManagement: false,
          systemSettings: false,
          reporting: false,
          backupRestore: false,
        },
      };
      return { success: true, data: permissions[roleName.toLowerCase()] || {} };
    } catch (error) {
      return { success: false, message: error.message };
    }
  },

  /**
   * List real MongoDB backup snapshots (excludes snapshot payload for fast listing)
   */
  getBackups: async () => {
    try {
      const docs = await Backup.find({})
        .sort({ createdAt: -1 })
        .limit(50)
        .lean();
      return { success: true, data: docs.map(formatBackupDoc) };
    } catch (error) {
      return { success: false, message: error.message };
    }
  },

  /**
   * Create a real database snapshot stored in MongoDB
   */
  createBackup: async ({ name, type = 'Full', adminId = null } = {}) => {
    try {
      const backupType = type === 'Incremental' ? 'Incremental' : 'Full';
      const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      const cleanName =
        String(name || '').trim() || `${backupType}_Backup_${stamp}`;

      const db = mongoose.connection.db;
      if (!db) {
        return { success: false, statusCode: 503, message: 'Database connection unavailable.' };
      }

      const lastBackup =
        backupType === 'Incremental'
          ? await Backup.findOne({ status: 'Completed' }).sort({ createdAt: -1 }).lean()
          : null;
      const sinceDate = lastBackup?.createdAt ? new Date(lastBackup.createdAt) : null;

      const existingCols = new Set(
        (await db.listCollections().toArray()).map((c) => c.name)
      );

      const snapshotPayload = {};
      const collectionSummary = [];
      let totalDocuments = 0;

      for (const colName of BACKUP_COLLECTIONS) {
        if (!existingCols.has(colName)) {
          snapshotPayload[colName] = [];
          collectionSummary.push({ name: colName, count: 0 });
          continue;
        }
        const filter =
          sinceDate && colName !== 'enrollmentcounters'
            ? {
                $or: [
                  { updatedAt: { $gte: sinceDate } },
                  { createdAt: { $gte: sinceDate } },
                ],
              }
            : {};
        const docs = await db.collection(colName).find(filter).toArray();
        snapshotPayload[colName] = docs;
        collectionSummary.push({ name: colName, count: docs.length });
        totalDocuments += docs.length;
      }

      const serialized = serializeSnapshot(snapshotPayload);
      const sizeBytes = Buffer.byteLength(serialized, 'utf8');

      const created = await Backup.create({
        name: cleanName,
        type: backupType,
        status: 'Completed',
        sizeBytes,
        size: formatBytes(sizeBytes),
        totalDocuments,
        collections: collectionSummary,
        snapshotData: serialized,
        createdBy: adminId || null,
      });

      await auditLogService
        .create({
          action: 'Database Backup Created',
          user: adminId || undefined,
          details: `Created ${backupType} backup '${cleanName}' (${totalDocuments} docs, ${formatBytes(sizeBytes)})`,
          status: 'Success',
        })
        .catch(() => {});

      return {
        success: true,
        statusCode: 201,
        message: 'Backup snapshot created successfully.',
        data: formatBackupDoc(created),
      };
    } catch (error) {
      return {
        success: false,
        statusCode: 500,
        message: error.message || 'Failed to create database backup.',
      };
    }
  },

  /**
   * Restore a real database snapshot safely (preserves current admin account so admin cannot lock out)
   */
  restoreBackup: async (id, currentAdmin = null) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return { success: false, statusCode: 400, message: 'Invalid backup identifier.' };
      }
      const backup = await Backup.findById(id).select('+snapshotData');
      if (!backup) {
        return { success: false, statusCode: 404, message: 'Backup snapshot not found.' };
      }
      if (!backup.snapshotData) {
        return { success: false, statusCode: 400, message: 'Backup snapshot contains no recoverable data.' };
      }

      const snapshot = parseSnapshot(backup.snapshotData);
      const db = mongoose.connection.db;
      const adminIdStr = currentAdmin ? String(currentAdmin._id || currentAdmin.id || '') : '';
      let restoredCount = 0;

      for (const colName of BACKUP_COLLECTIONS) {
        const docs = Array.isArray(snapshot[colName]) ? snapshot[colName] : null;
        if (!docs || docs.length === 0) continue;

        const col = db.collection(colName);
        if (backup.type === 'Full' && colName !== 'users') {
          await col.deleteMany({});
          await col.insertMany(docs, { ordered: false });
          restoredCount += docs.length;
        } else {
          // Safe upsert mode (always used for Incremental and for `users` to protect active admin session)
          const ops = docs
            .filter((doc) => {
              if (!doc || doc._id === undefined) return false;
              if (colName === 'users' && adminIdStr && String(doc._id) === adminIdStr) {
                return false;
              }
              return true;
            })
            .map((doc) => ({
              replaceOne: {
                filter: { _id: doc._id },
                replacement: doc,
                upsert: true,
              },
            }));
          if (ops.length > 0) {
            await col.bulkWrite(ops, { ordered: false });
            restoredCount += ops.length;
          }
        }
      }

      backup.restoredAt = new Date();
      await backup.save();

      await auditLogService
        .create({
          action: 'Database Backup Restored',
          user: currentAdmin?._id || currentAdmin?.id || undefined,
          details: `Restored '${backup.name}' (${restoredCount} documents processed)`,
          status: 'Warning',
        })
        .catch(() => {});

      return {
        success: true,
        statusCode: 200,
        message: `Restored ${restoredCount} records from "${backup.name}".`,
        data: formatBackupDoc(backup),
      };
    } catch (error) {
      return {
        success: false,
        statusCode: 500,
        message: error.message || 'Failed to restore database backup.',
      };
    }
  },

  /**
   * Delete a real backup snapshot from MongoDB
   */
  deleteBackup: async (id, adminId = null) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return { success: false, statusCode: 400, message: 'Invalid backup identifier.' };
      }
      const deleted = await Backup.findByIdAndDelete(id);
      if (!deleted) {
        return { success: false, statusCode: 404, message: 'Backup snapshot not found.' };
      }

      await auditLogService
        .create({
          action: 'Database Backup Deleted',
          user: adminId || undefined,
          details: `Deleted backup '${deleted.name}'`,
          status: 'Success',
        })
        .catch(() => {});

      return {
        success: true,
        statusCode: 200,
        message: `Backup "${deleted.name}" deleted successfully.`,
      };
    } catch (error) {
      return {
        success: false,
        statusCode: 500,
        message: error.message || 'Failed to delete database backup.',
      };
    }
  },

  /**
   * Process batch operation
   */
  processBatchOperation: async (operationData) => {
    const { operation, selectedUsers, message } = operationData;
    try {
      const ids = Array.isArray(selectedUsers)
        ? selectedUsers.filter(Boolean)
        : [];
      if (ids.length === 0) {
        return { success: false, message: 'Please select at least one user' };
      }

      const op = String(operation || '').trim().toLowerCase();
      if (op === 'notification' || op === 'message' || op === 'email') {
        await Promise.allSettled(
          ids.map((userId) =>
            notificationService.create({
              user: userId,
              message: message || 'System Announcement from Administrator',
              type: 'info',
              metadata: { type: 'system', link: '/notifications' },
            })
          )
        );
      }

      const label = op ? op.charAt(0).toUpperCase() + op.slice(1) : 'Batch';
      await auditLogService.create({
        action: `Batch ${label}`,
        details: `${label} operation executed for ${ids.length} users`,
        status: 'Success',
        user: operationData.adminId,
      });

      return {
        success: true,
        message: `${label} operation completed for ${ids.length} user${ids.length === 1 ? '' : 's'}`,
      };
    } catch (error) {
      return { success: false, message: error.message };
    }
  },
};

module.exports = adminService;
