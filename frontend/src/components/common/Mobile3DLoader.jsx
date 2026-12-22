/**
 * Mobile3DLoader Component
 *
 * Mobile-only (< 768px) custom 3D-style animated loading illustration.
 * Pure GPU-accelerated CSS 3D transforms + theme gradients + contextual Lucide icons.
 * Uses real loading/Suspense states only (no artificial delays or fake progress numbers).
 */
import { memo } from 'react';
import PropTypes from 'prop-types';
import {
  Activity,
  BarChart3,
  Bell,
  CalendarDays,
  CalendarRange,
  Database,
  FileSpreadsheet,
  FolderKanban,
  GraduationCap,
  HelpCircle,
  LayoutDashboard,
  Library,
  Settings2,
  ShieldCheck,
  TrendingUp,
  UserCircle2,
  Users,
} from 'lucide-react';

const LOADER_THEMES = {
  dashboard: {
    Icon: LayoutDashboard,
    sub: 'Syncing your overview',
    front: 'linear-gradient(135deg, #4f46e5 0%, #3b82f6 55%, #06b6d4 100%)',
    back: 'linear-gradient(135deg, #312e81 0%, #4338ca 100%)',
    glow: 'rgba(99, 102, 241, 0.42)',
    ringA: '#6366f1',
    ringB: '#06b6d4',
    dot: '#818cf8',
  },
  analytics: {
    Icon: BarChart3,
    sub: 'Aggregating insights',
    front: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 60%, #3b82f6 100%)',
    back: 'linear-gradient(135deg, #3730a3 0%, #6d28d9 100%)',
    glow: 'rgba(139, 92, 246, 0.42)',
    ringA: '#8b5cf6',
    ringB: '#3b82f6',
    dot: '#a78bfa',
  },
  progress: {
    Icon: TrendingUp,
    sub: 'Calculating metrics',
    front: 'linear-gradient(135deg, #10b981 0%, #0ea5e9 65%, #6366f1 100%)',
    back: 'linear-gradient(135deg, #047857 0%, #0369a1 100%)',
    glow: 'rgba(16, 185, 129, 0.38)',
    ringA: '#10b981',
    ringB: '#6366f1',
    dot: '#34d399',
  },
  reports: {
    Icon: FileSpreadsheet,
    sub: 'Preparing report data',
    front: 'linear-gradient(135deg, #2563eb 0%, #4f46e5 65%, #7c3aed 100%)',
    back: 'linear-gradient(135deg, #1e3a8a 0%, #3730a3 100%)',
    glow: 'rgba(59, 130, 246, 0.42)',
    ringA: '#3b82f6',
    ringB: '#8b5cf6',
    dot: '#60a5fa',
  },
  projects: {
    Icon: FolderKanban,
    sub: 'Fetching projects',
    front: 'linear-gradient(135deg, #4f46e5 0%, #2563eb 65%, #0ea5e9 100%)',
    back: 'linear-gradient(135deg, #312e81 0%, #1d4ed8 100%)',
    glow: 'rgba(79, 70, 229, 0.42)',
    ringA: '#6366f1',
    ringB: '#0ea5e9',
    dot: '#818cf8',
  },
  meetings: {
    Icon: CalendarDays,
    sub: 'Loading schedule',
    front: 'linear-gradient(135deg, #7c3aed 0%, #6366f1 55%, #3b82f6 100%)',
    back: 'linear-gradient(135deg, #4c1d95 0%, #3730a3 100%)',
    glow: 'rgba(124, 58, 237, 0.4)',
    ringA: '#8b5cf6',
    ringB: '#38bdf8',
    dot: '#c084fc',
  },
  timeline: {
    Icon: CalendarRange,
    sub: 'Building timeline',
    front: 'linear-gradient(135deg, #0284c7 0%, #3b82f6 55%, #6366f1 100%)',
    back: 'linear-gradient(135deg, #0c4a6e 0%, #312e81 100%)',
    glow: 'rgba(14, 165, 233, 0.4)',
    ringA: '#06b6d4',
    ringB: '#6366f1',
    dot: '#38bdf8',
  },
  resources: {
    Icon: Library,
    sub: 'Fetching resources',
    front: 'linear-gradient(135deg, #0891b2 0%, #2563eb 65%, #6366f1 100%)',
    back: 'linear-gradient(135deg, #164e63 0%, #1e3a8a 100%)',
    glow: 'rgba(6, 182, 212, 0.4)',
    ringA: '#06b6d4',
    ringB: '#3b82f6',
    dot: '#22d3ee',
  },
  users: {
    Icon: Users,
    sub: 'Loading directory',
    front: 'linear-gradient(135deg, #4f46e5 0%, #0ea5e9 70%, #06b6d4 100%)',
    back: 'linear-gradient(135deg, #312e81 0%, #0369a1 100%)',
    glow: 'rgba(79, 70, 229, 0.4)',
    ringA: '#6366f1',
    ringB: '#06b6d4',
    dot: '#60a5fa',
  },
  notifications: {
    Icon: Bell,
    sub: 'Checking updates',
    front: 'linear-gradient(135deg, #e11d48 0%, #8b5cf6 60%, #4f46e5 100%)',
    back: 'linear-gradient(135deg, #881337 0%, #4c1d95 100%)',
    glow: 'rgba(225, 29, 72, 0.34)',
    ringA: '#f43f5e',
    ringB: '#8b5cf6',
    dot: '#fb7185',
  },
  settings: {
    Icon: Settings2,
    sub: 'Loading preferences',
    front: 'linear-gradient(135deg, #475569 0%, #4f46e5 65%, #2563eb 100%)',
    back: 'linear-gradient(135deg, #1e293b 0%, #312e81 100%)',
    glow: 'rgba(99, 102, 241, 0.38)',
    ringA: '#6366f1',
    ringB: '#64748b',
    dot: '#94a3b8',
  },
  backup: {
    Icon: Database,
    sub: 'Checking snapshots',
    front: 'linear-gradient(135deg, #059669 0%, #0891b2 65%, #2563eb 100%)',
    back: 'linear-gradient(135deg, #064e3b 0%, #155e75 100%)',
    glow: 'rgba(16, 185, 129, 0.38)',
    ringA: '#10b981',
    ringB: '#06b6d4',
    dot: '#34d399',
  },
  audit: {
    Icon: ShieldCheck,
    sub: 'Verifying audit logs',
    front: 'linear-gradient(135deg, #1d4ed8 0%, #4f46e5 60%, #7c3aed 100%)',
    back: 'linear-gradient(135deg, #1e3a8a 0%, #4c1d95 100%)',
    glow: 'rgba(37, 99, 235, 0.4)',
    ringA: '#3b82f6',
    ringB: '#8b5cf6',
    dot: '#60a5fa',
  },
  profile: {
    Icon: UserCircle2,
    sub: 'Loading profile',
    front: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 55%, #0ea5e9 100%)',
    back: 'linear-gradient(135deg, #3730a3 0%, #0369a1 100%)',
    glow: 'rgba(99, 102, 241, 0.42)',
    ringA: '#818cf8',
    ringB: '#38bdf8',
    dot: '#a5b4fc',
  },
  help: {
    Icon: HelpCircle,
    sub: 'Fetching guidance',
    front: 'linear-gradient(135deg, #4f46e5 0%, #3b82f6 65%, #8b5cf6 100%)',
    back: 'linear-gradient(135deg, #312e81 0%, #1e40af 100%)',
    glow: 'rgba(99, 102, 241, 0.4)',
    ringA: '#6366f1',
    ringB: '#8b5cf6',
    dot: '#818cf8',
  },
  activity: {
    Icon: Activity,
    sub: 'Syncing activity',
    front: 'linear-gradient(135deg, #0ea5e9 0%, #6366f1 65%, #8b5cf6 100%)',
    back: 'linear-gradient(135deg, #0369a1 0%, #4c1d95 100%)',
    glow: 'rgba(14, 165, 233, 0.4)',
    ringA: '#38bdf8',
    ringB: '#8b5cf6',
    dot: '#7dd3fc',
  },
  default: {
    Icon: GraduationCap,
    sub: 'Syncing live data',
    front: 'linear-gradient(135deg, #4f46e5 0%, #3b82f6 55%, #8b5cf6 100%)',
    back: 'linear-gradient(135deg, #312e81 0%, #4c1d95 100%)',
    glow: 'rgba(99, 102, 241, 0.42)',
    ringA: '#6366f1',
    ringB: '#38bdf8',
    dot: '#818cf8',
  },
};

