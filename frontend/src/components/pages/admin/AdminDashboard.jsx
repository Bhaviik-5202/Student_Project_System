import { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ShieldCheck,
  Users,
  FolderKanban,
  Clock,
  Activity,
  RefreshCw,
  Settings,
  Calendar,
  ArrowRight,
  UserPlus,
  FileBarChart,
  Server,
  Zap,
  ChevronRight,
  Trash2,
  AlertTriangle,
  X,
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import PageHeader from '../../common/PageHeader';
import Button from '../../ui/Button';
import LoadingSpinner from '../../ui/LoadingSpinner';
import ErrorState from '../../ui/ErrorState';
import StatusBadge from '../../ui/StatusBadge';
import EmptyState from '../../ui/EmptyState';
import analyticsService from '../../../services/analyticsService';
import adminService from '../../../services/adminService';
import auditlogService from '../../../services/auditlogService';
import { subscribeDataChanged } from '../../../utils/eventBus';
import { useNotificationsContext } from '../../../context/NotificationContext';
import { toast } from 'react-hot-toast';

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6'];

const KPI_TONES = {
  indigo: {
    card: 'from-indigo-50/90 to-indigo-100/45 border-indigo-200/70 dark:from-indigo-500/15 dark:to-indigo-950/20 dark:border-indigo-500/25',
    icon: 'bg-white/90 text-indigo-600 dark:bg-slate-900/70 dark:text-indigo-300',
  },
  blue: {
    card: 'from-blue-50/90 to-blue-100/45 border-blue-200/70 dark:from-blue-500/15 dark:to-blue-950/20 dark:border-blue-500/25',
    icon: 'bg-white/90 text-blue-600 dark:bg-slate-900/70 dark:text-blue-300',
  },
  amber: {
    card: 'from-amber-50/90 to-amber-100/45 border-amber-200/70 dark:from-amber-500/15 dark:to-amber-950/20 dark:border-amber-500/25',
    icon: 'bg-white/90 text-amber-600 dark:bg-slate-900/70 dark:text-amber-300',
  },
  emerald: {
    card: 'from-emerald-50/90 to-emerald-100/45 border-emerald-200/70 dark:from-emerald-500/15 dark:to-emerald-950/20 dark:border-emerald-500/25',
    icon: 'bg-white/90 text-emerald-600 dark:bg-slate-900/70 dark:text-emerald-300',
  },
};

const QUICK_ACTION_TONES = {
  indigo: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300',
  blue: 'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300',
  slate: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  emerald:
    'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300',
};

const SectionTitle = ({ title, subtitle, dotClass = 'bg-indigo-500', action }) => (
  <div className='flex items-start justify-between gap-2'>
    <div className='min-w-0'>
      <div className='flex items-center gap-2'>
        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotClass}`} />
        <h3 className='truncate text-sm font-bold text-slate-900 dark:text-white sm:text-base'>
          {title}
        </h3>
      </div>
      {subtitle && (
        <p className='mt-0.5 pl-3.5 text-[11.5px] text-slate-500 dark:text-slate-400'>
          {subtitle}
        </p>
      )}
    </div>
    {action}
  </div>
);

const getUserInitials = (name) => {
  if (!name) return 'U';
  const parts = String(name).trim().split(/\s+/);
  return (parts[0][0] + (parts[1] ? parts[1][0] : ''))
    .toUpperCase()
    .slice(0, 2);
};

export const AdminDashboard = () => {
  const navigate = useNavigate();
  const { latestDeletionAlert, dismissDeletionAlert, fetchNotifications } =
    useNotificationsContext() || {};
  const [stats, setStats] = useState({});
  const [users, setUsers] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [deletionRequests, setDeletionRequests] = useState([]);
  const [confirmingRequest, setConfirmingRequest] = useState(null);
  const [confirmAction, setConfirmAction] = useState('confirm'); // 'confirm' | 'reject'
  const [confirmNotes, setConfirmNotes] = useState('');
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchAdminData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [dashRes, userRes, auditRes, delRes] = await Promise.all([
        analyticsService.getDashboardStats(),
        adminService.getUsers({ limit: 5 }),
        auditlogService.getAllAuditLogs({ limit: 5 }),
        adminService.getDeletionRequests(),
      ]);

      if (dashRes.success || dashRes.data) {
        setStats(dashRes.data || {});
      }
      if (userRes.success || userRes.data) {
        setUsers(
          Array.isArray(userRes.data) ? userRes.data : userRes.data?.users || []
        );
      }
      if (auditRes.success || auditRes.data) {
        setAuditLogs(
          Array.isArray(auditRes.data)
            ? auditRes.data
            : auditRes.data?.logs || []
        );
      }
      if (delRes?.success && delRes?.data) {
        setDeletionRequests(
          Array.isArray(delRes.data.requests) ? delRes.data.requests : []
        );
      }
    } catch (err) {
      console.error('Failed to load admin dashboard:', err);
      setError('Unable to fetch administrative data from server.');
    } finally {
      setLoading(false);
    }
  }, []);

  const handleConfirmDeletion = useCallback(async () => {
    if (!confirmingRequest) return;
    setConfirmBusy(true);
    const res =
      confirmAction === 'reject'
        ? await adminService.rejectDeletionRequest(
            confirmingRequest._id,
            confirmNotes.trim()
          )
        : await adminService.confirmDeletionRequest(
            confirmingRequest._id,
            confirmNotes.trim()
          );
    setConfirmBusy(false);
    if (res.success) {
      toast.success(
        confirmAction === 'reject'
          ? 'Deletion request rejected.'
          : 'Account permanently deleted.'
      );
      setConfirmingRequest(null);
      setConfirmNotes('');
      dismissDeletionAlert?.();
      await fetchAdminData();
      fetchNotifications?.();
    } else {
      toast.error(
        res.message ||
          (confirmAction === 'reject'
            ? 'Failed to reject deletion request.'
            : 'Failed to delete account.')
      );
    }
  }, [confirmAction, confirmNotes, confirmingRequest, dismissDeletionAlert, fetchAdminData, fetchNotifications]);

  const pendingDeletionRequests = deletionRequests.filter(
    (r) => r.status === 'pending'
  );

  // Lock body scroll & close confirm modal with Escape
  useEffect(() => {
    if (!confirmingRequest) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !confirmBusy) setConfirmingRequest(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [confirmBusy, confirmingRequest]);

  // Auto-scroll to deletion requests section when navigated with hash
  useEffect(() => {
    if (!loading && window.location.hash === '#account-deletion-requests') {
      document
        .getElementById('account-deletion-requests')
        ?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [loading]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchAdminData();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchAdminData]);

  useEffect(() => {
    const unsubscribe = subscribeDataChanged(() => {
      fetchAdminData();
    });
    return () => unsubscribe();
  }, [fetchAdminData]);

  const performanceData = stats.performanceData || [];
  const activityData = stats.activityData || [];
  const todayMeetings = stats.todayMeetings || [];
  const recentActivities = stats.recentActivities || [];

  const kpis = [
    {
      title: 'System Users',
      value: stats.totalUsers || users.length || 0,
      subtitle: 'Students, Faculty & Admin',
      icon: Users,
      tone: 'indigo',
      path: '/user-management',
    },
    {
      title: 'Active Projects',
      value: stats.activeProjects || stats.totalProjects || 0,
      subtitle: 'In progress now',
      icon: FolderKanban,
      tone: 'blue',
      path: '/projects',
    },
    {
      title: 'Pending Review',
      value: stats.pendingApprovals || 0,
      subtitle: 'Awaiting approval',
      icon: Clock,
      tone: 'amber',
      path: '/projects',
    },
    {
      title: 'System Health',
      value: stats.systemHealth ? `${stats.systemHealth}%` : '100%',
      subtitle: 'API & MongoDB online',
      icon: Activity,
      tone: 'emerald',
      path: '/status',
    },
  ];

  const quickActions = [
    {
      label: 'Add User',
      icon: UserPlus,
      tone: 'indigo',
      path: '/user-management/new',
    },
    {
      label: 'Reports',
      icon: FileBarChart,
      tone: 'blue',
      path: '/reports',
    },
    {
      label: 'Settings',
      icon: Server,
      tone: 'slate',
      path: '/system-settings',
    },
    {
      label: 'Audit Log',
      icon: ShieldCheck,
      tone: 'emerald',
      path: '/audit-log',
    },
  ];

  return (
    <div className='relative space-y-4 sm:space-y-6 pb-8 animate-fade-in'>
      <div className='relative z-10'>
        <PageHeader
          title='Admin Control Center'
          subtitle='Global system administration, real-time analytics, user management, and security.'
          icon={ShieldCheck}
          badge='System Admin'
          actions={
            <div className='flex items-center gap-2'>
              <Button
                variant='outline'
                size='sm'
                icon={RefreshCw}
                onClick={fetchAdminData}
              >
                Refresh
              </Button>
              <Button
                variant='primary'
                size='sm'
                icon={Settings}
                onClick={() => navigate('/system-settings')}
              >
                Settings
              </Button>
            </div>
          }
        />
      </div>

      {loading ? (
        <div className='relative z-10'>
          <LoadingSpinner message='Loading administrative metrics...' />
        </div>
      ) : error ? (
        <div className='relative z-10'>
          <ErrorState
            title='Error Loading Admin Dashboard'
            message={error}
            onRetry={fetchAdminData}
          />
        </div>
      ) : (
        <div className='relative z-10 space-y-4 sm:space-y-6'>
          {/* Prominent Pending Deletion Alert Banner (visible immediately without scrolling) */}
          {pendingDeletionRequests.length > 0 && (
            <div className='flex flex-col justify-between gap-3 rounded-2xl border border-rose-300 bg-rose-50/90 p-3.5 text-xs dark:border-rose-500/40 dark:bg-rose-950/35 sm:flex-row sm:items-center'>
              <div className='flex items-start gap-2.5'>
                <AlertTriangle className='mt-0.5 h-4.5 w-4.5 shrink-0 text-rose-600 dark:text-rose-400' />
                <div>
                  <p className='font-bold text-rose-900 dark:text-rose-100'>
                    {pendingDeletionRequests.length} Pending Account Deletion{' '}
                    {pendingDeletionRequests.length === 1 ? 'Request' : 'Requests'}
                  </p>
                  <p className='text-[11.5px] text-rose-800/85 dark:text-rose-200/80'>
                    Review and confirm permanent deletion before the 7-day automatic deadline.
                  </p>
                </div>
              </div>
              <button
                type='button'
                onClick={() =>
                  document
                    .getElementById('account-deletion-requests')
                    ?.scrollIntoView({ behavior: 'smooth' })
                }
                className='no-touch-target inline-flex shrink-0 items-center justify-center rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-rose-700'
              >
                Review Requests
              </button>
            </div>
          )}

          {/* 1. Native 2×2 Bento KPI Grid (4 cols on desktop) */}
          <div className='grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4'>
            {kpis.map((item, idx) => {
              const Icon = item.icon;
              const style = KPI_TONES[item.tone];
              return (
                <motion.button
                  key={item.title}
                  type='button'
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.24, delay: idx * 0.04 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => navigate(item.path)}
                  className={`no-touch-target flex flex-col items-start gap-2.5 rounded-2xl border bg-gradient-to-br p-3.5 text-left shadow-[0_6px_18px_-12px_rgba(15,23,42,0.12)] backdrop-blur-md transition-all hover:shadow-md sm:p-4 ${style.card}`}
                >
                  <div className='flex w-full items-center justify-between'>
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-xl shadow-xs sm:h-10 sm:w-10 ${style.icon}`}
                    >
                      <Icon className='h-4.5 w-4.5' aria-hidden='true' />
                    </span>
                    <ChevronRight className='h-4 w-4 text-slate-400/80' />
                  </div>
                  <div className='min-w-0 w-full'>
                    <p className='font-mono text-xl font-extrabold tabular-nums text-slate-900 dark:text-white sm:text-2xl'>
                      {item.value}
                    </p>
                    <p className='mt-0.5 truncate text-xs font-bold text-slate-700 dark:text-slate-200'>
                      {item.title}
                    </p>
                    <p className='hidden truncate text-[11px] text-slate-500 dark:text-slate-400 sm:block'>
                      {item.subtitle}
                    </p>
                  </div>
                </motion.button>
              );
            })}
          </div>

          {/* 2. Quick Actions App Launcher */}
          <div className='rounded-2xl border border-white/80 bg-white/85 p-4 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.08)] backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80 sm:p-5'>
            <SectionTitle
              title='Quick Actions'
              subtitle='Frequently used administrative controls'
              dotClass='bg-indigo-500'
            />
            <div className='mt-3.5 grid grid-cols-4 gap-1.5 sm:gap-3'>
              {quickActions.map((action) => {
                const Icon = action.icon;
                return (
                  <motion.button
                    key={action.path}
                    type='button'
                    whileTap={{ scale: 0.93 }}
                    onClick={() => navigate(action.path)}
                    className='no-touch-target flex flex-col items-center gap-1.5 sm:gap-2 rounded-2xl border border-slate-100 bg-slate-50/70 px-1.5 py-2.5 text-center transition-all hover:border-indigo-200 hover:bg-white dark:border-slate-800 dark:bg-slate-800/40 dark:hover:border-indigo-500/30 sm:px-2 sm:py-4'
                  >
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-xl sm:h-11 sm:w-11 ${QUICK_ACTION_TONES[action.tone]}`}
                    >
                      <Icon className='h-4.5 w-4.5 sm:h-5 sm:w-5' aria-hidden='true' />
                    </span>
                    <span className='w-full truncate text-[10.5px] font-bold text-slate-700 dark:text-slate-200 sm:text-xs'>
                      {action.label}
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* 3. Charts Row */}
          <div className='grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-6'>
            <div className='flex flex-col rounded-2xl border border-white/80 bg-white/85 p-4 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.08)] backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80 sm:p-6'>
              <SectionTitle
                title='Performance Trends'
                subtitle='Project completions over the last 6 months'
                dotClass='bg-blue-500'
              />
              <div className='mt-4 h-[210px] w-full sm:h-[250px]'>
                {performanceData.length > 0 ? (
                  <ResponsiveContainer width='100%' height='100%'>
                    <LineChart
                      data={performanceData}
                      margin={{ top: 8, right: 8, left: -24, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray='3 3'
                        vertical={false}
                        stroke='#e2e8f0'
                      />
                      <XAxis
                        dataKey='month'
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 11, fill: '#64748b' }}
                      />
                      <YAxis
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 11, fill: '#64748b' }}
                      />
                      <RechartsTooltip
                        contentStyle={{
                          borderRadius: '12px',
                          border: 'none',
                          boxShadow: '0 8px 20px -6px rgb(0 0 0 / 0.15)',
                          backgroundColor: '#fff',
                        }}
                      />
                      <Line
                        type='monotone'
                        dataKey='projects'
                        stroke='#3b82f6'
                        strokeWidth={2.5}
                        dot={{ r: 3.5 }}
                        activeDot={{ r: 5 }}
                        name='Total Projects'
                      />
                      <Line
                        type='monotone'
                        dataKey='completions'
                        stroke='#10b981'
                        strokeWidth={2.5}
                        dot={{ r: 3.5 }}
                        activeDot={{ r: 5 }}
                        name='Completed'
                      />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <EmptyState title='No Performance Data' icon={FileBarChart} />
                )}
              </div>
            </div>

            <div className='flex flex-col rounded-2xl border border-white/80 bg-white/85 p-4 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.08)] backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80 sm:p-6'>
              <SectionTitle
                title='Project Distribution'
                subtitle='Current status across all projects'
                dotClass='bg-emerald-500'
              />
              <div className='mt-3 flex flex-1 flex-col items-center justify-center'>
                {activityData.length > 0 ? (
                  <>
                    <div className='h-[190px] w-full sm:h-[220px]'>
                      <ResponsiveContainer width='100%' height='100%'>
                        <PieChart>
                          <Pie
                            data={activityData}
                            cx='50%'
                            cy='50%'
                            innerRadius={52}
                            outerRadius={78}
                            paddingAngle={4}
                            dataKey='count'
                            nameKey='label'
                          >
                            {activityData.map((entry, index) => (
                              <Cell
                                key={`cell-${index}`}
                                fill={COLORS[index % COLORS.length]}
                              />
                            ))}
                          </Pie>
                          <RechartsTooltip
                            contentStyle={{
                              borderRadius: '12px',
                              border: 'none',
                              boxShadow: '0 8px 20px -6px rgb(0 0 0 / 0.15)',
                            }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className='mt-2 flex flex-wrap items-center justify-center gap-2'>
                      {activityData.map((entry, index) => (
                        <span
                          key={entry.label || index}
                          className='inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        >
                          <span
                            className='h-2 w-2 rounded-full'
                            style={{
                              backgroundColor: COLORS[index % COLORS.length],
                            }}
                          />
                          {entry.label}: {entry.count}
                        </span>
                      ))}
                    </div>
                  </>
                ) : (
                  <EmptyState title='No Activity Data' icon={FolderKanban} />
                )}
              </div>
            </div>
          </div>

          {/* 4. Today's Meetings & Audit Trail */}
          <div className='grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-6'>
            {/* Today's Meetings */}
            <div className='rounded-2xl border border-white/80 bg-white/85 p-4 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.08)] backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80 sm:p-6'>
              <SectionTitle
                title="Today's Meetings"
                subtitle='Upcoming reviews & guidance sessions'
                dotClass='bg-purple-500'
                action={
                  <button
                    type='button'
                    onClick={() => navigate('/meetings')}
                    className='no-touch-target inline-flex shrink-0 items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400'
                  >
                    View all <ArrowRight className='h-3 w-3' />
                  </button>
                }
              />
              <div className='mt-3.5 space-y-2.5'>
                {todayMeetings.length > 0 ? (
                  todayMeetings.map((meeting) => (
                    <div
                      key={meeting.id}
                      className='flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40'
                    >
                      <div className='flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'>
                        <span className='text-[9.5px] font-bold uppercase leading-none'>
                          {new Date(meeting.date).toLocaleDateString('en-US', {
                            month: 'short',
                          })}
                        </span>
                        <span className='mt-0.5 font-mono text-base font-black leading-none'>
                          {new Date(meeting.date).getDate()}
                        </span>
                      </div>
                      <div className='min-w-0 flex-1'>
                        <h4 className='truncate text-sm font-bold text-slate-900 dark:text-white'>
                          {meeting.title}
                        </h4>
                        <div className='mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400'>
                          <span className='inline-flex items-center gap-1'>
                            <Clock className='h-3 w-3' />
                            {meeting.time}
                          </span>
                          <span className='inline-flex items-center gap-1'>
                            <Users className='h-3 w-3' />
                            {meeting.participants} Participants
                          </span>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <EmptyState title='No Meetings Today' icon={Calendar} />
                )}
              </div>
            </div>

            {/* System Audit Trail */}
            <div className='rounded-2xl border border-white/80 bg-white/85 p-4 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.08)] backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80 sm:p-6'>
              <SectionTitle
                title='System Audit Trail'
                subtitle='Real-time security & operational events'
                dotClass='bg-amber-500'
                action={
                  <button
                    type='button'
                    onClick={() => navigate('/audit-log')}
                    className='no-touch-target inline-flex shrink-0 items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400'
                  >
                    View all <ArrowRight className='h-3 w-3' />
                  </button>
                }
              />
              <div className='mt-3.5 space-y-2.5'>
                {auditLogs.length > 0 ? (
                  auditLogs.map((log) => (
                    <div
                      key={log._id || log.id}
                      className='flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40'
                    >
                      <div className='flex min-w-0 flex-1 items-center gap-2.5'>
                        <span className='flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-200/80 text-slate-600 dark:bg-slate-700 dark:text-slate-300'>
                          <ShieldCheck className='h-4 w-4' aria-hidden='true' />
                        </span>
                        <div className='min-w-0 flex-1'>
                          <p className='truncate text-xs font-bold text-slate-900 dark:text-white'>
                            {log.action || log.activity}
                          </p>
                          <p className='mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400'>
                            By{' '}
                            <span className='font-semibold text-slate-700 dark:text-slate-300'>
                              {log.user?.name || log.user?.email || 'System'}
                            </span>
                            {log.resource ? ` • ${log.resource}` : ''}
                          </p>
                        </div>
                      </div>
                      <span className='shrink-0 font-mono text-[10px] font-semibold text-slate-400'>
                        {log.createdAt
                          ? new Date(log.createdAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : 'Now'}
                      </span>
                    </div>
                  ))
                ) : recentActivities.length > 0 ? (
                  recentActivities.map((log) => (
                    <div
                      key={log.id}
                      className='flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40'
                    >
                      <div className='flex min-w-0 flex-1 items-center gap-2.5'>
                        <span className='flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300'>
                          <Zap className='h-4 w-4' aria-hidden='true' />
                        </span>
                        <div className='min-w-0 flex-1'>
                          <p className='truncate text-xs font-bold text-slate-900 dark:text-white'>
                            {log.title}
                          </p>
                          <p className='mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400'>
                            {log.description}
                          </p>
                        </div>
                      </div>
                      <span className='shrink-0 font-mono text-[10px] font-semibold text-slate-400'>
                        {log.updatedAt
                          ? new Date(log.updatedAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : ''}
                      </span>
                    </div>
                  ))
                ) : (
                  <EmptyState title='No Recent Activity' icon={ShieldCheck} />
                )}
              </div>
            </div>
          </div>

          {/* 5. Recent User Accounts */}
          <div className='rounded-2xl border border-white/80 bg-white/85 p-4 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.08)] backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80 sm:p-6'>
            <SectionTitle
              title='User Accounts'
              subtitle='Recently registered system members'
              dotClass='bg-blue-500'
              action={
                <button
                  type='button'
                  onClick={() => navigate('/user-management')}
                  className='no-touch-target inline-flex shrink-0 items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400'
                >
                  View all <ArrowRight className='h-3 w-3' />
                </button>
              }
            />

            {/* Desktop Table */}
            <div className='mt-4 hidden md:block overflow-x-auto'>
              <table className='w-full text-left text-xs text-slate-600 dark:text-slate-400'>
                <thead className='border-b border-slate-200 bg-slate-50 uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-400'>
                  <tr>
                    <th className='rounded-tl-xl px-4 py-3 font-semibold'>
                      User
                    </th>
                    <th className='px-4 py-3 font-semibold'>Role</th>
                    <th className='rounded-tr-xl px-4 py-3 font-semibold'>
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className='divide-y divide-slate-100 dark:divide-slate-800'>
                  {users.length > 0 ? (
                    users.slice(0, 5).map((u, idx) => (
                      <tr
                        key={u.id || u._id || idx}
                        className='transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      >
                        <td className='px-4 py-3'>
                          <div className='flex items-center gap-2.5'>
                            <span className='flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-[11px] font-bold text-white'>
                              {getUserInitials(u.name)}
                            </span>
                            <div>
                              <div className='font-bold text-slate-900 dark:text-white'>
                                {u.name || 'User'}
                              </div>
                              <div className='text-[10.5px] text-slate-500 dark:text-slate-400'>
                                {u.email}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className='px-4 py-3'>
                          <span
                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                              u.role === 'admin'
                                ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                                : u.role === 'faculty'
                                  ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400'
                                  : 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                            }`}
                          >
                            {u.role || 'Student'}
                          </span>
                        </td>
                        <td className='px-4 py-3'>
                          <StatusBadge
                            status={u.status || 'active'}
                            label={u.status || 'Active'}
                          />
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan='3'
                        className='py-8 text-center text-slate-500 dark:text-slate-400'
                      >
                        No users found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Mobile User Card Rows */}
            <div className='mt-3.5 space-y-2 md:hidden'>
              {users.length > 0 ? (
                users.slice(0, 5).map((u, idx) => (
                  <div
                    key={u.id || u._id || idx}
                    className='flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40'
                  >
                    <span className='flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-[11px] font-bold text-white'>
                      {getUserInitials(u.name)}
                    </span>
                    <div className='min-w-0 flex-1'>
                      <p className='truncate text-[13px] font-bold text-slate-900 dark:text-white'>
                        {u.name || 'User'}
                      </p>
                      <p className='truncate text-[11px] text-slate-500 dark:text-slate-400'>
                        {u.email}
                      </p>
                    </div>
                    <div className='flex shrink-0 flex-col items-end gap-1'>
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wider ${
                          u.role === 'admin'
                            ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                            : u.role === 'faculty'
                              ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400'
                              : 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                        }`}
                      >
                        {u.role || 'Student'}
                      </span>
                      <StatusBadge
                        status={u.status || 'active'}
                        label={u.status || 'Active'}
                      />
                    </div>
                  </div>
                ))
              ) : (
                <div className='py-6 text-center text-xs text-slate-500 dark:text-slate-400'>
                  No users found.
                </div>
              )}
            </div>
          </div>
          {/* 6. Account Deletion Requests Review Panel */}
          <div
            id='account-deletion-requests'
            className='rounded-2xl border border-rose-200/80 bg-white/90 p-4 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.08)] backdrop-blur-md dark:border-rose-500/30 dark:bg-slate-900/80 sm:p-6'
          >
            <SectionTitle
              title={`Account Deletion Requests${pendingDeletionRequests.length > 0 ? ` (${pendingDeletionRequests.length} Pending)` : ''}`}
              subtitle='Review permanent deletion requests (auto-processed after 7 days)'
              dotClass='bg-rose-500'
            />

            {deletionRequests.length === 0 ? (
              <p className='mt-4 text-xs text-slate-500 dark:text-slate-400'>
                No account deletion requests submitted.
              </p>
            ) : (
              <div className='mt-4 space-y-2.5'>
                {deletionRequests.map((reqItem) => {
                  const isPending = reqItem.status === 'pending';
                  return (
                    <div
                      key={reqItem._id}
                      className={`flex flex-col justify-between gap-3 rounded-xl border p-3.5 sm:flex-row sm:items-center ${
                        isPending
                          ? 'border-rose-200 bg-rose-50/50 dark:border-rose-500/30 dark:bg-rose-950/20'
                          : 'border-slate-100 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-800/40'
                      }`}
                    >
                      <div className='min-w-0 flex-1 space-y-1 text-xs'>
                        <div className='flex flex-wrap items-center gap-2'>
                          <span className='font-bold text-slate-900 dark:text-white'>
                            {reqItem.userName || 'Deleted User'}
                          </span>
                          <span className='rounded-full bg-slate-200/80 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-700 dark:bg-slate-700 dark:text-slate-200'>
                            {reqItem.userRole}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                              isPending
                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                                : reqItem.status === 'completed'
                                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                                  : reqItem.status === 'rejected'
                                    ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                                    : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {reqItem.status}
                          </span>
                        </div>
                        {reqItem.userEmail && (
                          <p className='text-slate-600 dark:text-slate-300'>
                            {reqItem.userEmail}
                            {reqItem.department ? ` • ${reqItem.department}` : ''}
                          </p>
                        )}
                        <p className='text-[11px] text-slate-500 dark:text-slate-400'>
                          Source: {reqItem.source} • Requested:{' '}
                          {new Date(reqItem.requestedAt).toLocaleString()}
                          {isPending && reqItem.scheduledDeletionAt
                            ? ` • Deadline: ${new Date(reqItem.scheduledDeletionAt).toLocaleString()}`
                            : ''}
                          {reqItem.processingMode
                            ? ` • Mode: ${reqItem.processingMode}`
                            : ''}
                        </p>
                        {(reqItem.reasonCategory || reqItem.reason) && (
                          <p className='italic text-slate-600 dark:text-slate-300'>
                            Reason:{' '}
                            {[reqItem.reasonCategory, reqItem.reason]
                              .filter(Boolean)
                              .join(' — ')}
                          </p>
                        )}
                      </div>

                      {isPending && (
                        <div className='flex shrink-0 items-center gap-2'>
                          <button
                            type='button'
                            onClick={() => {
                              setConfirmAction('reject');
                              setConfirmNotes('');
                              setConfirmingRequest(reqItem);
                            }}
                            className='no-touch-target inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                          >
                            <X className='h-3.5 w-3.5' />
                            Reject
                          </button>
                          <button
                            type='button'
                            onClick={() => {
                              setConfirmAction('confirm');
                              setConfirmNotes('');
                              setConfirmingRequest(reqItem);
                            }}
                            className='no-touch-target inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-rose-700'
                          >
                            <Trash2 className='h-3.5 w-3.5' />
                            Confirm Delete
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Real-Time Admin Popup Notification (portaled to body) */}
      {typeof document !== 'undefined' &&
        latestDeletionAlert &&
        createPortal(
          <div
            className='fixed bottom-4 right-4 z-[9998] w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-rose-300 bg-white p-4 shadow-2xl dark:border-rose-500/40 dark:bg-slate-900'
            role='alertdialog'
            aria-label='New Account Deletion Request'
          >
            <div className='flex items-start gap-3'>
              <span className='flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400'>
                <AlertTriangle className='h-5 w-5' />
              </span>
              <div className='min-w-0 flex-1 space-y-1 text-xs'>
                <p className='font-bold text-slate-900 dark:text-white'>
                  Account Deletion Request
                </p>
                <p className='text-slate-600 dark:text-slate-300'>
                  {latestDeletionAlert.message}
                </p>
                <div className='flex items-center gap-2 pt-2'>
                  <button
                    type='button'
                    onClick={() => {
                      dismissDeletionAlert?.();
                      void fetchAdminData();
                      document
                        .getElementById('account-deletion-requests')
                        ?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className='no-touch-target rounded-lg bg-rose-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-rose-700'
                  >
                    Review Request
                  </button>
                  <button
                    type='button'
                    onClick={() => dismissDeletionAlert?.()}
                    className='no-touch-target rounded-lg border border-slate-200 px-3 py-1.5 text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300'
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Admin Confirm Permanent Deletion Modal (portaled to body) */}
      {typeof document !== 'undefined' &&
        confirmingRequest &&
        createPortal(
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget && !confirmBusy) {
                setConfirmingRequest(null);
              }
            }}
            className='fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm'
            role='dialog'
            aria-modal='true'
            aria-label='Confirm Permanent Account Deletion'
          >
            <div className='max-h-[90dvh] w-full max-w-md space-y-4 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-slate-900'>
              <div className='flex items-start justify-between gap-2'>
                <div className='flex items-center gap-2.5'>
                  <span className='flex h-10 w-10 items-center justify-center rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400'>
                    <Trash2 className='h-5 w-5' />
                  </span>
                  <div>
                    <h3 className='text-sm font-bold text-slate-900 dark:text-white'>
                      {confirmAction === 'reject'
                        ? 'Reject Deletion Request'
                        : 'Confirm Permanent Deletion'}
                    </h3>
                    <p className='text-[11px] text-slate-500 dark:text-slate-400'>
                      {confirmingRequest.userName} ({confirmingRequest.userEmail})
                    </p>
                  </div>
                </div>
                <button
                  type='button'
                  onClick={() => setConfirmingRequest(null)}
                  disabled={confirmBusy}
                  className='no-touch-target rounded-lg p-1 text-slate-400 hover:bg-slate-100 disabled:opacity-50 dark:hover:bg-slate-800'
                >
                  <X className='h-4 w-4' />
                </button>
              </div>
              <p className='text-xs leading-relaxed text-slate-600 dark:text-slate-300'>
                {confirmAction === 'reject'
                  ? 'The deletion request will be marked as rejected and the user account will remain active. You may optionally include a note explaining the decision.'
                  : 'This permanently deletes the user account, Student/Staff profile, personal notifications, activities, drafts, and invalidates all active sessions. Shared academic records will be anonymized. This cannot be undone.'}
              </p>
              <textarea
                rows={2}
                maxLength={500}
                value={confirmNotes}
                onChange={(e) => setConfirmNotes(e.target.value)}
                placeholder={
                  confirmAction === 'reject'
                    ? 'Optional reason for rejecting'
                    : 'Optional admin review note'
                }
                className='w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none focus:border-rose-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white'
              />
              <div className='flex justify-end gap-2'>
                <button
                  type='button'
                  onClick={() => setConfirmingRequest(null)}
                  disabled={confirmBusy}
                  className='no-touch-target rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200'
                >
                  Cancel
                </button>
                <button
                  type='button'
                  disabled={confirmBusy}
                  onClick={handleConfirmDeletion}
                  className={`no-touch-target rounded-xl px-4 py-2 text-xs font-bold text-white disabled:opacity-60 ${
                    confirmAction === 'reject'
                      ? 'bg-slate-800 hover:bg-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200'
                      : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  {confirmBusy
                    ? confirmAction === 'reject'
                      ? 'Rejecting...'
                      : 'Deleting...'
                    : confirmAction === 'reject'
                      ? 'Reject Request'
                      : 'Permanently Delete User'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

export default AdminDashboard;
