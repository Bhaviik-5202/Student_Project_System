const crypto = require('crypto');
const mongoose = require('mongoose');
const Notification = require('../models/notification.model');
const Meeting = require('../models/meeting.model');
const Project = require('../models/project.model');
const Activity = require('../models/activity.model');
const Report = require('../models/report.model');
const Resource = require('../models/resource.model');
const AuditLog = require('../models/auditlog.model');
const OTP = require('../models/otp.model');
const logger = require('./logger');

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function hashEmail(email) {
  return crypto
    .createHash('sha256')
    .update(String(email || '').toLowerCase().trim())
    .digest('hex');
}

/**
 * Performs permanent cascade deletion and safe anonymization across linked models
 * when a User/Staff/Student account is permanently deleted.
 *
 * - Hard-deletes personal-only records: Notifications, Activities, OTPs, draft Resources,
 *   solo Meetings with no remaining participants, and solo draft/proposed/rejected Projects.
 * - Preserves shared academic records while unlinking/anonymizing the deleted user:
 *   shared Projects (leader/guide/members/createdBy/lastUpdatedBy/files/reviews/timeline),
 *   shared Meetings (pulls from participants, unsets organizer), active shared Resources,
 *   and institutional Reports.
 * - Retains anonymized AuditLog entries (user unlinked, plaintext email replaced with SHA-256
 *   prefix) solely for security and legal compliance.
 *
 * @param {string|mongoose.Types.ObjectId} userId - User document ID
 * @param {string} [email] - User email address (for OTP/audit redaction)
 * @param {Object} [options] - Optional { session } Mongoose transaction session
 * @returns {Promise<Object>} Summary counts of deleted/anonymized records
 */
