import { memo, useEffect, useState, useCallback, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import PropTypes from 'prop-types';
import { toast } from 'react-hot-toast';
import {
  AlertCircle,
  Building2,
  Edit2,
  Eye,
  Mail,
  Phone,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  User,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import PageHeader from '../../common/PageHeader';
import Mobile3DLoader from '../../common/Mobile3DLoader';
import { useAuth } from '../../../hooks/useAuth';
import staffService from '../../../services/staffService';
import { subscribeDataChanged } from '../../../utils/eventBus';
import { formatDateWithPreferences } from '../../../utils/preferences';

const isProtectedAdmin = (staff) =>
  String(staff?.role || '').toLowerCase() === 'admin' ||
  String(staff?.email || '').toLowerCase().trim() === 'er.bhavik5202@gmail.com';

const StaffAvatar = ({ src, name, size = 'md' }) => {
  const [failed, setFailed] = useState(false);
  const dim = size === 'lg' ? 'h-12 w-12 rounded-2xl' : 'h-10 w-10 rounded-xl';
  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name || 'Staff'}
        onError={() => setFailed(true)}
        className={`${dim} shrink-0 border border-slate-200 object-cover dark:border-slate-700`}
      />
    );
  }
  return (
    <div
      className={`${dim} flex shrink-0 items-center justify-center border border-purple-100 bg-purple-50 text-purple-600 dark:border-purple-500/20 dark:bg-purple-500/15 dark:text-purple-300`}
    >
      <User className={size === 'lg' ? 'h-5 w-5' : 'h-4 w-4'} aria-hidden='true' />
    </div>
  );
};

const MobileStaffCard = memo(({ staff, isAdmin, onView, onEdit, onDelete }) => (
  <div className='rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900'>
    <div className='flex items-start justify-between gap-2.5'>
      <div className='flex min-w-0 items-center gap-3'>
        <StaffAvatar src={staff.avatar} name={staff.name} size='lg' />
        <div className='min-w-0'>
          <p className='truncate text-[14.5px] font-bold leading-snug text-slate-900 dark:text-white'>
            {staff.name || 'Unnamed Staff'}
          </p>
          <p className='mt-0.5 truncate text-[11.5px] font-medium text-slate-500 dark:text-slate-400'>
            {staff.designation || staff.role || 'Faculty'}
          </p>
        </div>
      </div>

      <span className='inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'>
        <span className='h-1.5 w-1.5 rounded-full bg-emerald-500' />
        {staff.status || 'Active'}
      </span>
    </div>

    <div className='mt-3 space-y-1.5 rounded-xl bg-slate-50/80 p-3 text-xs dark:bg-slate-800/50'>
      <div className='flex items-center justify-between gap-2'>
        <span className='rounded-lg bg-purple-50 px-2 py-0.5 font-mono text-[10.5px] font-bold text-purple-700 dark:bg-purple-500/15 dark:text-purple-300'>
          {staff.staffId || staff.id || '—'}
        </span>
        {staff.department && (
          <span className='inline-flex min-w-0 items-center gap-1 text-slate-600 dark:text-slate-300'>
            <Building2 className='h-3.5 w-3.5 shrink-0 text-slate-400' aria-hidden='true' />
            <span className='truncate'>{staff.department}</span>
          </span>
        )}
      </div>

      <div className='flex items-center gap-2 text-slate-700 dark:text-slate-300'>
        <Mail className='h-3.5 w-3.5 shrink-0 text-slate-400' aria-hidden='true' />
        <span className='truncate'>{staff.email || '—'}</span>
      </div>

      {staff.phone && staff.phone !== 'N/A' && (
        <div className='flex items-center gap-2 text-slate-600 dark:text-slate-400'>
          <Phone className='h-3.5 w-3.5 shrink-0 text-slate-400' aria-hidden='true' />
          <span className='truncate'>{staff.phone}</span>
        </div>
      )}
    </div>

    <div className='mt-3 flex items-center justify-end gap-1.5'>
      <button
        type='button'
        onClick={() => onView(staff)}
        aria-label={`View ${staff.name}`}
        className='no-touch-target flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700 active:bg-slate-200 dark:bg-slate-800 dark:text-slate-200'
      >
        <Eye className='h-4 w-4' />
      </button>
      {isAdmin && (
        <>
          <button
            type='button'
            onClick={() => onEdit(staff)}
            className='no-touch-target inline-flex h-9 items-center gap-1.5 rounded-xl bg-indigo-50 px-3.5 text-xs font-semibold text-indigo-700 active:bg-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-300'
          >
            <Edit2 className='h-3.5 w-3.5' />
            Edit
          </button>
          <button
            type='button'
            onClick={() => onDelete(staff.dbId || staff.id)}
            aria-label={`Delete ${staff.name}`}
            className='no-touch-target flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-600 active:bg-rose-100 dark:bg-rose-500/15 dark:text-rose-400'
          >
            <Trash2 className='h-4 w-4' />
          </button>
        </>
      )}
    </div>
  </div>
));