function resolveThemeKey(variant, message) {
  if (variant && LOADER_THEMES[variant]) return variant;

  const text = `${message || ''} ${
    typeof window !== 'undefined' ? window.location.pathname : ''
  }`.toLowerCase();

  if (text.includes('audit')) return 'audit';
  if (text.includes('backup') || text.includes('snapshot')) return 'backup';
  if (text.includes('notification') || text.includes('alert'))
    return 'notifications';
  if (text.includes('grade') || text.includes('visual') || text.includes('analytic') || text.includes('usage'))
    return 'analytics';
  if (text.includes('performance') || text.includes('progress') || text.includes('metric'))
    return 'progress';
  if (text.includes('report') || text.includes('export')) return 'reports';
  if (text.includes('meeting') || text.includes('calendar') || text.includes('schedule'))
    return 'meetings';
  if (
    text.includes('timeline') ||
    text.includes('gantt') ||
    text.includes('milestone') ||
    text.includes('roadmap') ||
    text.includes('sprint')
  )
    return 'timeline';
  if (
    text.includes('resource') ||
    text.includes('document') ||
    text.includes('template') ||
    text.includes('library')
  )
    return 'resources';
  if (
    text.includes('student') ||
    text.includes('staff') ||
    text.includes('user') ||
    text.includes('directory') ||
    text.includes('faculty')
  )
    return 'users';
  if (text.includes('profile')) return 'profile';
  if (text.includes('setting') || text.includes('permission') || text.includes('config'))
    return 'settings';
  if (text.includes('help') || text.includes('faq') || text.includes('guide'))
    return 'help';
  if (text.includes('project') || text.includes('proposal') || text.includes('group'))
    return 'projects';
  if (text.includes('dashboard') || text.includes('overview'))
    return 'dashboard';
  return 'default';
}

