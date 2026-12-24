/**
 * Account Deletion Service
 * Implements permanent (hard) account deletion with:
 *  - Authenticated in-app requests (password + explicit 'DELETE' confirmation)
 *  - Public web requests without login (email + password OR email + 6-digit OTP)
 *  - Real-time Admin notification & review/confirmation workflow
 *  - Automatic 7-day processing deadline fallback so requests are never stuck
 *  - MongoDB transaction support (with safe standalone fallback)
 *  - Immediate JWT session invalidation via User removal + tokenVersion bump
 */
const crypto = require('crypto');
const mongoose = require('mongoose');
const User = require('../models/user.model');
const Student = require('../models/student.model');
const Staff = require('../models/staff.model');
const DeletionRequest = require('../models/deletionRequest.model');
const auditLogService = require('./auditlog.service');
const notificationService = require('./notification.service');
const cascadeUserCleanup = require('../utils/cascadeCleanup');
const sendEmail = require('../utils/email');
const {
  getAccountDeletionOtpEmail,
  getAccountDeletionRequestEmail,
  getAccountDeletedEmail,
} = require('../utils/emailTemplates');
const logger = require('../utils/logger');

const DELETION_GRACE_DAYS = Number(process.env.DELETION_GRACE_DAYS) || 7;
const OTP_EXPIRY_MS = 10 * 60 * 1000;
const OTP_COOLDOWN_MS = 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

function getSuperAdminEmail() {
  return (
    process.env.SUPER_ADMIN_EMAIL ||
    process.env.ADMIN_EMAIL ||
    'er.bhavik5202@gmail.com'
  )
    .toLowerCase()
    .trim();
}

function isProtectedAdmin(user) {
  if (!user) return false;
  const email = String(user.email || '')
    .toLowerCase()
    .trim();
  const role = String(user.role || '')
    .toLowerCase()
    .trim();
  return role === 'admin' || role === 'super_admin' || email === getSuperAdminEmail();
}

function hashOtp(otp) {
  return crypto
    .createHash('sha256')
    .update(String(otp || '').trim())
    .digest('hex');
}

function safeCompareHash(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
  } catch {
    return false;
  }
}

function formatDeadline(date) {
  return new Date(date).toUTCString();
}

function makeResponse(error, statusCode, message, data = null) {
  return { error, statusCode, message, data };
}

/**
 * Run a callback inside a MongoDB transaction when supported (Atlas / replica set),
 * falling back cleanly on standalone MongoDB instances (e.g. local dev/test).
 */
async function runWithOptionalTransaction(fn) {
  const session = await mongoose.startSession();
  try {
    let result;
    try {
      await session.withTransaction(async () => {
        result = await fn(session);
      });
      return result;
    } catch (txErr) {
      const msg = String(txErr?.message || '');
      const isStandaloneUnsupported =
        txErr?.code === 20 ||
        txErr?.codeName === 'IllegalOperation' ||
        msg.includes('Transaction numbers are only allowed') ||
        msg.includes('does not support retryable writes') ||
        msg.includes('replica set');
      if (!isStandaloneUnsupported) {
        throw txErr;
      }
      logger.warn(
        '[Account Deletion] Standalone MongoDB detected — executing deletion steps sequentially without multi-document transaction.'
      );
      return await fn(null);
    }
  } finally {
    await session.endSession();
  }
}

/**
 * Core permanent account deletion executor.
 * Removes User, Student, Staff, personal records, invalidates sessions, and scrubs PII.
 */
