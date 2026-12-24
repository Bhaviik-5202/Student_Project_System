import { memo, useEffect, useState, useMemo, useCallback } from 'react';
import { useNavigate, Outlet } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import {
  AlertCircle,
  Building2,
  Edit2,
  Eye,
  Filter,
  Mail,
  Phone,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../../hooks/useAuth';
import studentService from '../../../services/studentService';
import { subscribeDataChanged } from '../../../utils/eventBus';
import { formatDateWithPreferences } from '../../../utils/preferences';
import PageHeader from '../../common/PageHeader';
import Mobile3DLoader from '../../common/Mobile3DLoader';

const formatSemester = (val) => {
  if (!val) return null;
  const str = String(val).trim();
  return str.toLowerCase().startsWith('sem') ? str : `Sem ${str}`;
};

const isActiveStatus = (status) =>
  String(status || 'active').toLowerCase() === 'active';

const AvatarBox = ({ src, name, size = 'md' }) => {
  const [failed, setFailed] = useState(false);
  const dim = size === 'lg' ? 'h-12 w-12 rounded-2xl' : 'h-10 w-10 rounded-xl';
  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name || 'Student'}
        onError={() => setFailed(true)}
        className={`${dim} shrink-0 border border-slate-200 object-cover dark:border-slate-700`}
      />
    );
  }
  return (
    <div
      className={`${dim} flex shrink-0 items-center justify-center border border-indigo-100 bg-indigo-50 text-indigo-600 dark:border-indigo-500/20 dark:bg-indigo-500/15 dark:text-indigo-300`}
    >
      <User className={size === 'lg' ? 'h-5 w-5' : 'h-4 w-4'} aria-hidden='true' />
    </div>
  );
};

const StatusPill = ({ status }) => {
  const active = isActiveStatus(status);
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
        active
          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
          : 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-emerald-500' : 'bg-rose-500'}`}
      />
      {status || 'Active'}
    </span>
  );
};

const getAdmissionYear = (student) => {
  const enr = String(student?.enrollmentNumber || '').trim();
  const match = enr.match(/^(\d{2})[A-Z]/i);
  if (match) return `20${match[1]}`;
  const ay = String(student?.academicYear || '').trim();
  const ayMatch = ay.match(/^(\d{4})/);
  return ayMatch ? ayMatch[1] : '—';
};

