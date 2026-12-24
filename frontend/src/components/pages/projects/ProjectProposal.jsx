/**
 * ProjectProposal Component
 * Modern, mobile-first form for submitting new project proposals or editing existing projects.
 * Preserves full cascading Department -> Category -> ProjectType hierarchy and API contracts.
 */
import { useState, useEffect, useMemo, useCallback } from 'react';
import Mobile3DLoader from '../../common/Mobile3DLoader';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import {
  FolderPlus,
  Save,
  Users,
  Layers,
  FileText,
  Calendar,
  Link2,
  Github,
  Globe,
  CheckCircle2,
  Circle,
  X,
  Plus,
  UserCheck,
  Code2,
  ChevronDown,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import projectService from '../../../services/projectService';
import { useAuth } from '../../../hooks/useAuth';
import PageHeader from '../../common/PageHeader';
import StudentSelector from '../../ui/StudentSelector';

const normalizeSemesterLabel = (raw) => {
  const s = String(raw || '').trim();
  const match = s.match(/(\d)/);
  return match ? `Semester ${match[1]}` : s || 'Semester 7';
};

const formatStatusLabel = (status) =>
  String(status || '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());

const DEFAULT_SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `Semester ${n}`);
const DEFAULT_STATUSES = [
  'planning',
  'assigned',
  'in_progress',
  'under_review',
  'approved',
  'completed',
  'rejected',
  'draft',
  'proposed',
  'pending',
  'active',
  'archived',
];

const fieldBase =
  'w-full rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 text-sm font-medium text-slate-900 placeholder-slate-400 outline-none transition-all focus:border-indigo-500 focus:bg-white focus:ring-3 focus:ring-indigo-500/15 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700/90 dark:bg-slate-800/70 dark:text-white dark:placeholder-slate-500 dark:focus:border-indigo-400 dark:focus:bg-slate-900';

const selectBase =
  'w-full appearance-none truncate rounded-xl border border-slate-200 bg-slate-50/80 pl-3.5 pr-10 py-2.5 text-sm font-medium text-slate-900 outline-none transition-all focus:border-indigo-500 focus:bg-white focus:ring-3 focus:ring-indigo-500/15 disabled:cursor-not-allowed disabled:opacity-55 dark:border-slate-700/90 dark:bg-slate-800/70 dark:text-white dark:focus:border-indigo-400 dark:focus:bg-slate-900';

const SectionCard = ({
  id,
  step,
  title,
  subtitle,
  icon: Icon,
  iconTone,
  badge,
  children,
}) => (
  <section
    id={id}
    className='scroll-mt-20 rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-4 sm:space-y-5'
  >
    <div className='flex items-start justify-between gap-3 border-b border-slate-100 pb-3.5 dark:border-slate-800'>
      <div className='flex items-center gap-3 min-w-0'>
        <span
          className={`flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl ${iconTone}`}
        >
          <Icon className='h-4.5 w-4.5 sm:h-5 sm:w-5' aria-hidden='true' />
        </span>
        <div className='min-w-0'>
          <div className='flex items-center gap-2'>
            <span className='font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400'>
              {step}
            </span>
            <h2 className='truncate text-sm sm:text-base font-bold text-slate-900 dark:text-white'>
              {title}
            </h2>
          </div>
          {subtitle && (
            <p className='mt-0.5 text-[11.5px] sm:text-xs text-slate-500 dark:text-slate-400 leading-snug'>
              {subtitle}
            </p>
          )}
        </div>
      </div>
      {badge && (
        <span className='shrink-0 rounded-full bg-indigo-50 px-2.5 py-1 text-[10.5px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'>
          {badge}
        </span>
      )}
    </div>
    {children}
  </section>
);

const FieldLabel = ({ children, required = false, htmlFor, hint }) => (
  <div className='flex items-center justify-between gap-2 mb-1.5'>
    <label
      htmlFor={htmlFor}
      className='sps-inline-label !mb-0 inline-flex items-center gap-1 text-[11.5px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300'
    >
      <span>{children}</span>
      {required && <span className='text-rose-500'>*</span>}
    </label>
    {hint && (
      <span className='text-[10.5px] font-medium text-slate-400 shrink-0'>
        {hint}
      </span>
    )}
  </div>
);

const ProjectProposal = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isEditing = Boolean(id);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [activeStudents, setActiveStudents] = useState([]);
  const [activeFaculty, setActiveFaculty] = useState([]);
  const [savedGuideObj, setSavedGuideObj] = useState(null);
  const [optionsHierarchy, setOptionsHierarchy] = useState([]);
  const [optionsMeta, setOptionsMeta] = useState(null);
  const [studentSearch, setStudentSearch] = useState('');
  const [techInput, setTechInput] = useState('');

  const [formData, setFormData] = useState({
    title: '',
    code: '',
    department: user?.department || '',
    projectType: '',
    category: '',
    semester: 'Semester 7',
    academicYear: '2025-26',
    description: '',
    objectives: '',
    outcomes: '',
    technologiesText: '',
    guide: '',
    members: [],
    startDate: '',
    expectedCompletionDate: '',
    progress: 0,
    status: 'assigned',
    githubUrl: '',
    demoUrl: '',
  });

  const loadInitialData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [students, faculty, optPayload] = await Promise.all([
        projectService.getActiveStudents(),
        projectService.getActiveFaculty(),
        projectService.getProjectOptionsWithMeta(),
      ]);
      setActiveStudents(Array.isArray(students) ? students : []);
      setActiveFaculty(Array.isArray(faculty) ? faculty : []);
      setOptionsHierarchy(Array.isArray(optPayload?.options) ? optPayload.options : []);
      setOptionsMeta(optPayload?.meta || null);

      if (isEditing) {
        const project = await projectService.getProjectById(id);
        if (project) {
          if (project.guide && typeof project.guide === 'object') {
            setSavedGuideObj(project.guide);
          } else {
            setSavedGuideObj(null);
          }
          setFormData({
            title: project.title || '',
            code: project.code || '',
            department: project.department || '',
            projectType: project.projectType || '',
            category: project.category || '',
            semester: normalizeSemesterLabel(project.semester || 'Semester 7'),
            academicYear: project.academicYear || '2025-26',
            description: project.description || '',
            objectives: project.objectives || '',
            outcomes: project.outcomes || '',
            technologiesText: Array.isArray(project.technologies)
              ? project.technologies.join(', ')
              : '',
            guide: project.guide
              ? typeof project.guide === 'object'
                ? String(project.guide._id || project.guide.id)
                : String(project.guide)
              : '',
            members: Array.isArray(project.members)
              ? project.members.map((m) =>
                  String(typeof m === 'object' ? m._id || m.id : m)
                )
              : [],
            startDate: project.startDate
              ? new Date(project.startDate).toISOString().split('T')[0]
              : '',
            expectedCompletionDate: project.expectedCompletionDate
              ? new Date(project.expectedCompletionDate)
                  .toISOString()
                  .split('T')[0]
              : '',
            progress: Number(project.progress) || 0,
            status: project.status || 'assigned',
            githubUrl: project.githubUrl || '',
            demoUrl: project.demoUrl || '',
          });
        }
      }
    } catch (err) {
      console.error('Failed to load project form data', err);
      setLoadError('Unable to load proposal options. Please retry.');
      toast.error('Error loading form data');
    } finally {
      setLoading(false);
    }
  }, [id, isEditing]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadInitialData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadInitialData]);

  // Dynamic Department -> Category -> ProjectType options (plus meta lists from MongoDB)
  const availableDepartments = useMemo(() => {
    const set = new Set([
      ...(optionsMeta?.departments || []),
      ...optionsHierarchy.map((d) => d.name).filter(Boolean),
    ]);
    if (formData.department) set.add(formData.department);
    return Array.from(set).sort();
  }, [optionsHierarchy, optionsMeta?.departments, formData.department]);

  const availableCategories = useMemo(() => {
    const deptObj = optionsHierarchy.find(
      (d) => d.name === formData.department
    );
    const set = new Set(
      deptObj?.categories?.length
        ? deptObj.categories.map((c) => c.name)
        : optionsMeta?.categories || []
    );
    if (formData.category) set.add(formData.category);
    return Array.from(set).sort();
  }, [optionsHierarchy, optionsMeta?.categories, formData.department, formData.category]);

  const availableProjectTypes = useMemo(() => {
    const deptObj = optionsHierarchy.find(
      (d) => d.name === formData.department
    );
    const catObj = deptObj?.categories?.find(
      (c) => c.name === formData.category
    );
    const set = new Set(
      catObj?.projectTypes?.length
        ? catObj.projectTypes
        : optionsMeta?.projectTypes || []
    );
    if (formData.projectType) set.add(formData.projectType);
    return Array.from(set).sort();
  }, [
    optionsHierarchy,
    optionsMeta?.projectTypes,
    formData.department,
    formData.category,
    formData.projectType,
  ]);

  const availableSemesters = useMemo(() => {
    const set = new Set(
      optionsMeta?.semesters?.length ? optionsMeta.semesters : DEFAULT_SEMESTERS
    );
    if (formData.semester) set.add(normalizeSemesterLabel(formData.semester));
    return Array.from(set).sort((a, b) => {
      const na = parseInt(a.match(/(\d+)/)?.[1] || '99', 10);
      const nb = parseInt(b.match(/(\d+)/)?.[1] || '99', 10);
      return na - nb;
    });
  }, [optionsMeta?.semesters, formData.semester]);

  const availableAcademicYears = useMemo(() => {
    const set = new Set(
      optionsMeta?.academicYears?.length
        ? optionsMeta.academicYears
        : ['2024-25', '2025-26', '2026-27', '2027-28']
    );
    if (formData.academicYear) set.add(formData.academicYear);
    return Array.from(set).sort();
  }, [optionsMeta?.academicYears, formData.academicYear]);

  const availableStatuses = useMemo(() => {
    const set = new Set(
      optionsMeta?.statuses?.length ? optionsMeta.statuses : DEFAULT_STATUSES
    );
    if (formData.status) set.add(formData.status);
    return Array.from(set);
  }, [optionsMeta?.statuses, formData.status]);

  const facultyOptions = useMemo(() => {
    const list = [...activeFaculty];
    if (
      savedGuideObj &&
      (savedGuideObj._id || savedGuideObj.id) &&
      !list.some(
        (f) => String(f._id || f.id) === String(savedGuideObj._id || savedGuideObj.id)
      )
    ) {
      list.unshift(savedGuideObj);
    }
    return list;
  }, [activeFaculty, savedGuideObj]);

  const technologies = useMemo(
    () =>
      formData.technologiesText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    [formData.technologiesText]
  );

  const selectedGuide = useMemo(
    () =>
      facultyOptions.find(
        (f) => String(f._id || f.id) === String(formData.guide)
      ) || null,
    [facultyOptions, formData.guide]
  );

  const dateInvalid = Boolean(
    formData.startDate &&
      formData.expectedCompletionDate &&
      formData.expectedCompletionDate < formData.startDate
  );

  const checklist = useMemo(
    () => [
      { label: 'Project Title', done: Boolean(formData.title.trim()) },
      { label: 'Department', done: Boolean(formData.department) },
      { label: 'Domain Category', done: Boolean(formData.category) },
      { label: 'Project Type', done: Boolean(formData.projectType) },
    ],
    [
      formData.title,
      formData.department,
      formData.category,
      formData.projectType,
    ]
  );

  const requiredDone = checklist.filter((c) => c.done).length;

  const sections = useMemo(
    () => [
      {
        id: 'section-basics',
        label: 'Basics',
        done: requiredDone === 4,
      },
      {
        id: 'section-scope',
        label: 'Scope',
        done: Boolean(
          formData.description.trim() ||
            formData.objectives.trim() ||
            technologies.length > 0
        ),
      },
      {
        id: 'section-team',
        label: 'Team',
        done: Boolean(formData.guide || formData.members.length > 0),
      },
      {
        id: 'section-schedule',
        label: 'Schedule',
        done: Boolean(
          formData.startDate ||
            formData.expectedCompletionDate ||
            formData.githubUrl ||
            formData.demoUrl
        ),
      },
    ],
    [
      requiredDone,
      formData.description,
      formData.objectives,
      formData.guide,
      formData.members.length,
      formData.startDate,
      formData.expectedCompletionDate,
      formData.githubUrl,
      formData.demoUrl,
      technologies.length,
    ]
  );

  const readinessPct = Math.round(
    (sections.filter((s) => s.done).length / sections.length) * 100
  );

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleDepartmentChange = (e) => {
    const newDept = e.target.value;
    setFormData((prev) => ({
      ...prev,
      department: newDept,
      category: '',
      projectType: '',
    }));
  };

  const handleCategoryChange = (e) => {
    const newCat = e.target.value;
    setFormData((prev) => ({
      ...prev,
      category: newCat,
      projectType: '',
    }));
  };

  const handleMemberToggle = (studentId) => {
    setFormData((prev) => {
      const exists = prev.members.includes(studentId);
      return {
        ...prev,
        members: exists
          ? prev.members.filter((mId) => mId !== studentId)
          : [...prev.members, studentId],
      };
    });
  };

  const addTechTag = useCallback(
    (rawValue) => {
      const incoming = String(rawValue || '')
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      if (incoming.length === 0) return;

      setFormData((prev) => {
        const existing = prev.technologiesText
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean);
        const existingLower = new Set(existing.map((t) => t.toLowerCase()));
        const merged = [...existing];
        incoming.forEach((tag) => {
          if (!existingLower.has(tag.toLowerCase())) {
            merged.push(tag);
            existingLower.add(tag.toLowerCase());
          }
        });
        return { ...prev, technologiesText: merged.join(', ') };
      });
      setTechInput('');
    },
    []
  );

  const removeTechTag = useCallback((tagToRemove) => {
    setFormData((prev) => {
      const updated = prev.technologiesText
        .split(',')
        .map((t) => t.trim())
        .filter((t) => t && t !== tagToRemove);
      return { ...prev, technologiesText: updated.join(', ') };
    });
  }, []);

  const handleTechKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTechTag(techInput);
    } else if (
      e.key === 'Backspace' &&
      !techInput &&
      technologies.length > 0
    ) {
      removeTechTag(technologies[technologies.length - 1]);
    }
  };

  const scrollToSection = (sectionId) => {
    document
      .getElementById(sectionId)
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      toast.error('Project title is required');
      scrollToSection('section-basics');
      return;
    }
    if (!formData.department || !formData.category || !formData.projectType) {
      toast.error('Please select Department, Domain Category, and Project Type');
      scrollToSection('section-basics');
      return;
    }
    if (dateInvalid) {
      toast.error('Expected completion date cannot be before start date');
      scrollToSection('section-schedule');
      return;
    }
    const todayIso = new Date().toISOString().split('T')[0];
    if (!isEditing && formData.startDate && formData.startDate < todayIso) {
      toast.error('Start date cannot be in the past');
      scrollToSection('section-schedule');
      return;
    }
    if (!isEditing && formData.expectedCompletionDate && formData.expectedCompletionDate < todayIso) {
      toast.error('Expected completion date cannot be in the past');
      scrollToSection('section-schedule');
      return;
    }
    const urlPattern = /^https?:\/\/.+/i;
    if (formData.githubUrl.trim() && !urlPattern.test(formData.githubUrl.trim())) {
      toast.error('Repository URL must start with http:// or https://');
      scrollToSection('section-schedule');
      return;
    }
    if (formData.demoUrl.trim() && !urlPattern.test(formData.demoUrl.trim())) {
      toast.error('Demo URL must start with http:// or https://');
      scrollToSection('section-schedule');
      return;
    }

    try {
      setSubmitting(true);
      const toastId = toast.loading(
        isEditing ? 'Updating project...' : 'Submitting proposal...'
      );

      // Include any uncommitted text currently typed inside the tech input
      const pendingTech = techInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      const mergedTechSet = new Set(technologies.map((t) => t.toLowerCase()));
      const finalTech = [...technologies];
      pendingTech.forEach((tag) => {
        if (!mergedTechSet.has(tag.toLowerCase())) {
          finalTech.push(tag);
          mergedTechSet.add(tag.toLowerCase());
        }
      });

      const payload = {
        ...formData,
        title: formData.title.trim(),
        code: formData.code.trim().toUpperCase(),
        status: formData.status || 'assigned',
        progress: isEditing
          ? Math.min(100, Math.max(0, Number(formData.progress) || 0))
          : 0,
        technologies: finalTech,
        guide: formData.guide || null,
        progress: Number(formData.progress) || 0,
      };

      if (isEditing) {
        await projectService.updateProject(id, payload);
        toast.success('Project updated successfully!', { id: toastId });
      } else {
        await projectService.createProject(payload);
        toast.success('Project proposal created successfully!', {
          id: toastId,
        });
      }

      navigate('/projects');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to save project');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className='space-y-4 pt-0 pb-6'>
        <PageHeader
          title={
            isEditing ? 'Edit Project Specification' : 'Submit Project Proposal'
          }
          subtitle='Loading proposal options and academic hierarchy...'
          icon={FolderPlus}
        />
        <Mobile3DLoader
          variant='projects'
          message='Preparing proposal workspace...'
        />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className='space-y-4 pt-0 pb-6'>
        <PageHeader
          title={
            isEditing ? 'Edit Project Specification' : 'Submit Project Proposal'
          }
          subtitle='Unable to initialize proposal form'
          icon={FolderPlus}
        />
        <div className='flex flex-col items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50/70 p-10 text-center dark:border-rose-900/40 dark:bg-rose-950/20'>
          <AlertCircle className='h-8 w-8 text-rose-500' />
          <p className='text-sm font-semibold text-rose-700 dark:text-rose-300'>
            {loadError}
          </p>
          <button
            type='button'
            onClick={loadInitialData}
            className='no-touch-target inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white'
          >
            <RefreshCw size={14} /> Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className='space-y-4 md:space-y-6 pt-0 pb-24 lg:pb-8 animate-fade-in'>
      <PageHeader
        title={
          isEditing ? 'Edit Project Specification' : 'Submit Project Proposal'
        }
        subtitle={
          isEditing
            ? 'Refine project classification, scope, team, and schedule'
            : 'Complete the proposal details below for review and team setup'
        }
        icon={FolderPlus}
        badge={`${requiredDone}/4 Required`}
      />

      {/* Readiness & Quick-Jump Bar */}
      <div className='rounded-2xl border border-slate-200/90 bg-white p-3.5 sm:p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-3'>
        <div className='flex items-center justify-between gap-2'>
          <div className='min-w-0'>
            <p className='text-xs font-bold text-slate-800 dark:text-white'>
              Proposal Completeness
            </p>
            <p className='text-[11px] text-slate-500 dark:text-slate-400'>
              {requiredDone === 4
                ? 'All required fields ready to submit'
                : `${4 - requiredDone} required field${4 - requiredDone === 1 ? '' : 's'} remaining`}
            </p>
          </div>
          <span className='font-mono text-sm font-extrabold text-indigo-600 dark:text-indigo-400 shrink-0'>
            {readinessPct}%
          </span>
        </div>

        <div className='h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800'>
          <div
            className='h-full rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 transition-all duration-500'
            style={{ width: `${readinessPct}%` }}
          />
        </div>

        <div className='flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5'>
          {sections.map((sec, idx) => (
            <button
              key={sec.id}
              type='button'
              onClick={() => scrollToSection(sec.id)}
              className={`no-touch-target shrink-0 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold transition-colors ${
                sec.done
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-indigo-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {sec.done ? (
                <CheckCircle2 size={12} className='text-emerald-500' />
              ) : (
                <Circle size={12} className='text-slate-400' />
              )}
              <span>
                {idx + 1}. {sec.label}
              </span>
            </button>
          ))}
        </div>
      </div>

      <form
        id='project-proposal-form'
        onSubmit={handleSubmit}
        className='grid grid-cols-1 gap-4 md:gap-6 lg:grid-cols-12 items-start'
      >
        {/* Main Form Column */}
        <div className='space-y-4 md:space-y-6 lg:col-span-8'>
          {/* 01: Project Basics & Classification */}
          <SectionCard
            id='section-basics'
            step='01'
            title='Project Basics'
            subtitle='Title, unique code, and academic classification'
            icon={Layers}
            iconTone='bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400'
            badge={requiredDone === 4 ? 'Ready' : `${requiredDone}/4`}
          >
            <div>
              <FieldLabel
                htmlFor='proposal-title'
                required
                hint={`${formData.title.length}/200`}
              >
                Project Title
              </FieldLabel>
              <input
                id='proposal-title'
                type='text'
                name='title'
                maxLength={200}
                value={formData.title}
                onChange={handleChange}
                placeholder='e.g. AI-Powered Student Performance Tracker'
                required
                className={fieldBase}
              />
            </div>

            <div className='grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4'>
              <div>
                <FieldLabel htmlFor='proposal-code' hint='Auto if blank'>
                  Project Code
                </FieldLabel>
                <input
                  id='proposal-code'
                  type='text'
                  name='code'
                  value={formData.code}
                  onChange={handleChange}
                  placeholder='e.g. PRJ-2026-001'
                  className={`${fieldBase} uppercase font-mono font-semibold tracking-wide`}
                />
              </div>

              <div>
                <FieldLabel htmlFor='proposal-department' required>
                  Department
                </FieldLabel>
                <div className='relative'>
                  <select
                    id='proposal-department'
                    name='department'
                    value={formData.department}
                    onChange={handleDepartmentChange}
                    required
                    className={selectBase}
                  >
                    <option value=''>Select Department</option>
                    {availableDepartments.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={16}
                    className='pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400'
                  />
                </div>
              </div>
            </div>

            <div className='grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4'>
              <div>
                <FieldLabel htmlFor='proposal-category' required>
                  Domain Category
                </FieldLabel>
                <div className='relative'>
                  <select
                    id='proposal-category'
                    name='category'
                    value={formData.category}
                    onChange={handleCategoryChange}
                    disabled={!formData.department}
                    required
                    className={selectBase}
                  >
                    <option value=''>
                      {formData.department
                        ? 'Select Domain Category'
                        : 'Choose Department first'}
                    </option>
                    {availableCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={16}
                    className='pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400'
                  />
                </div>
              </div>

              <div>
                <FieldLabel htmlFor='proposal-type' required>
                  Project Type
                </FieldLabel>
                <div className='relative'>
                  <select
                    id='proposal-type'
                    name='projectType'
                    value={formData.projectType}
                    onChange={handleChange}
                    disabled={!formData.category}
                    required
                    className={selectBase}
                  >
                    <option value=''>
                      {formData.category
                        ? 'Select Project Type'
                        : 'Choose Category first'}
                    </option>
                    {availableProjectTypes.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={16}
                    className='pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400'
                  />
                </div>
              </div>
            </div>

            <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4'>
              <div>
                <FieldLabel htmlFor='proposal-semester'>Semester</FieldLabel>
                <div className='relative'>
                  <select
                    id='proposal-semester'
                    name='semester'
                    value={formData.semester}
                    onChange={handleChange}
                    className={selectBase}
                  >
                    {availableSemesters.map((sem) => (
                      <option key={sem} value={sem}>
                        {sem}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={16}
                    className='pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400'
                  />
                </div>
              </div>

              <div>
                <FieldLabel htmlFor='proposal-year'>Academic Year</FieldLabel>
                <div className='relative'>
                  <select
                    id='proposal-year'
                    name='academicYear'
                    value={formData.academicYear}
                    onChange={handleChange}
                    className={selectBase}
                  >
                    {availableAcademicYears.map((yr) => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={16}
                    className='pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400'
                  />
                </div>
              </div>

              <div>
                <FieldLabel htmlFor='proposal-status'>Project Status</FieldLabel>
                <div className='relative'>
                  <select
                    id='proposal-status'
                    name='status'
                    value={formData.status}
                    onChange={handleChange}
                    className={selectBase}
                  >
                    {availableStatuses.map((st) => (
                      <option key={st} value={st}>
                        {formatStatusLabel(st)}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={16}
                    className='pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400'
                  />
                </div>
              </div>
            </div>

            {isEditing && (
              <div>
                <FieldLabel
                  htmlFor='proposal-progress'
                  hint={`${Math.min(100, Math.max(0, Number(formData.progress) || 0))}%`}
                >
                  Completion Progress
                </FieldLabel>
                <div className='flex items-center gap-3'>
                  <input
                    id='proposal-progress'
                    type='range'
                    name='progress'
                    min={0}
                    max={100}
                    value={Math.min(100, Math.max(0, Number(formData.progress) || 0))}
                    onChange={handleChange}
                    className='flex-1 accent-indigo-600'
                  />
                  <input
                    type='number'
                    name='progress'
                    min={0}
                    max={100}
                    value={formData.progress}
                    onChange={handleChange}
                    className={`${fieldBase} !w-20 text-center font-mono`}
                  />
                </div>
              </div>
            )}
          </SectionCard>

          {/* 02: Scope, Objectives & Tech Stack */}
          <SectionCard
            id='section-scope'
            step='02'
            title='Scope & Technical Plan'
            subtitle='Describe the problem statement, goals, outcomes, and stack'
            icon={FileText}
            iconTone='bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400'
          >
            <div>
              <FieldLabel htmlFor='proposal-desc'>
                Abstract / Description
              </FieldLabel>
              <textarea
                id='proposal-desc'
                name='description'
                rows={4}
                value={formData.description}
                onChange={handleChange}
                placeholder='Summarize the problem statement, proposed solution, scope, and approach...'
                className={`${fieldBase} resize-y`}
              />
            </div>

            <div className='grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4'>
              <div>
                <FieldLabel htmlFor='proposal-objectives'>Objectives</FieldLabel>
                <textarea
                  id='proposal-objectives'
                  name='objectives'
                  rows={3}
                  value={formData.objectives}
                  onChange={handleChange}
                  placeholder='Key technical or research objectives...'
                  className={`${fieldBase} resize-y`}
                />
              </div>

              <div>
                <FieldLabel htmlFor='proposal-outcomes'>
                  Expected Outcomes
                </FieldLabel>
                <textarea
                  id='proposal-outcomes'
                  name='outcomes'
                  rows={3}
                  value={formData.outcomes}
                  onChange={handleChange}
                  placeholder='Final deliverables and measurable results...'
                  className={`${fieldBase} resize-y`}
                />
              </div>
            </div>

            <div>
              <FieldLabel
                htmlFor='proposal-tech-input'
                hint='Press Enter or comma to add'
              >
                Technologies Used
              </FieldLabel>

              <div className='flex items-center gap-2'>
                <div className='flex flex-1 min-w-0 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-3 transition-all focus-within:border-indigo-500 focus-within:bg-white focus-within:ring-3 focus-within:ring-indigo-500/15 dark:border-slate-700/90 dark:bg-slate-800/70 dark:focus-within:bg-slate-900'>
                  <Code2 className='h-4 w-4 shrink-0 text-slate-400' />
                  <input
                    id='proposal-tech-input'
                    type='text'
                    value={techInput}
                    onChange={(e) => setTechInput(e.target.value)}
                    onKeyDown={handleTechKeyDown}
                    placeholder='e.g. React, Node.js, Python'
                    className='w-full min-w-0 bg-transparent py-2.5 text-sm font-medium text-slate-900 placeholder-slate-400 outline-none dark:text-white dark:placeholder-slate-500'
                    style={{
                      padding: '0.625rem 0',
                      border: 'none',
                      minHeight: '42px',
                    }}
                  />
                </div>
                <button
                  type='button'
                  onClick={() => addTechTag(techInput)}
                  disabled={!techInput.trim()}
                  className='no-touch-target shrink-0 inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3.5 py-2.5 text-xs font-bold text-white transition-all hover:bg-slate-800 disabled:opacity-40 dark:bg-indigo-600 dark:hover:bg-indigo-500'
                >
                  <Plus size={14} /> Add
                </button>
              </div>

              {technologies.length > 0 && (
                <div className='mt-2.5 flex flex-wrap gap-1.5'>
                  {technologies.map((tech) => (
                    <span
                      key={tech}
                      className='inline-flex items-center gap-1.5 rounded-full border border-indigo-200/80 bg-indigo-50 pl-3 pr-1.5 py-1 text-[11.5px] font-semibold text-indigo-700 dark:border-indigo-800/70 dark:bg-indigo-950/50 dark:text-indigo-300'
                    >
                      <span>{tech}</span>
                      <button
                        type='button'
                        aria-label={`Remove ${tech}`}
                        onClick={() => removeTechTag(tech)}
                        className='no-touch-target flex h-4.5 w-4.5 items-center justify-center rounded-full hover:bg-indigo-200/70 dark:hover:bg-indigo-800/70'
                      >
                        <X size={11} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </SectionCard>

          {/* 03: Faculty Guide & Student Team */}
          <SectionCard
            id='section-team'
            step='03'
            title='Guide & Team Members'
            subtitle='Assign a faculty mentor and select collaborating students'
            icon={Users}
            iconTone='bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400'
            badge={`${formData.members.length} Selected`}
          >
            <div>
              <FieldLabel htmlFor='proposal-guide'>Faculty Guide</FieldLabel>
              <div className='relative'>
                <select
                  id='proposal-guide'
                  name='guide'
                  value={formData.guide}
                  onChange={handleChange}
                  className={selectBase}
                >
                  <option value=''>Assign later or select a faculty guide</option>
                  {facultyOptions.map((f) => (
                    <option key={f._id || f.id} value={f._id || f.id}>
                      {f.name} ({f.department || 'Faculty'})
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={16}
                  className='pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400'
                />
              </div>

              {selectedGuide && (
                <div className='mt-2 flex items-center gap-2.5 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-3 py-2 dark:border-emerald-900/50 dark:bg-emerald-950/30'>
                  <span className='flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-xs font-bold text-white'>
                    <UserCheck size={15} />
                  </span>
                  <div className='min-w-0'>
                    <p className='truncate text-xs font-bold text-emerald-900 dark:text-emerald-200'>
                      {selectedGuide.name}
                    </p>
                    <p className='truncate text-[11px] text-emerald-700 dark:text-emerald-400'>
                      {selectedGuide.department || 'Faculty Mentor'}
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className='space-y-2.5'>
              <FieldLabel hint={`${activeStudents.length} available`}>
                Student Team Members
              </FieldLabel>
              <StudentSelector
                items={activeStudents}
                selectedIds={formData.members}
                onToggle={handleMemberToggle}
                onClearAll={() =>
                  setFormData((prev) => ({ ...prev, members: [] }))
                }
                searchValue={studentSearch}
                onSearchChange={setStudentSearch}
                placeholder='Search students by name, enrollment no, email, or department...'
                maxHeightClass='max-h-64'
              />
            </div>
          </SectionCard>

          {/* 04: Schedule & External Links */}
          <SectionCard
            id='section-schedule'
            step='04'
            title='Timeline & Links'
            subtitle='Optional schedule dates, repository, and live demo URL'
            icon={Calendar}
            iconTone='bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400'
            badge='Optional'
          >
            <div className='grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4'>
              <div>
                <FieldLabel htmlFor='proposal-start'>Start Date</FieldLabel>
                <input
                  id='proposal-start'
                  type='date'
                  name='startDate'
                  value={formData.startDate}
                  onChange={handleChange}
                  className={fieldBase}
                />
              </div>
              <div>
                <FieldLabel htmlFor='proposal-end'>
                  Expected Completion
                </FieldLabel>
                <input
                  id='proposal-end'
                  type='date'
                  name='expectedCompletionDate'
                  value={formData.expectedCompletionDate}
                  onChange={handleChange}
                  className={`${fieldBase} ${dateInvalid ? '!border-rose-400 !ring-rose-500/15' : ''}`}
                />
              </div>
            </div>

            {dateInvalid && (
              <p className='flex items-center gap-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400'>
                <AlertCircle size={14} /> Expected completion date cannot be
                earlier than the start date.
              </p>
            )}

            <div className='grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4'>
              <div>
                <FieldLabel htmlFor='proposal-github'>
                  Repository URL
                </FieldLabel>
                <div className='flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-3 transition-all focus-within:border-indigo-500 focus-within:bg-white focus-within:ring-3 focus-within:ring-indigo-500/15 dark:border-slate-700/90 dark:bg-slate-800/70 dark:focus-within:bg-slate-900'>
                  <Github className='h-4 w-4 shrink-0 text-slate-400' />
                  <input
                    id='proposal-github'
                    type='url'
                    name='githubUrl'
                    value={formData.githubUrl}
                    onChange={handleChange}
                    placeholder='https://github.com/org/repo'
                    className='w-full min-w-0 bg-transparent py-2.5 text-sm font-medium text-slate-900 placeholder-slate-400 outline-none dark:text-white dark:placeholder-slate-500'
                    style={{
                      padding: '0.625rem 0',
                      border: 'none',
                      minHeight: '42px',
                    }}
                  />
                </div>
              </div>

              <div>
                <FieldLabel htmlFor='proposal-demo'>Demo URL</FieldLabel>
                <div className='flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-3 transition-all focus-within:border-indigo-500 focus-within:bg-white focus-within:ring-3 focus-within:ring-indigo-500/15 dark:border-slate-700/90 dark:bg-slate-800/70 dark:focus-within:bg-slate-900'>
                  <Globe className='h-4 w-4 shrink-0 text-slate-400' />
                  <input
                    id='proposal-demo'
                    type='url'
                    name='demoUrl'
                    value={formData.demoUrl}
                    onChange={handleChange}
                    placeholder='https://demo.example.com'
                    className='w-full min-w-0 bg-transparent py-2.5 text-sm font-medium text-slate-900 placeholder-slate-400 outline-none dark:text-white dark:placeholder-slate-500'
                    style={{
                      padding: '0.625rem 0',
                      border: 'none',
                      minHeight: '42px',
                    }}
                  />
                </div>
              </div>
            </div>
          </SectionCard>
        </div>

        {/* Desktop Sticky Summary & Submit Sidebar */}
        <aside className='hidden lg:block lg:col-span-4 lg:sticky lg:top-6 space-y-4'>
          <div className='rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-4'>
            <div className='flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800'>
              <div>
                <h3 className='text-sm font-bold text-slate-900 dark:text-white'>
                  Proposal Summary
                </h3>
                <p className='text-[11px] text-slate-500 dark:text-slate-400'>
                  Live review before submission
                </p>
              </div>
              <span className='rounded-full bg-indigo-50 px-2.5 py-0.5 font-mono text-xs font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'>
                {readinessPct}%
              </span>
            </div>

            {/* Required Checklist */}
            <div className='space-y-2'>
              <p className='text-[10.5px] font-bold uppercase tracking-wider text-slate-400'>
                Required Checklist
              </p>
              {checklist.map((item) => (
                <div
                  key={item.label}
                  className='flex items-center justify-between text-xs'
                >
                  <span className='flex items-center gap-2 font-medium text-slate-700 dark:text-slate-300'>
                    {item.done ? (
                      <CheckCircle2
                        size={14}
                        className='text-emerald-500 shrink-0'
                      />
                    ) : (
                      <Circle size={14} className='text-slate-300 shrink-0' />
                    )}
                    {item.label}
                  </span>
                  <span
                    className={`text-[10.5px] font-bold ${item.done ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}`}
                  >
                    {item.done ? 'Done' : 'Missing'}
                  </span>
                </div>
              ))}
            </div>

            {/* Key Preview */}
            <div className='rounded-xl bg-slate-50 p-3 space-y-2 text-xs dark:bg-slate-800/60'>
              <div className='flex items-center justify-between gap-2'>
                <span className='text-slate-500 dark:text-slate-400'>
                  Semester
                </span>
                <span className='font-bold text-slate-800 dark:text-slate-200'>
                  {formData.semester} • {formData.academicYear}
                </span>
              </div>
              <div className='flex items-center justify-between gap-2'>
                <span className='text-slate-500 dark:text-slate-400'>
                  Guide
                </span>
                <span className='truncate font-bold text-slate-800 dark:text-slate-200'>
                  {selectedGuide?.name || 'Not assigned'}
                </span>
              </div>
              <div className='flex items-center justify-between gap-2'>
                <span className='text-slate-500 dark:text-slate-400'>
                  Team Size
                </span>
                <span className='font-bold text-slate-800 dark:text-slate-200'>
                  {formData.members.length} student
                  {formData.members.length === 1 ? '' : 's'}
                </span>
              </div>
              <div className='flex items-center justify-between gap-2'>
                <span className='text-slate-500 dark:text-slate-400'>
                  Technologies
                </span>
                <span className='font-bold text-slate-800 dark:text-slate-200'>
                  {technologies.length} tag
                  {technologies.length === 1 ? '' : 's'}
                </span>
              </div>
              {(formData.githubUrl || formData.demoUrl) && (
                <div className='flex items-center justify-between gap-2'>
                  <span className='inline-flex items-center gap-1 text-slate-500 dark:text-slate-400'>
                    <Link2 size={12} /> Links
                  </span>
                  <span className='font-bold text-slate-800 dark:text-slate-200'>
                    {(formData.githubUrl ? 1 : 0) + (formData.demoUrl ? 1 : 0)}{' '}
                    attached
                  </span>
                </div>
              )}
            </div>

            <button
              type='submit'
              disabled={submitting || dateInvalid}
              className='flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 py-3.5 text-sm font-bold text-white shadow-md shadow-indigo-500/20 transition-all hover:from-blue-700 hover:to-indigo-700 active:scale-[0.99] disabled:opacity-50'
            >
              {submitting ? (
                <>
                  <RefreshCw size={16} className='animate-spin' />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save size={16} />
                  <span>
                    {isEditing ? 'Update Project' : 'Submit Proposal'}
                  </span>
                </>
              )}
            </button>

            <button
              type='button'
              onClick={() => navigate('/projects')}
              className='flex w-full items-center justify-center rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
            >
              Cancel
            </button>
          </div>
        </aside>
      </form>

      {/* Sticky Mobile Bottom Submit Bar */}
      <div
        className='fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/90 bg-white/95 px-3.5 pt-2.5 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 lg:hidden'
        style={{ paddingBottom: 'max(0.625rem, env(safe-area-inset-bottom))' }}
      >
        <div className='mx-auto flex max-w-2xl items-center gap-2.5'>
          <div className='min-w-0 shrink-0 pr-1'>
            <p className='font-mono text-xs font-extrabold text-indigo-600 dark:text-indigo-400 leading-none'>
              {requiredDone}/4
            </p>
            <p className='mt-0.5 text-[10px] font-semibold text-slate-500 dark:text-slate-400 leading-none'>
              Required
            </p>
          </div>
          <button
            type='button'
            onClick={() => navigate('/projects')}
            className='no-touch-target shrink-0 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-xs font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
          >
            Cancel
          </button>
          <button
            type='submit'
            form='project-proposal-form'
            disabled={submitting || dateInvalid}
            className='no-touch-target flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 py-3 text-xs font-bold text-white shadow-sm active:scale-[0.99] disabled:opacity-50'
          >
            {submitting ? (
              <>
                <RefreshCw size={15} className='animate-spin' />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <Save size={15} />
                <span>{isEditing ? 'Update Project' : 'Submit Proposal'}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProjectProposal;
