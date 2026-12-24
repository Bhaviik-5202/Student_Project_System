/**
 * Student Service
 * Business logic layer for student-related operations.
 */
const studentRepository = require('../repositories/student.repository');
const projectRepository = require('../repositories/project.repository');
const userRepository = require('../repositories/user.repository');
const cascadeUserCleanup = require('../utils/cascadeCleanup');
const {
  generateEnrollmentNumber,
  normalizeDepartment,
} = require('../utils/idGenerator');

/**
 * Standardized response helper for services
 * @param {boolean} error - Whether the operation failed
 * @param {any} data - The payload to return
 * @param {string} message - Descriptive status message
 * @returns {Object} { error, data, message }
 */
const response = (error, data, message) => ({ error, data, message });

/**
 * Get student projects
 * @param {string} studentId - Student identifier
 * @returns {Promise<Object>} Formatted service response with owned projects list
 */
exports.getProjects = async (studentId) => {
  try {
    const projects = await projectRepository.findAll({ owner: studentId });
    return response(false, projects, 'Student projects fetched successfully');
  } catch (err) {
    return response(
      true,
      null,
      err.message || 'Failed to fetch student projects'
    );
  }
};

/**
 * Fetch all students
 * @returns {Promise<Object>} Formatted service response with global student list
 */
exports.getAll = async (currentUser = null) => {
  try {
    let allowedStudentIds = null;
    if (currentUser && currentUser.role === 'faculty') {
      const facultyId = currentUser._id || currentUser.id;
      const facultyProjects = await projectRepository.findAll({
        $or: [{ guide: facultyId }, { coGuide: facultyId }],
      });
      allowedStudentIds = new Set();
      (facultyProjects || []).forEach((p) => {
        if (p.leader) {
          allowedStudentIds.add((p.leader._id || p.leader).toString());
          if (p.leader.email)
            allowedStudentIds.add(p.leader.email.toLowerCase());
        }
        (p.members || []).forEach((m) => {
          allowedStudentIds.add((m._id || m).toString());
          if (m.email) allowedStudentIds.add(m.email.toLowerCase());
        });
      });
    }

    const [studentUsers, legacyStudents] = await Promise.all([
      userRepository.findAll(
        { role: 'student' },
        { select: '-password', lean: true }
      ),
      studentRepository.findAll(),
    ]);

    const studentMap = new Map();

    (studentUsers || []).forEach((u) => {
      studentMap.set(u.email.toLowerCase(), {
        _id: u._id,
        id: u._id,
        name: u.name,
        email: u.email,
        enrollmentNumber: u.enrollmentNumber || '',
        department: normalizeDepartment(u.department),
        semester: u.semester || 'Sem 1',
        academicYear: u.academicYear || '2024-25',
        year: u.year || '1',
        phone: u.phone || '',
        status: u.status === 'inactive' ? 'Inactive' : 'Active',
        avatar: u.avatar || null,
        registrationDate: u.createdAt || new Date(),
      });
    });

    (legacyStudents || []).forEach((s) => {
      const email = s.email?.toLowerCase();
      if (email && studentMap.has(email)) {
        const existing = studentMap.get(email);
        studentMap.set(email, {
          ...existing,
          enrollmentNumber: s.enrollmentNumber || existing.enrollmentNumber,
          department: normalizeDepartment(s.department || existing.department),
          semester: s.semester || existing.semester,
          academicYear: s.academicYear || existing.academicYear,
          year: s.year || existing.year,
          phone: s.phone || existing.phone,
          status: s.status || existing.status,
          avatar: s.avatar || existing.avatar,
        });
      } else if (s._id) {
        studentMap.set(s._id.toString(), {
          _id: s._id,
          id: s._id,
          name: s.name,
          email: s.email || '',
          enrollmentNumber: s.enrollmentNumber || '',
          department: normalizeDepartment(s.department),
          semester: s.semester || 'Sem 1',
          academicYear: s.academicYear || '2024-25',
          year: s.year || '1',
          phone: s.phone || '',
          status: s.status || 'Active',
          registrationDate: s.createdAt || new Date(),
        });
      }
    });

    let resultList = Array.from(studentMap.values());
    if (allowedStudentIds) {
      resultList = resultList.filter(
        (s) =>
          allowedStudentIds.has((s._id || s.id).toString()) ||
          (s.email && allowedStudentIds.has(s.email.toLowerCase()))
      );
    }

    return response(false, resultList, 'Students fetched successfully');
  } catch (err) {
    return response(true, null, err.message || 'Failed to fetch students');
  }
};

