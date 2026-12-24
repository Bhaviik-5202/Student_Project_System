import React, { useState } from 'react';
import { FolderKanban, LayoutGrid } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useMobileMenu } from '../../context/MobileMenuContext';

const BADGE_CONFIGS = {
  info: {
    bg: 'bg-indigo-50 dark:bg-indigo-950/60',
    text: 'text-indigo-700 dark:text-indigo-300',
    border: 'border-indigo-200/80 dark:border-indigo-800/50',
  },
  success: {
    bg: 'bg-emerald-50 dark:bg-emerald-950/60',
    text: 'text-emerald-700 dark:text-emerald-300',
    border: 'border-emerald-200/80 dark:border-emerald-800/50',
  },
  warning: {
    bg: 'bg-amber-50 dark:bg-amber-950/60',
    text: 'text-amber-700 dark:text-amber-300',
    border: 'border-amber-200/80 dark:border-amber-800/50',
  },
  danger: {
    bg: 'bg-rose-50 dark:bg-rose-950/60',
    text: 'text-rose-700 dark:text-rose-300',
    border: 'border-rose-200/80 dark:border-rose-800/50',
  },
  neutral: {
    bg: 'bg-slate-50 dark:bg-slate-800/60',
    text: 'text-slate-700 dark:text-slate-300',
    border: 'border-slate-200/80 dark:border-slate-700/50',
  },
};

const VARIANT_STYLES = {
  default: {
    wrapper:
      'px-3 py-2.5 sm:px-6 sm:py-6 md:p-8 min-h-0 sm:min-h-[108px] mt-0',
    icon: 'h-9 w-9 sm:h-12 sm:w-12 md:h-14 md:w-14 rounded-lg sm:rounded-2xl',
    iconSize: 22,
    title: 'text-[15px] sm:text-xl md:text-2xl leading-snug sm:leading-tight',
    subtitle: 'text-[11.5px] sm:text-sm mt-0.5 sm:mt-1',
  },
  small: {
    wrapper: 'px-3 py-2 sm:px-5 sm:py-4.5 min-h-0 sm:min-h-[64px]',
    icon: 'h-8 w-8 sm:h-11 sm:w-11 rounded-lg sm:rounded-xl',
    iconSize: 18,
    title: 'text-[14px] sm:text-lg leading-snug sm:leading-tight',
    subtitle: 'text-[11px] sm:text-xs mt-0.5',
  },
  compact: {
    wrapper: 'px-2.5 py-2 sm:px-4 sm:py-3.5 min-h-0 sm:min-h-[52px]',
    icon: 'h-7 w-7 sm:h-9 sm:w-9 rounded-md sm:rounded-lg',
    iconSize: 16,
    title: 'text-[13.5px] sm:text-base md:text-lg leading-snug sm:leading-tight',
    subtitle: 'text-[10.5px] sm:text-xs mt-0.5',
  },
};

/**
 * PageHeader Component
 * Premium reusable header component for application pages.
 * Supports icons, badges, breadcrumbs, titles, subtitles/descriptions, and responsive action controls.
 */
