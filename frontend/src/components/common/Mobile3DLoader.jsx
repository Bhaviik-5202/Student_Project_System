/**
 * Mobile3DLoader (Minimal CSS Skeleton & Thin Progress Indicator)
 *
 * Mobile-only (< 768px) lightweight loading state.
 * Uses pure CSS shimmer skeletons and a thin animated progress bar.
 * Zero 3D objects, zero floating icons, zero rotating illustrations, zero glow effects.
 */
import { memo } from 'react';
import PropTypes from 'prop-types';

function resolveSkeletonLayout(variant, message, compact) {
  if (compact) return 'compact';

  const v = (variant || '').toLowerCase();
  if (['dashboard', 'analytics', 'progress', 'reports'].includes(v)) {
    return 'metrics';
  }
  if (['profile', 'settings'].includes(v)) {
    return 'form';
  }

  const text = `${message || ''} ${
    typeof window !== 'undefined' ? window.location.pathname : ''
  }`.toLowerCase();

  if (
    text.includes('dashboard') ||
    text.includes('analytic') ||
    text.includes('metric') ||
    text.includes('performance') ||
    text.includes('progress') ||
    text.includes('grade') ||
    text.includes('usage') ||
    text.includes('visual') ||
    text.includes('report')
  ) {
    return 'metrics';
  }

  if (
    text.includes('profile') ||
    text.includes('setting') ||
    text.includes('form') ||
    text.includes('proposal') ||
    text.includes('config')
  ) {
    return 'form';
  }

  return 'list';
}

const ProgressHeader = ({ message }) => (
  <div className='space-y-2'>
    <div className='sps-thin-progress-track w-full'>
      <div className='sps-thin-progress-bar' />
    </div>
    {message && (
      <p className='text-[11.5px] font-medium tracking-[0.01em] text-slate-500 dark:text-slate-400'>
        {message}
      </p>
    )}
  </div>
);

ProgressHeader.propTypes = {
  message: PropTypes.string,
};

const SkeletonCardRow = ({ idx }) => (
  <div
    key={idx}
    className='rounded-2xl border border-slate-200/75 bg-white/95 p-3.5 dark:border-slate-800 dark:bg-slate-900/90'
  >
    <div className='flex items-center justify-between gap-3'>
      <div className='min-w-0 flex-1 space-y-2'>
        <div
          className='sps-skel h-3.5 rounded-md'
          style={{ width: idx % 2 === 0 ? '68%' : '54%' }}
        />
        <div
          className='sps-skel h-2.5 rounded-md'
          style={{ width: idx % 2 === 0 ? '44%' : '62%' }}
        />
      </div>
      <div className='sps-skel h-6 w-14 shrink-0 rounded-full' />
    </div>
  </div>
);

SkeletonCardRow.propTypes = {
  idx: PropTypes.number.isRequired,
};

const Mobile3DLoader = ({
  variant,
  message = 'Loading…',
  subtitle, // eslint-disable-line no-unused-vars
  icon: CustomIcon, // eslint-disable-line no-unused-vars
  compact = false,
  fullScreen = false,
  className = '',
}) => {
  const layout = resolveSkeletonLayout(variant, message, compact);

  return (
    <div
      className={`sps-loader-root flex w-full flex-col gap-3.5 md:hidden ${
        fullScreen
          ? 'min-h-[60dvh] px-1 pt-2 pb-8'
          : compact
            ? 'px-1 py-3'
            : 'px-0.5 py-2 pb-6'
      } ${className}`}
      role='status'
      aria-live='polite'
      aria-busy='true'
      aria-label={message}
    >
      {/* Thin Linear Animated Progress Indicator */}
      <ProgressHeader message={message} />

      {layout === 'compact' && (
        <div className='space-y-2.5'>
          {[0, 1, 2].map((idx) => (
            <SkeletonCardRow key={idx} idx={idx} />
          ))}
        </div>
      )}

      {layout === 'metrics' && (
        <div className='space-y-3'>
          {/* Compact header block */}
          <div className='flex items-center justify-between gap-3 rounded-2xl border border-slate-200/75 bg-white/95 p-3.5 dark:border-slate-800 dark:bg-slate-900/90'>
            <div className='flex-1 space-y-2'>
              <div className='sps-skel h-4 w-36 rounded-md' />
              <div className='sps-skel h-2.5 w-48 max-w-full rounded-md' />
            </div>
            <div className='sps-skel h-8 w-16 shrink-0 rounded-xl' />
          </div>

          {/* 2x2 KPI skeleton grid */}
          <div className='grid grid-cols-2 gap-2.5'>
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className='space-y-2.5 rounded-2xl border border-slate-200/75 bg-white/95 p-3.5 dark:border-slate-800 dark:bg-slate-900/90'
              >
                <div className='sps-skel h-2.5 w-16 rounded-md' />
                <div className='sps-skel h-6 w-12 rounded-md' />
                <div className='sps-skel h-2 w-20 rounded-md' />
              </div>
            ))}
          </div>

          {/* Chart / main panel skeleton */}
          <div className='space-y-3 rounded-2xl border border-slate-200/75 bg-white/95 p-4 dark:border-slate-800 dark:bg-slate-900/90'>
            <div className='sps-skel h-3.5 w-40 rounded-md' />
            <div className='sps-skel h-36 w-full rounded-xl' />
          </div>
        </div>
      )}

      {layout === 'form' && (
        <div className='space-y-3.5 rounded-2xl border border-slate-200/75 bg-white/95 p-4 dark:border-slate-800 dark:bg-slate-900/90'>
          <div className='space-y-1.5 border-b border-slate-100 pb-3 dark:border-slate-800'>
            <div className='sps-skel h-4 w-32 rounded-md' />
            <div className='sps-skel h-2.5 w-48 max-w-full rounded-md' />
          </div>
          {[0, 1, 2].map((idx) => (
            <div key={idx} className='space-y-1.5'>
              <div className='sps-skel h-2.5 w-24 rounded-md' />
              <div className='sps-skel h-10 w-full rounded-xl' />
            </div>
          ))}
          <div className='pt-1'>
            <div className='sps-skel h-11 w-full rounded-xl' />
          </div>
        </div>
      )}

      {layout === 'list' && (
        <div className='space-y-3'>
          {/* Slim filter chip shimmer strip */}
          <div className='flex items-center gap-2 overflow-hidden'>
            <div className='sps-skel h-8 flex-1 rounded-xl' />
            <div className='sps-skel h-8 w-20 shrink-0 rounded-xl' />
          </div>

          {/* Clean stacked list rows */}
          <div className='space-y-2.5'>
            {[0, 1, 2, 3].map((idx) => (
              <SkeletonCardRow key={idx} idx={idx} />
            ))}
          </div>
        </div>
      )}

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
