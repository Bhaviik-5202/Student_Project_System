const ProjectType = require('../models/projectType.model');
const Project = require('../models/project.model');
const User = require('../models/user.model');
const Student = require('../models/student.model');
const Staff = require('../models/staff.model');
const { normalizeDepartment } = require('../utils/idGenerator');
const sendResponse = require('../utils/response');

/**
 * ProjectType Controller
 * Manages project types, dynamic hierarchy options, and CRUD.
 */

const normalizeAcademicYear = (raw) => String(raw || '').trim();

const normalizeSemesterLabel = (raw) => {
  const s = String(raw || '').trim();
  const match = s.match(/(\d)/);
  return match ? `Semester ${match[1]}` : s;
};

/**
 * Get dynamic Department -> Category -> ProjectType hierarchy options from MongoDB
 * Aggregates ALL departments across Projects, ProjectTypes, Users, Students, and Staff
 * so dropdowns are never missing valid departments, categories, types, semesters, or years.
 * @route GET /api/v1/projects/options
 * @access Authenticated
 */
exports.getProjectOptions = async (req, res) => {
  try {
    const [
      projects,
      projectTypes,
      userDepts,
      studentDepts,
      staffDepts,
      userSemesters,
      userYears,
      studentYears,
    ] = await Promise.all([
      Project.find({})
        .select('department category projectType semester academicYear')
        .lean(),
      ProjectType.find({ status: 'Active' }).lean(),
      User.distinct('department'),
      Student.distinct('department'),
      Staff.distinct('department'),
      User.distinct('semester'),
      User.distinct('academicYear'),
      Student.distinct('academicYear'),
    ]);

    const hierarchyMap = {};
    const allDepartments = new Set();
    const globalCatTypeMap = {};
    const allCategories = new Set();
    const allProjectTypes = new Set();
    const allSemesters = new Set([1, 2, 3, 4, 5, 6, 7, 8].map((n) => `Semester ${n}`));
    const allAcademicYears = new Set();

    const registerDept = (rawDept) => {
      if (!rawDept || typeof rawDept !== 'string' || !rawDept.trim()) return null;
      const cleanDept = normalizeDepartment(rawDept.trim());
      allDepartments.add(cleanDept);
      if (!hierarchyMap[cleanDept]) {
        hierarchyMap[cleanDept] = {};
      }
      return cleanDept;
    };

    const addMapping = (rawDept, rawCat, rawType) => {
      const cleanDept = registerDept(rawDept);
      if (!cleanDept || !rawCat || !rawType) return;
      const cleanCat = String(rawCat).trim();
      const cleanType = String(rawType).trim();
      if (!cleanCat || !cleanType) return;

      allCategories.add(cleanCat);
      allProjectTypes.add(cleanType);
      if (!globalCatTypeMap[cleanCat]) {
        globalCatTypeMap[cleanCat] = new Set();
      }
      globalCatTypeMap[cleanCat].add(cleanType);

      if (!hierarchyMap[cleanDept][cleanCat]) {
        hierarchyMap[cleanDept][cleanCat] = new Set();
      }
      hierarchyMap[cleanDept][cleanCat].add(cleanType);
    };

    // 1. Register every distinct department found anywhere in MongoDB
    [...userDepts, ...studentDepts, ...staffDepts].forEach(registerDept);

    // 2. Aggregate mappings from existing Projects in MongoDB
    projects.forEach((p) => {
      addMapping(p.department, p.category, p.projectType);
      if (p.semester) allSemesters.add(normalizeSemesterLabel(p.semester));
      if (p.academicYear) allAcademicYears.add(normalizeAcademicYear(p.academicYear));
    });

    // 3. Aggregate mappings from active ProjectType records in MongoDB
    projectTypes.forEach((pt) => {
      addMapping(pt.department || 'Computer Engineering', pt.category, pt.name);
    });

    // 4. Collect semesters & academic years from Users/Students
    userSemesters.forEach((sem) => {
      if (sem && String(sem).trim()) allSemesters.add(normalizeSemesterLabel(sem));
    });
    [...userYears, ...studentYears].forEach((yr) => {
      if (yr && String(yr).trim()) allAcademicYears.add(normalizeAcademicYear(yr));
    });

    // Ensure baseline academic year range around current year is always selectable alongside DB values
    const currYear = new Date().getFullYear();
    for (let y = currYear - 2; y <= currYear + 3; y += 1) {
      allAcademicYears.add(`${y}-${String(y + 1).slice(-2)}`);
    }

    // Minimal baseline categories/types ONLY when DB has zero category/type records
    if (Object.keys(globalCatTypeMap).length === 0) {
      const defaultCats = [
        'Web Development',
        'AI / Machine Learning',
        'Cloud Computing',
        'IoT & Embedded Systems',
        'Cyber Security',
        'Mobile Application',
        'Data Science',
      ];
      const defaultTypes = [
        'Major Project',
        'Minor Project',
        'Research Project',
        'UDP',
        'IDP',
        'Industry Project',
      ];
      defaultCats.forEach((c) => {
        allCategories.add(c);
        globalCatTypeMap[c] = new Set(defaultTypes);
        defaultTypes.forEach((t) => allProjectTypes.add(t));
      });
    }

    // Ensure every department found in DB has the full global Category -> ProjectType choices
    // (preserves existing department-specific mappings AND prevents empty dropdowns on new depts)
    Array.from(allDepartments).forEach((deptName) => {
      const catMap = hierarchyMap[deptName];
      Object.entries(globalCatTypeMap).forEach(([catName, typesSet]) => {
        if (!catMap[catName]) {
          catMap[catName] = new Set();
        }
        typesSet.forEach((t) => catMap[catName].add(t));
      });
    });

    // Also include the standard Project status enum from the schema
    const statusEnum =
      Project.schema.path('status')?.enumValues || [
        'draft',
        'proposed',
        'planning',
        'assigned',
        'in_progress',
        'under_review',
        'approved',
        'rejected',
        'completed',
        'archived',
        'pending',
        'active',
      ];

    // Transform into clean sorted JSON structure
    const data = Array.from(allDepartments)
      .sort()
      .map((deptName) => {
        const catMap = hierarchyMap[deptName] || {};
        const categories = Object.keys(catMap)
          .sort()
          .map((catName) => ({
            name: catName,
            projectTypes: Array.from(catMap[catName]).sort(),
          }));
        return {
          name: deptName,
          categories,
        };
      });

    sendResponse(res, {
      success: true,
      message: 'Project hierarchy options fetched successfully',
      data,
      meta: {
        departments: Array.from(allDepartments).sort(),
        categories: Array.from(allCategories).sort(),
        projectTypes: Array.from(allProjectTypes).sort(),
        semesters: Array.from(allSemesters).sort((a, b) => {
          const na = parseInt(a.match(/(\d+)/)?.[1] || '99', 10);
          const nb = parseInt(b.match(/(\d+)/)?.[1] || '99', 10);
          return na - nb;
        }),
        academicYears: Array.from(allAcademicYears).sort(),
        statuses: statusEnum,
      },
    });
  } catch (error) {
    sendResponse(
      res,
      {
        success: false,
        message: 'Failed to fetch project hierarchy options',
        error: error.message,
      },
      500
    );
  }
};