export const PageHeader = ({
  title,
  subtitle,
  description,
  icon: Icon = FolderKanban,
  iconColor = 'text-indigo-600 dark:text-indigo-300',
  iconBg = 'bg-white/90 dark:bg-indigo-500/15 border border-indigo-200/75 dark:border-indigo-400/25 shadow-[0_1px_2px_rgba(37,99,235,0.08)]',
  iconSize,
  badge,
  badgeText,
  badgeVariant = 'info',
  breadcrumbs,
  actions,
  variant = 'default',
  small = false,
  className = '',
  id,
  testId,
  onAction,
}) => {
  // Determine effective variant (small prop takes precedence over variant)
  const effectiveVariant = small ? 'small' : variant;
  const styles = VARIANT_STYLES[effectiveVariant] || VARIANT_STYLES.default;
  const { user } = useAuth();
  const {
    isOpen: isAllMenusOpen,
    openAllMenus,
    isProfileDrawerOpen,
    openProfileDrawer,
  } = useMobileMenu();
  const [failedAvatarUrl, setFailedAvatarUrl] = useState(null);

  const userInitials = (() => {
    if (!user?.name) return 'U';
    const parts = user.name.trim().split(/\s+/);
    return (parts[0][0] + (parts[1] ? parts[1][0] : ''))
      .toUpperCase()
      .slice(0, 2);
  })();

  const subContent = subtitle || description;
  const displayBadgeText =
    badgeText || (typeof badge === 'string' ? badge : null);
  const badgeStyles = BADGE_CONFIGS[badgeVariant] || BADGE_CONFIGS.info;

  // Handle icon rendering
  const renderIcon = () => {
    if (!Icon) return null;

    const finalIconSize = iconSize || styles.iconSize;

    if (React.isValidElement(Icon)) {
      return React.cloneElement(Icon, {
        size: finalIconSize,
        className: iconColor,
        'aria-hidden': true,
      });
    }

    return (
      <Icon size={finalIconSize} className={iconColor} aria-hidden='true' />
    );
  };

  return (
    <header
      className={`
        sps-page-header sps-ph-variant-${effectiveVariant}
        relative w-full flex flex-col items-start gap-2 sm:gap-4 md:flex-row md:items-center md:justify-between
        rounded-xl sm:rounded-2xl border border-indigo-100/90 dark:border-indigo-500/20
        bg-gradient-to-r from-[#eef3ff] via-[#f6f9ff] to-white
        shadow-[0_1px_3px_rgba(37,99,235,0.06)] transition-all duration-200 overflow-hidden
        dark:from-[#0f172a] dark:via-[#14203b] dark:to-[#0f172a]
        ${styles.wrapper}
        ${className}
      `}
      id={id}
      data-testid={testId}
      role='banner'
    >
      {/* Subtle active-page accent bar */}
      <span
        aria-hidden='true'
        className='pointer-events-none absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-blue-600 to-indigo-600 dark:from-blue-400 dark:to-indigo-400'
      />
      <div className='sps-ph-main relative z-10 flex items-center gap-2.5 sm:gap-4 min-w-0 w-full md:w-auto mt-0 pl-1'>
        {Icon && (
          <div
            className={`
              sps-ph-icon flex items-center justify-center
              ${styles.icon}
              ${iconBg}
              shrink-0 transition-transform duration-200 hover:scale-105
            `}
            aria-hidden='true'
          >
            {renderIcon()}
          </div>
        )}

        <div className='sps-ph-body min-w-0 flex-1'>
          {breadcrumbs && (
            <div
              className='sps-ph-breadcrumbs mb-0.5 sm:mb-1.5'
              aria-label='Breadcrumb navigation'
            >
              {breadcrumbs}
            </div>
          )}

          <div className='sps-ph-title-row flex items-center gap-1.5 sm:gap-2.5 flex-wrap'>
            <h1
              className={`
              sps-ph-title font-extrabold text-slate-900 dark:text-white
              tracking-[-0.025em] break-words max-w-full
              ${styles.title}
            `}
            >
              {title}
            </h1>

            {displayBadgeText ? (
              <span
                className={`
                  sps-ph-badge inline-flex items-center rounded-full px-2 py-0.5 sm:px-2.5 sm:py-0.5
                  text-[10px] sm:text-xs font-semibold border whitespace-nowrap shrink-0 transition-colors
                  ${badgeStyles.bg}
                  ${badgeStyles.text}
                  ${badgeStyles.border}
                `}
                role='status'
                aria-label={`Status: ${displayBadgeText}`}
              >
                {displayBadgeText}
              </span>
            ) : (
              badge && typeof badge !== 'string' && badge
            )}
          </div>

          {subContent && (
            <p
              className={`
              sps-ph-subtitle text-slate-600 dark:text-slate-300/90
              font-medium leading-snug sm:leading-relaxed break-words max-w-full line-clamp-2 sm:line-clamp-none
              ${styles.subtitle}
            `}
            >
              {subContent}
            </p>
          )}
        </div>

        {/* Mobile-only compact navigation controls (All Menus + Profile) */}
        {user && (
          <div className='sps-ph-nav-btns flex md:hidden items-center gap-1.5 shrink-0'>
            <button
              type='button'
              onClick={() => openAllMenus()}
              aria-label='Open All Menus'
              aria-expanded={isAllMenusOpen}
              className='no-touch-target flex h-8 w-8 items-center justify-center rounded-lg border border-indigo-100/90 bg-indigo-50 text-indigo-600 transition-transform active:scale-90 dark:border-indigo-500/25 dark:bg-indigo-500/15 dark:text-indigo-300'
            >
              <LayoutGrid className='h-4 w-4 stroke-[2.2]' aria-hidden='true' />
            </button>
            <button
              type='button'
              onClick={openProfileDrawer}
              aria-label='Open Profile Menu'
              aria-expanded={isProfileDrawerOpen}
              className='no-touch-target flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full ring-1 ring-slate-200 transition-transform active:scale-90 dark:ring-slate-700'
            >
              {user?.avatar && failedAvatarUrl !== user.avatar ? (
                <img
                  src={user.avatar}
                  alt={user?.name || 'User avatar'}
                  onError={() => setFailedAvatarUrl(user.avatar)}
                  className='h-full w-full object-cover'
                />
              ) : (
                <span className='flex h-full w-full items-center justify-center bg-gradient-to-br from-blue-600 to-indigo-600 text-[11px] font-extrabold text-white'>
                  {userInitials}
                </span>
              )}
            </button>
          </div>
        )}
      </div>

      {actions && (
        <div
          className={`
          sps-ph-actions relative z-10 w-full md:w-auto flex flex-row flex-wrap items-center gap-1.5 sm:gap-3 shrink-0
          mt-0 pt-2 pb-0 sm:pt-4 sm:pb-2 md:pt-0 md:pb-0
          ${effectiveVariant !== 'compact' ? 'border-t border-slate-100 dark:border-slate-800/80 sm:border-t sm:border-slate-200 sm:dark:border-slate-700 md:border-t-0' : ''}
        `}
        >
          {actions}
        </div>
      )}
    </header>
  );
};

// Default export for convenience
export default PageHeader;
