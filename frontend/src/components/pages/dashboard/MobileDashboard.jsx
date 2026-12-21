import { useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
} from 'motion/react';
import RecentActivity from './RecentActivity';
import ProgressVisualization from './ProgressVisualization';
import SystemMetrics from './SystemMetrics';
import { toast } from 'react-hot-toast';
import { useNotificationsContext } from '../../../context/NotificationContext';
import { getQuickAccessShortcuts } from '../../../config/mobileMenus';
import {
  AnimatedList,
  NotificationCard,
  getNotificationVisualMeta,
} from '../../ui/AnimatedList';
import { timeAgo } from '../../../utils/helpers';
import {
  ArrowUpRight,
  CalendarDays,
  Check as CheckIcon,
  CheckCircle2 as CheckCircleIcon,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  FolderKanban,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Tag,
  Users,
} from 'lucide-react';

/**
 * MobileAlerts - Animated NotificationCard stack backed by NotificationContext
 */
const MobileAlerts = ({ navigate }) => {
  const { notifications, unreadCount, markAsRead, markAllAsRead } =
    useNotificationsContext();
  const visible = notifications.slice(0, 4);

  const handleMarkAllRead = async () => {
    try {
      await markAllAsRead();
      toast.success('All alerts marked as read');
    } catch {
      toast.error('Failed to mark alerts as read');
    }
  };

  if (visible.length === 0) return null;

  return (
    <section className='relative z-10 space-y-2.5'>
      <div className='flex items-center justify-between px-1'>
        <div className='flex items-center gap-2'>
          <h2 className='text-[12px] font-bold tracking-[0.02em] text-slate-800 dark:text-slate-100'>
            Updates &amp; Alerts
          </h2>
          {unreadCount > 0 && (
            <span className='inline-flex items-center rounded-full bg-rose-500/12 px-2 py-0.5 text-[10px] font-bold text-rose-600 dark:bg-rose-500/20 dark:text-rose-300'>
              {unreadCount} new
            </span>
          )}
        </div>
        {unreadCount > 0 ? (
          <button
            type='button'
            onClick={handleMarkAllRead}
            className='no-touch-target inline-flex items-center gap-1 rounded-full bg-white/80 px-2.5 py-1 text-[11px] font-semibold text-indigo-600 shadow-xs backdrop-blur-md dark:bg-white/10 dark:text-indigo-300'
          >
            <CheckIcon className='h-3 w-3' aria-hidden='true' />
            Mark read
          </button>
        ) : (
          <button
            type='button'
            onClick={() => navigate('/notifications')}
            className='no-touch-target rounded-full bg-white/80 px-2.5 py-1 text-[11px] font-semibold text-indigo-600 shadow-xs backdrop-blur-md dark:bg-white/10 dark:text-indigo-300'
          >
            View all
          </button>
        )}
      </div>

      <AnimatedList delay={220} className='gap-2.5'>
        {visible.map((notif, idx) => {
          const id = notif._id || notif.id || idx;
          const visual = getNotificationVisualMeta(notif.type);
          const AlertIcon = visual.Icon;
          return (
            <NotificationCard
              key={id}
              fullWidth
              name={notif.title || visual.label}
              description={notif.message || notif.title}
              time={timeAgo(notif.createdAt || notif.time)}
              color={visual.color}
              unread={!notif.read}
              icon={<AlertIcon size={18} strokeWidth={2.2} />}
              onClick={() => markAsRead(notif._id || notif.id)}
            />
          );
        })}
      </AnimatedList>
    </section>
  );
};

MobileAlerts.propTypes = {
  navigate: PropTypes.func.isRequired,
};

