import { useState, useEffect, useCallback, useMemo, memo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import {
  AlertCircle,
  Edit2,
  Mail,
  RefreshCw,
  Search,
  Shield,
  Trash2,
  User,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import PageHeader from '../../common/PageHeader';
import Mobile3DLoader from '../../common/Mobile3DLoader';
import api from '../../../utils/api';
import {
  notifyDataChanged,
  subscribeDataChanged,
} from '../../../utils/eventBus';
import { formatDateWithPreferences } from '../../../utils/preferences';

const SUPER_ADMIN_EMAIL = 'er.bhavik5202@gmail.com';

const isSuperAdminUser = (u) => {
  if (!u) return false;
  return (
    String(u.role || '').toLowerCase() === 'admin' ||
    String(u.email || '').toLowerCase().trim() === SUPER_ADMIN_EMAIL
  );
};

const getRolePill = (role, protectedAdmin) => {
  const r = String(role || '').toLowerCase();
  if (protectedAdmin || r === 'admin') {
    return 'bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30';
  }
  if (r === 'faculty') {
    return 'bg-blue-50 text-blue-700 border-blue-200/80 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30';
  }
  return 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';
};

const MobileUserCard = memo(({ user, isProtected, onEdit, onDelete }) => {
  const active = String(user.status || 'active').toLowerCase() === 'active';
  return (
    <div className='rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900'>
      <div className='flex items-start justify-between gap-2.5'>
        <div className='flex min-w-0 items-center gap-3'>
          <div className='flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-indigo-100 bg-indigo-50 text-indigo-600 dark:border-indigo-500/20 dark:bg-indigo-500/15 dark:text-indigo-300'>
            <User className='h-5 w-5' aria-hidden='true' />
          </div>
          <div className='min-w-0'>
            <div className='flex items-center gap-1.5'>
              <p className='truncate text-[14.5px] font-bold text-slate-900 dark:text-white'>
                {user.name || 'Unnamed User'}
              </p>
              {isProtected && (
                <Shield
                  className='h-3.5 w-3.5 shrink-0 text-amber-500'
                  aria-label='Protected Admin'
                />
              )}
            </div>
            <p className='mt-0.5 flex items-center gap-1 truncate text-[11.5px] text-slate-500 dark:text-slate-400'>
              <Mail className='h-3 w-3 shrink-0' aria-hidden='true' />
              <span className='truncate'>{user.email || '—'}</span>
            </p>
          </div>
        </div>

        <span
          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ${
            active
              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
              : 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-emerald-500' : 'bg-rose-500'}`}
          />
          {user.status || 'Active'}
        </span>
      </div>

      <div className='mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800'>
        <div className='flex items-center gap-2'>
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold capitalize ${getRolePill(user.role, isProtected)}`}
          >
            {isProtected ? 'Admin' : user.role || 'student'}
          </span>
          <span className='text-[11px] text-slate-400 dark:text-slate-500'>
            {formatDateWithPreferences(user.joined || user.createdAt)}
          </span>
        </div>

        {isProtected ? (
          <span className='inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1 text-[10.5px] font-bold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'>
            <Shield className='h-3 w-3' />
            Protected
          </span>
        ) : (
          <div className='flex items-center gap-1.5'>
            <button
              type='button'
              onClick={() => onEdit(user)}
              aria-label={`Edit ${user.name}`}
              className='no-touch-target inline-flex h-9 items-center gap-1 rounded-xl bg-indigo-50 px-3 text-xs font-semibold text-indigo-700 active:bg-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-300'
            >
              <Edit2 className='h-3.5 w-3.5' />
              Edit
            </button>
            <button
              type='button'
              onClick={() => onDelete(user.id || user._id)}
              aria-label={`Delete ${user.name}`}
              className='no-touch-target flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-600 active:bg-rose-100 dark:bg-rose-500/15 dark:text-rose-400'
            >
              <Trash2 className='h-4 w-4' />
            </button>
          </div>
        )}
      </div>
    </div>
  );
});

MobileUserCard.displayName = 'MobileUserCard';

const UserManagement = memo(() => {
  const navigate = useNavigate();
  const location = useLocation();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get('/users');
      let userList = [];
      if (Array.isArray(response)) userList = response;
      else if (Array.isArray(response?.data)) userList = response.data;
      else if (Array.isArray(response?.data?.data)) userList = response.data.data;
      else if (Array.isArray(response?.users)) userList = response.users;
      setUsers(userList);
    } catch (err) {
      console.error('Failed to fetch users', err);
      setError(
        err.response?.data?.message ||
          err.message ||
          'Failed to load user records.'
      );
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchUsers();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchUsers]);

  useEffect(() => {
    const unsubscribe = subscribeDataChanged((detail) => {
      if (detail?.type === 'user_changed' || detail?.type === 'staff_changed') {
        fetchUsers();
      }
    });
    return () => unsubscribe();
  }, [fetchUsers]);

  useEffect(() => {
    if (!location.state?.refresh) return;
    const timer = setTimeout(() => {
      fetchUsers();
      navigate(location.pathname, { replace: true, state: {} });
    }, 0);
    return () => clearTimeout(timer);
  }, [location.state, fetchUsers, navigate, location.pathname]);

  const roleCounts = useMemo(() => {
    const students = users.filter((u) => String(u.role || '').toLowerCase() === 'student').length;
    const faculty = users.filter((u) => String(u.role || '').toLowerCase() === 'faculty').length;
    const admins = users.filter((u) => isSuperAdminUser(u)).length;
    return { total: users.length, students, faculty, admins };
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      const r = String(u.role || '').toLowerCase();
      if (roleFilter !== 'all' && r !== roleFilter) return false;
      if (!q) return true;
      return (
        String(u.name || '').toLowerCase().includes(q) ||
        String(u.email || '').toLowerCase().includes(q) ||
        r.includes(q)
      );
    });
  }, [users, searchQuery, roleFilter]);

  const handleEditUser = useCallback(
    (user) => {
      if (isSuperAdminUser(user)) {
        toast.error('Super Admin account is protected and cannot be modified.');
        return;
      }
      navigate(`/user-management/${user.id || user._id}/edit`);
    },
    [navigate]
  );

  const handleDeleteUser = useCallback(
    async (userId) => {
      const targetUser = users.find((u) => (u.id || u._id) === userId);
      if (isSuperAdminUser(targetUser)) {
        toast.error('Super Admin account is protected and cannot be modified.');
        return;
      }
      if (!window.confirm('Are you sure you want to delete this user?')) return;

      try {
        await api.delete(`/users/${userId}`);
        toast.success('User deleted successfully');
        notifyDataChanged({
          type: 'user_changed',
          action: 'deleted',
          id: userId,
        });
        fetchUsers();
      } catch (err) {
        toast.error(
          err.response?.data?.message ||
            'Failed to delete user. Please try again.'
        );
      }
    },
    [users, fetchUsers]
  );

  return (
    <div className='space-y-4 md:space-y-5 animate-fade-in pt-0 pb-8'>
      <PageHeader
        title='User Management'
        subtitle='Manage platform accounts, role assignments, and protected administrator access.'
        icon={Users}
        badge={`${filteredUsers.length} Users`}
        actions={
          <div className='flex items-center gap-2'>
            <button
              type='button'
              onClick={fetchUsers}
              disabled={loading}
              aria-label='Refresh users'
              className='no-touch-target inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className='hidden sm:inline'>Refresh</span>
            </button>
            <button
              type='button'
              onClick={() => navigate('/user-management/new')}
              className='no-touch-target inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400'
            >
              <UserPlus className='h-4 w-4' />
              <span>Add New User</span>
            </button>
          </div>
        }
      />

      {/* Summary KPI Strip */}
      <div className='grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-4'>
        {[
          { label: 'Total Users', value: roleCounts.total, color: 'text-slate-900 dark:text-white' },
          { label: 'Students', value: roleCounts.students, color: 'text-indigo-600 dark:text-indigo-400' },
          { label: 'Faculty', value: roleCounts.faculty, color: 'text-blue-600 dark:text-blue-400' },
          { label: 'Admins', value: roleCounts.admins, color: 'text-amber-600 dark:text-amber-400' },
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

      {/* Unified Search + Role Filter Pills (Desktop & Mobile) */}
      <div className='rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-4'>
        <div className='flex flex-col gap-3 md:flex-row md:items-center md:justify-between'>
          <div className='flex min-h-[44px] flex-1 min-w-0 items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 transition-colors focus-within:border-indigo-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-indigo-500/15 dark:border-slate-700 dark:bg-slate-800/70 dark:focus-within:border-indigo-400 dark:focus-within:bg-slate-900 md:max-w-md'>
            <Search className='h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500' aria-hidden='true' />
            <input
              type='search'
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder='Search users by name, email, or role...'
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

          <div className='flex items-center gap-1.5 overflow-x-auto no-scrollbar'>
            {[
              { id: 'all', label: 'All' },
              { id: 'student', label: 'Students' },
              { id: 'faculty', label: 'Faculty' },
              { id: 'admin', label: 'Admins' },
            ].map((tab) => (
              <button
                key={tab.id}
                type='button'
                onClick={() => setRoleFilter(tab.id)}
                className={`no-touch-target shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  roleFilter === tab.id
                    ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Desktop Table */}
      <div className='hidden md:block overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900'>
        <div className='overflow-x-auto'>
          <table className='w-full border-collapse text-left text-sm'>
            <thead>
              <tr className='border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400'>
                <th className='px-5 py-3.5'>User</th>
                <th className='px-5 py-3.5'>Role</th>
                <th className='px-5 py-3.5'>Status</th>
                <th className='px-5 py-3.5'>Joined</th>
                <th className='px-5 py-3.5 text-right'>Actions</th>
              </tr>
            </thead>
            <tbody className='divide-y divide-slate-100 dark:divide-slate-800'>
              {loading ? (
                <tr>
                  <td colSpan='5' className='px-6 py-16 text-center'>
                    <div className='flex flex-col items-center gap-2 text-slate-500 dark:text-slate-400'>
                      <RefreshCw className='h-5 w-5 animate-spin text-indigo-600' />
                      <span className='text-sm font-medium'>Loading user database...</span>
                    </div>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan='5' className='px-6 py-14 text-center'>
                    <div className='flex flex-col items-center gap-2.5 text-rose-600 dark:text-rose-400'>
                      <AlertCircle className='h-6 w-6' />
                      <p className='text-sm font-semibold'>{error}</p>
                      <button
                        type='button'
                        onClick={fetchUsers}
                        className='rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700'
                      >
                        Retry
                      </button>
                    </div>
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td
                    colSpan='5'
                    className='px-6 py-16 text-center text-sm text-slate-500 dark:text-slate-400'
                  >
                    No users match the current search or role filter.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => {
                  const isProtected = isSuperAdminUser(user);
                  const active =
                    String(user.status || 'active').toLowerCase() === 'active';
                  return (
                    <tr
                      key={user.id || user._id}
                      className='transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40'
                    >
                      <td className='px-5 py-3.5'>
                        <div className='flex items-center gap-3'>
                          <div className='flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50 text-indigo-600 dark:border-indigo-500/20 dark:bg-indigo-500/15 dark:text-indigo-300'>
                            <User className='h-4 w-4' aria-hidden='true' />
                          </div>
                          <div className='min-w-0'>
                            <div className='flex items-center gap-1.5'>
                              <span className='truncate font-bold text-slate-900 dark:text-white'>
                                {user.name || 'Unnamed User'}
                              </span>
                              {isProtected && (
                                <span className='inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300'>
                                  <Shield className='h-3 w-3' />
                                  Super Admin
                                </span>
                              )}
                            </div>
                            <p className='truncate text-xs text-slate-500 dark:text-slate-400'>
                              {user.email || '—'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className='whitespace-nowrap px-5 py-3.5'>
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold capitalize ${getRolePill(user.role, isProtected)}`}
                        >
                          {user.role || 'student'}
                        </span>
                      </td>
                      <td className='whitespace-nowrap px-5 py-3.5'>
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            active
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                              : 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-emerald-500' : 'bg-rose-500'}`}
                          />
                          {user.status || 'Active'}
                        </span>
                      </td>
                      <td className='whitespace-nowrap px-5 py-3.5 text-xs text-slate-500 dark:text-slate-400'>
                        {formatDateWithPreferences(user.joined || user.createdAt)}
                      </td>
                      <td className='whitespace-nowrap px-5 py-3.5 text-right'>
                        {isProtected ? (
                          <span className='inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300'>
                            <Shield className='h-3.5 w-3.5' />
                            Protected
                          </span>
                        ) : (
                          <div className='inline-flex items-center gap-1.5'>
                            <button
                              type='button'
                              onClick={() => handleEditUser(user)}
                              aria-label={`Edit ${user.name}`}
                              className='rounded-lg p-2 text-indigo-600 transition-colors hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-500/15'
                            >
                              <Edit2 className='h-4 w-4' />
                            </button>
                            <button
                              type='button'
                              onClick={() => handleDeleteUser(user.id || user._id)}
                              aria-label={`Delete ${user.name}`}
                              className='rounded-lg p-2 text-rose-600 transition-colors hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/15'
                            >
                              <Trash2 className='h-4 w-4' />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Cards */}
      <div className='space-y-3 md:hidden'>
        {loading ? (
          <Mobile3DLoader variant='users' message='Loading users...' compact />
        ) : error ? (
          <div className='flex flex-col items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50/70 p-8 text-center dark:border-rose-900/40 dark:bg-rose-950/20'>
            <AlertCircle className='h-6 w-6 text-rose-500' />
            <p className='text-xs font-semibold text-rose-700 dark:text-rose-300'>
              {error}
            </p>
            <button
              type='button'
              onClick={fetchUsers}
              className='no-touch-target rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white'
            >
              Retry
            </button>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className='flex flex-col items-center gap-2 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900'>
            <Users className='h-8 w-8 text-slate-300 dark:text-slate-600' />
            <p className='text-xs font-semibold text-slate-500 dark:text-slate-400'>
              No matching users found.
            </p>
          </div>
        ) : (
          filteredUsers.map((user) => (
            <MobileUserCard
              key={user.id || user._id}
              user={user}
              isProtected={isSuperAdminUser(user)}
              onEdit={handleEditUser}
              onDelete={handleDeleteUser}
            />
          ))
        )}
      </div>
    </div>
  );
});

UserManagement.displayName = 'UserManagement';

export default UserManagement;