const Mobile3DLoader = ({
  variant,
  message = 'Loading…',
  subtitle,
  icon: CustomIcon,
  compact = false,
  fullScreen = false,
  className = '',
}) => {
  const theme = LOADER_THEMES[resolveThemeKey(variant, message)] || LOADER_THEMES.default;
  const Icon = CustomIcon || theme.Icon;
  const displaySub = subtitle ?? theme.sub;
  const stageScale = compact ? 0.8 : 1;

  return (
    <div
      className={`sps3d-root flex w-full flex-col items-center justify-center text-center md:hidden ${
        fullScreen
          ? 'min-h-[68dvh] px-6 py-10'
          : compact
            ? 'px-4 py-8'
            : 'min-h-[42dvh] px-6 py-10'
      } ${className}`}
      role='status'
      aria-live='polite'
      aria-label={message}
    >
      {/* 3D Floating Stage */}
      <div
        className='sps3d-stage relative flex items-center justify-center'
        style={{
          width: compact ? 132 : 168,
          height: compact ? 112 : 142,
        }}
      >
        {/* Ambient Pulsing Glow */}
        <div
          className='sps3d-halo pointer-events-none absolute rounded-full blur-2xl'
          style={{
            width: compact ? 92 : 118,
            height: compact ? 92 : 118,
            background: theme.glow,
          }}
        />

        {/* Perspective Wrapper */}
        <div
          className='relative flex items-center justify-center'
          style={{
            width: 148,
            height: 124,
            transform: `scale(${stageScale})`,
            perspective: '900px',
          }}
        >
          {/* Tilted 3D Primary Orbit Ring */}
          <div className='sps3d-orbit-wrap pointer-events-none absolute flex items-center justify-center'>
            <div
              className='sps3d-ring-a rounded-full border-[1.75px]'
              style={{
                width: 126,
                height: 126,
                borderColor: `${theme.ringA}45`,
                borderTopColor: theme.ringA,
                boxShadow: `0 0 18px ${theme.glow}`,
              }}
            >
              <span
                className='absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full'
                style={{
                  background: '#ffffff',
                  boxShadow: `0 0 0 3px ${theme.ringA}55, 0 0 14px ${theme.ringA}`,
                }}
              />
            </div>
          </div>

          {/* Tilted 3D Secondary Counter Orbit Ring */}
          <div className='sps3d-orbit-wrap-b pointer-events-none absolute flex items-center justify-center'>
            <div
              className='sps3d-ring-b rounded-full border-[1.25px]'
              style={{
                width: 102,
                height: 102,
                borderColor: `${theme.ringB}28`,
                borderBottomColor: theme.ringB,
              }}
            >
              <span
                className='absolute -bottom-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full'
                style={{
                  background: theme.ringB,
                  boxShadow: `0 0 10px ${theme.ringB}`,
                }}
              />
            </div>
          </div>

          {/* Floating Micro 3D Accent Spheres */}
          <span
            className='sps3d-spark-a pointer-events-none absolute left-4 top-4 h-2.5 w-2.5 rounded-full'
            style={{
              background: `radial-gradient(circle at 30% 30%, #ffffff, ${theme.dot})`,
              boxShadow: `0 4px 10px ${theme.glow}`,
            }}
          />
          <span
            className='sps3d-spark-b pointer-events-none absolute right-4 bottom-6 h-2 w-2 rounded-full'
            style={{
              background: `radial-gradient(circle at 30% 30%, #ffffff, ${theme.ringB})`,
              boxShadow: `0 4px 10px ${theme.glow}`,
            }}
          />

          {/* Grounded Levitation Shadow */}
          <div
            className='sps3d-shadow pointer-events-none absolute bottom-1 h-3.5 w-16 rounded-full blur-md'
            style={{
              background: `radial-gradient(ellipse at center, ${theme.glow} 0%, transparent 72%)`,
            }}
          />

          {/* 3D Layered Glass Cube Medallion */}
          <div className='sps3d-cube relative -mt-2 h-[68px] w-[68px]'>
            {/* Depth Back Plate */}
            <div
              className='sps3d-plate-back absolute inset-0 rounded-[20px]'
              style={{
                background: theme.back,
                opacity: 0.72,
              }}
            />
            {/* Frosted Middle Plate */}
            <div className='sps3d-plate-mid absolute inset-0 rounded-[20px] border border-white/40 bg-white/30 backdrop-blur-sm dark:border-white/15 dark:bg-slate-800/40' />
            {/* Glossy Front Face */}
            <div
              className='sps3d-plate-front relative flex h-full w-full items-center justify-center overflow-hidden rounded-[20px] border border-white/45 text-white'
              style={{
                background: theme.front,
                boxShadow: `0 18px 34px -10px ${theme.glow}, inset 0 1px 1px rgba(255,255,255,0.6), inset 0 -6px 14px rgba(15,23,42,0.22)`,
              }}
            >
              {/* Diagonal Specular Sheen */}
              <div
                className='pointer-events-none absolute -left-6 -top-8 h-16 w-20 -rotate-12 rounded-full bg-white/30 blur-[2px]'
              />
              <Icon
                size={29}
                strokeWidth={2.15}
                className='relative z-10 drop-shadow-[0_4px_8px_rgba(15,23,42,0.35)]'
                aria-hidden='true'
              />
            </div>
          </div>
        </div>
      </div>

      {/* Text Copy */}
      <div className='mt-1 space-y-1'>
        <p className='text-[14px] font-bold tracking-[-0.01em] text-slate-900 dark:text-white'>
          {message}
        </p>
        {displaySub && (
          <p className='text-[11.5px] font-medium text-slate-500 dark:text-slate-400'>
            {displaySub}
          </p>
        )}
      </div>

      {/* Sleek Indeterminate Shimmer Track (no fake progress %) */}
      <div className='mt-3.5 h-1 w-28 overflow-hidden rounded-full bg-slate-200/90 dark:bg-slate-800'>
        <div
          className='sps3d-shimmer h-full w-1/2 rounded-full'
          style={{ background: theme.front }}
        />
      </div>

      <span className='sr-only'>{message}</span>
    </div>
  );
};

Mobile3DLoader.propTypes = {
  variant: PropTypes.string,
  message: PropTypes.string,
  subtitle: PropTypes.string,
  icon: PropTypes.elementType,
  compact: PropTypes.bool,
  fullScreen: PropTypes.bool,
  className: PropTypes.string,
};

Mobile3DLoader.displayName = 'Mobile3DLoader';

export default memo(Mobile3DLoader);
