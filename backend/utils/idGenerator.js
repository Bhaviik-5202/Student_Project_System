/**
 * Unique ID Generator & Department Normalizer Utility
 * Generates atomic, unique, department- & admission-year-wise Enrollment Numbers
 * in format YY + DEPARTMENT_CODE + SEQUENCE (e.g., 24CE001, 24IT001, 25CE001),
 * plus Faculty IDs (FAC2026XXXX) for staff/faculty.
 */
const User = require('../models/user.model');
const Student = require('../models/student.model');
const Staff = require('../models/staff.model');
const EnrollmentCounter = require('../models/enrollmentCounter.model');
const logger = require('./logger');

const DEPARTMENT_MAP = {
  CE: 'Computer Engineering',
  CSE: 'Computer Science & Engineering',
  CS: 'Computer Science',
  IT: 'Information Technology',
  EC: 'Electronics & Communication',
  ECE: 'Electronics & Communication',
  EE: 'Electrical Engineering',
  ME: 'Mechanical Engineering',
  CV: 'Civil Engineering',
  CIVIL: 'Civil Engineering',
  AI: 'Artificial Intelligence & Data Science',
  AIDS: 'Artificial Intelligence & Data Science',
  TBA: 'Computer Engineering',
};

const DEPARTMENT_CODE_MAP = {
  'computer engineering': 'CE',
  ce: 'CE',
  'computer science & engineering': 'CSE',
  'computer science and engineering': 'CSE',
  cse: 'CSE',
  'computer science': 'CS',
  cs: 'CS',
  'information technology': 'IT',
  it: 'IT',
  'electronics & communication': 'EC',
  'electronics and communication': 'EC',
  'electronics & communication engineering': 'EC',
  ec: 'EC',
  ece: 'EC',
  'electrical engineering': 'EE',
  ee: 'EE',
  'mechanical engineering': 'ME',
  me: 'ME',
  'civil engineering': 'CV',
  civil: 'CV',
  cv: 'CV',
  'ai & data science': 'AIDS',
  'ai and data science': 'AIDS',
  'artificial intelligence & data science': 'AIDS',
  'artificial intelligence and data science': 'AIDS',
  aids: 'AIDS',
  ai: 'AIDS',
};

const ENROLLMENT_FORMAT_REGEX = /^(\d{2})([A-Z]{2,5})(\d{3,})$/;

/**
 * Standardize department strings into full department names
 */
function normalizeDepartment(dept) {
  if (!dept || typeof dept !== 'string' || dept.trim() === '') {
    return 'Computer Engineering';
  }
  const trimmed = dept.trim();
  const upper = trimmed.toUpperCase();
  return DEPARTMENT_MAP[upper] || trimmed;
}

/**
 * Convert department name or code into a short uppercase department code (e.g. CE, IT)
 */