async function executePermanentDeletion({
  userId,
  requestId = null,
  processedBy = null,
  processingMode = 'admin_confirmed',
  adminNotes = '',
  ip = '127.0.0.1',
}) {
  const targetUser = await User.findById(userId).lean();
  let reqDoc = requestId ? await DeletionRequest.findById(requestId).lean() : null;

  if (!targetUser && !reqDoc) {
    return makeResponse(true, 404, 'Account or deletion request not found.');
  }

  if (targetUser && isProtectedAdmin(targetUser)) {
    return makeResponse(
      true,
      403,
      'Administrator accounts cannot be permanently deleted.'
    );
  }

  const originalEmail = String(targetUser?.email || reqDoc?.userEmail || '')
    .toLowerCase()
    .trim();
  const originalName = targetUser?.name || reqDoc?.userName || 'User';
  const originalRole = targetUser?.role || reqDoc?.userRole || 'student';
  const emailHash =
    reqDoc?.emailHash || cascadeUserCleanup.hashEmail(originalEmail);

  // Atomically claim the deletion request to prevent double-execution
  if (requestId) {
    const claimed = await DeletionRequest.findOneAndUpdate(
      { _id: requestId, status: 'pending' },
      { $set: { status: 'processing' } },
      { returnDocument: 'after' }
    );
    if (!claimed) {
      return makeResponse(
        true,
        409,
        'Deletion request is already being processed or finalized.'
      );
    }
    reqDoc = claimed.toObject();
  }

  try {
    const summary = await runWithOptionalTransaction(async (session) => {
      const opts = session ? { session } : {};

      // 1. Invalidate all active sessions immediately before deleting
      if (targetUser) {
        await User.updateOne(
          { _id: targetUser._id },
          { $inc: { tokenVersion: 1 }, $set: { status: 'inactive' } },
          opts
        );
      }

      // 2. Hard-delete Student & Staff profile documents by email
      if (originalEmail) {
        await Student.deleteMany({ email: originalEmail }, opts);
        await Staff.deleteMany({ email: originalEmail }, opts);
      }

      // 3. Hard-delete User document permanently (NOT soft delete)
      if (targetUser) {
        await User.deleteOne({ _id: targetUser._id }, opts);
      }

      // 4. Cascade delete personal data & safely anonymize shared records
      const cleanupSummary = await cascadeUserCleanup(
        targetUser?._id || reqDoc?.user || userId,
        originalEmail,
        { session }
      );

      // 5. Finalize DeletionRequest record with PII scrubbed (only non-reversible hash retained)
      if (requestId) {
        await DeletionRequest.updateOne(
          { _id: requestId },
          {
            $set: {
              status: 'completed',
              completedAt: new Date(),
              processedBy: processedBy || null,
              processingMode,
              adminNotes: String(adminNotes || '').slice(0, 500),
              userEmail: '',
              userName: 'Deleted User',
              department: '',
              reason: '',
              emailHash,
            },
            $unset: {
              otpHash: '',
              otpExpiresAt: '',
              otpAttempts: '',
              otpLastSentAt: '',
            },
          },
          opts
        );
      }

      return cleanupSummary;
    });

    // Clean up any leftover awaiting_verification probes for this user
    if (originalEmail) {
      await DeletionRequest.deleteMany({
        emailHash,
        status: 'awaiting_verification',
      }).catch(() => {});
    }

    // Store minimal anonymized security audit log (no plaintext email/name)
    await auditLogService
      .create({
        action: 'Permanent Account Deletion',
        user: processedBy || null,
        details: `Account permanently deleted (${processingMode}, role: ${originalRole}, ref: ${emailHash.slice(0, 12)})`,
        status: 'Success',
        ip,
      })
      .catch(() => {});

    // Notify admins of completed deletion
    const modeLabel =
      processingMode === 'auto_deadline'
        ? 'automatically processed at 7-day deadline'
        : 'confirmed by administrator';
    notificationService
      .notifyAdmins({
        message: `Account deletion completed (${modeLabel}, role: ${originalRole}, ref: ${emailHash.slice(0, 8)}).`,
        type: 'info',
        metadata: {
          type: 'account_deletion_completed',
          requestId: requestId ? String(requestId) : null,
          processingMode,
          link: '/admin-dashboard',
        },
      })
      .catch(() => {});

    // Send final confirmation email to original address (in-memory only, never persisted)
    if (originalEmail) {
      sendEmail({
        to: originalEmail,
        subject: 'Your Account Has Been Permanently Deleted',
        text: `Hello ${originalName},\n\nYour Student Project System account has been permanently deleted (${modeLabel}). All active sessions have been invalidated.\n\nOnly anonymized security audit references and shared institutional academic artifacts with your identity unlinked are retained per our Privacy Policy.`,
        html: getAccountDeletedEmail(originalName, modeLabel),
      }).catch((err) =>
        logger.warn('[Account Deletion] Final email dispatch notice', {
          error: err.message,
        })
      );
    }

    return makeResponse(false, 200, 'Account permanently deleted.', {
      processingMode,
      summary,
    });
  } catch (err) {
    // Roll request back to pending if deletion failed so it can be retried
    if (requestId) {
      await DeletionRequest.updateOne(
        { _id: requestId, status: 'processing' },
        { $set: { status: 'pending' } }
      ).catch(() => {});
    }
    logger.error('[Account Deletion] Execution failed', { err: err.message });
    return makeResponse(
      true,
      500,
      err.message || 'Failed to permanently delete account.'
    );
  }
}