/**
 * Get all project types
 * @route GET /api/v1/projects/types
 * @access Authenticated
 */
exports.getAllProjectTypes = async (req, res) => {
  try {
    const types = await ProjectType.find({ status: 'Active' }).sort({
      createdAt: -1,
    });

    sendResponse(res, {
      success: true,
      message: 'Project types fetched successfully',
      data: types,
    });
  } catch (error) {
    sendResponse(
      res,
      {
        success: false,
        message: 'Failed to fetch project types',
        error: error.message,
      },
      500
    );
  }
};

/**
 * Get project type by id
 * @route GET /api/v1/projects/types/:id
 * @access Authenticated
 */
exports.getProjectTypeById = async (req, res) => {
  try {
    const type = await ProjectType.findById(req.params.id);

    if (!type) {
      return sendResponse(
        res,
        {
          success: false,
          message: 'Project type not found',
        },
        404
      );
    }

    sendResponse(res, {
      success: true,
      message: 'Project type fetched successfully',
      data: type,
    });
  } catch (error) {
    sendResponse(
      res,
      {
        success: false,
        message: 'Failed to fetch project type',
        error: error.message,
      },
      500
    );
  }
};

/**
 * Create a new project type
 * @route POST /api/v1/projects/types
 * @access Private (Admin/Faculty)
 */
exports.createProjectType = async (req, res) => {
  try {
    const projectType = new ProjectType(req.body);
    await projectType.save();

    sendResponse(
      res,
      {
        success: true,
        message: 'Project type created successfully',
        data: projectType,
      },
      201
    );
  } catch (error) {
    sendResponse(
      res,
      {
        success: false,
        message:
          error.code === 11000
            ? 'Project type already exists'
            : 'Failed to create project type',
        error: error.message,
      },
      400
    );
  }
};

/**
 * Update a project type
 * @route PUT /api/v1/projects/types/:id
 * @access Private (Admin/Faculty)
 */
exports.updateProjectType = async (req, res) => {
  try {
    const projectType = await ProjectType.findByIdAndUpdate(
      req.params.id,
      req.body,
      { returnDocument: 'after', runValidators: true }
    );

    if (!projectType) {
      return sendResponse(
        res,
        {
          success: false,
          message: 'Project type not found',
        },
        404
      );
    }

    sendResponse(res, {
      success: true,
      message: 'Project type updated successfully',
      data: projectType,
    });
  } catch (error) {
    sendResponse(
      res,
      {
        success: false,
        message:
          error.code === 11000
            ? 'Project type already exists'
            : 'Failed to update project type',
        error: error.message,
      },
      400
    );
  }
};

/**
 * Delete a project type
 * @route DELETE /api/v1/projects/types/:id
 * @access Private (Admin/Faculty)
 */
exports.deleteProjectType = async (req, res) => {
  try {
    const projectType = await ProjectType.findByIdAndDelete(req.params.id);

    if (!projectType) {
      return sendResponse(
        res,
        {
          success: false,
          message: 'Project type not found',
        },
        404
      );
    }

    sendResponse(res, {
      success: true,
      message: 'Project type deleted successfully',
    });
  } catch (error) {
    sendResponse(
      res,
      {
        success: false,
        message: 'Failed to delete project type',
        error: error.message,
      },
      500
    );
  }
};
