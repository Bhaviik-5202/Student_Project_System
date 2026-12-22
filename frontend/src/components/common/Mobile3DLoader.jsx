/**
 * Mobile3DLoader (Lightweight Minimal 3D Icon Loader)
 *
 * Mobile-only (< 768px) compact, theme-matched 3D squircle icon with subtle
 * floating/scaling animation and a thin progress track.
 * No heavy illustrations, no glowing halos, no spinning rings.
 */
import { memo, createElement } from 'react';
import PropTypes from 'prop-types';
import {
  BarChart3,
  Bell,
  CalendarDays,
  Clock,
  Database,
  FileText,
  FolderKanban,
  GraduationCap,
  HelpCircle,
  LayoutDashboard,
  Library,
  Settings2,
  ShieldCheck,
  TrendingUp,
  User,
  Users,
} from 'lucide-react';

const ICON_BY_KEY = {
  dashboard: LayoutDashboard,
  analytics: BarChart3,
  progress: TrendingUp,
  reports: FileText,
  projects: FolderKanban,
  meetings: CalendarDays,
  timeline: Clock,
  resources: Library,
  users: Users,
  notifications: Bell,
  settings: Settings2,
  backup: Database,
  audit: ShieldCheck,
  profile: User,
  help: HelpCircle,
  default: GraduationCap,
};

function resolveIconKey(variant, message) {
  if (variant && ICON_BY_KEY[variant]) return variant;

  const text = `${message || ''} ${
    typeof window !== 'undefined' ? window.location.pathname : ''
  }`.toLowerCase();

  if (text.includes('audit')) return 'audit';
  if (text.includes('backup') || text.includes('snapshot')) return 'backup';
  if (text.includes('notification') || text.includes('alert'))
    return 'notifications';
  if (
    text.includes('analytic') ||
    text.includes('grade') ||
    text.includes('visual') ||
    text.includes('usage')
  )
    return 'analytics';
  if (
    text.includes('performance') ||
    text.includes('progress') ||
    text.includes('metric')
  )
    return 'progress';
  if (text.includes('report') || text.includes('export')) return 'reports';
  if (
    text.includes('meeting') ||
    text.includes('calendar') ||
    text.includes('schedule')
  )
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
  if (
    text.includes('setting') ||
    text.includes('permission') ||
    text.includes('config')
  )
    return 'settings';
  if (text.includes('help') || text.includes('faq') || text.includes('guide'))
    return 'help';
  if (
    text.includes('project') ||
    text.includes('proposal') ||
    text.includes('group')
  )
    return 'projects';
  if (text.includes('dashboard') || text.includes('overview'))
    return 'dashboard';

  return 'default';
}

const Mobile3DLoader = ({
  variant,
  message = 'Loading…',
  icon: CustomIcon,
  compact = false,
  fullScreen = false,
  className = '',
}) => {
  const iconComponent =
    CustomIcon || ICON_BY_KEY[resolveIconKey(variant, message)] || GraduationCap;

  return (
    <div
      className={`sps-loader-root flex w-full flex-col items-center justify-center gap-3 text-center md:hidden ${
        fullScreen
          ? 'min-h-[60dvh] px-6 py-10'
          : compact
            ? 'px-4 py-7'
            : 'min-h-[38dvh] px-6 py-10'
      } ${className}`}
      role='status'
      aria-live='polite'
      aria-busy='true'
      aria-label={message}
    >
      {/* Medium Lightweight 3D-Style Icon Tile */}
      <div className='sps-mini-3d-stage flex flex-col items-center'>
        <div
          className={`sps-mini-3d-icon flex items-center justify-center text-white ${
            compact
              ? 'h-[58px] w-[58px] rounded-[17px]'
              : 'h-[76px] w-[76px] rounded-[22px]'
          }`}
        >
          {createElement(iconComponent, {
            size: compact ? 27 : 36,
            strokeWidth: compact ? 1.85 : 1.8,
            'aria-hidden': true,
          })}
        </div>
        <span
          className={`sps-mini-3d-shadow block rounded-full bg-slate-900/18 dark:bg-black/45 ${
            compact
              ? 'mt-2.5 h-1.5 w-10 blur-[1.5px]'
              : 'mt-3 h-2 w-14 blur-[2px]'
          }`}
          aria-hidden='true'
        />
      </div>

      {/* Crisp Message + Thin Progress Line */}
      <div className='mt-1 flex flex-col items-center gap-2.5'>
        {message && (
          <p
            className={`font-semibold tracking-[-0.01em] text-slate-600 dark:text-slate-300 ${
              compact ? 'text-[13px]' : 'text-[14px]'
            }`}
          >
            {message}
          </p>
        )}
        <div
          className={`sps-thin-progress-track ${
            compact ? 'w-24' : 'w-32'
          }`}
        >
          <div className='sps-thin-progress-bar' />
        </div>
      </div>

      <span className='sr-only'>{message}</span>
    </div>
  );
};

Mobile3DLoader.propTypes = {
  variant: PropTypes.string,
  message: PropTypes.string,
  icon: PropTypes.elementType,
  compact: PropTypes.bool,
  fullScreen: PropTypes.bool,
  className: PropTypes.string,
};

Mobile3DLoader.displayName = 'Mobile3DLoader';

export default memo(Mobile3DLoader);