/**
 * Helper to create a pending DeletionRequest and notify admins + user
 */
async function createPendingDeletionRequest({
  user,
  reason = '',
  reasonCategory = '',
  source = 'in_app',
  verificationMethod = 'password',
  ip = '127.0.0.1',
}) {
  if (isProtectedAdmin(user)) {
    return makeResponse(
      true,
      403,
      'Administrator accounts cannot be deleted through self-service.'
    );
  }

  const existingPending = await DeletionRequest.findOne({
    user: user._id,
    status: 'pending',
  }).lean();

  if (existingPending) {
    return makeResponse(
      true,
      409,
      'You already have a pending account deletion request.',
      { request: existingPending, graceDays: DELETION_GRACE_DAYS }
    );
  }

  const requestedAt = new Date();
  const scheduledDeletionAt = new Date(
    requestedAt.getTime() + DELETION_GRACE_DAYS * 24 * 60 * 60 * 1000
  );
  const emailHash = cascadeUserCleanup.hashEmail(user.email);

  const created = await DeletionRequest.create({
    user: user._id,
    userEmail: user.email,
    emailHash,
    userName: user.name,
    userRole: user.role,
    department: user.department || '',
    reasonCategory: String(reasonCategory || '').trim().slice(0, 120),
    reason: String(reason || '').trim().slice(0, 500),
    source,
    verificationMethod,
    status: 'pending',
    requestedAt,
    scheduledDeletionAt,
  });

  // Remove stale awaiting_verification OTP rows for this user
  await DeletionRequest.deleteMany({
    user: user._id,
    status: 'awaiting_verification',
  }).catch(() => {});

  // Real-time Admin notification (picked up by NotificationContext polling & Admin Dashboard popup)
  await notificationService.notifyAdmins({
    message: `Account deletion requested by ${user.name} (${user.role}) — scheduled for ${formatDeadline(scheduledDeletionAt)}`,
    type: 'warning',
    metadata: {
      type: 'account_deletion_request',
      requestId: String(created._id),
      userId: String(user._id),
      userName: user.name,
      userEmail: user.email,
      userRole: user.role,
      department: user.department || '',
      reason: created.reason || 'Not specified',
      source,
      scheduledDeletionAt: scheduledDeletionAt.toISOString(),
      link: '/admin-dashboard#account-deletion-requests',
    },
  });

  // Notify requesting user in-app
  await notificationService
    .create({
      user: user._id,
      message: `Your account deletion request is pending review and will complete automatically by ${formatDeadline(scheduledDeletionAt)}.`,
      type: 'warning',
      metadata: {
        type: 'account_deletion_status',
        requestId: String(created._id),
        scheduledDeletionAt: scheduledDeletionAt.toISOString(),
        link: '/settings',
      },
    })
    .catch(() => {});

  // Confirmation email to user
  sendEmail({
    to: user.email,
    subject: 'Account Deletion Request Received — Student Project System',
    text: `Hello ${user.name},\n\nYour request to permanently delete your account has been queued and will be processed automatically by ${formatDeadline(scheduledDeletionAt)} (${DELETION_GRACE_DAYS} days) if not confirmed earlier by an administrator.\n\nYou can cancel this request anytime before it completes from Application Settings → Account Management or the web deletion page.`,
    html: getAccountDeletionRequestEmail(
      user.name,
      formatDeadline(scheduledDeletionAt),
      DELETION_GRACE_DAYS
    ),
  }).catch((err) =>
    logger.warn('[Account Deletion] Request email notice', {
      error: err.message,
    })
  );

  await auditLogService
    .create({
      action: 'Account Deletion Requested',
      user: user._id,
      details: `Deletion request submitted (${source}, ${verificationMethod}) — deadline ${scheduledDeletionAt.toISOString()}`,
      status: 'Warning',
      ip,
    })
    .catch(() => {});

  return makeResponse(
    false,
    201,
    `Deletion request submitted. It will be reviewed by an admin and permanently completed by ${formatDeadline(scheduledDeletionAt)}.`,
    {
      request: created.toJSON(),
      graceDays: DELETION_GRACE_DAYS,
    }
  );
}

