/**
 * Account Deletion Request Model
 * Tracks self-service and public web permanent account deletion requests,
 * identity verification OTP state, admin review, and automatic deadline fallback.
 */
const mongoose = require('mongoose');

const deletionRequestSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    userEmail: {
      type: String,
      lowercase: true,
      trim: true,
      default: '',
    },
    emailHash: {
      type: String,
      required: true,
      index: true,
    },
    userName: {
      type: String,
      trim: true,
      default: '',
    },
    userRole: {
      type: String,
      enum: ['student', 'faculty', 'admin'],
      default: 'student',
    },
    department: {
      type: String,
      trim: true,
      default: '',
    },
    reason: {
      type: String,
      trim: true,
      maxlength: [500, 'Reason cannot exceed 500 characters'],
      default: '',
    },
    reasonCategory: {
      type: String,
      trim: true,
      maxlength: [120, 'Reason category cannot exceed 120 characters'],
      default: '',
    },
    source: {
      type: String,
      enum: ['in_app', 'web_public', 'mobile'],
      default: 'in_app',
    },
    verificationMethod: {
      type: String,
      enum: ['password', 'email_otp'],
      default: 'password',
    },
    status: {
      type: String,
      enum: [
        'awaiting_verification',
        'pending',
        'processing',
        'completed',
        'rejected',
        'cancelled',
      ],
      default: 'pending',
      index: true,
    },
    requestedAt: {
      type: Date,
      default: Date.now,
    },
    scheduledDeletionAt: {
      type: Date,
      default: null,
      index: true,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    rejectedAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    processedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    processingMode: {
      type: String,
      enum: ['admin_confirmed', 'auto_deadline', null],
      default: null,
    },
    adminNotes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
      default: '',
    },
    // Public web email-OTP verification (never exposed in API responses)
    otpHash: {
      type: String,
      select: false,
      default: undefined,
    },
    otpExpiresAt: {
      type: Date,
      select: false,
      default: undefined,
    },
    otpAttempts: {
      type: Number,
      select: false,
      default: 0,
    },
    otpLastSentAt: {
      type: Date,
      select: false,
      default: undefined,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Guarantee at most one active pending deletion request per user
deletionRequestSchema.index(
  { user: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'pending' },
  }
);
deletionRequestSchema.index({ status: 1, scheduledDeletionAt: 1 });

deletionRequestSchema.set('toJSON', {
  versionKey: false,
  transform: (_doc, ret) => {
    delete ret.otpHash;
    delete ret.otpExpiresAt;
    delete ret.otpAttempts;
    delete ret.otpLastSentAt;
    return ret;
  },
});

module.exports = mongoose.model('DeletionRequest', deletionRequestSchema);