function getDepartmentCode(dept) {
  const normalized = normalizeDepartment(dept);
  const key = normalized.toLowerCase().replace(/\s+/g, ' ').trim();
  if (DEPARTMENT_CODE_MAP[key]) {
    return DEPARTMENT_CODE_MAP[key];
  }
  const words = normalized
    .replace(/[^a-zA-Z\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w && w.toLowerCase() !== 'and' && w.toLowerCase() !== 'of');

  if (words.length >= 2) {
    return words
      .map((w) => w[0].toUpperCase())
      .join('')
      .slice(0, 4);
  }
  if (words.length === 1) {
    return words[0].slice(0, 3).toUpperCase();
  }
  return 'CE';
}

/**
 * Extract 2-digit admission year (YY) from admissionYear, academicYear (e.g. "2024-25"), or createdAt
 */
function extractAdmissionYY({ admissionYear, academicYear, createdAt } = {}) {
  if (admissionYear !== undefined && admissionYear !== null && String(admissionYear).trim() !== '') {
    const raw = String(admissionYear).trim();
    const four = raw.match(/(\d{4})/);
    if (four) return four[1].slice(-2);
    const two = raw.match(/^(\d{2})$/);
    if (two) return two[1];
  }

  if (academicYear && typeof academicYear === 'string') {
    const trimmed = academicYear.trim();
    const four = trimmed.match(/(\d{4})/);
    if (four) return four[1].slice(-2);
    const two = trimmed.match(/^(\d{2})\b/);
    if (two) return two[1];
  }

  if (createdAt) {
    const d = new Date(createdAt);
    if (!Number.isNaN(d.getTime())) {
      return String(d.getFullYear()).slice(-2);
    }
  }

  return String(new Date().getFullYear()).slice(-2);
}

/**
 * Atomically increment and return the next Enrollment Number: YY + DEPT_CODE + SEQ (min 3 digits)
 * Uses MongoDB atomic counter so simultaneous registrations never collide and deleted numbers
 * are never reused.
 */
async function generateEnrollmentNumber({
  department,
  academicYear,
  admissionYear,
  createdAt,
  session = null,
} = {}) {
  const yy = extractAdmissionYY({ admissionYear, academicYear, createdAt });
  const deptCode = getDepartmentCode(department);
  const prefix = `${yy}${deptCode}`;
  const opts = session ? { session } : {};

  while (true) {
    const counter = await EnrollmentCounter.findOneAndUpdate(
      { _id: prefix },
      { $inc: { seq: 1 } },
      { upsert: true, returnDocument: 'after', ...opts }
    );
    const seq = counter?.seq || 1;
    const candidate = `${prefix}${String(seq).padStart(3, '0')}`;

    const [existingUser, existingStudent] = await Promise.all([
      User.exists({ enrollmentNumber: candidate }),
      Student.exists({ enrollmentNumber: candidate }),
    ]);

    if (!existingUser && !existingStudent) {
      return candidate;
    }
  }
}

/**
 * Sync EnrollmentCounter collection with the highest sequence currently stored in User/Student
 * so future registrations never collide after imports or migrations.
 */
async function syncEnrollmentCounters() {
  const [users, students] = await Promise.all([
    User.find({ enrollmentNumber: ENROLLMENT_FORMAT_REGEX })
      .select('enrollmentNumber')
      .lean(),
    Student.find({ enrollmentNumber: ENROLLMENT_FORMAT_REGEX })
      .select('enrollmentNumber')
      .lean(),
  ]);

  const maxByPrefix = new Map();
  const inspect = (val) => {
    const m = String(val || '').toUpperCase().match(ENROLLMENT_FORMAT_REGEX);
    if (!m) return;
    const prefix = `${m[1]}${m[2]}`;
    const num = parseInt(m[3], 10);
    if (Number.isFinite(num) && num > (maxByPrefix.get(prefix) || 0)) {
      maxByPrefix.set(prefix, num);
    }
  };

  users.forEach((u) => inspect(u.enrollmentNumber));
  students.forEach((s) => inspect(s.enrollmentNumber));

  for (const [prefix, maxSeq] of maxByPrefix.entries()) {
    await EnrollmentCounter.findOneAndUpdate(
      { _id: prefix },
      { $max: { seq: maxSeq } },
      { upsert: true }
    );
  }
}

/**
 * Generate a unique Faculty ID for Faculty/Staff
 * Format: FAC20260001, FAC20260002...
 */
async function generateFacultyId() {
  const year = new Date().getFullYear();
  const prefix = `FAC${year}`;

  const facultyCount = await User.countDocuments({
    role: { $in: ['faculty', 'admin'] },
    facultyId: new RegExp(`^${prefix}`),
  });

  let seq = facultyCount + 1;
  let candidate = `${prefix}${String(seq).padStart(4, '0')}`;

  while (true) {
    const existingUser = await User.findOne({ facultyId: candidate });
    const existingStaff = await Staff.findOne({ facultyId: candidate });

    if (!existingUser && !existingStaff) {
      break;
    }
    seq++;
    candidate = `${prefix}${String(seq).padStart(4, '0')}`;
  }

  return candidate;
}

/**
 * Drop obsolete rollNumber unique indexes if still present in MongoDB
 */
async function dropLegacyRollNumberIndexes() {
  const collections = [User.collection, Student.collection];
  for (const col of collections) {
    try {
      const indexes = await col.indexes();
      const rollIdx = indexes.find((idx) => idx.name === 'rollNumber_1');
      if (rollIdx) {
        await col.dropIndex('rollNumber_1');
        logger.info(`Dropped legacy index rollNumber_1 on ${col.collectionName}`);
      }
    } catch {
      // Index may already be removed or collection not yet initialized
    }
  }
}

/**
 * Backfill / migrate existing students to atomic YY + DEPT_CODE + SEQ enrollment numbers,
 * remove legacy rollNumber fields, and backfill Faculty IDs.
 */
async function backfillMissingIdentifiers() {
  const summary = {
    studentsMigrated: 0,
    facultyBackfilled: 0,
    rollNumbersRemoved: 0,
  };

  try {
    await dropLegacyRollNumberIndexes();
    await syncEnrollmentCounters();

    // Migrate students missing a valid YY+DEPT+SEQ enrollmentNumber (oldest first)
    const studentUsers = await User.find({ role: 'student' }).sort({
      createdAt: 1,
      _id: 1,
    });

    for (const u of studentUsers) {
      const existingEnrollment = String(u.enrollmentNumber || '')
        .trim()
        .toUpperCase();
      const isValidFormat = ENROLLMENT_FORMAT_REGEX.test(existingEnrollment);
      const cleanDept = normalizeDepartment(u.department);

      let finalEnrollment = existingEnrollment;
      if (!isValidFormat) {
        finalEnrollment = await generateEnrollmentNumber({
          department: cleanDept,
          academicYear: u.academicYear,
          createdAt: u.createdAt,
        });
        summary.studentsMigrated += 1;
      }

      const updateFields = {
        enrollmentNumber: finalEnrollment,
        department: cleanDept,
      };
      await User.updateOne(
        { _id: u._id },
        {
          $set: updateFields,
          $unset: { rollNumber: '' },
        },
        { strict: false }
      );

      // Keep Student collection synced with identical enrollmentNumber
      const existingStudent = await Student.findOne({ email: u.email });
      if (existingStudent) {
        await Student.updateOne(
          { _id: existingStudent._id },
          {
            $set: {
              enrollmentNumber: finalEnrollment,
              department: cleanDept,
              name: u.name,
              phone: u.phone || existingStudent.phone || '',
              semester: u.semester || existingStudent.semester || 'Sem 1',
              academicYear: u.academicYear || existingStudent.academicYear || '2024-25',
            },
            $unset: { rollNumber: '' },
          },
          { strict: false }
        );
      } else {
        await Student.create({
          name: u.name,
          email: u.email,
          enrollmentNumber: finalEnrollment,
          department: cleanDept,
          semester: u.semester || 'Sem 1',
          academicYear: u.academicYear || '2024-25',
          year: Number(u.year) || 1,
          phone: u.phone || '',
          status: u.status === 'inactive' ? 'Inactive' : 'Active',
        });
      }
    }

    // Handle any orphan Student documents without a matching User record
    const orphanStudents = await Student.find({
      $or: [
        { enrollmentNumber: { $exists: false } },
        { enrollmentNumber: null },
        { enrollmentNumber: '' },
        { enrollmentNumber: { $not: ENROLLMENT_FORMAT_REGEX } },
      ],
    }).sort({ createdAt: 1, _id: 1 });

    for (const s of orphanStudents) {
      const cleanDept = normalizeDepartment(s.department);
      const enrollmentNumber = await generateEnrollmentNumber({
        department: cleanDept,
        academicYear: s.academicYear,
        createdAt: s.createdAt,
      });
      await Student.updateOne(
        { _id: s._id },
        {
          $set: { enrollmentNumber, department: cleanDept },
          $unset: { rollNumber: '' },
        },
        { strict: false }
      );
      summary.studentsMigrated += 1;
    }

    // Remove stray rollNumber field from all remaining User & Student records (bypass Mongoose strict schema stripping)
    const [uUnset, sUnset] = await Promise.all([
      User.collection.updateMany(
        { rollNumber: { $exists: true } },
        { $unset: { rollNumber: '' } }
      ),
      Student.collection.updateMany(
        { rollNumber: { $exists: true } },
        { $unset: { rollNumber: '' } }
      ),
    ]);
    summary.rollNumbersRemoved =
      (uUnset.modifiedCount || 0) + (sUnset.modifiedCount || 0);

    // Backfill faculty missing facultyId
    const facultyWithoutId = await User.find({
      role: 'faculty',
      $or: [
        { facultyId: { $exists: false } },
        { facultyId: null },
        { facultyId: '' },
        { facultyId: /^TEMP-/i },
      ],
    });

    for (const u of facultyWithoutId) {
      const facultyId = await generateFacultyId();
      u.facultyId = facultyId;
      u.department = normalizeDepartment(u.department);
      await u.save();

      await Staff.findOneAndUpdate(
        { email: u.email },
        {
          facultyId,
          department: u.department,
          name: u.name,
          designation: u.designation || 'Assistant Professor',
          phone: u.phone,
          status: 'Active',
        },
        { upsert: true, returnDocument: 'after' }
      );
      summary.facultyBackfilled += 1;
    }

    await syncEnrollmentCounters();
  } catch (error) {
    logger.error('Error during backfillMissingIdentifiers:', error);
  }

  return summary;
}

module.exports = {
  ENROLLMENT_FORMAT_REGEX,
  generateEnrollmentNumber,
  generateFacultyId,
  normalizeDepartment,
  getDepartmentCode,
  extractAdmissionYY,
  syncEnrollmentCounters,
  backfillMissingIdentifiers,
};