/**
 * Verify identity via password OR public email OTP
 */
async function verifyPublicIdentity({ user, password, otp }) {
  if (password) {
    const valid = await user.comparePassword(String(password));
    return valid
      ? { ok: true, method: 'password' }
      : { ok: false, message: 'Incorrect password. Identity verification failed.' };
  }

  if (otp) {
    const probe = await DeletionRequest.findOne({
      user: user._id,
      status: 'awaiting_verification',
    }).select('+otpHash +otpExpiresAt +otpAttempts');

    if (!probe || !probe.otpHash || !probe.otpExpiresAt) {
      return {
        ok: false,
        message: 'No active verification code found. Please request a new code.',
      };
    }

    if (probe.otpExpiresAt < new Date()) {
      await DeletionRequest.deleteOne({ _id: probe._id });
      return {
        ok: false,
        message: 'Verification code expired. Please request a new code.',
      };
    }

    if ((probe.otpAttempts || 0) >= MAX_OTP_ATTEMPTS) {
      await DeletionRequest.deleteOne({ _id: probe._id });
      return {
        ok: false,
        message: 'Too many invalid attempts. Please request a new code.',
      };
    }

    const match = safeCompareHash(hashOtp(otp), probe.otpHash);
    if (!match) {
      await DeletionRequest.updateOne(
        { _id: probe._id },
        { $inc: { otpAttempts: 1 } }
      );
      return { ok: false, message: 'Invalid verification code.' };
    }

    return { ok: true, method: 'email_otp' };
  }

  return {
    ok: false,
    message: 'Please verify your identity using your password or an email OTP.',
  };
}

exports.DELETION_GRACE_DAYS = DELETION_GRACE_DAYS;
exports.executePermanentDeletion = executePermanentDeletion;

exports.requestAuthenticatedDeletion = async ({
  userId,
  password,
  confirmationText,
  reason,
  reasonCategory,
  source = 'in_app',
  ip = '127.0.0.1',
}) => {
  if (String(confirmationText || '').trim() !== 'DELETE') {
    return makeResponse(
      true,
      400,
      'Please type DELETE exactly (uppercase) to confirm permanent account deletion.'
    );
  }
  if (!password) {
    return makeResponse(
      true,
      400,
      'Current password is required to verify your identity.'
    );
  }
  if (!String(reasonCategory || '').trim() && !String(reason || '').trim()) {
    return makeResponse(
      true,
      400,
      'Please select a reason for account deletion.'
    );
  }

  const user = await User.findById(userId).select('+password');
  if (!user) {
    return makeResponse(true, 404, 'Account not found.');
  }

  const isValidPassword = await user.comparePassword(String(password));
  if (!isValidPassword) {
    return makeResponse(
      true,
      401,
      'Incorrect password. Identity verification failed.'
    );
  }

  const combinedReason = reasonCategory
    ? reason && String(reason).trim()
      ? `${String(reasonCategory).trim()} — ${String(reason).trim()}`
      : String(reasonCategory).trim()
    : String(reason || '').trim();

  return createPendingDeletionRequest({
    user,
    reason: combinedReason,
    reasonCategory: String(reasonCategory || '').trim(),
    source: source === 'mobile' ? 'mobile' : 'in_app',
    verificationMethod: 'password',
    ip,
  });
};