const MobileStudentCard = memo(({ student, onView, onEdit, onDelete, isAdmin }) => {
  const sem = formatSemester(student.semester);
  return (
    <div className='rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900'>
      <div className='flex items-start justify-between gap-2.5'>
        <div className='flex min-w-0 items-center gap-3'>
          <AvatarBox src={student.avatar} name={student.name} size='lg' />
          <div className='min-w-0'>
            <p className='truncate text-[14.5px] font-bold leading-snug text-slate-900 dark:text-white'>
              {student.name || 'Unnamed Student'}
            </p>
            <p className='mt-0.5 truncate font-mono text-[11px] font-semibold text-indigo-600 dark:text-indigo-400'>
              {student.enrollmentNumber || 'Pending assignment'}
            </p>
          </div>
        </div>
        <StatusPill status={student.status} />
      </div>

      <div className='mt-3 space-y-1.5 rounded-xl bg-slate-50/80 p-3 text-xs dark:bg-slate-800/50'>
        <div className='flex items-center gap-2 text-slate-700 dark:text-slate-300'>
          <Mail className='h-3.5 w-3.5 shrink-0 text-slate-400' aria-hidden='true' />
          <span className='truncate'>{student.email || '—'}</span>
        </div>
        <div className='flex items-center gap-2 text-slate-700 dark:text-slate-300'>
          <Building2 className='h-3.5 w-3.5 shrink-0 text-slate-400' aria-hidden='true' />
          <span className='truncate'>{student.department || 'Unassigned department'}</span>
        </div>
        {student.phone && student.phone !== 'N/A' && (
          <div className='flex items-center gap-2 text-slate-600 dark:text-slate-400'>
            <Phone className='h-3.5 w-3.5 shrink-0 text-slate-400' aria-hidden='true' />
            <span className='truncate'>{student.phone}</span>
          </div>
        )}
      </div>

      <div className='mt-3 flex items-center justify-between gap-2'>
        <div className='flex flex-wrap items-center gap-1.5'>
          {sem && (
            <span className='rounded-lg bg-slate-100 px-2 py-0.5 text-[10.5px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300'>
              {sem}
            </span>
          )}
          {student.academicYear && (
            <span className='rounded-lg bg-indigo-50 px-2 py-0.5 text-[10.5px] font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'>
              {student.academicYear}
            </span>
          )}
        </div>

        <div className='flex items-center gap-1.5'>
          <button
            type='button'
            onClick={() => onView(student)}
            aria-label={`View ${student.name}`}
            className='no-touch-target flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700 active:bg-slate-200 dark:bg-slate-800 dark:text-slate-200'
          >
            <Eye className='h-4 w-4' />
          </button>
          {isAdmin && (
            <>
              <button
                type='button'
                onClick={() => onEdit(student.id)}
                aria-label={`Edit ${student.name}`}
                className='no-touch-target inline-flex h-9 items-center gap-1 rounded-xl bg-indigo-50 px-3 text-xs font-semibold text-indigo-700 active:bg-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-300'
              >
                <Edit2 className='h-3.5 w-3.5' />
                Edit
              </button>
              <button
                type='button'
                onClick={() => onDelete(student.id)}
                aria-label={`Delete ${student.name}`}
                className='no-touch-target flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-600 active:bg-rose-100 dark:bg-rose-500/15 dark:text-rose-400'
              >
                <Trash2 className='h-4 w-4' />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
});

MobileStudentCard.displayName = 'MobileStudentCard';

const StudentsList = memo(() => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const navigate = useNavigate();

  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('');
  const [year, setYear] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortBy, setSortBy] = useState('name_asc');
  const [viewingStudent, setViewingStudent] = useState(null);
  const [showFilters, setShowFilters] = useState(false);

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await studentService.getAllStudents();
      if (res?.success) {
        setStudents(
          (res.data || []).map((student) => ({
            id: student._id || student.id,
            name: student.name || '',
            avatar: student.avatar || null,
            enrollmentNumber: student.enrollmentNumber || '',
            department: student.department || '',
            semester: student.semester || '',
            academicYear: student.academicYear || '',
            year: student.year,
            email: student.email || '',
            phone: student.phone || '',
            status: student.status || 'Active',
            registrationDate: student.registrationDate || student.createdAt || null,
          }))
        );
      } else {
        setError(res?.message || 'Failed to load students');
      }
    } catch {
      setError('An unexpected error occurred while fetching students.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchStudents();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchStudents]);

  useEffect(() => {
    const unsubscribe = subscribeDataChanged((detail) => {
      if (
        detail?.type === 'student_updated' ||
        detail?.type === 'student_deleted' ||
        detail?.type === 'user_changed'
      ) {
        fetchStudents();
      }
    });
    return () => unsubscribe();
  }, [fetchStudents]);

  const departmentOptions = useMemo(() => {
    const unique = new Set(students.map((s) => s.department).filter(Boolean));
    return Array.from(unique).sort();
  }, [students]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = students.filter((student) => {
      const matchesSearch =
        !q ||
        student.name.toLowerCase().includes(q) ||
        student.email.toLowerCase().includes(q) ||
        student.enrollmentNumber.toLowerCase().includes(q) ||
        student.department.toLowerCase().includes(q);
      const matchesDept = !department || student.department === department;
      const matchesYear = !year || String(student.year) === String(year);
      const matchesStatus =
        !statusFilter ||
        (statusFilter === 'active'
          ? isActiveStatus(student.status)
          : !isActiveStatus(student.status));
      return matchesSearch && matchesDept && matchesYear && matchesStatus;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'name_desc') return b.name.localeCompare(a.name);
      if (sortBy === 'enrollment') return (a.enrollmentNumber || '').localeCompare(b.enrollmentNumber || '');
      if (sortBy === 'department') return (a.department || '').localeCompare(b.department || '');
      if (sortBy === 'admission') return getAdmissionYear(b).localeCompare(getAdmissionYear(a));
      return a.name.localeCompare(b.name);
    });
  }, [students, search, department, year, statusFilter, sortBy]);

  const stats = useMemo(() => {
    const active = students.filter((s) => isActiveStatus(s.status)).length;
    return {
      total: students.length,
      active,
      inactive: students.length - active,
      depts: departmentOptions.length,
    };
  }, [students, departmentOptions]);

  const activeFilterCount =
    (department ? 1 : 0) + (year ? 1 : 0) + (statusFilter ? 1 : 0);

  const resetFilters = () => {
    setSearch('');
    setDepartment('');
    setYear('');
    setStatusFilter('');
  };

  const handleEdit = useCallback(
    (id) => navigate(`/students/${id}/edit`),
    [navigate]
  );

  const handleDelete = useCallback(async (id) => {
    if (!window.confirm('Are you sure you want to delete this student record?')) {
      return;
    }
    const toastId = toast.loading('Deleting record...');
    const res = await studentService.deleteStudent(id);
    if (res?.success) {
      setStudents((prev) => prev.filter((s) => s.id !== id));
      toast.success('Student record deleted successfully', { id: toastId });
    } else {
      toast.error(res?.message || 'Failed to delete student', { id: toastId });
    }
  }, []);

  return (
    <div className='space-y-4 md:space-y-5 pt-0 pb-8 animate-fade-in'>
      <PageHeader
        title='Student Directory'
        subtitle='Browse and manage student profiles, academic enrollment, and contact details.'
        icon={Users}
        badge={`${filteredStudents.length} Students`}
        actions={
          <div className='flex items-center gap-2'>
            <button
              type='button'
              onClick={fetchStudents}
              disabled={loading}
              aria-label='Refresh students'
              className='no-touch-target inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className='hidden sm:inline'>Refresh</span>
            </button>
            {isAdmin && (
              <button
                type='button'
                onClick={() => navigate('/students/new')}
                className='no-touch-target inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400'
              >
                <Plus className='h-4 w-4' />
                <span>Add Student</span>
              </button>
            )}
          </div>
        }
      />

      {/* Summary KPI Strip */}
      <div className='grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-4'>
        {[
          { label: 'Total Students', value: stats.total, color: 'text-slate-900 dark:text-white' },
          { label: 'Active', value: stats.active, color: 'text-emerald-600 dark:text-emerald-400' },
          { label: 'Inactive', value: stats.inactive, color: 'text-rose-600 dark:text-rose-400' },
          { label: 'Departments', value: stats.depts, color: 'text-indigo-600 dark:text-indigo-400' },
        ].map((item) => (
          <div
            key={item.label}
            className='rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900'
          >
            <p className='text-[11px] font-semibold text-slate-500 dark:text-slate-400'>
              {item.label}
            </p>
            <p className={`mt-1 text-2xl font-extrabold ${item.color}`}>
              {item.value}
            </p>
          </div>
        ))}
      </div>

      {/* Unified Single-Container Search & Filter Toolbar */}
      <div className='rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-4'>
        <div className='flex flex-col gap-2.5 lg:flex-row lg:items-center lg:gap-3'>
          <div className='flex items-center gap-2 lg:flex-1'>
            <div className='flex min-h-[44px] flex-1 min-w-0 items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 transition-colors focus-within:border-indigo-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-indigo-500/15 dark:border-slate-700 dark:bg-slate-800/70 dark:focus-within:border-indigo-400 dark:focus-within:bg-slate-900'>
              <Search className='h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500' aria-hidden='true' />
              <input
                type='search'
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder='Search by name, email, enrollment number, or department...'
                className='sps-search-bare w-full min-w-0 flex-1 py-2 text-sm text-slate-900 placeholder-slate-400 dark:text-white dark:placeholder-slate-500'
              />
              {search && (
                <button
                  type='button'
                  aria-label='Clear search'
                  onClick={() => setSearch('')}
                  className='no-touch-target rounded-full p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200'
                >
                  <X className='h-3.5 w-3.5' />
                </button>
              )}
            </div>

            <button
              type='button'
              onClick={() => setShowFilters((p) => !p)}
              className={`no-touch-target inline-flex h-[44px] shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold lg:hidden ${
                showFilters || activeFilterCount > 0
                  ? 'border-indigo-400 bg-indigo-50 text-indigo-700 dark:border-indigo-500/50 dark:bg-indigo-500/15 dark:text-indigo-300'
                  : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              <Filter className='h-3.5 w-3.5' />
              Filters
              {activeFilterCount > 0 && (
                <span className='inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-indigo-600 px-1 text-[10px] font-bold text-white'>
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>

          <div
            className={`${
              showFilters ? 'grid' : 'hidden'
            } grid-cols-1 gap-2 pt-1 sm:grid-cols-3 lg:flex lg:items-center lg:gap-2 lg:pt-0`}
          >
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              aria-label='Filter by department'
              className='min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white lg:w-48'
            >
              <option value=''>All Departments</option>
              {departmentOptions.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>

            <select
              value={year}
              onChange={(e) => setYear(e.target.value)}
              aria-label='Filter by year'
              className='min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white lg:w-32'
            >
              <option value=''>All Years</option>
              <option value='1'>1st Year</option>
              <option value='2'>2nd Year</option>
              <option value='3'>3rd Year</option>
              <option value='4'>Final Year</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label='Filter by status'
              className='min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white lg:w-32'
            >
              <option value=''>All Status</option>
              <option value='active'>Active</option>
              <option value='inactive'>Inactive</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label='Sort students'
              className='min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white lg:w-40'
            >
              <option value='name_asc'>Sort: Name A–Z</option>
              <option value='name_desc'>Sort: Name Z–A</option>
              <option value='enrollment'>Sort: Enrollment</option>
              <option value='department'>Sort: Department</option>
              <option value='admission'>Sort: Admission Yr</option>
            </select>

            {(search || activeFilterCount > 0) && (
              <button
                type='button'
                onClick={resetFilters}
                className='no-touch-target inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              >
                <RotateCcw className='h-3.5 w-3.5' />
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Desktop Table */}
      <div className='hidden md:block overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900'>
        <div className='overflow-x-auto'>
          <table className='w-full border-collapse text-left text-sm'>
            <thead>
              <tr className='border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400'>
                <th className='px-5 py-3.5'>Student</th>
                <th className='px-5 py-3.5'>Enrollment No.</th>
                <th className='px-5 py-3.5'>Department</th>
                <th className='px-5 py-3.5'>Admission Yr</th>
                <th className='px-5 py-3.5'>Status</th>
                <th className='px-5 py-3.5 text-right'>Actions</th>
              </tr>
            </thead>
            <tbody className='divide-y divide-slate-100 dark:divide-slate-800'>
              {loading ? (
                <tr>
                  <td colSpan={6} className='px-6 py-16 text-center'>
                    <div className='flex flex-col items-center gap-2 text-slate-500 dark:text-slate-400'>
                      <RefreshCw className='h-5 w-5 animate-spin text-indigo-600' />
                      <span className='text-sm font-medium'>Loading student directory...</span>
                    </div>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={6} className='px-6 py-14 text-center'>
                    <div className='flex flex-col items-center gap-2.5 text-rose-600 dark:text-rose-400'>
                      <AlertCircle className='h-6 w-6' />
                      <p className='text-sm font-semibold'>{error}</p>
                      <button
                        type='button'
                        onClick={fetchStudents}
                        className='rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700'
                      >
                        Retry
                      </button>
                    </div>
                  </td>
                </tr>
              ) : filteredStudents.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className='px-6 py-16 text-center text-sm text-slate-500 dark:text-slate-400'
                  >
                    No students match the current search or filters.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((student) => (
                  <tr
                    key={student.id}
                    className='transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40'
                  >
                    <td className='px-5 py-3.5'>
                      <div className='flex items-center gap-3'>
                        <AvatarBox src={student.avatar} name={student.name} />
                        <div className='min-w-0'>
                          <p className='truncate font-bold text-slate-900 dark:text-white'>
                            {student.name || 'Unnamed Student'}
                          </p>
                          <p className='truncate text-xs text-slate-500 dark:text-slate-400'>
                            {student.email || '—'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className='whitespace-nowrap px-5 py-3.5 font-mono text-xs'>
                      <div className='font-bold text-indigo-600 dark:text-indigo-400'>
                        {student.enrollmentNumber || '—'}
                      </div>
                    </td>
                    <td className='whitespace-nowrap px-5 py-3.5 font-medium text-slate-700 dark:text-slate-300'>
                      {student.department || '—'}
                    </td>
                    <td className='whitespace-nowrap px-5 py-3.5 text-xs'>
                      <div className='font-semibold text-slate-800 dark:text-slate-200'>
                        {getAdmissionYear(student)}
                      </div>
                      {formatSemester(student.semester) && (
                        <div className='text-[11px] text-slate-500 dark:text-slate-400'>
                          {formatSemester(student.semester)}
                        </div>
                      )}
                    </td>
                    <td className='whitespace-nowrap px-5 py-3.5'>
                      <StatusPill status={student.status} />
                    </td>
                    <td className='whitespace-nowrap px-5 py-3.5 text-right'>
                      <div className='inline-flex items-center gap-1'>
                        <button
                          type='button'
                          onClick={() => setViewingStudent(student)}
                          aria-label={`View ${student.name}`}
                          className='rounded-lg p-2 text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                        >
                          <Eye className='h-4 w-4' />
                        </button>
                        {isAdmin && (
                          <>
                            <button
                              type='button'
                              onClick={() => handleEdit(student.id)}
                              aria-label={`Edit ${student.name}`}
                              className='rounded-lg p-2 text-indigo-600 transition-colors hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-500/15'
                            >
                              <Edit2 className='h-4 w-4' />
                            </button>
                            <button
                              type='button'
                              onClick={() => handleDelete(student.id)}
                              aria-label={`Delete ${student.name}`}
                              className='rounded-lg p-2 text-rose-600 transition-colors hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/15'
                            >
                              <Trash2 className='h-4 w-4' />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Cards */}
      <div className='space-y-3 md:hidden'>
        {loading ? (
          <Mobile3DLoader
            variant='users'
            message='Loading student directory...'
            compact
          />
        ) : error ? (
          <div className='flex flex-col items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50/70 p-8 text-center dark:border-rose-900/40 dark:bg-rose-950/20'>
            <AlertCircle className='h-6 w-6 text-rose-500' />
            <p className='text-xs font-semibold text-rose-700 dark:text-rose-300'>
              {error}
            </p>
            <button
              type='button'
              onClick={fetchStudents}
              className='no-touch-target rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white'
            >
              Retry
            </button>
          </div>
        ) : filteredStudents.length === 0 ? (
          <div className='flex flex-col items-center gap-2 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900'>
            <Users className='h-8 w-8 text-slate-300 dark:text-slate-600' />
            <p className='text-xs font-semibold text-slate-500 dark:text-slate-400'>
              No matching student records found.
            </p>
          </div>
        ) : (
          filteredStudents.map((student) => (
            <MobileStudentCard
              key={student.id}
              student={student}
              onView={setViewingStudent}
              onEdit={handleEdit}
              onDelete={handleDelete}
              isAdmin={isAdmin}
            />
          ))
        )}
      </div>

      {/* Student Details Modal */}
      {viewingStudent && (
        <div
          className='fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs'
          onClick={() => setViewingStudent(null)}
        >
          <div
            className='w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900'
            onClick={(e) => e.stopPropagation()}
          >
            <div className='flex items-start justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800'>
              <div className='flex items-center gap-3 min-w-0'>
                <AvatarBox src={viewingStudent.avatar} name={viewingStudent.name} size='lg' />
                <div className='min-w-0'>
                  <h3 className='truncate text-base font-extrabold text-slate-900 dark:text-white'>
                    {viewingStudent.name}
                  </h3>
                  <p className='truncate font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400'>
                    {viewingStudent.enrollmentNumber || 'Pending assignment'}
                  </p>
                </div>
              </div>
              <button
                type='button'
                onClick={() => setViewingStudent(null)}
                aria-label='Close details'
                className='rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              >
                <X className='h-4 w-4' />
              </button>
            </div>

            <div className='mt-4 space-y-2.5 text-xs'>
              {[
                ['Email', viewingStudent.email || '—'],
                ['Phone', viewingStudent.phone && viewingStudent.phone !== 'N/A' ? viewingStudent.phone : '—'],
                ['Department', viewingStudent.department || '—'],
                ['Admission Year', getAdmissionYear(viewingStudent)],
                ['Semester', formatSemester(viewingStudent.semester) || '—'],
                ['Academic Year', viewingStudent.academicYear || '—'],
                ['Status', viewingStudent.status || 'Active'],
                ['Registered', formatDateWithPreferences(viewingStudent.registrationDate)],
              ].map(([k, v]) => (
                <div key={k} className='flex items-center justify-between gap-4 border-b border-slate-100 pb-2 dark:border-slate-800/70'>
                  <span className='font-semibold text-slate-500 dark:text-slate-400'>{k}</span>
                  <span className='truncate font-bold text-slate-900 dark:text-white'>{v}</span>
                </div>
              ))}
            </div>

            <div className='mt-5 flex justify-end gap-2'>
              {isAdmin && (
                <button
                  type='button'
                  onClick={() => {
                    const id = viewingStudent.id;
                    setViewingStudent(null);
                    handleEdit(id);
                  }}
                  className='inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700'
                >
                  <Edit2 className='h-3.5 w-3.5' />
                  Edit Student
                </button>
              )}
              <button
                type='button'
                onClick={() => setViewingStudent(null)}
                className='rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <Outlet />
    </div>
  );
});

StudentsList.displayName = 'StudentsList';
export default StudentsList;
