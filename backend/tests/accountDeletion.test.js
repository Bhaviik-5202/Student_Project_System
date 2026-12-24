/**
 * Permanent Account Deletion API Tests
 * Covers authenticated request/cancel, public web flow, admin confirmation,
 * real-time notifications, hard deletion, session invalidation, and auto-deadline fallback.
 */
const request = require('supertest');
const { expect } = require('chai');
const app = require('../server');
const User = require('../models/user.model');
const Student = require('../models/student.model');
const Notification = require('../models/notification.model');
const DeletionRequest = require('../models/deletionRequest.model');
const accountDeletionService = require('../services/accountDeletion.service');

describe('Account Deletion API', function () {
  this.timeout(20000);

  let adminToken;
  let studentToken;
  let studentId;
  let createdRequestId;

  const studentEmail = `deltest+${Date.now()}@example.com`;
  const studentPassword = 'DeletePass123!';

  const adminEmail =
    process.env.SUPER_ADMIN_EMAIL ||
    process.env.ADMIN_EMAIL ||
    'er.bhavik5202@gmail.com';
  const adminPassword =
    process.env.SUPER_ADMIN_PASSWORD ||
    process.env.ADMIN_PASSWORD ||
    'Bhaviik@5202StuProject01';

  before(async function () {
    // Register & login student
    const reg = await request(app).post('/api/v1/auth/register').send({
      name: 'Deletion Test Student',
      email: studentEmail,
      password: studentPassword,
      role: 'student',
      department: 'Computer Engineering',
      semester: 'Sem 6',
      academicYear: '2025-26',
      bypassOTP: true,
    });
    expect(reg.statusCode).to.equal(201);
    studentId = reg.body.data._id || reg.body.data.id;

    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: studentEmail,
      password: studentPassword,
    });
    expect(loginRes.statusCode).to.equal(200);
    studentToken = loginRes.body.data.token;

    // Login super admin
    const adminLogin = await request(app).post('/api/v1/auth/login').send({
      email: adminEmail,
      password: adminPassword,
    });
    expect(adminLogin.statusCode).to.equal(200);
    adminToken = adminLogin.body.data.token;
  });

  it('rejects deletion request without exact uppercase DELETE confirmation', async function () {
    const res = await request(app)
      .post('/api/v1/auth/deletion-request')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        password: studentPassword,
        confirmationText: 'delete',
        reasonCategory: 'Other',
      });
    expect(res.statusCode).to.equal(400);
    expect(res.body.success).to.be.false;
  });

  it('rejects deletion request without reason', async function () {
    const res = await request(app)
      .post('/api/v1/auth/deletion-request')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ password: studentPassword, confirmationText: 'DELETE' });
    expect(res.statusCode).to.equal(400);
    expect(res.body.success).to.be.false;
  });

  it('rejects deletion request with wrong password', async function () {
    const res = await request(app)
      .post('/api/v1/auth/deletion-request')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        password: 'wrongpassword',
        confirmationText: 'DELETE',
        reasonCategory: 'Other',
      });
    expect(res.statusCode).to.equal(401);
    expect(res.body.success).to.be.false;
  });

  it('blocks admin self-deletion', async function () {
    const res = await request(app)
      .post('/api/v1/auth/deletion-request')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        password: adminPassword,
        confirmationText: 'DELETE',
        reasonCategory: 'Other',
      });
    expect(res.statusCode).to.equal(403);
  });

  it('creates pending request, notifies admin, blocks duplicates, allows cancel, and supports admin reject', async function () {
    const createRes = await request(app)
      .post('/api/v1/auth/deletion-request')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        password: studentPassword,
        confirmationText: 'DELETE',
        reasonCategory: 'No Longer Using System',
        reason: 'Testing self-service deletion flow',
        source: 'in_app',
      });
    expect(createRes.statusCode).to.equal(201);
    expect(createRes.body.data.request.status).to.equal('pending');
    expect(createRes.body.data.request.reasonCategory).to.equal('No Longer Using System');

    // Admin received real-time notification
    const adminNotif = await Notification.findOne({
      'metadata.type': 'account_deletion_request',
      'metadata.requestId': createRes.body.data.request._id,
    }).lean();
    expect(adminNotif).to.not.be.null;

    // Duplicate blocked
    const dupRes = await request(app)
      .post('/api/v1/auth/deletion-request')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        password: studentPassword,
        confirmationText: 'DELETE',
        reasonCategory: 'Other',
      });
    expect(dupRes.statusCode).to.equal(409);

    // Non-admin forbidden from admin listing
    const forbidRes = await request(app)
      .get('/api/v1/admin/deletion-requests')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(forbidRes.statusCode).to.equal(403);

    // Cancel pending request
    const cancelRes = await request(app)
      .delete('/api/v1/auth/deletion-request')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(cancelRes.statusCode).to.equal(200);
    expect(cancelRes.body.data.request.status).to.equal('cancelled');

    // Submit again & test admin reject flow
    const rejectableRes = await request(app)
      .post('/api/v1/auth/deletion-request')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        password: studentPassword,
        confirmationText: 'DELETE',
        reasonCategory: 'Privacy Concerns',
        source: 'mobile',
      });
    expect(rejectableRes.statusCode).to.equal(201);
    const rejId = rejectableRes.body.data.request._id;

    const rejectRes = await request(app)
      .post(`/api/v1/admin/deletion-requests/${rejId}/reject`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ adminNotes: 'Pending project evaluation' });
    expect(rejectRes.statusCode).to.equal(200);
    expect(rejectRes.body.data.request.status).to.equal('rejected');

    const statusAfterReject = await request(app)
      .get('/api/v1/auth/deletion-request')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(statusAfterReject.statusCode).to.equal(200);
    expect(statusAfterReject.body.data.pendingRequest).to.be.null;
    expect(statusAfterReject.body.data.latestRequest.status).to.equal('rejected');
  });

  it('supports public web deletion request, status check, and admin confirmation with hard delete', async function () {
    // Re-submit via unauthenticated public web endpoint using password verification
    const pubRes = await request(app)
      .post('/api/v1/auth/deletion-request/public')
      .send({
        email: studentEmail,
        password: studentPassword,
        confirmationText: 'DELETE',
        reason: 'Public web deletion test',
      });
    expect(pubRes.statusCode).to.equal(201);
    createdRequestId = pubRes.body.data.request._id;

    // Check public status
    const statusRes = await request(app)
      .post('/api/v1/auth/deletion-request/public/status')
      .send({ email: studentEmail, password: studentPassword });
    expect(statusRes.statusCode).to.equal(200);
    expect(statusRes.body.data.pendingRequest.status).to.equal('pending');

    // Admin lists requests
    const listRes = await request(app)
      .get('/api/v1/admin/deletion-requests')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(listRes.statusCode).to.equal(200);
    expect(
      listRes.body.data.requests.some((r) => String(r._id) === String(createdRequestId))
    ).to.be.true;

    // Admin confirms permanent deletion
    const confirmRes = await request(app)
      .post(`/api/v1/admin/deletion-requests/${createdRequestId}/confirm`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ adminNotes: 'Approved in automated test' });
    expect(confirmRes.statusCode, JSON.stringify(confirmRes.body)).to.equal(200);

    // User & Student docs are permanently deleted (hard delete)
    const deletedUser = await User.findById(studentId).lean();
    expect(deletedUser).to.be.null;
    const deletedStudent = await Student.findOne({ email: studentEmail }).lean();
    expect(deletedStudent).to.be.null;

    // Request record PII is scrubbed
    const doneReq = await DeletionRequest.findById(createdRequestId).lean();
    expect(doneReq.status).to.equal('completed');
    expect(doneReq.userEmail).to.equal('');
    expect(doneReq.userName).to.equal('Deleted User');

    // Existing JWT is immediately invalidated
    const profileAfter = await request(app)
      .get('/api/v1/auth/profile')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(profileAfter.statusCode).to.equal(401);

    // Login fails permanently
    const loginAfter = await request(app).post('/api/v1/auth/login').send({
      email: studentEmail,
      password: studentPassword,
    });
    expect(loginAfter.statusCode).to.equal(400);
  });

  it('auto-deletes overdue pending requests at deadline fallback', async function () {
    const overdueEmail = `overdue+${Date.now()}@example.com`;
    const reg = await request(app).post('/api/v1/auth/register').send({
      name: 'Overdue Deletion Student',
      email: overdueEmail,
      password: studentPassword,
      role: 'student',
      department: 'Computer Engineering',
      semester: 'Sem 5',
      academicYear: '2025-26',
      bypassOTP: true,
    });
    expect(reg.statusCode).to.equal(201);
    const overdueId = reg.body.data._id || reg.body.data.id;

    const reqRes = await request(app)
      .post('/api/v1/auth/deletion-request/public')
      .send({
        email: overdueEmail,
        password: studentPassword,
        confirmationText: 'DELETE',
      });
    expect(reqRes.statusCode).to.equal(201);
    const overdueReqId = reqRes.body.data.request._id;

    // Backdate deadline to simulate 7 days elapsed
    await DeletionRequest.updateOne(
      { _id: overdueReqId },
      { $set: { scheduledDeletionAt: new Date(Date.now() - 60000) } }
    );

    const autoRes = await accountDeletionService.processExpiredDeletionRequests();
    expect(autoRes.processed).to.be.at.least(1);

    const goneUser = await User.findById(overdueId).lean();
    expect(goneUser).to.be.null;

    const completedReq = await DeletionRequest.findById(overdueReqId).lean();
    expect(completedReq.status).to.equal('completed');
    expect(completedReq.processingMode).to.equal('auto_deadline');
  });
});