exports.getMyDeletionStatus = async (userId) => {
  const [pending, latest] = await Promise.all([
    DeletionRequest.findOne({ user: userId, status: 'pending' }).lean(),
    DeletionRequest.findOne({
      user: userId,
      status: { $in: ['pending', 'processing', 'completed', 'rejected', 'cancelled'] },
    })
      .sort({ createdAt: -1 })
      .lean(),
  ]);

  return makeResponse(false, 200, 'Deletion status retrieved.', {
    pendingRequest: pending || null,
    latestRequest: latest || null,
    graceDays: DELETION_GRACE_DAYS,
  });
};

exports.cancelMyDeletionRequest = async ({ userId, ip = '127.0.0.1' }) => {
  const pending = await DeletionRequest.findOneAndUpdate(
    { user: userId, status: 'pending' },
    { $set: { status: 'cancelled', cancelledAt: new Date() } },
    { returnDocument: 'after' }
  );

  if (!pending) {
    return makeResponse(
      true,
      404,
      'No pending deletion request found to cancel.'
    );
  }

  await notificationService
    .create({
      user: userId,
      message: 'Your account deletion request has been cancelled. Your account remains active.',
      type: 'success',
      metadata: {
        type: 'account_deletion_cancelled',
        requestId: String(pending._id),
        link: '/settings',
      },
    })
    .catch(() => {});

  await notificationService
    .notifyAdmins({
      message: `${pending.userName} (${pending.userRole}) cancelled their account deletion request.`,
      type: 'info',
      metadata: {
        type: 'account_deletion_cancelled',
        requestId: String(pending._id),
        link: '/admin-dashboard',
      },
    })
    .catch(() => {});

  await auditLogService
    .create({
      action: 'Account Deletion Cancelled',
      user: userId,
      details: `User cancelled pending deletion request (${pending._id})`,
      status: 'Success',
      ip,
    })
    .catch(() => {});

  return makeResponse(
    false,
    200,
    'Deletion request cancelled. Your account will remain active.',
    { request: pending.toJSON() }
  );
};

/**
 * Public web OTP dispatch (works without login or app installed).
 * Anti-enumeration safe: always returns a generic success message.
 */
exports.sendPublicDeletionOtp = async ({ email }) => {
  const GENERIC =
    'If a non-admin account exists for that email, a 6-digit verification code has been sent.';
  const normalizedEmail = String(email || '')
    .toLowerCase()
    .trim();

  if (!normalizedEmail || !/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
    return makeResponse(true, 400, 'Please enter a valid email address.');
  }

  const user = await User.findOne({ email: normalizedEmail }).lean();
  if (!user || isProtectedAdmin(user)) {
    return makeResponse(false, 200, GENERIC);
  }

  const existing = await DeletionRequest.findOne({
    user: user._id,
    status: 'awaiting_verification',
  }).select('+otpLastSentAt');

  if (
    existing?.otpLastSentAt &&
    Date.now() - new Date(existing.otpLastSentAt).getTime() < OTP_COOLDOWN_MS
  ) {
    return makeResponse(
      true,
      429,
      'Please wait 60 seconds before requesting another verification code.'
    );
  }

  const otp = crypto.randomInt(100000, 999999).toString();
  const expiresAt = new Date(Date.now() + OTP_EXPIRY_MS);
  const emailHash = cascadeUserCleanup.hashEmail(normalizedEmail);

  await DeletionRequest.findOneAndUpdate(
    { user: user._id, status: 'awaiting_verification' },
    {
      $set: {
        user: user._id,
        userEmail: normalizedEmail,
        emailHash,
        userName: user.name,
        userRole: user.role,
        source: 'web_public',
        verificationMethod: 'email_otp',
        status: 'awaiting_verification',
        otpHash: hashOtp(otp),
        otpExpiresAt: expiresAt,
        otpAttempts: 0,
        otpLastSentAt: new Date(),
      },
    },
    { upsert: true, returnDocument: 'after' }
  );

  sendEmail({
    to: normalizedEmail,
    subject: 'Account Deletion Verification Code — Student Project System',
    text: `Hello ${user.name},\n\nYour 6-digit verification code to confirm your account deletion request is: ${otp}\n\nThis code expires in 10 minutes.`,
    html: getAccountDeletionOtpEmail(user.name, otp),
  })
    .then((res) => {
      if (res?.fallback || res?.devFallback || res?.sandboxRestricted) {
        logger.warn(
          `🔑 [DELETION OTP FALLBACK FOR ${normalizedEmail}]: ${otp}`
        );
      }
    })
    .catch((err) => {
      logger.warn(
        `🔑 [DELETION OTP FALLBACK FOR ${normalizedEmail}]: ${otp}`
      );
      logger.error('[Account Deletion] OTP email notice', {
        error: err.message,
      });
    });

  return makeResponse(false, 200, GENERIC);
};