// 4 distinct soft light gradient card surfaces paired with vibrant gradient icon badges
const QUICK_CARD_THEMES = {
  blue: {
    card: 'bg-gradient-to-br from-blue-50/95 via-white/90 to-sky-100/75 dark:from-blue-500/18 dark:via-slate-900/75 dark:to-sky-900/20',
    icon: 'bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-[0_6px_14px_-4px_rgba(37,99,235,0.48)]',
    arrow: 'bg-blue-100/80 text-blue-600 dark:bg-blue-500/20 dark:text-blue-300',
  },
  emerald: {
    card: 'bg-gradient-to-br from-emerald-50/95 via-white/90 to-teal-100/70 dark:from-emerald-500/18 dark:via-slate-900/75 dark:to-teal-900/20',
    icon: 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-[0_6px_14px_-4px_rgba(16,185,129,0.48)]',
    arrow:
      'bg-emerald-100/80 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300',
  },
  amber: {
    card: 'bg-gradient-to-br from-amber-50/95 via-white/90 to-orange-100/70 dark:from-amber-500/18 dark:via-slate-900/75 dark:to-orange-900/20',
    icon: 'bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-[0_6px_14px_-4px_rgba(245,158,11,0.48)]',
    arrow:
      'bg-amber-100/80 text-amber-600 dark:bg-amber-500/20 dark:text-amber-300',
  },
  rose: {
    card: 'bg-gradient-to-br from-rose-50/95 via-white/90 to-pink-100/70 dark:from-rose-500/18 dark:via-slate-900/75 dark:to-pink-900/20',
    icon: 'bg-gradient-to-br from-rose-500 to-pink-600 text-white shadow-[0_6px_14px_-4px_rgba(244,63,94,0.48)]',
    arrow: 'bg-rose-100/80 text-rose-600 dark:bg-rose-500/20 dark:text-rose-300',
  },
  purple: {
    card: 'bg-gradient-to-br from-purple-50/95 via-white/90 to-violet-100/70 dark:from-purple-500/18 dark:via-slate-900/75 dark:to-violet-900/20',
    icon: 'bg-gradient-to-br from-purple-500 to-violet-600 text-white shadow-[0_6px_14px_-4px_rgba(168,85,247,0.48)]',
    arrow:
      'bg-purple-100/80 text-purple-600 dark:bg-purple-500/20 dark:text-purple-300',
  },
  indigo: {
    card: 'bg-gradient-to-br from-indigo-50/95 via-white/90 to-blue-100/70 dark:from-indigo-500/18 dark:via-slate-900/75 dark:to-blue-900/20',
    icon: 'bg-gradient-to-br from-indigo-500 to-blue-600 text-white shadow-[0_6px_14px_-4px_rgba(99,102,241,0.48)]',
    arrow:
      'bg-indigo-100/80 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300',
  },
};

const FALLBACK_QUICK_ORDER = ['blue', 'emerald', 'amber', 'rose'];

