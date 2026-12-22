/**
 * LoadingSpinner Component
 *
 * Unified application loader:
 *  - Page/section sizes (`medium` | `large` | `lg`): renders the shared branded
 *    3D orbiting logo loader (`Mobile3DLoader`) across BOTH mobile and desktop.
 *  - `small` size: renders a lightweight inline spinner suitable for compact
 *    or non-blocking background operations.
 *  - `fullPage` mode: centers cleanly inside a Light/Dark frosted backdrop.
 */
import { memo } from 'react';
import PropTypes from 'prop-types';
import Mobile3DLoader from './Mobile3DLoader';

const INLINE_STYLE = `
  @keyframes sps-spin-cw { to { transform: rotate(360deg); } }
  .sps-cw { animation: sps-spin-cw 0.9s linear infinite; }
`;

function CompactSpinner() {
  return (
    <svg
      width={28}
      height={28}
      viewBox='0 0 28 28'
      fill='none'
      aria-hidden='true'
      className='sps-cw'
    >
      <circle
        cx={14}
        cy={14}
        r={11}
        stroke='currentColor'
        strokeWidth={2.5}
        className='text-slate-200 dark:text-slate-700'
      />
      <circle
        cx={14}
        cy={14}
        r={11}
        stroke='#4f46e5'
        strokeWidth={2.5}
        strokeLinecap='round'
        strokeDasharray={69.1}
        strokeDashoffset={50}
      />
    </svg>
  );
}

const LoadingSpinner = ({
  fullPage = false,
  size = 'medium',
  message,
  variant,
  className = '',
}) => {
  const isSmallInline = size === 'small' && !fullPage;

  if (isSmallInline) {
    return (
      <>
        <style>{INLINE_STYLE}</style>
        <div
          className={`inline-flex flex-col items-center justify-center gap-2 ${className}`}
          role='status'
          aria-live='polite'
          aria-label={message ?? 'Loading'}
        >
          <CompactSpinner />
          {message && (
            <p className='text-xs font-medium text-slate-500 dark:text-slate-400'>
              {message}
            </p>
          )}
          <span className='sr-only'>{message ?? 'Loading…'}</span>
        </div>
      </>
    );
  }

  const brandLoader = (
    <Mobile3DLoader
      variant={variant}
      message={message ?? 'Loading…'}
      compact={size === 'small'}
      fullScreen={fullPage}
      className={className}
    />
  );

  if (fullPage) {
    return (
      <div
        className='fixed inset-0 z-[9999] flex items-center justify-center bg-[#F6F8FC]/95 px-4 backdrop-blur-md dark:bg-slate-950/92'
        role='dialog'
        aria-modal='true'
        aria-label='Loading'
      >
        {brandLoader}
      </div>
    );
  }

  return brandLoader;
};

LoadingSpinner.propTypes = {
  fullPage: PropTypes.bool,
  size: PropTypes.oneOf(['small', 'medium', 'large', 'lg']),
  message: PropTypes.string,
  variant: PropTypes.string,
  className: PropTypes.string,
};

LoadingSpinner.displayName = 'LoadingSpinner';

export default memo(LoadingSpinner);