exports.submitPublicDeletion = async ({
  email,
  password,
  otp,
  confirmationText,
  reason,
  ip = '127.0.0.1',
}) => {
  if (String(confirmationText || '').trim().toUpperCase() !== 'DELETE') {
    return makeResponse(
      true,
      400,
      'Please type DELETE exactly to confirm permanent account deletion.'
    );
  }

  const normalizedEmail = String(email || '')
    .toLowerCase()
    .trim();
  if (!normalizedEmail || !/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
    return makeResponse(true, 400, 'Please enter a valid email address.');
  }

  const user = await User.findOne({ email: normalizedEmail }).select('+password');
  if (!user) {
    return makeResponse(true, 401, 'Invalid email or verification credentials.');
  }

  if (isProtectedAdmin(user)) {
    return makeResponse(
      true,
      403,
      'Administrator accounts cannot be deleted through the public deletion form.'
    );
  }

  const verification = await verifyPublicIdentity({ user, password, otp });
  if (!verification.ok) {
    return makeResponse(true, 401, verification.message);
  }

  return createPendingDeletionRequest({
    user,
    reason,
    source: 'web_public',
    verificationMethod: verification.method,
    ip,
  });
};

exports.checkPublicDeletionStatus = async ({ email, password, otp }) => {
  const normalizedEmail = String(email || '')
    .toLowerCase()
    .trim();
  const user = await User.findOne({ email: normalizedEmail }).select('+password');
  if (!user) {
    return makeResponse(true, 401, 'Invalid email or verification credentials.');
  }

  const verification = await verifyPublicIdentity({ user, password, otp });
  if (!verification.ok) {
    return makeResponse(true, 401, verification.message);
  }

  return exports.getMyDeletionStatus(user._id);
};

exports.cancelPublicDeletion = async ({
  email,
  password,
  otp,
  ip = '127.0.0.1',
}) => {
  const normalizedEmail = String(email || '')
    .toLowerCase()
    .trim();
  const user = await User.findOne({ email: normalizedEmail }).select('+password');
  if (!user) {
    return makeResponse(true, 401, 'Invalid email or verification credentials.');
  }

  const verification = await verifyPublicIdentity({ user, password, otp });
  if (!verification.ok) {
    return makeResponse(true, 401, verification.message);
  }

  return exports.cancelMyDeletionRequest({ userId: user._id, ip });
};

/**
 * Automatic deadline fallback: executes any pending request past scheduledDeletionAt
 */
