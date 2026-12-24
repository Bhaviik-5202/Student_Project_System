/**
 * Staff Service
 * Business logic layer for faculty/staff onboarding, authentication account provisioning,
 * unique backend Faculty ID generation, and synchronized User + Staff CRUD.
 */
const bcrypt = require('bcrypt');
const staffRepository = require('../repositories/staff.repository');
const userRepository = require('../repositories/user.repository');
const notificationService = require('./notification.service');
const cascadeUserCleanup = require('../utils/cascadeCleanup');
const {
  generateFacultyId,
  normalizeDepartment,
} = require('../utils/idGenerator');

const EMAIL_REGEX = /^\S+@\S+\.\S+$/;
const PHONE_REGEX = /^[+\d\s()-]{7,20}$/;

const response = (error, data, message, statusCode) => ({
  error,
  data,
  message,
  ...(statusCode ? { statusCode } : {}),
});

/**
 * Onboard a new Faculty member (Admin only).
 * Creates BOTH a login-capable User account (hashed password) and a Staff profile
 * with a securely backend-generated unique Faculty ID.
 */
exports.create = async (data = {}) => {
  let createdUser = null;
  try {
    const cleanName = String(data.name || '').trim();
    const cleanEmail = String(data.email || '').trim().toLowerCase();
    const cleanPhone = String(data.phone || '').trim();
    const cleanDepartment = normalizeDepartment(data.department);
    const cleanDesignation = String(data.designation || 'Assistant Professor').trim() || 'Assistant Professor';
    const cleanQualification = String(data.qualification || '').trim();
    const cleanSpecialization = String(data.specialization || '').trim();
    const cleanStatus = String(data.status || 'Active').toLowerCase() === 'inactive' ? 'Inactive' : 'Active';
    const rawPassword = typeof data.password === 'string' ? data.password : '';
    const joiningDate = data.joiningDate ? new Date(data.joiningDate) : new Date();

    if (!cleanName || cleanName.length < 2) {
      return response(true, null, 'Full name is required (min 2 characters).', 400);
    }
    if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
      return response(true, null, 'A valid email address is required.', 400);
    }
    if (cleanPhone && !PHONE_REGEX.test(cleanPhone)) {
      return response(true, null, 'Please provide a valid mobile number.', 400);
    }
    if (!rawPassword || rawPassword.length < 6) {
      return response(
        true,
        null,
        'An initial password of at least 6 characters is required.',
        400
      );
    }
    if (Number.isNaN(joiningDate.getTime())) {
      return response(true, null, 'Invalid joining date.', 400);
    }

    const [existingUser, existingStaff] = await Promise.all([
      userRepository.findByEmail(cleanEmail),
      staffRepository.findByEmail(cleanEmail),
    ]);
    if (existingUser || existingStaff) {
      return response(
        true,
        null,
        'An account with this email address already exists.',
        409
      );
    }

    // Always generate unique Faculty ID on backend (never trust client-supplied ID on create)
    const facultyId = await generateFacultyId();

    createdUser = await userRepository.create({
      name: cleanName,
      email: cleanEmail,
      password: rawPassword, // hashed automatically in User pre-save hook
      role: 'faculty',
      facultyId,
      department: cleanDepartment,
      designation: cleanDesignation,
      qualification: cleanQualification,
      specialization: cleanSpecialization,
      phone: cleanPhone,
      joiningDate,
      status: cleanStatus.toLowerCase(),
    });

    const staff = await staffRepository.create({
      name: cleanName,
      email: cleanEmail,
      facultyId,
      department: cleanDepartment,
      designation: cleanDesignation,
      qualification: cleanQualification,
      specialization: cleanSpecialization,
      phone: cleanPhone,
      status: cleanStatus,
      joiningDate,
      role: 'faculty',
    });

    notificationService
      .create({
        user: createdUser._id,
        message: `Welcome to Student Project System, ${cleanName}! Your Faculty ID is ${facultyId}.`,
        type: 'success',
        metadata: { type: 'system', link: '/profile' },
      })
      .catch(() => {});

    notificationService.notifyAdmins({
      message: `New faculty member added: ${cleanName} (${facultyId})`,
      type: 'info',
      metadata: { type: 'system', link: '/staff' },
    });

    return response(
      false,
      {
        _id: createdUser._id,
        id: createdUser._id,
        dbId: createdUser._id,
        staffRecordId: staff._id,
        facultyId,
        staffId: facultyId,
        name: cleanName,
        email: cleanEmail,
        role: 'faculty',
        department: cleanDepartment,
        designation: cleanDesignation,
        qualification: cleanQualification,
        specialization: cleanSpecialization,
        phone: cleanPhone,
        status: cleanStatus,
        joiningDate,
        avatar: createdUser.avatar || null,
      },
      'Faculty member registered successfully',
      201
    );
  } catch (err) {
    // Roll back User if Staff insert failed so DB stays consistent
    if (createdUser?._id) {
      await userRepository.remove(createdUser._id).catch(() => {});
    }
    const isDup = err?.code === 11000;
    return response(
      true,
      null,
      isDup ? 'Email address or Faculty ID already exists.' : err.message || 'Failed to create faculty member',
      isDup ? 409 : 400
    );
  }
};