MobileStaffCard.propTypes = {
  staff: PropTypes.object.isRequired,
  isAdmin: PropTypes.bool,
  onView: PropTypes.func.isRequired,
  onEdit: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired,
};

MobileStaffCard.displayName = 'MobileStaffCard';

const Staff = memo(() => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const isAdmin = String(user?.role || '').toLowerCase() === 'admin';
  const [staffMembers, setStaffMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortBy, setSortBy] = useState('name_asc');
  const [viewingStaff, setViewingStaff] = useState(null);

  const fetchStaff = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await staffService.getAllStaff();
      if (res?.success) {
        const nonAdminStaff = (res.data || []).filter((s) => {
          const role = String(s.role || '').toLowerCase();
          return role !== 'admin' && role !== 'administrator' && !isProtectedAdmin(s);
        });
        setStaffMembers(
          nonAdminStaff.map((staff, index) => ({
            dbId: staff._id || staff.id,
            id: staff.staffId || `STF-${String(index + 1).padStart(3, '0')}`,
            name: staff.name || '',
            avatar: staff.avatar || null,
            role: staff.role || 'Faculty',
            designation: staff.designation || '',
            department: staff.department || '',
            email: staff.email || '',
            phone: staff.phone || '',
            status: staff.status || 'Active',
            staffId: staff.staffId || '',
            joiningDate: staff.joiningDate || staff.createdAt || null,
          }))
        );
      } else {
        setError(res?.message || 'Failed to load staff profiles');
      }
    } catch {
      setError('Unable to fetch staff directory. Please retry.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchStaff();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchStaff]);

  useEffect(() => {
    const unsubscribe = subscribeDataChanged((detail) => {
      if (detail?.type === 'staff_changed' || detail?.type === 'user_changed') {
        fetchStaff();
      }
    });
    return () => unsubscribe();
  }, [fetchStaff]);

  useEffect(() => {
    if (!location.state?.refresh) return;
    const timer = setTimeout(() => {
      fetchStaff();
      navigate(location.pathname, { replace: true, state: {} });
    }, 0);
    return () => clearTimeout(timer);
  }, [location.state, fetchStaff, navigate, location.pathname]);

  const departments = useMemo(() => {
    const set = new Set(staffMembers.map((s) => s.department).filter(Boolean));
    return Array.from(set).sort();
  }, [staffMembers]);

  const filteredStaff = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = staffMembers.filter((s) => {
      if (departmentFilter && s.department !== departmentFilter) return false;
      if (statusFilter && String(s.status || 'active').toLowerCase() !== statusFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        (s.staffId || s.id).toLowerCase().includes(q) ||
        s.department.toLowerCase().includes(q) ||
        s.designation.toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) => {
      if (sortBy === 'name_desc') return b.name.localeCompare(a.name);
      if (sortBy === 'faculty_id') return (a.staffId || a.id).localeCompare(b.staffId || b.id);
      if (sortBy === 'department') return (a.department || '').localeCompare(b.department || '');
      if (sortBy === 'designation') return (a.designation || '').localeCompare(b.designation || '');
      return a.name.localeCompare(b.name);
    });
  }, [staffMembers, searchQuery, departmentFilter, statusFilter, sortBy]);

  const handleEditStaff = useCallback(
    (staff) => {
      if (isProtectedAdmin(staff)) {
        toast.error('Super Admin account is protected and cannot be modified.');
        return;
      }
      navigate(`/staff/${staff.dbId || staff.id}/edit`);
    },
    [navigate]
  );

  const handleDeleteStaff = useCallback(
    async (id) => {
      const target = staffMembers.find((s) => (s.dbId || s.id) === id);
      if (target && isProtectedAdmin(target)) {
        toast.error('Super Admin account is protected and cannot be modified.');
        return;
      }
      if (!window.confirm('Permanently remove this staff record?')) return;

      const toastId = toast.loading('Removing record...');
      const res = await staffService.deleteStaff(id);
      if (res?.success) {
        toast.success('Record removed', { id: toastId });
        fetchStaff();
      } else {
        toast.error(res?.message || 'Failed to remove record', { id: toastId });
      }
    },
    [staffMembers, fetchStaff]
  );

  return (
    <div className='animate-fade-in space-y-4 md:space-y-5 pt-0 pb-8'>
      <PageHeader
        title='Staff Management'
        subtitle='Manage university faculty members, departments, and contact profiles.'
        icon={UserCheck}
        badge={`${filteredStaff.length} Staff`}
        actions={
          <div className='flex items-center gap-2'>
            <button
              type='button'
              onClick={fetchStaff}
              disabled={loading}
              aria-label='Refresh staff list'
              className='no-touch-target inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className='hidden sm:inline'>Refresh</span>
            </button>
            {isAdmin && (
              <button
                type='button'
                onClick={() => navigate('/staff/new')}
                className='no-touch-target inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400'
              >
                <UserPlus className='h-4 w-4' />
                <span>Add Staff Member</span>
              </button>
            )}
          </div>
        }
      />

      {/* Summary KPI Strip */}
      <div className='grid grid-cols-3 gap-2.5 sm:gap-4'>
        <div className='rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900'>
          <p className='text-[11px] font-semibold text-slate-500 dark:text-slate-400'>
            Total Staff
          </p>
          <p className='mt-1 text-2xl font-extrabold text-slate-900 dark:text-white'>
            {staffMembers.length}
          </p>
        </div>
        <div className='rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900'>
          <p className='text-[11px] font-semibold text-slate-500 dark:text-slate-400'>
            Active
          </p>
          <p className='mt-1 text-2xl font-extrabold text-emerald-600 dark:text-emerald-400'>
            {staffMembers.filter((s) => String(s.status).toLowerCase() === 'active').length}
          </p>
        </div>
        <div className='rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900'>
          <p className='text-[11px] font-semibold text-slate-500 dark:text-slate-400'>
            Departments
          </p>
          <p className='mt-1 text-2xl font-extrabold text-purple-600 dark:text-purple-400'>
            {departments.length}
          </p>
        </div>
      </div>

      {/* Unified Search & Department Filter Bar */}
      <div className='rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-4'>
        <div className='flex flex-col gap-2.5 sm:flex-row sm:items-center'>
          <div className='flex min-h-[44px] flex-1 min-w-0 items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 transition-colors focus-within:border-indigo-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-indigo-500/15 dark:border-slate-700 dark:bg-slate-800/70 dark:focus-within:border-indigo-400 dark:focus-within:bg-slate-900'>
            <Search className='h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500' aria-hidden='true' />
            <input
              type='search'
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder='Search by name, ID, email, or department...'
              className='sps-search-bare w-full min-w-0 flex-1 py-2 text-sm text-slate-900 placeholder-slate-400 dark:text-white dark:placeholder-slate-500'
            />
            {searchQuery && (
              <button
                type='button'
                aria-label='Clear search'
                onClick={() => setSearchQuery('')}
                className='no-touch-target rounded-full p-1 text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-700'
              >
                <X className='h-3.5 w-3.5' />
              </button>
            )}
          </div>

          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            aria-label='Filter by department'
            className='min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:w-56'
          >
            <option value=''>All Departments</option>
            {departments.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label='Filter by status'
            className='min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:w-36'
          >
            <option value=''>All Status</option>
            <option value='active'>Active</option>
            <option value='inactive'>Inactive</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label='Sort staff'
            className='min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:w-44'
          >
            <option value='name_asc'>Sort: Name A–Z</option>
            <option value='name_desc'>Sort: Name Z–A</option>
            <option value='faculty_id'>Sort: Faculty ID</option>
            <option value='department'>Sort: Department</option>
            <option value='designation'>Sort: Designation</option>
          </select>

          {(searchQuery || departmentFilter || statusFilter) && (
            <button
              type='button'
              onClick={() => {
                setSearchQuery('');
                setDepartmentFilter('');
                setStatusFilter('');
              }}
              className='no-touch-target inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
            >
              <RotateCcw className='h-3.5 w-3.5' />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Desktop Table */}
      <div className='hidden md:block overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900'>
        <div className='overflow-x-auto'>
          <table className='w-full border-collapse text-left text-sm'>
            <thead>
              <tr className='border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400'>
                <th className='px-5 py-3.5'>Faculty</th>
                <th className='px-5 py-3.5'>Staff ID</th>
                <th className='px-5 py-3.5'>Department</th>
                <th className='px-5 py-3.5'>Designation</th>
                <th className='px-5 py-3.5'>Contact</th>
                <th className='px-5 py-3.5'>Status</th>
                <th className='px-5 py-3.5'>Joined</th>
                <th className='px-5 py-3.5 text-right'>Actions</th>
              </tr>
            </thead>
            <tbody className='divide-y divide-slate-100 dark:divide-slate-800'>
              {loading ? (
                <tr>
                  <td colSpan={8} className='px-6 py-16 text-center'>
                    <div className='flex flex-col items-center gap-2 text-slate-500 dark:text-slate-400'>
                      <RefreshCw className='h-5 w-5 animate-spin text-indigo-600' />
                      <span className='text-sm font-medium'>Loading staff directory...</span>
                    </div>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={8} className='px-6 py-14 text-center'>
                    <div className='flex flex-col items-center gap-2.5 text-rose-600 dark:text-rose-400'>
                      <AlertCircle className='h-6 w-6' />
                      <p className='text-sm font-semibold'>{error}</p>
                      <button
                        type='button'
                        onClick={fetchStaff}
                        className='rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700'
                      >
                        Retry
                      </button>
                    </div>
                  </td>
                </tr>
              ) : filteredStaff.length === 0 ? (
                <tr>
                  <td
                    colSpan='8'
                    className='px-6 py-16 text-center text-sm text-slate-500 dark:text-slate-400'
                  >
                    No staff records match your search or filter.
                  </td>
                </tr>
              ) : (
                filteredStaff.map((staff) => (
                  <tr
                    key={staff.dbId}
                    className='transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40'
                  >
                    <td className='px-5 py-3.5'>
                      <div className='flex items-center gap-3'>
                        <StaffAvatar src={staff.avatar} name={staff.name} />
                        <div className='min-w-0'>
                          <p className='truncate font-bold text-slate-900 dark:text-white'>
                            {staff.name || 'Unnamed Staff'}
                          </p>
                          <p className='truncate text-xs text-slate-500 dark:text-slate-400'>
                            {staff.email || '—'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className='whitespace-nowrap px-5 py-3.5'>
                      <span className='rounded-lg bg-purple-50 px-2.5 py-1 font-mono text-xs font-bold text-purple-700 dark:bg-purple-500/15 dark:text-purple-300'>
                        {staff.staffId || staff.id || '—'}
                      </span>
                    </td>
                    <td className='whitespace-nowrap px-5 py-3.5 font-medium text-slate-700 dark:text-slate-300'>
                      {staff.department || '—'}
                    </td>
                    <td className='whitespace-nowrap px-5 py-3.5 text-xs'>
                      <div className='font-semibold text-slate-800 dark:text-slate-200'>
                        {staff.designation || 'Faculty'}
                      </div>
                      <div className='text-[11px] capitalize text-slate-500 dark:text-slate-400'>
                        {staff.role}
                      </div>
                    </td>
                    <td className='whitespace-nowrap px-5 py-3.5 text-xs text-slate-600 dark:text-slate-400'>
                      {staff.phone && staff.phone !== 'N/A' ? staff.phone : '—'}
                    </td>
                    <td className='whitespace-nowrap px-5 py-3.5'>
                      <span className='inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'>
                        <span className='h-1.5 w-1.5 rounded-full bg-emerald-500' />
                        {staff.status || 'Active'}
                      </span>
                    </td>
                    <td className='whitespace-nowrap px-5 py-3.5 text-xs text-slate-500 dark:text-slate-400'>
                      {formatDateWithPreferences(staff.joiningDate)}
                    </td>
                    <td className='whitespace-nowrap px-5 py-3.5 text-right'>
                      <div className='inline-flex items-center gap-1'>
                        <button
                          type='button'
                          onClick={() => setViewingStaff(staff)}
                          aria-label={`View ${staff.name}`}
                          className='rounded-lg p-2 text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                        >
                          <Eye className='h-4 w-4' />
                        </button>
                        {isAdmin && (
                          <>
                            <button
                              type='button'
                              onClick={() => handleEditStaff(staff)}
                              aria-label={`Edit ${staff.name}`}
                              className='rounded-lg p-2 text-indigo-600 transition-colors hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-500/15'
                            >
                              <Edit2 className='h-4 w-4' />
                            </button>
                            <button
                              type='button'
                              onClick={() => handleDeleteStaff(staff.dbId || staff.id)}
                              aria-label={`Delete ${staff.name}`}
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
            message='Accessing staff directory...'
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
              onClick={fetchStaff}
              className='no-touch-target rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white'
            >
              Retry
            </button>
          </div>
        ) : filteredStaff.length === 0 ? (
          <div className='flex flex-col items-center gap-2 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900'>
            <Users className='h-8 w-8 text-slate-300 dark:text-slate-600' />
            <p className='text-xs font-semibold text-slate-500 dark:text-slate-400'>
              No staff records found.
            </p>
          </div>
        ) : (
          filteredStaff.map((staff) => (
            <MobileStaffCard
              key={staff.dbId}
              staff={staff}
              isAdmin={isAdmin}
              onView={setViewingStaff}
              onEdit={handleEditStaff}
              onDelete={handleDeleteStaff}
            />
          ))
        )}
      </div>

      {/* Staff Details Modal */}
      {viewingStaff && (
        <div
          className='fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs'
          onClick={() => setViewingStaff(null)}
        >
          <div
            className='w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900'
            onClick={(e) => e.stopPropagation()}
          >
            <div className='flex items-start justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800'>
              <div className='flex items-center gap-3 min-w-0'>
                <StaffAvatar src={viewingStaff.avatar} name={viewingStaff.name} size='lg' />
                <div className='min-w-0'>
                  <h3 className='truncate text-base font-extrabold text-slate-900 dark:text-white'>
                    {viewingStaff.name}
                  </h3>
                  <p className='truncate font-mono text-xs font-bold text-purple-600 dark:text-purple-400'>
                    {viewingStaff.staffId || viewingStaff.id}
                  </p>
                </div>
              </div>
              <button
                type='button'
                onClick={() => setViewingStaff(null)}
                aria-label='Close details'
                className='rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              >
                <X className='h-4 w-4' />
              </button>
            </div>

            <div className='mt-4 space-y-2.5 text-xs'>
              {[
                ['Email', viewingStaff.email || '—'],
                ['Phone', viewingStaff.phone && viewingStaff.phone !== 'N/A' ? viewingStaff.phone : '—'],
                ['Department', viewingStaff.department || '—'],
                ['Designation', viewingStaff.designation || 'Faculty'],
                ['Status', viewingStaff.status || 'Active'],
                ['Joined', formatDateWithPreferences(viewingStaff.joiningDate)],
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
                    const st = viewingStaff;
                    setViewingStaff(null);
                    handleEditStaff(st);
                  }}
                  className='inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700'
                >
                  <Edit2 className='h-3.5 w-3.5' />
                  Edit Faculty
                </button>
              )}
              <button
                type='button'
                onClick={() => setViewingStaff(null)}
                className='rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});

Staff.displayName = 'Staff';
export default Staff;