exports.processExpiredDeletionRequests = async () => {
  const now = new Date();
  const due = await DeletionRequest.find({
    status: 'pending',
    scheduledDeletionAt: { $lte: now },
  }).lean();

  if (!due.length) return { processed: 0 };

  let processed = 0;
  for (const reqDoc of due) {
    const res = await executePermanentDeletion({
      userId: reqDoc.user,
      requestId: reqDoc._id,
      processedBy: null,
      processingMode: 'auto_deadline',
      adminNotes: 'Automatically executed after 7-day processing deadline.',
      ip: 'system-scheduler',
    });
    if (!res.error) processed += 1;
  }

  if (processed > 0) {
    logger.info(
      `[Account Deletion] Auto-deadline scheduler completed ${processed} overdue request(s).`
    );
  }
  return { processed };
};

exports.listAdminDeletionRequests = async ({ status } = {}) => {
  // Opportunistically process overdue requests so admin view is always compliant
  await exports.processExpiredDeletionRequests().catch(() => {});

  const allowedStatuses = ['pending', 'processing', 'completed', 'rejected', 'cancelled'];
  const filter =
    status && allowedStatuses.includes(status)
      ? { status }
      : { status: { $in: allowedStatuses } };

  const requests = await DeletionRequest.find(filter)
    .sort({ status: -1, scheduledDeletionAt: 1, createdAt: -1 })
    .lean();

  // Sort pending first, then processing, completed, rejected, cancelled
  const priority = { pending: 0, processing: 1, completed: 2, rejected: 3, cancelled: 4 };
  requests.sort((a, b) => {
    const pa = priority[a.status] ?? 9;
    const pb = priority[b.status] ?? 9;
    if (pa !== pb) return pa - pb;
    return new Date(b.requestedAt) - new Date(a.requestedAt);
  });

  const pendingCount = requests.filter((r) => r.status === 'pending').length;

  return makeResponse(false, 200, 'Deletion requests fetched.', {
    requests,
    pendingCount,
    graceDays: DELETION_GRACE_DAYS,
  });
};

exports.confirmAdminDeletion = async ({
  requestId,
  adminId,
  adminNotes = '',
  ip = '127.0.0.1',
}) => {
  if (!mongoose.Types.ObjectId.isValid(requestId)) {
    return makeResponse(true, 400, 'Invalid deletion request ID.');
  }

  const reqDoc = await DeletionRequest.findById(requestId).lean();
  if (!reqDoc) {
    return makeResponse(true, 404, 'Deletion request not found.');
  }
  if (reqDoc.status !== 'pending') {
    return makeResponse(
      true,
      409,
      `This request cannot be confirmed because its status is "${reqDoc.status}".`
    );
  }

  return executePermanentDeletion({
    userId: reqDoc.user,
    requestId: reqDoc._id,
    processedBy: adminId,
    processingMode: 'admin_confirmed',
    adminNotes,
    ip,
  });
};

exports.rejectAdminDeletion = async ({
  requestId,
  adminId,
  adminNotes = '',
  ip = '127.0.0.1',
}) => {
  if (!mongoose.Types.ObjectId.isValid(requestId)) {
    return makeResponse(true, 400, 'Invalid deletion request ID.');
  }

  const updated = await DeletionRequest.findOneAndUpdate(
    { _id: requestId, status: 'pending' },
    {
      $set: {
        status: 'rejected',
        rejectedAt: new Date(),
        processedBy: adminId,
        adminNotes: String(adminNotes || '').slice(0, 500),
      },
    },
    { returnDocument: 'after' }
  );

  if (!updated) {
    return makeResponse(true, 404, 'Pending deletion request not found.');
  }

  await notificationService
    .create({
      user: updated.user,
      message: adminNotes
        ? `Your account deletion request was rejected: ${String(adminNotes).slice(0, 200)}`
        : 'Your account deletion request was rejected by an administrator.',
      type: 'info',
      metadata: {
        type: 'account_deletion_rejected',
        requestId: String(updated._id),
        link: '/settings',
      },
    })
    .catch(() => {});

  await auditLogService
    .create({
      action: 'Account Deletion Rejected',
      user: adminId,
      details: `Rejected deletion request (${updated._id})`,
      status: 'Success',
      ip,
    })
    .catch(() => {});

  return makeResponse(false, 200, 'Deletion request rejected.', {
    request: updated.toJSON(),
  });
};
