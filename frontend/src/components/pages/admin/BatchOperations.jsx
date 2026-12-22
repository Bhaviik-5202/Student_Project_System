import { useState, useEffect, useCallback, memo } from 'react';
import { toast } from 'react-hot-toast';
import { Layers, Mail, Bell, Download, Send } from 'lucide-react';
import PageHeader from '../../common/PageHeader';
import StudentSelector from '../../ui/StudentSelector';
import api from '../../../utils/api';

const OPERATIONS = [
  { id: 'email', label: 'Send Email', short: 'Email', icon: Mail },
  {
    id: 'notification',
    label: 'Send Notification',
    short: 'Notify',
    icon: Bell,
  },
  { id: 'export', label: 'Export Data', short: 'Export', icon: Download },
];

const BatchOperations = memo(() => {
  const [operation, setOperation] = useState('email');
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(true);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const response = await api.get('/admin/users');
        setUsers(
          (Array.isArray(response?.data) ? response.data : []).map((u) => ({
            ...u,
            id: u._id || u.id,
          }))
        );
      } catch (error) {
        console.error('Failed to fetch users', error);
      } finally {
        setUsersLoading(false);
      }
    };
    fetchUsers();
  }, []);

  const toggleUserSelection = useCallback((userId) => {
    setSelectedUsers((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
  }, []);

  const handleSelectAllShown = useCallback((ids, allAlreadySelected) => {
    setSelectedUsers((prev) => {
      if (allAlreadySelected) {
        const removeSet = new Set(ids);
        return prev.filter((id) => !removeSet.has(id));
      }
      return Array.from(new Set([...prev, ...ids]));
    });
  }, []);

  const handleSubmit = useCallback(
    async (e) => {
      e.preventDefault();
      if (selectedUsers.length === 0) {
        toast.error('Please select at least one user');
        return;
      }

      setLoading(true);
      try {
        await api.post('/admin/batch-operation', {
          operation,
          selectedUsers,
          message,
        });
        toast.success(
          `${operation.charAt(0).toUpperCase() + operation.slice(1)} operation completed for ${selectedUsers.length} users`
        );
        setMessage('');
        setSelectedUsers([]);
      } catch (error) {
        console.error('Batch operation failed', error);
        toast.error('Batch operation failed. Please try again.');
      } finally {
        setLoading(false);
      }
    },
    [operation, selectedUsers, message]
  );

  return (
    <div className='space-y-4 md:space-y-6 animate-fade-in pt-0 pb-24 lg:pb-6'>
      <PageHeader
        title='Batch Operations'
        subtitle='Perform bulk email, notification, or export operations on selected accounts'
        icon={Layers}
        badge={`${selectedUsers.length} Selected`}
      />

      <div className='grid grid-cols-1 gap-4 md:gap-6 lg:grid-cols-3'>
        {/* Operation Settings */}
        <div className='lg:col-span-2'>
          <div className='rounded-2xl md:rounded-lg border border-slate-200 bg-white dark:bg-slate-900 p-4 sm:p-6 shadow-xs md:shadow-none dark:border-slate-700 space-y-5'>
            <h3 className='text-sm md:text-lg font-bold md:font-semibold text-slate-900 dark:text-white'>
              Operation Settings
            </h3>

            <div>
              <label className='mb-2 block text-xs md:text-sm font-semibold text-slate-700 dark:text-slate-300'>
                Operation Type
              </label>
              <div className='grid grid-cols-3 gap-2 md:gap-4'>
                {OPERATIONS.map((op) => {
                  const Icon = op.icon;
                  const active = operation === op.id;
                  return (
                    <button
                      key={op.id}
                      type='button'
                      onClick={() => setOperation(op.id)}
                      className={`no-touch-target flex flex-col items-center justify-center gap-1.5 rounded-xl md:rounded-lg border px-2 py-3 md:px-4 md:py-3 text-center transition-all ${
                        active
                          ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-300'
                          : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-300'
                      }`}
                    >
                      <Icon size={20} className='shrink-0' />
                      <span className='text-[11px] font-bold md:hidden'>
                        {op.short}
                      </span>
                      <span className='hidden md:inline font-medium text-sm'>
                        {op.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className='mb-2 block text-xs md:text-sm font-semibold text-slate-700 dark:text-slate-300'>
                {operation === 'email'
                  ? 'Email Message'
                  : operation === 'notification'
                    ? 'Notification Message'
                    : 'Export Settings'}
              </label>
              {operation === 'export' ? (
                <div className='space-y-4'>
                  <div>
                    <label className='mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300'>
                      Format
                    </label>
                    <select className='w-full rounded-xl border border-slate-300 bg-white dark:bg-slate-800 px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-slate-700'>
                      <option>CSV</option>
                      <option>Excel</option>
                      <option>PDF</option>
                    </select>
                  </div>
                  <div>
                    <label className='mb-2 block text-xs font-semibold text-slate-700 dark:text-slate-300'>
                      Include Data
                    </label>
                    <div className='grid grid-cols-1 sm:grid-cols-2 gap-2'>
                      {[
                        'User Information',
                        'Project Data',
                        'Grades',
                        'Activity Logs',
                      ].map((item) => (
                        <label
                          key={item}
                          className='sps-inline-label !flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 dark:border-slate-700 dark:bg-slate-800/50 cursor-pointer'
                        >
                          <input
                            type='checkbox'
                            defaultChecked
                            className='h-4 w-4 shrink-0 rounded accent-indigo-600'
                          />
                          <span className='text-xs font-semibold text-slate-700 dark:text-slate-300'>
                            {item}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <textarea
                  rows={5}
                  className='w-full rounded-xl border border-slate-300 bg-slate-50/70 dark:bg-slate-800/70 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700'
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={`Enter your ${
                    operation === 'email' ? 'email' : 'notification'
                  } message here...`}
                />
              )}
            </div>
          </div>
        </div>

        {/* Shared User / Student Selector */}
        <div>
          <div className='rounded-2xl md:rounded-lg border border-slate-200 bg-white dark:bg-slate-900 p-4 sm:p-6 shadow-xs md:shadow-none dark:border-slate-700 space-y-4'>
            <div className='flex items-center justify-between'>
              <h3 className='text-sm md:text-lg font-bold md:font-semibold text-slate-900 dark:text-white'>
                Select Users
              </h3>
              <span className='rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'>
                {selectedUsers.length} chosen
              </span>
            </div>

            <StudentSelector
              items={users}
              selectedIds={selectedUsers}
              onToggle={toggleUserSelection}
              onSelectAll={handleSelectAllShown}
              onClearAll={() => setSelectedUsers([])}
              loading={usersLoading}
              showRoleFilter
              noun='user'
              placeholder='Search users by name, email, or dept...'
              maxHeightClass='max-h-80'
            />

            <div className='hidden lg:block pt-2 border-t border-slate-100 dark:border-slate-800'>
              <button
                type='button'
                onClick={handleSubmit}
                disabled={loading || selectedUsers.length === 0}
                className='flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors'
              >
                {loading ? (
                  <>
                    <span className='h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent' />
                    <span>Processing...</span>
                  </>
                ) : (
                  <>
                    <Send size={15} />
                    <span>
                      Execute{' '}
                      {operation === 'email'
                        ? 'Email'
                        : operation === 'notification'
                          ? 'Notification'
                          : 'Export'}{' '}
                      ({selectedUsers.length})
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Sticky Mobile Execute Bar */}
      <div
        className='fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/90 bg-white/95 px-3.5 pt-2.5 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 lg:hidden'
        style={{ paddingBottom: 'max(0.625rem, env(safe-area-inset-bottom))' }}
      >
        <button
          type='button'
          onClick={handleSubmit}
          disabled={loading || selectedUsers.length === 0}
          className='no-touch-target flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 py-3 text-sm font-bold text-white shadow-sm active:scale-[0.99] disabled:opacity-50'
        >
          {loading ? (
            <>
              <span className='h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent' />
              <span>Processing...</span>
            </>
          ) : (
            <>
              <Send size={15} />
              <span>
                Run {operation === 'email' ? 'Email' : operation === 'notification' ? 'Notification' : 'Export'} ({selectedUsers.length})
              </span>
            </>
          )}
        </button>
      </div>
    </div>
  );
});

BatchOperations.displayName = 'BatchOperations';

export default BatchOperations;