/**
 * Get detailed student profile by ID
 * @param {string} id - Student ID
 * @returns {Promise<Object>} Formatted service response with student data
 */
exports.getById = async (id) => {
  try {
    let student = await studentRepository.findById(id);
    if (!student) {
      const user = await userRepository.findById(id, {
        select: '-password',
        lean: true,
      });
      if (user && (user.role === 'student' || !user.role)) {
        const existingStudent = await studentRepository.findByEmail(user.email);
        if (existingStudent) {
          student = existingStudent;
        } else {
          student = {
            _id: user._id,
            id: user._id,
            name: user.name,
            email: user.email,
            enrollmentNumber: user.enrollmentNumber || '',
            department: normalizeDepartment(user.department),
            semester: user.semester || 'Sem 1',
            academicYear: user.academicYear || '2024-25',
            year: user.year || 1,
            phone: user.phone || '',
            status: user.status === 'inactive' ? 'Inactive' : 'Active',
            avatar: user.avatar || null,
          };
        }
      }
    }
    if (!student) return response(true, null, 'Student not found');
    return response(false, student, 'Student fetched successfully');
  } catch (err) {
    return response(true, null, err.message || 'Failed to fetch student');
  }
};

/**
 * Update student profile attributes
 * @param {string} id - Student ID
 * @param {Object} data - Updated attributes
 * @returns {Promise<Object>} Formatted service response with updated student
 */
exports.update = async (id, data) => {
  try {
    const cleanDepartment = data.department
      ? normalizeDepartment(data.department)
      : undefined;
    const updateData = { ...data };
    delete updateData.rollNumber;
    if (cleanDepartment) updateData.department = cleanDepartment;

    let student = await studentRepository.update(id, updateData);
    let user = null;

    if (student) {
      user = await userRepository.findByEmail(student.email);
      if (user) {
        await userRepository.update(user._id, {
          name: data.name || user.name,
          department: cleanDepartment || user.department,
          year: data.year ? String(data.year) : user.year,
          semester: data.semester || user.semester,
          academicYear: data.academicYear || user.academicYear,
          phone: data.phone !== undefined ? data.phone : user.phone,
          status: data.status ? data.status.toLowerCase() : user.status,
          enrollmentNumber: data.enrollmentNumber || user.enrollmentNumber,
        });
      }
    } else {
      user = await userRepository.findById(id);
      if (user) {
        user = await userRepository.update(id, {
          name: data.name || user.name,
          department: cleanDepartment || user.department,
          year: data.year ? String(data.year) : user.year,
          semester: data.semester || user.semester,
          academicYear: data.academicYear || user.academicYear,
          phone: data.phone !== undefined ? data.phone : user.phone,
          status: data.status ? data.status.toLowerCase() : user.status,
          enrollmentNumber: data.enrollmentNumber || user.enrollmentNumber,
        });
        let studentRecord = await studentRepository.findByEmail(user.email);
        if (studentRecord) {
          student = await studentRepository.update(
            studentRecord._id,
            updateData
          );
        } else {
          const finalEnrollment =
            data.enrollmentNumber ||
            user.enrollmentNumber ||
            (await generateEnrollmentNumber({
              department: cleanDepartment || user.department,
              academicYear: data.academicYear || user.academicYear,
              createdAt: user.createdAt,
            }));
          student = await studentRepository.create({
            name: user.name,
            email: user.email,
            enrollmentNumber: finalEnrollment,
            department: cleanDepartment || user.department,
            semester: data.semester || user.semester || 'Sem 1',
            academicYear: data.academicYear || user.academicYear || '2024-25',
            year: Number(data.year) || 1,
            phone: data.phone || '',
            status: 'Active',
          });
        }
      }
    }

    if (!student && !user) return response(true, null, 'Student not found');
    return response(false, student || user, 'Student updated successfully');
  } catch (err) {
    return response(true, null, err.message || 'Failed to update student');
  }
};

/**
 * Create a new student record with backend-generated unique Enrollment Number (YY+DEPT+SEQ)
 * and login-capable User account.
 */
