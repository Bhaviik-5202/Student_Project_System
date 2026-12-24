/**
 * Activity API Tests
 * Validates the tracking and retrieval of user actions and system events.
 */

const request = require('supertest');
const { expect } = require('chai');
const app = require('../server');

let adminToken;
let studentToken;

before(async function () {
  this.timeout(20000);

  const adminEmail =
    process.env.SUPER_ADMIN_EMAIL ||
    process.env.ADMIN_EMAIL ||
    'ci-admin@example.com';
  const adminPassword =
    process.env.SUPER_ADMIN_PASSWORD ||
    process.env.ADMIN_PASSWORD ||
    'CiTestAdminPassword!2026';

  const adminLogin = await request(app).post('/api/v1/auth/login').send({
    email: adminEmail,
    password: adminPassword,
  });
  expect(adminLogin.statusCode).to.equal(200);
  adminToken = adminLogin.body.data.token;

  const studentUser = {
    name: 'Activity Student',
    email: `activity+${Date.now()}@example.com`,
    password: 'testpass123',
    role: 'student',
    department: 'Computer Engineering',
    semester: 'Sem 1',
    academicYear: '2024-25',
    bypassOTP: true,
  };

  await request(app).post('/api/v1/auth/register').send(studentUser);
  const stuLogin = await request(app).post('/api/v1/auth/login').send({
    email: studentUser.email,
    password: studentUser.password,
  });
  studentToken = stuLogin.body.data.token;
});

describe('Activity API', function () {
  it('should fetch activities for admin', async function () {
    const res = await request(app)
      .get('/api/v1/activities')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.statusCode).to.equal(200);
    expect(res.body.success).to.be.true;
    expect(res.body.data).to.be.an('array');
  });

  it('should deny students from fetching all system activities', async function () {
    const res = await request(app)
      .get('/api/v1/activities')
      .set('Authorization', `Bearer ${studentToken}`);

    expect(res.statusCode).to.equal(403);
  });

  it('should fail without token', async function () {
    const res = await request(app).get('/api/v1/activities');
    expect(res.statusCode).to.equal(401);
  });
});