const cascadeUserCleanup = async (userId, email, options = {}) => {
  const { session = null } = options;
  const opts = session ? { session } : {};
  const normalizedEmail = String(email || '')
    .toLowerCase()
    .trim();
  const emailDigest = normalizedEmail ? hashEmail(normalizedEmail) : null;

  const idObject =
    userId && mongoose.Types.ObjectId.isValid(userId)
      ? new mongoose.Types.ObjectId(String(userId))
      : null;

  const summary = {
    notificationsDeleted: 0,
    activitiesDeleted: 0,
    otpsDeleted: 0,
    meetingsDeleted: 0,
    meetingsAnonymized: 0,
    projectsDeleted: 0,
    projectsUpdated: 0,
    resourcesDeleted: 0,
    resourcesAnonymized: 0,
    reportsAnonymized: 0,
    auditLogsAnonymized: 0,
  };

  if (!idObject && !normalizedEmail) {
    return summary;
  }

  // 1. Hard-delete pending OTP records for this email
  if (normalizedEmail) {
    const otpRes = await OTP.deleteMany({ email: normalizedEmail }, opts);
    summary.otpsDeleted = otpRes.deletedCount || 0;
  }

  if (idObject) {
    // 2. Hard-delete all notifications targeting this user
    const notifRes = await Notification.deleteMany({ user: idObject }, opts);
    summary.notificationsDeleted = notifRes.deletedCount || 0;

    // 3. Hard-delete all personal activities
    const actRes = await Activity.deleteMany({ user: idObject }, opts);
    summary.activitiesDeleted = actRes.deletedCount || 0;

    // 4. Meetings: pull user from participants; delete solo meetings, keep shared ones
    await Meeting.updateMany(
      { participants: idObject },
      { $pull: { participants: idObject } },
      opts
    );
    const soloMeetings = await Meeting.deleteMany(
      {
        organizer: idObject,
        $or: [
          { participants: { $exists: false } },
          { participants: { $size: 0 } },
        ],
      },
      opts
    );
    summary.meetingsDeleted = soloMeetings.deletedCount || 0;

    const sharedMeetings = await Meeting.updateMany(
      { organizer: idObject },
      { $set: { organizer: null } },
      opts
    );
    summary.meetingsAnonymized = sharedMeetings.modifiedCount || 0;

    // 5. Projects: remove solo drafts/proposals; unlink/anonymize collaborative & evaluated projects
    const soloProjects = await Project.deleteMany(
      {
        createdBy: idObject,
        status: { $in: ['draft', 'proposed', 'rejected'] },
        $or: [
          { members: { $exists: false } },
          { members: { $size: 0 } },
          { members: [idObject] },
        ],
      },
      opts
    );
    summary.projectsDeleted = soloProjects.deletedCount || 0;

    const guideRes = await Project.updateMany(
      { guide: idObject },
      { $unset: { guide: '' }, $set: { status: 'pending' } },
      opts
    );
    const memberRes = await Project.updateMany(
      { members: idObject },
      { $pull: { members: idObject } },
      opts
    );
    const leaderRes = await Project.updateMany(
      { leader: idObject },
      { $unset: { leader: '' } },
      opts
    );
    // Anonymize ownership/audit fields without deleting shared team records
    const ownerRes = await Project.collection.updateMany(
      { createdBy: idObject },
      { $set: { createdBy: null } },
      opts
    );
    await Project.collection.updateMany(
      { lastUpdatedBy: idObject },
      { $set: { lastUpdatedBy: null } },
      opts
    );
    await Project.collection.updateMany(
      { 'files.uploadedBy': idObject },
      { $set: { 'files.$[f].uploadedBy': null } },
      { ...opts, arrayFilters: [{ 'f.uploadedBy': idObject }] }
    );
    await Project.collection.updateMany(
      { 'reviews.reviewer': idObject },
      { $set: { 'reviews.$[r].reviewer': null } },
      { ...opts, arrayFilters: [{ 'r.reviewer': idObject }] }
    );
    await Project.collection.updateMany(
      { 'activityTimeline.performedBy': idObject },
      { $set: { 'activityTimeline.$[t].performedBy': null } },
      { ...opts, arrayFilters: [{ 't.performedBy': idObject }] }
    );

    summary.projectsUpdated =
      (guideRes.modifiedCount || 0) +
      (memberRes.modifiedCount || 0) +
      (leaderRes.modifiedCount || 0) +
      (ownerRes.modifiedCount || 0);

    // 6. Resources: delete personal drafts; preserve active shared academic resources anonymized
    const draftRes = await Resource.deleteMany(
      { uploadedBy: idObject, status: 'draft' },
      opts
    );
    summary.resourcesDeleted = draftRes.deletedCount || 0;

    const sharedRes = await Resource.collection.updateMany(
      { uploadedBy: idObject },
      { $set: { uploadedBy: null } },
      opts
    );
    summary.resourcesAnonymized = sharedRes.modifiedCount || 0;

    // 7. Reports: unlink author from institutional reports retained for academic records
    const repRes = await Report.collection.updateMany(
      { generatedBy: idObject },
      { $set: { generatedBy: null } },
      opts
    );
    summary.reportsAnonymized = repRes.modifiedCount || 0;

    // 8. AuditLogs: retain anonymized entries for security/legal compliance
    const auditFilter = normalizedEmail
      ? {
          $or: [
            { user: idObject },
            { details: new RegExp(escapeRegExp(normalizedEmail), 'i') },
          ],
        }
      : { user: idObject };

    const matchingLogs = await AuditLog.find(auditFilter, null, opts).lean();
    if (matchingLogs.length > 0) {
      const redactedLabel = `[redacted:${(emailDigest || 'user').slice(0, 12)}]`;
      const emailRegex = normalizedEmail
        ? new RegExp(escapeRegExp(normalizedEmail), 'gi')
        : null;

      await Promise.all(
        matchingLogs.map((entry) => {
          const nextDetails =
            emailRegex && entry.details
              ? entry.details.replace(emailRegex, redactedLabel)
              : entry.details;
          return AuditLog.updateOne(
            { _id: entry._id },
            { $set: { user: null, details: nextDetails } },
            opts
          );
        })
      );
      summary.auditLogsAnonymized = matchingLogs.length;
    }
  }

  logger.info('Cascade user cleanup completed', {
    userId: idObject ? String(idObject) : null,
    emailRef: emailDigest ? emailDigest.slice(0, 12) : null,
    summary,
  });

  return summary;
};

cascadeUserCleanup.hashEmail = hashEmail;

module.exports = cascadeUserCleanup;