/**
 * Fetch all registered faculty staff members
 */
exports.getAll = async () => {
  try {
    const superAdminEmail = (
      process.env.SUPER_ADMIN_EMAIL ||
      process.env.ADMIN_EMAIL ||
      'er.bhavik5202@gmail.com'
    )
      .toLowerCase()
      .trim();

    const [facultyUsers, legacyStaff] = await Promise.all([
      userRepository.findAll(
        { role: 'faculty', email: { $ne: superAdminEmail } },
        { select: '-password', lean: true }
      ),
      staffRepository.findAll({
        email: { $ne: superAdminEmail },
        role: { $ne: 'admin' },
      }),
    ]);

    const staffMap = new Map();

    (facultyUsers || []).forEach((u) => {
      const email = u.email?.toLowerCase().trim();
      if (!email || email === superAdminEmail || u.role === 'admin') return;

      const facId = u.facultyId || u.staffId || '';
      staffMap.set(email, {
        _id: u._id,
        id: u._id,
        dbId: u._id,
        facultyId: facId,
        staffId: facId,
        name: u.name,
        email: u.email,
        role: 'Faculty',
        designation: u.designation || 'Assistant Professor',
        qualification: u.qualification || '',
        specialization: u.specialization || '',
        department: normalizeDepartment(u.department),
        phone: u.phone || '',
        status: u.status === 'inactive' ? 'Inactive' : 'Active',
        joiningDate: u.joiningDate || u.createdAt || new Date(),
        avatar: u.avatar || null,
      });
    });

    (legacyStaff || []).forEach((s) => {
      const email = s.email?.toLowerCase().trim();
      if (!email || email === superAdminEmail || s.role === 'admin') return;

      const facId = s.facultyId || s.staffId || '';
      if (staffMap.has(email)) {
        const existing = staffMap.get(email);
        staffMap.set(email, {
          ...existing,
          facultyId: s.facultyId || existing.facultyId,
          staffId: s.facultyId || existing.staffId,
          department: normalizeDepartment(s.department || existing.department),
          designation: s.designation || existing.designation,
          qualification: s.qualification || existing.qualification,
          specialization: s.specialization || existing.specialization,
          phone: s.phone || existing.phone,
          status: s.status || existing.status,
          joiningDate: s.joiningDate || existing.joiningDate,
          avatar: s.avatar || existing.avatar,
        });
      } else {
        staffMap.set(email, {
          _id: s._id,
          id: s._id,
          dbId: s._id,
          facultyId: facId,
          staffId: facId,
          name: s.name,
          email: s.email,
          role: 'Faculty',
          designation: s.designation || 'Assistant Professor',
          qualification: s.qualification || '',
          specialization: s.specialization || '',
          department: normalizeDepartment(s.department),
          phone: s.phone || '',
          status: s.status || 'Active',
          joiningDate: s.joiningDate || s.createdAt || new Date(),
          avatar: s.avatar || null,
        });
      }
    });

    const staffList = Array.from(staffMap.values());
    return response(false, staffList, 'Staff fetched successfully', 200);
  } catch (err) {
    return response(true, null, err.message || 'Failed to fetch staff', 500);
  }
};

/**
 * Get staff by ID
 */
exports.getById = async (id) => {
  try {
    let staff = await staffRepository.findById(id);
    if (!staff) {
      const user = await userRepository.findById(id, {
        select: '-password',
        lean: true,
      });
      if (user && (user.role === 'faculty' || user.role === 'admin')) {
        const existingStaff = await staffRepository.findByEmail(user.email);
        if (existingStaff) {
          staff = existingStaff;
        } else {
          staff = {
            _id: user._id,
            id: user._id,
            facultyId: user.facultyId || '',
            staffId: user.facultyId || '',
            name: user.name,
            email: user.email,
            department: normalizeDepartment(user.department),
            designation:
              user.role === 'admin'
                ? 'Head of Department'
                : user.designation || 'Assistant Professor',
            qualification: user.qualification || '',
            specialization: user.specialization || '',
            phone: user.phone || '',
            joiningDate: user.joiningDate || user.createdAt,
            status: user.status === 'inactive' ? 'Inactive' : 'Active',
            role: user.role,
          };
        }
      }
    }

    if (!staff) {
      return response(
        true,
        null,
        'Staff member does not exist or has already been deleted.',
        404
      );
    }
    return response(false, staff, 'Staff member fetched successfully', 200);
  } catch (err) {
    return response(true, null, err.message || 'Failed to fetch staff member', 400);
  }
};

