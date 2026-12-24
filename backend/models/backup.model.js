/**
 * Database Backup Snapshot Model
 * Stores real MongoDB collection snapshot metadata and serialized BSON/EJSON payload
 * so backups persist reliably across server restarts and cloud deployments.
 */
const mongoose = require('mongoose');

const collectionSummarySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    count: { type: Number, required: true, default: 0 },
  },
  { _id: false }
);

const backupSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: [120, 'Backup name cannot exceed 120 characters'],
    },
    type: {
      type: String,
      enum: ['Full', 'Incremental'],
      default: 'Full',
    },
    status: {
      type: String,
      enum: ['Completed', 'Failed'],
      default: 'Completed',
    },
    sizeBytes: {
      type: Number,
      default: 0,
    },
    size: {
      type: String,
      default: '0 KB',
    },
    totalDocuments: {
      type: Number,
      default: 0,
    },
    collections: {
      type: [collectionSummarySchema],
      default: [],
    },
    snapshotData: {
      type: String,
      select: false,
      default: '',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    restoredAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

backupSchema.set('toJSON', {
  transform: (_doc, ret) => {
    ret.id = String(ret._id);
    ret.date = ret.createdAt ? new Date(ret.createdAt).toLocaleString() : '';
    delete ret.snapshotData;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('Backup', backupSchema);