exports.create = async (data = {}) => {
  let createdUser = null;
  try {
    const cleanName = String(data.name || '').trim();
    const cleanEmail = String(data.email || '').trim().toLowerCase();
    const cleanPhone = String(data.phone || '').trim();
    const cleanDepartment = data.department
      ? normalizeDepartment(data.department)
      : 'Computer Engineering';
    const semester = String(data.semester || 'Semester 1').trim() || 'Semester 1';
    const academicYear = String(data.academicYear || '2025-26').trim() || '2025-26';
    const semMatch = semester.match(/(\d)/);
    const derivedYear = data.year
      ? Math.min(5, Math.max(1, Number(data.year) || 1))
      : semMatch
        ? Math.ceil(Number(semMatch[1]) / 2)
        : 1;
    const cleanStatus = String(data.status || 'Active').toLowerCase() === 'inactive' ? 'Inactive' : 'Active';

    if (!cleanName || cleanName.length < 2) {
      return { error: true, statusCode: 400, data: null, message: 'Full name is required (min 2 characters).' };
    }
    if (!cleanEmail || !/^\S+@\S+\.\S+$/.test(cleanEmail)) {
      return { error: true, statusCode: 400, data: null, message: 'A valid email address is required.' };
    }
    if (cleanPhone && !/^[+\d\s()-]{7,20}$/.test(cleanPhone)) {
      return { error: true, statusCode: 400, data: null, message: 'Please provide a valid mobile number.' };
    }
    if (data.password !== undefined && data.password !== '' && String(data.password).length < 6) {
      return { error: true, statusCode: 400, data: null, message: 'Password must be at least 6 characters.' };
    }

    const [existingUser, existingStudent] = await Promise.all([
      userRepository.findByEmail(cleanEmail),
      studentRepository.findByEmail(cleanEmail),
    ]);
    if (existingUser || existingStudent) {
      return { error: true, statusCode: 409, data: null, message: 'A student account with this email already exists.' };
    }

    // Always generate enrollmentNumber securely on backend (never accept client override on create)
    const enrollmentNumber = await generateEnrollmentNumber({
      department: cleanDepartment,
      academicYear,
      admissionYear: data.admissionYear,
    });

    createdUser = await userRepository.create({
      name: cleanName,
      email: cleanEmail,
      password: data.password || 'Student@123',
      role: 'student',
      department: cleanDepartment,
      semester,
      academicYear,
      phone: cleanPhone,
      year: String(derivedYear),
      enrollmentNumber,
      status: cleanStatus.toLowerCase(),
    });

    const student = await studentRepository.create({
      name: cleanName,
      email: cleanEmail,
      enrollmentNumber,
      department: cleanDepartment,
      year: derivedYear,
      semester,
      academicYear,
      phone: cleanPhone,
      status: cleanStatus,
    });

    return { error: false, statusCode: 201, data: student, message: 'Student registered successfully' };
  } catch (err) {
    if (createdUser?._id) {
      await userRepository.remove(createdUser._id).catch(() => {});
    }
    const isDup = err?.code === 11000;
    return {
      error: true,
      statusCode: isDup ? 409 : 400,
      data: null,
      message: isDup ? 'Email or enrollment number already exists.' : err.message || 'Failed to create student',
    };
  }
};

/**
 * Remove student profile
 * @param {string} id - Student ID
 * @returns {Promise<Object>} Formatted service response with deletion status
 */
exports.remove = async (id) => {
  try {
    let deletedStudent = null;
    let deletedUser = null;

    deletedStudent = await studentRepository.remove(id);

    if (deletedStudent && deletedStudent.email) {
      const user = await userRepository.findByEmail(deletedStudent.email);
      if (user) {
        deletedUser = await userRepository.remove(user._id);
      }
    } else {
      const user = await userRepository.findById(id);
      if (user) {
        deletedUser = await userRepository.remove(id);
        const studentRecord = await studentRepository.findByEmail(user.email);
        if (studentRecord) {
          deletedStudent = await studentRepository.remove(studentRecord._id);
        }
      }
    }

    if (!deletedStudent && !deletedUser) {
      return response(
        true,
        null,
        'Student does not exist or has already been deleted.'
      );
    }

    const targetEmail = deletedStudent?.email || deletedUser?.email;
    const targetUserId = deletedUser?._id || deletedStudent?._id;
    await cascadeUserCleanup(targetUserId, targetEmail);

    return response(false, null, 'Student deleted successfully');
  } catch (err) {
    return response(true, null, err.message || 'Failed to delete student');
  }
};
