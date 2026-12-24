/**
 * One-time / idempotent Enrollment Number migration script.
 * Connects using MONGO_URI from backend/.env, migrates all existing students
 * to YY + DEPARTMENT_CODE + SEQUENCE format, removes legacy rollNumber fields,
 * drops the old rollNumber_1 unique index, and syncs atomic counters.
 */
require('dotenv').config({
  path: require('path').resolve(__dirname, '../.env'),
});
const mongoose = require('mongoose');
const User = require('../models/user.model');
const Student = require('../models/student.model');
const { backfillMissingIdentifiers } = require('../utils/idGenerator');

async function main() {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error('MONGO_URI is not configured in backend/.env');
  }

  await mongoose.connect(uri);
  console.log('Connected to MongoDB. Running enrollment migration...');

  const summary = await backfillMissingIdentifiers();
  await Promise.all([User.syncIndexes(), Student.syncIndexes()]);

  console.log('Enrollment migration completed:', JSON.stringify(summary));
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('Migration failed:', err.message);
  process.exit(1);
});