const MobileDashboard = ({
  user,
  timeOfDay,
  isLoading,
  handleRefresh,
  dashboardData,
  upcomingDeadlines = [],
  todayMeetings = [],
  projectProgressData = [],
  statsData = {},
  recentActivities = [],
  navigate,
}) => {
  const [showAllAgenda, setShowAllAgenda] = useState(false);

  const userRole = user?.role || 'student';
  const firstName = user?.name?.trim()?.split(/\s+/)[0] || 'User';
  const lastName = user?.name?.trim()?.split(/\s+/)[1] || '';

  const quickShortcuts = useMemo(
    () => getQuickAccessShortcuts(userRole).slice(0, 4),
    [userRole]
  );

  const formattedDateLine = useMemo(() => {
    const now = new Date();
    const weekday = now.toLocaleDateString('en-US', { weekday: 'short' });
    const day = now.getDate();
    const month = now.toLocaleDateString('en-US', { month: 'short' });
    return `${weekday}, ${day} ${month}`;
  }, []);

  const roleBadge =
    userRole === 'admin'
      ? 'Admin'
      : userRole === 'faculty'
        ? 'Faculty'
        : 'Student';

  const greetingLabel = timeOfDay || 'Welcome back';

  // Unified agenda list (today's meetings first, otherwise upcoming deadlines)
  const agendaItems = useMemo(() => {
    if (todayMeetings.length > 0) {
      return todayMeetings.map((m, idx) => ({
        id: m.id || `m-${idx}`,
        title: m.title || 'Scheduled Meeting',
        timePrimary: m.time || 'Today',
        timeSecondary: m.type ? String(m.type).replace(/_/g, ' ') : 'Meeting',
        location: m.location || 'Academic Venue',
        tag: m.participants ? `${m.participants} members` : 'Meeting',
        badge: 'M',
        pillTone:
          'bg-gradient-to-br from-blue-500/12 to-indigo-500/12 text-indigo-700 dark:from-blue-500/20 dark:to-indigo-500/20 dark:text-indigo-200',
        badgeTone:
          'bg-blue-50 text-blue-600 dark:bg-blue-500/20 dark:text-blue-300',
        path: m.id ? `/meetings/${m.id}` : '/meetings',
      }));
    }
    return upcomingDeadlines.map((d, idx) => ({
      id: d.id || `d-${idx}`,
      title: d.title || 'Upcoming Milestone',
      timePrimary: d.due || d.date || 'Soon',
      timeSecondary:
        typeof d.daysLeft === 'number'
          ? d.daysLeft <= 0
            ? 'Today'
            : `${d.daysLeft}d left`
          : 'Due',
      location: d.projectTitle || 'Project Deliverable',
      tag: d.status
        ? String(d.status).replace(/_/g, ' ')
        : d.priority || 'Task',
      badge: d.status === 'completed' ? '✓' : 'P',
      pillTone:
        d.status === 'completed'
          ? 'bg-emerald-500/12 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
          : 'bg-amber-500/12 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
      badgeTone:
        d.status === 'completed'
          ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300'
          : 'bg-amber-50 text-amber-600 dark:bg-amber-500/20 dark:text-amber-300',
      path: '/timeline',
    }));
  }, [todayMeetings, upcomingDeadlines]);

  const visibleAgenda = showAllAgenda ? agendaItems : agendaItems.slice(0, 3);
  const hiddenAgendaCount = Math.max(0, agendaItems.length - 3);

  const avgProgress = useMemo(() => {
    if (projectProgressData.length > 0) {
      const total = projectProgressData.reduce(
        (acc, p) => acc + (Number(p.progress) || 0),
        0
      );
      return `${Math.round(total / projectProgressData.length)}%`;
    }
    if (typeof statsData.completionRate === 'number') {
      return `${Math.round(statsData.completionRate)}%`;
    }
    return agendaItems.length > 0 ? `${agendaItems.length} due` : 'Clear';
  }, [projectProgressData, statsData.completionRate, agendaItems.length]);

  // Embedded hero spotlight summary + 3-column live metrics
  const spotlight = useMemo(() => {
    const stats = dashboardData.stats || [];
    const pick = (i, fallbackLabel, fallbackVal) => ({
      label:
        stats[i]?.title?.replace(/^(Total|My|Active)\s+/i, '') || fallbackLabel,
      value: stats[i]?.value ?? fallbackVal,
      onClick: stats[i]?.onClick,
    });

    if (userRole === 'admin') {
      return {
        title: 'Administrator Console',
        subtitle: `${statsData.pendingApprovals ?? 0} pending approvals`,
        icon: ShieldCheck,
        path: '/admin-dashboard',
        metrics: [
          pick(0, 'Projects', 0),
          pick(1, 'Students', 0),
          pick(2, 'Faculty', 0),
        ],
      };
    }

    if (userRole === 'faculty') {
      return {
        title: 'Guided Projects Workspace',
        subtitle: `${statsData.pendingReviews ?? 0} reviews pending`,
        icon: Users,
        path: '/projects',
        metrics: [
          pick(0, 'Projects', 0),
          pick(1, 'Students', 0),
          pick(2, 'Reviews', 0),
        ],
      };
    }

    const formattedStatus = statsData.projectStatus
      ? String(statsData.projectStatus)
          .replace(/_/g, ' ')
          .replace(/\b\w/g, (l) => l.toUpperCase())
      : 'Pending Allocation';

    return {
      title: projectProgressData[0]?.name || 'My Academic Project',
      subtitle: `${user?.department || 'Workspace'} • ${formattedStatus}`,
      icon: FolderKanban,
      path: '/projects',
      metrics: [
        { label: 'Projects', value: statsData.myProjects ?? 0 },
        { label: 'Meetings', value: todayMeetings.length },
        { label: 'Milestones', value: statsData.myMilestones ?? 0 },
      ],
    };
  }, [
    dashboardData.stats,
    projectProgressData,
    statsData,
    todayMeetings.length,
    user?.department,
    userRole,
  ]);

  const SpotlightIcon = spotlight.icon;

  // Smooth interactive micro-tilt & specular glow for the command hero card
  const tiltX = useMotionValue(0);
  const tiltY = useMotionValue(0);
  const glowX = useMotionValue(70);
  const glowY = useMotionValue(20);
  const rotateX = useSpring(useTransform(tiltY, [-0.5, 0.5], [6, -6]), {
    stiffness: 240,
    damping: 22,
  });
  const rotateY = useSpring(useTransform(tiltX, [-0.5, 0.5], [-7, 7]), {
    stiffness: 240,
    damping: 22,
  });
  const smoothGlowX = useSpring(glowX, { stiffness: 180, damping: 24 });
  const smoothGlowY = useSpring(glowY, { stiffness: 180, damping: 24 });
  const heroSheen = useMotionTemplate`radial-gradient(240px circle at ${smoothGlowX}% ${smoothGlowY}%, rgba(125, 211, 252, 0.28), rgba(99, 102, 241, 0.14) 40%, transparent 72%)`;

  const updateHeroTilt = (clientX, clientY, target) => {
    const rect = target.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = Math.min(Math.max((clientX - rect.left) / rect.width, 0), 1);
    const py = Math.min(Math.max((clientY - rect.top) / rect.height, 0), 1);
    tiltX.set(px - 0.5);
    tiltY.set(py - 0.5);
    glowX.set(px * 100);
    glowY.set(py * 100);
  };

  const resetHeroTilt = () => {
    tiltX.set(0);
    tiltY.set(0);
    glowX.set(70);
    glowY.set(20);
  };

  return (
    <div className='relative flex w-full max-w-full flex-col space-y-5 overflow-x-clip pb-6 pt-1'>
      {/* Animated Liquid Aurora Silk Background (60fps GPU keyframes, zero grid lines) */}
      <style>{`
        @keyframes sps-aurora-a {
          0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
          50% { transform: translate3d(28px, 18px, 0) scale(1.14); }
        }
        @keyframes sps-aurora-b {
          0%, 100% { transform: translate3d(0, 0, 0) scale(1.06); }
          50% { transform: translate3d(-24px, -20px, 0) scale(0.95); }
        }
        @keyframes sps-aurora-c {
          0%, 100% { transform: translate3d(0, 0, 0) scale(0.98); }
          50% { transform: translate3d(18px, -26px, 0) scale(1.12); }
        }
        .sps-bg-orb-a { animation: sps-aurora-a 12s ease-in-out infinite; will-change: transform; }
        .sps-bg-orb-b { animation: sps-aurora-b 15s ease-in-out infinite; will-change: transform; }
        .sps-bg-orb-c { animation: sps-aurora-c 18s ease-in-out infinite; will-change: transform; }
        @media (prefers-reduced-motion: reduce) {
          .sps-bg-orb-a, .sps-bg-orb-b, .sps-bg-orb-c { animation: none; }
        }
      `}</style>

      <div
        aria-hidden='true'
        className='pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#F3F5FB] dark:bg-[#070B14] md:hidden'
      >
        {/* Top satin aurora sweep */}
        <div className='sps-bg-orb-a absolute -left-24 -top-24 h-80 w-80 rounded-full bg-gradient-to-br from-blue-400/35 to-cyan-300/25 blur-[90px] dark:from-blue-600/28 dark:to-cyan-500/18' />
        {/* Right indigo-violet velvet glow */}
        <div className='sps-bg-orb-b absolute -right-28 top-24 h-96 w-96 rounded-full bg-gradient-to-bl from-indigo-400/30 to-violet-400/25 blur-[100px] dark:from-indigo-600/28 dark:to-violet-600/22' />
        {/* Lower cool sky cushion */}
        <div className='sps-bg-orb-c absolute -bottom-24 left-8 h-80 w-80 rounded-full bg-gradient-to-tr from-sky-300/30 to-emerald-200/20 blur-[95px] dark:from-sky-600/18 dark:to-emerald-500/12' />
        {/* Subtle silk highlight veil */}
        <div className='absolute inset-0 bg-[radial-gradient(ellipse_90%_55%_at_50%_0%,rgba(255,255,255,0.65),transparent_70%)] dark:bg-[radial-gradient(ellipse_90%_50%_at_50%_0%,rgba(99,102,241,0.16),transparent_68%)]' />
      </div>

      {/* 1. Signature Deep-Sapphire Command Hero Card (Greeting + Role + Embedded 3-KPI Strip) */}
      <div className='relative z-10 pt-0.5' style={{ perspective: '1000px' }}>
        <motion.div
          initial={{ opacity: 0, y: 14, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          onPointerMove={(e) =>
            updateHeroTilt(e.clientX, e.clientY, e.currentTarget)
          }
          onPointerLeave={resetHeroTilt}
          onTouchMove={(e) => {
            const touch = e.touches[0];
            if (touch) updateHeroTilt(touch.clientX, touch.clientY, e.currentTarget);
          }}
          onTouchEnd={resetHeroTilt}
          style={{
            rotateX,
            rotateY,
            transformStyle: 'preserve-3d',
            willChange: 'transform',
          }}
          className='relative rounded-[26px] bg-gradient-to-br from-[#0F172A] via-[#1E2952] to-[#1D4ED8] p-4 text-white shadow-[0_20px_42px_-18px_rgba(30,64,175,0.58),inset_0_1px_0_rgba(255,255,255,0.22)] ring-1 ring-white/15 dark:from-[#0B1120] dark:via-[#172146] dark:to-[#1E3A8A] dark:shadow-[0_22px_48px_-18px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.16)]'
        >
          {/* Clipped liquid-glow layer inside card */}
          <div
            aria-hidden='true'
            className='pointer-events-none absolute inset-0 overflow-hidden rounded-[26px]'
          >
            <motion.div
              animate={{ x: [0, 22, 0], y: [0, -14, 0] }}
              transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
              className='absolute -right-12 -top-12 h-44 w-44 rounded-full bg-sky-400/28 blur-3xl'
            />
            <motion.div
              animate={{ x: [0, -18, 0], y: [0, 12, 0] }}
              transition={{
                duration: 11,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: 0.8,
              }}
              className='absolute -bottom-16 -left-10 h-44 w-44 rounded-full bg-violet-500/28 blur-3xl'
            />
            <motion.div
              className='absolute inset-0'
              style={{ background: heroSheen }}
            />
          </div>

          {/* Top Bar: Role Badge + Date + Glass Refresh */}
          <div
            className='relative z-10 flex items-center justify-between gap-2'
            style={{ transform: 'translateZ(18px)' }}
          >
            <div className='flex min-w-0 items-center gap-2'>
              <span className='inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/20 bg-white/12 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-white backdrop-blur-md'>
                <span className='relative flex h-2 w-2'>
                  <span className='absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75' />
                  <span className='relative inline-flex h-2 w-2 rounded-full bg-emerald-400' />
                </span>
                {roleBadge}
              </span>
              <span className='truncate text-[11px] font-medium text-blue-100/80'>
                {formattedDateLine}
              </span>
            </div>

            <motion.button
              type='button'
              whileTap={{ scale: 0.86, rotate: -35 }}
              onClick={handleRefresh}
              disabled={isLoading}
              aria-label='Refresh Dashboard'
              className='no-touch-target flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/12 text-white backdrop-blur-md transition-colors active:bg-white/25 disabled:opacity-50'
            >
              <RefreshCw
                className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`}
                aria-hidden='true'
              />
            </motion.button>
          </div>

          {/* Greeting + Name */}
          <div
            className='relative z-10 mt-4 flex items-center justify-between gap-3'
            style={{ transform: 'translateZ(26px)' }}
          >
            <div className='min-w-0 flex-1'>
              <p className='text-[11.5px] font-medium text-blue-100/85'>
                {greetingLabel},
              </p>
              <h1 className='mobile-dash-heading mt-0.5 truncate font-extrabold tracking-tight text-white'>
                {firstName} {lastName}
              </h1>
            </div>
            <button
              type='button'
              onClick={() => navigate(spotlight.path)}
              aria-label={spotlight.title}
              className='no-touch-target flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-sky-200 backdrop-blur-md transition-transform active:scale-90'
            >
              <SpotlightIcon className='h-4.5 w-4.5' aria-hidden='true' />
            </button>
          </div>

          {/* Embedded Active Workspace Banner + 3-Column Live Metrics */}
          <div
            className='relative z-10 mt-4 overflow-hidden rounded-2xl border border-white/15 bg-white/[0.09] backdrop-blur-md'
            style={{ transform: 'translateZ(20px)' }}
          >
            <button
              type='button'
              onClick={() => navigate(spotlight.path)}
              className='flex w-full items-center justify-between gap-2 border-b border-white/10 px-3.5 py-2.5 text-left transition-colors active:bg-white/10'
            >
              <div className='min-w-0 flex-1'>
                <p className='truncate text-[12.5px] font-bold text-white'>
                  {spotlight.title}
                </p>
                <p className='truncate text-[10.5px] font-medium text-blue-100/75'>
                  {spotlight.subtitle}
                </p>
              </div>
              <ArrowUpRight
                className='h-4 w-4 shrink-0 text-sky-200'
                aria-hidden='true'
              />
            </button>

            <div className='grid grid-cols-3 divide-x divide-white/12 py-2.5'>
              {spotlight.metrics.map((m, idx) => (
                <button
                  key={idx}
                  type='button'
                  onClick={m.onClick || (() => navigate(spotlight.path))}
                  className='no-touch-target flex flex-col items-center justify-center px-2 py-0.5 text-center transition-opacity active:opacity-75'
                >
                  <span className='font-mono text-[17px] font-extrabold leading-none tabular-nums text-white'>
                    {m.value}
                  </span>
                  <span className='mt-1 truncate text-[10px] font-semibold uppercase tracking-[0.06em] text-blue-100/75'>
                    {m.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </motion.div>
      </div>

      {/* 2. Quick Access — Soft Tinted 2×2 Bento Tiles (4 Distinct Light Colors) */}
      <section className='relative z-10 space-y-2.5'>
        <div className='px-1'>
          <h2 className='text-[12px] font-bold tracking-[0.02em] text-slate-800 dark:text-slate-100'>
            Quick Access
          </h2>
        </div>

        <div className='grid grid-cols-2 gap-3'>
          {quickShortcuts.map((item, idx) => {
            const Icon = item.icon;
            const theme =
              QUICK_CARD_THEMES[item.tone] ||
              QUICK_CARD_THEMES[FALLBACK_QUICK_ORDER[idx % 4]];
            return (
              <motion.button
                key={item.path}
                type='button'
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.28,
                  delay: idx * 0.045,
                  ease: [0.22, 1, 0.36, 1],
                }}
                whileTap={{ scale: 0.96 }}
                onClick={() => navigate(item.path)}
                className={`no-touch-target flex flex-col items-start gap-3.5 rounded-[22px] p-4 text-left shadow-[0_10px_24px_-14px_rgba(15,23,42,0.16),inset_0_1px_0_rgba(255,255,255,0.85)] ring-1 ring-white/75 backdrop-blur-lg dark:shadow-[0_10px_24px_-14px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.08)] dark:ring-white/10 ${theme.card}`}
              >
                <div className='flex w-full items-center justify-between'>
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-[14px] ${theme.icon}`}
                  >
                    <Icon className='h-5 w-5 stroke-[2.1]' aria-hidden='true' />
                  </div>
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full ${theme.arrow}`}
                  >
                    <ChevronRight className='h-3.5 w-3.5' aria-hidden='true' />
                  </span>
                </div>
                <div className='min-w-0 w-full'>
                  <p className='truncate text-[13.5px] font-bold leading-tight text-slate-900 dark:text-white'>
                    {item.label}
                  </p>
                  {item.subtitle && (
                    <p className='mt-0.5 truncate text-[11px] font-medium text-slate-600/85 dark:text-slate-300/75'>
                      {item.subtitle}
                    </p>
                  )}
                </div>
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* 3. Today's Schedule — Sleek Time-Capsule Agenda Card */}
      <section className='relative z-10 space-y-2.5'>
        <div className='flex items-center justify-between px-1'>
          <div className='flex items-center gap-2'>
            <h2 className='text-[12px] font-bold tracking-[0.02em] text-slate-800 dark:text-slate-100'>
              Today&apos;s Schedule
            </h2>
            <span className='rounded-full bg-emerald-500/12 px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'>
              {avgProgress}
            </span>
          </div>
          <button
            type='button'
            onClick={() =>
              navigate(todayMeetings.length > 0 ? '/meetings' : '/timeline')
            }
            className='no-touch-target rounded-full bg-white/80 px-2.5 py-1 text-[11px] font-semibold text-indigo-600 shadow-xs backdrop-blur-md dark:bg-white/10 dark:text-indigo-300'
          >
            View all
          </button>
        </div>

        <div className='rounded-[24px] bg-white/82 p-3.5 shadow-[0_12px_30px_-16px_rgba(15,23,42,0.14),inset_0_1px_0_rgba(255,255,255,0.9)] ring-1 ring-white/80 backdrop-blur-xl dark:bg-slate-900/75 dark:shadow-[0_12px_30px_-16px_rgba(0,0,0,0.65)] dark:ring-white/10'>
          <div className='mb-3 flex items-center justify-between gap-2 px-0.5'>
            <button
              type='button'
              onClick={() => navigate('/meetings/calendar')}
              className='no-touch-target inline-flex min-w-0 items-center gap-2 rounded-full bg-slate-100/90 px-3 py-1.5 text-left dark:bg-slate-800/80'
            >
              <CalendarDays
                className='h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400'
                aria-hidden='true'
              />
              <span className='truncate text-[11.5px] font-bold text-slate-800 dark:text-slate-100'>
                {formattedDateLine}
              </span>
              <ChevronRight
                className='h-3.5 w-3.5 shrink-0 text-slate-400'
                aria-hidden='true'
              />
            </button>
            <span className='text-[11px] font-semibold text-slate-400 dark:text-slate-500'>
              {agendaItems.length}{' '}
              {agendaItems.length === 1 ? 'item' : 'items'}
            </span>
          </div>

          {agendaItems.length === 0 ? (
            <div className='flex flex-col items-center justify-center gap-1.5 py-6 text-center'>
              <div className='flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400'>
                <CheckCircleIcon className='h-5.5 w-5.5' aria-hidden='true' />
              </div>
              <p className='text-[13.5px] font-bold text-slate-800 dark:text-slate-100'>
                Clear schedule today
              </p>
              <p className='text-[11.5px] text-slate-400 dark:text-slate-500'>
                No meetings or urgent milestones due.
              </p>
            </div>
          ) : (
            <div className='space-y-2'>
              {visibleAgenda.map((item) => (
                <button
                  key={item.id}
                  type='button'
                  onClick={() => navigate(item.path)}
                  className='flex w-full items-center gap-3 rounded-2xl bg-slate-50/85 p-2.5 text-left transition-transform active:scale-[0.985] dark:bg-slate-800/55'
                >
                  <div
                    className={`flex w-[70px] shrink-0 flex-col items-center justify-center rounded-xl px-1.5 py-2 text-center ${item.pillTone}`}
                  >
                    <span className='w-full truncate font-mono text-[10.5px] font-extrabold leading-tight tabular-nums'>
                      {item.timePrimary}
                    </span>
                    <span className='mt-0.5 w-full truncate text-[9.5px] font-semibold capitalize opacity-80'>
                      {item.timeSecondary}
                    </span>
                  </div>

                  <div className='min-w-0 flex-1'>
                    <p className='truncate text-[13px] font-bold text-slate-900 dark:text-white'>
                      {item.title}
                    </p>
                    <div className='mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400'>
                      <span className='inline-flex max-w-[130px] items-center gap-1 truncate'>
                        <MapPin className='h-3 w-3 shrink-0' aria-hidden='true' />
                        <span className='truncate'>{item.location}</span>
                      </span>
                      <span className='inline-flex items-center gap-1 capitalize'>
                        <Tag className='h-3 w-3 shrink-0' aria-hidden='true' />
                        {item.tag}
                      </span>
                    </div>
                  </div>

                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold ${item.badgeTone}`}
                  >
                    {item.badge}
                  </span>
                </button>
              ))}

              {hiddenAgendaCount > 0 && (
                <button
                  type='button'
                  onClick={() => setShowAllAgenda((prev) => !prev)}
                  className='no-touch-target mt-1 flex w-full items-center justify-center gap-1 rounded-xl py-1.5 text-[12px] font-bold text-indigo-600 transition-colors active:bg-indigo-50 dark:text-indigo-300 dark:active:bg-indigo-500/10'
                >
                  {showAllAgenda ? (
                    <>
                      Show Less
                      <ChevronUp className='h-4 w-4' aria-hidden='true' />
                    </>
                  ) : (
                    <>
                      Show More ({hiddenAgendaCount})
                      <ChevronDown className='h-4 w-4' aria-hidden='true' />
                    </>
                  )}
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      {/* 4. Updates & Alerts */}
      <MobileAlerts navigate={navigate} />

      {/* 5. Project Progress */}
      <section className='relative z-10 space-y-2.5'>
        <div className='flex items-center justify-between px-1'>
          <h2 className='text-[12px] font-bold tracking-[0.02em] text-slate-800 dark:text-slate-100'>
            Project Progress
          </h2>
          <button
            type='button'
            onClick={() => navigate('/projects')}
            className='no-touch-target rounded-full bg-white/80 px-2.5 py-1 text-[11px] font-semibold text-indigo-600 shadow-xs backdrop-blur-md dark:bg-white/10 dark:text-indigo-300'
          >
            View all
          </button>
        </div>
        <div className='overflow-hidden rounded-[24px] bg-white/82 p-4 shadow-[0_12px_30px_-16px_rgba(15,23,42,0.14),inset_0_1px_0_rgba(255,255,255,0.9)] ring-1 ring-white/80 backdrop-blur-xl dark:bg-slate-900/75 dark:shadow-[0_12px_30px_-16px_rgba(0,0,0,0.65)] dark:ring-white/10'>
          <ProgressVisualization
            projects={projectProgressData}
            userRole={userRole}
          />
        </div>
      </section>

      {/* 6. System Telemetry (Admin only) */}
      {userRole === 'admin' && (
        <div className='relative z-10 w-full overflow-hidden'>
          <SystemMetrics stats={statsData} />
        </div>
      )}

      {/* 7. Recent Activity */}
      <div className='relative z-10 w-full overflow-hidden rounded-[24px] bg-white/82 shadow-[0_12px_30px_-16px_rgba(15,23,42,0.14),inset_0_1px_0_rgba(255,255,255,0.9)] ring-1 ring-white/80 backdrop-blur-xl dark:bg-slate-900/75 dark:shadow-[0_12px_30px_-16px_rgba(0,0,0,0.65)] dark:ring-white/10'>
        <RecentActivity activities={recentActivities} userRole={userRole} />
      </div>

      {/* Subtle Footer Caption */}
      <p className='relative z-10 pt-1 text-center text-[10.5px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500'>
        Student Project System
      </p>
    </div>
  );
};

MobileDashboard.propTypes = {
  user: PropTypes.object,
  timeOfDay: PropTypes.string,
  greeting: PropTypes.string,
  isLoading: PropTypes.bool,
  handleRefresh: PropTypes.func.isRequired,
  dashboardData: PropTypes.object.isRequired,
  upcomingDeadlines: PropTypes.array,
  todayMeetings: PropTypes.array,
  projectProgressData: PropTypes.array,
  statsData: PropTypes.object,
  recentActivities: PropTypes.array,
  navigate: PropTypes.func.isRequired,
};

export default MobileDashboard;
