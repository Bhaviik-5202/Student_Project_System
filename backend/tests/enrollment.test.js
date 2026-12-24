/**
 * Enrollment Number & Password Security Tests
 * Covers:
 *  - YY + DEPARTMENT_CODE + SEQUENCE format across departments & admission years
 *  - Atomic concurrency safety (Promise.all simultaneous registrations)
 *  - Deleted student numbers are never reused
 *  - Legacy rollNumber migration via backfillMissingIdentifiers()
 *  - POST /api/v1/auth/verify-password & POST /api/v1/auth/change-password validation
 */
const request = require('supertest');
const { expect } = require('chai');
const mongoose = require('mongoose');
const app = require('../server');
const User = require('../models/user.model');
const Student = require('../models/student.model');
const EnrollmentCounter = require('../models/enrollmentCounter.model');
const {
  generateEnrollmentNumber,
  backfillMissingIdentifiers,
} = require('../utils/idGenerator');

describe('Enrollment Number & Password Security', function () {
  this.timeout(30000);

  let adminToken;
  const adminEmail =
    process.env.SUPER_ADMIN_EMAIL ||
    process.env.ADMIN_EMAIL ||
    'er.bhavik5202@gmail.com';
  const adminPassword =
    process.env.SUPER_ADMIN_PASSWORD ||
    process.env.ADMIN_PASSWORD ||
    'Bhaviik@5202StuProject01';

  before(async function () {
    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: adminEmail,
      password: adminPassword,
    });
    expect(loginRes.statusCode).to.equal(200);
    adminToken = loginRes.body.data.token;
  });

  it('generates department-wise and admission-year-wise sequential IDs (24CE001, 24CE002, 24IT001, 25CE001, 25IT001)', async function () {
    await EnrollmentCounter.deleteMany({ _id: { $in: ['24ME', '24EE', '25ME', '25EE'] } });

    const a1 = await generateEnrollmentNumber({ department: 'Mechanical Engineering', academicYear: '2024-25' });
    const a2 = await generateEnrollmentNumber({ department: 'Mechanical Engineering', academicYear: '2024-25' });
    const b1 = await generateEnrollmentNumber({ department: 'Electrical Engineering', academicYear: '2024-25' });
    const c1 = await generateEnrollmentNumber({ department: 'Mechanical Engineering', academicYear: '2025-26' });
    const d1 = await generateEnrollmentNumber({ department: 'Electrical Engineering', academicYear: '2025-26' });

    expect(a1).to.equal('24ME001');
    expect(a2).to.equal('24ME002');
    expect(b1).to.equal('24EE001');
    expect(c1).to.equal('25ME001');
    expect(d1).to.equal('25EE001');
  });

  it('prevents duplicate enrollment numbers under simultaneous registrations', async function () {
    const stamp = Date.now();
    const calls = Array.from({ length: 5 }, (_, idx) =>
      request(app)
        .post('/api/v1/auth/register')
        .send({
          name: `Concurrent Student ${idx}`,
          email: `concurrent_${stamp}_${idx}@example.com`,
          password: 'Password123!',
          role: 'student',
          department: 'Information Technology',
          semester: 'Sem 1',
          academicYear: '2025-26',
          bypassOTP: true,
        })
    );

    const results = await Promise.all(calls);
    const numbers = [];
    for (const r of results) {
      expect(r.statusCode, JSON.stringify(r.body)).to.equal(201);
      expect(r.body.data.enrollmentNumber).to.match(/^25IT\d{3}$/);
      expect(r.body.data).to.not.have.property('rollNumber');
      numbers.push(r.body.data.enrollmentNumber);
    }

    expect(new Set(numbers).size).to.equal(5);
  });

  it('never reuses a deleted student enrollment number', async function () {
    const stamp = Date.now();
    const first = await request(app)
      .post('/api/v1/students')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'First Deleted',
        email: `reuse1_${stamp}@example.com`,
        department: 'Computer Engineering',
        academicYear: '2026-27',
        semester: 'Sem 1',
      });
    expect(first.statusCode).to.equal(201);
    const firstEnroll = first.body.data.enrollmentNumber;
    expect(firstEnroll).to.match(/^26CE\d{3}$/);

    const delRes = await request(app)
      .delete(`/api/v1/students/${first.body.data._id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delRes.statusCode).to.equal(200);

    const second = await request(app)
      .post('/api/v1/students')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Second After Delete',
        email: `reuse2_${stamp}@example.com`,
        department: 'Computer Engineering',
        academicYear: '2026-27',
        semester: 'Sem 1',
      });
    expect(second.statusCode).to.equal(201);
    const secondEnroll = second.body.data.enrollmentNumber;
    expect(secondEnroll).to.match(/^26CE\d{3}$/);
    expect(secondEnroll).to.not.equal(firstEnroll);
    expect(Number(secondEnroll.slice(-3))).to.equal(Number(firstEnroll.slice(-3)) + 1);
  });

  it('migrates legacy rollNumber records cleanly via backfillMissingIdentifiers()', async function () {
    const legacyEmail = `legacy_${Date.now()}@example.com`;
    const usersCol = mongoose.connection.collection('users');
    const studentsCol = mongoose.connection.collection('students');

    const { insertedId } = await usersCol.insertOne({
      name: 'Legacy Roll Student',
      email: legacyEmail,
      password: 'hashed-legacy-password',
      role: 'student',
      status: 'active',
      department: 'Civil Engineering',
      academicYear: '2023-24',
      semester: 'Sem 7',
      rollNumber: 'OLD123',
      createdAt: new Date('2023-08-01T00:00:00Z'),
      updatedAt: new Date('2023-08-01T00:00:00Z'),
    });

    await studentsCol.insertOne({
      name: 'Legacy Roll Student',
      email: legacyEmail,
      department: 'Civil Engineering',
      academicYear: '2023-24',
      semester: 'Sem 7',
      rollNumber: 'OLD123',
      status: 'Active',
      createdAt: new Date('2023-08-01T00:00:00Z'),
      updatedAt: new Date('2023-08-01T00:00:00Z'),
    });

    await backfillMissingIdentifiers();

    const migratedUser = await usersCol.findOne({ _id: insertedId });
    const migratedStudent = await studentsCol.findOne({ email: legacyEmail });

    expect(migratedUser.enrollmentNumber).to.match(/^23CI\d{3}|^23CV\d{3}|^23CE\d{3}$/);
    expect(migratedUser.rollNumber).to.be.undefined;
    expect(migratedStudent.enrollmentNumber).to.equal(migratedUser.enrollmentNumber);
    expect(migratedStudent.rollNumber).to.be.undefined;

    await User.deleteOne({ _id: insertedId });
    await Student.deleteOne({ email: legacyEmail });
  });

  it('verifies current password and validates change-password rules', async function () {
    const email = `pwtest_${Date.now()}@example.com`;
    const initialPw = 'InitialPass123!';
    const nextPw = 'UpdatedPass456!';

    const reg = await request(app).post('/api/v1/auth/register').send({
      name: 'Password Test Student',
      email,
      password: initialPw,
      role: 'student',
      department: 'Computer Engineering',
      semester: 'Sem 4',
      academicYear: '2025-26',
      bypassOTP: true,
    });
    expect(reg.statusCode).to.equal(201);

    const login = await request(app).post('/api/v1/auth/login').send({
      email,
      password: initialPw,
    });
    expect(login.statusCode).to.equal(200);
    const token = login.body.data.token;

    // verify-password wrong -> 401
    const vpWrong = await request(app)
      .post('/api/v1/auth/verify-password')
      .set('Authorization', `Bearer ${token}`)
      .send({ password: 'WrongPassword!' });
    expect(vpWrong.statusCode).to.equal(401);

    // verify-password valid -> 200
    const vpOk = await request(app)
      .post('/api/v1/auth/verify-password')
      .set('Authorization', `Bearer ${token}`)
      .send({ password: initialPw });
    expect(vpOk.statusCode).to.equal(200);
    expect(vpOk.body.data.valid).to.be.true;

    // change-password wrong current -> 401
    const cpWrong = await request(app)
      .post('/api/v1/auth/change-password')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: 'WrongPassword!', newPassword: nextPw });
    expect(cpWrong.statusCode).to.equal(401);

    // change-password same as current -> 400
    const cpSame = await request(app)
      .post('/api/v1/auth/change-password')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: initialPw, newPassword: initialPw });
    expect(cpSame.statusCode).to.equal(400);

    // change-password too short -> 400
    const cpShort = await request(app)
      .post('/api/v1/auth/change-password')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: initialPw, newPassword: '123' });
    expect(cpShort.statusCode).to.equal(400);

    // change-password valid -> 200
    const cpOk = await request(app)
      .post('/api/v1/auth/change-password')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: initialPw, newPassword: nextPw });
    expect(cpOk.statusCode).to.equal(200);

    // new password logs in
    const newLogin = await request(app).post('/api/v1/auth/login').send({
      email,
      password: nextPw,
    });
    expect(newLogin.statusCode).to.equal(200);
  });
});