/**
 * Update staff profile (never allows role escalation or overwriting facultyId)
 */
exports.update = async (id, data = {}) => {
  try {
    const cleanData = { ...data };
    delete cleanData.facultyId;
    delete cleanData.staffId;
    delete cleanData.role;

    if (cleanData.department) {
      cleanData.department = normalizeDepartment(cleanData.department);
    }
    if (cleanData.phone && !PHONE_REGEX.test(String(cleanData.phone).trim())) {
      return response(true, null, 'Please provide a valid mobile number.', 400);
    }
    if (cleanData.email && !EMAIL_REGEX.test(String(cleanData.email).trim())) {
      return response(true, null, 'Please provide a valid email address.', 400);
    }

    const userUpdateData = {};
    [
      'name',
      'email',
      'phone',
      'department',
      'designation',
      'qualification',
      'specialization',
      'joiningDate',
    ].forEach((field) => {
      if (cleanData[field] !== undefined) userUpdateData[field] = cleanData[field];
    });
    if (cleanData.status !== undefined) {
      userUpdateData.status =
        String(cleanData.status).toLowerCase() === 'inactive' ? 'inactive' : 'active';
    }
    if (cleanData.password && String(cleanData.password).trim().length >= 6) {
      const saltRounds = Number(process.env.BCRYPT_SALT_ROUNDS) || 12;
      userUpdateData.password = await bcrypt.hash(String(cleanData.password), saltRounds);
    }

    const updatedUser = await userRepository.update(id, userUpdateData);
    if (updatedUser) {
      const staffRecord = await staffRepository.findByEmail(updatedUser.email);
      if (staffRecord) {
        const staffPatch = { ...cleanData };
        delete staffPatch.password;
        if (cleanData.status !== undefined) {
          staffPatch.status =
            String(cleanData.status).toLowerCase() === 'inactive' ? 'Inactive' : 'Active';
        }
        await staffRepository.update(staffRecord._id, staffPatch);
      }
      return response(false, updatedUser, 'Staff updated successfully', 200);
    }

    const staffPatch = { ...cleanData };
    delete staffPatch.password;
    const staff = await staffRepository.update(id, staffPatch);
    if (!staff) {
      return response(
        true,
        null,
        'Staff member does not exist or has already been deleted.',
        404
      );
    }
    const linkedUser = await userRepository.findByEmail(staff.email);
    if (linkedUser) {
      await userRepository.update(linkedUser._id, userUpdateData);
    }
    return response(false, staff, 'Staff updated successfully', 200);
  } catch (err) {
    return response(true, null, err.message || 'Failed to update staff member', 400);
  }
};

/**
 * Offboard staff member
 */
exports.remove = async (id) => {
  try {
    const superAdminEmail = (
      process.env.SUPER_ADMIN_EMAIL ||
      process.env.ADMIN_EMAIL ||
      'er.bhavik5202@gmail.com'
    )
      .toLowerCase()
      .trim();

    let staff = await staffRepository.findById(id);
    let user = null;

    if (staff) {
      if (staff.email && staff.email.toLowerCase().trim() === superAdminEmail) {
        return response(true, null, 'Super Admin account cannot be deleted.', 403);
      }
      staff = await staffRepository.remove(id);
      if (staff && staff.email) {
        const linkedUser = await userRepository.findByEmail(staff.email);
        if (
          linkedUser &&
          linkedUser.role !== 'admin' &&
          linkedUser.email.toLowerCase().trim() !== superAdminEmail
        ) {
          user = await userRepository.remove(linkedUser._id);
        }
      }
    } else {
      user = await userRepository.findById(id);
      if (user) {
        if (
          user.role === 'admin' ||
          user.email.toLowerCase().trim() === superAdminEmail
        ) {
          return response(true, null, 'Super Admin account cannot be deleted.', 403);
        }
        user = await userRepository.remove(id);
        const staffRecord = await staffRepository.findByEmail(user.email);
        if (staffRecord) {
          staff = await staffRepository.remove(staffRecord._id);
        }
      }
    }

    if (!staff && !user) {
      return response(
        true,
        null,
        'Staff member does not exist or has already been deleted.',
        404
      );
    }

    const targetEmail = staff?.email || user?.email;
    const targetUserId = user?._id || staff?._id;
    await cascadeUserCleanup(targetUserId, targetEmail);

    return response(false, null, 'Staff member deleted successfully', 200);
  } catch (err) {
    return response(true, null, err.message || 'Failed to delete staff member', 400);
  }
};
