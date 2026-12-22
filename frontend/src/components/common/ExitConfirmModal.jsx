import { memo, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import PropTypes from 'prop-types';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { LogOut, X } from 'lucide-react';

/**
 * ExitConfirmModal
 * Clean, modern confirmation dialog displayed before ending the user's session
 * or exiting via Sign Out / Exit controls. Matches the application's Light & Dark
 * design system and stays strictly out of normal in-app page navigation.
 */
const ExitConfirmModal = memo(({ isOpen, onCancel, onConfirm }) => {
  const prefersReducedMotion = useReducedMotion();
  const cancelBtnRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Focus the safe action (Cancel) by default for accessibility
    const focusTimer = setTimeout(() => {
      cancelBtnRef.current?.focus();
    }, 30);

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCancel();
      }
    };
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onCancel]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key='exit-confirm-overlay'
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.16 }}
          className='fixed inset-0 z-[600] flex items-center justify-center p-4'
          role='alertdialog'
          aria-modal='true'
          aria-labelledby='exit-confirm-title'
          aria-describedby='exit-confirm-description'
        >
          {/* Backdrop */}
          <div
            className='fixed inset-0 bg-slate-900/50 backdrop-blur-[3px] dark:bg-black/65'
            onClick={onCancel}
            aria-hidden='true'
          />

          {/* Dialog Card */}
          <motion.div
            key='exit-confirm-dialog'
            initial={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 0, scale: 0.95, y: 8 }
            }
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.96, y: 6 }
            }
            transition={{
              duration: prefersReducedMotion ? 0 : 0.18,
              ease: [0.22, 1, 0.36, 1],
            }}
            className='relative z-10 w-full max-w-[380px] rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900'
          >
            <button
              type='button'
              onClick={onCancel}
              aria-label='Close exit confirmation'
              className='no-touch-target absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200'
            >
              <X className='h-4 w-4' aria-hidden='true' />
            </button>

            <div className='flex h-11 w-11 items-center justify-center rounded-xl border border-rose-100 bg-rose-50 text-rose-600 dark:border-rose-500/20 dark:bg-rose-500/15 dark:text-rose-400'>
              <LogOut className='h-5 w-5 stroke-[1.75]' aria-hidden='true' />
            </div>

            <h2
              id='exit-confirm-title'
              className='mt-4 text-lg font-bold tracking-tight text-slate-900 dark:text-white'
            >
              Are you sure you want to exit?
            </h2>
            <p
              id='exit-confirm-description'
              className='mt-1.5 text-sm leading-relaxed text-slate-500 dark:text-slate-400'
            >
              Your current session will end and you will be signed out of the
              Student Project Management System.
            </p>

            <div className='mt-6 flex items-center justify-end gap-2.5'>
              <button
                ref={cancelBtnRef}
                type='button'
                onClick={onCancel}
                className='no-touch-target inline-flex h-10 flex-1 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 dark:focus:ring-slate-600 sm:flex-none'
              >
                Cancel
              </button>
              <button
                type='button'
                onClick={onConfirm}
                className='no-touch-target inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-rose-700 focus:outline-none focus:ring-2 focus:ring-rose-500/40 dark:bg-rose-600 dark:hover:bg-rose-500 sm:flex-none'
              >
                Yes, Exit
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
});

ExitConfirmModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onCancel: PropTypes.func.isRequired,
  onConfirm: PropTypes.func.isRequired,
};

ExitConfirmModal.displayName = 'ExitConfirmModal';

export default ExitConfirmModal;
