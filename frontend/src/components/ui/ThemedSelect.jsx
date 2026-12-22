import { useState, useRef, useEffect, memo } from 'react';
import PropTypes from 'prop-types';
import { Check, ChevronDown } from 'lucide-react';

/**
 * ThemedSelect
 * Custom accessible dropdown listbox that strictly follows active Light/Dark theme
 * across desktop, tablet, and mobile viewports (no browser-default white OS popup).
 */
const ThemedSelect = memo(
  ({
    value,
    onChange,
    options = [],
    name,
    placeholder = 'Select an option',
    disabled = false,
    className = '',
    ariaLabel,
  }) => {
    const [open, setOpen] = useState(false);
    const containerRef = useRef(null);

    const normalized = options.map((opt) =>
      typeof opt === 'object'
        ? { value: String(opt.value), label: opt.label, hint: opt.hint }
        : { value: String(opt), label: String(opt) }
    );

    const selected = normalized.find((opt) => opt.value === String(value ?? ''));

    useEffect(() => {
      if (!open) return undefined;
      const handleOutside = (e) => {
        if (containerRef.current && !containerRef.current.contains(e.target)) {
          setOpen(false);
        }
      };
      const handleKey = (e) => {
        if (e.key === 'Escape') setOpen(false);
      };
      document.addEventListener('mousedown', handleOutside);
      document.addEventListener('touchstart', handleOutside);
      document.addEventListener('keydown', handleKey);
      return () => {
        document.removeEventListener('mousedown', handleOutside);
        document.removeEventListener('touchstart', handleOutside);
        document.removeEventListener('keydown', handleKey);
      };
    }, [open]);

    const handleSelect = (optValue) => {
      setOpen(false);
      if (onChange) {
        onChange({ target: { name, value: optValue, type: 'select-one' } });
      }
    };

    return (
      <div ref={containerRef} className={`relative w-full ${className}`}>
        <button
          type='button'
          disabled={disabled}
          aria-haspopup='listbox'
          aria-expanded={open}
          aria-label={ariaLabel}
          onClick={() => !disabled && setOpen((prev) => !prev)}
          className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-55 ${
            open
              ? 'border-indigo-500 bg-white ring-2 ring-indigo-500/20 text-slate-900 dark:border-indigo-400 dark:bg-slate-900 dark:text-white dark:ring-indigo-400/20'
              : 'border-slate-200 bg-slate-50/90 text-slate-900 hover:border-slate-300 hover:bg-white dark:border-slate-700 dark:bg-slate-800/80 dark:text-white dark:hover:border-slate-600 dark:hover:bg-slate-800'
          }`}
        >
          <span
            className={`min-w-0 truncate ${
              selected ? '' : 'text-slate-400 dark:text-slate-500'
            }`}
          >
            {selected ? selected.label : placeholder}
          </span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-150 dark:text-slate-400 ${
              open ? 'rotate-180 text-indigo-600 dark:text-indigo-400' : ''
            }`}
            aria-hidden='true'
          />
        </button>

        {open && (
          <div
            role='listbox'
            aria-label={ariaLabel}
            className='absolute left-0 right-0 z-[150] mt-1.5 max-h-60 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl shadow-slate-900/10 dark:border-slate-700 dark:bg-slate-900 dark:shadow-black/50'
          >
            {normalized.map((opt) => {
              const isSelected = opt.value === String(value ?? '');
              return (
                <button
                  key={opt.value}
                  type='button'
                  role='option'
                  aria-selected={isSelected}
                  onClick={() => handleSelect(opt.value)}
                  className={`no-touch-target flex min-h-[40px] w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                    isSelected
                      ? 'bg-indigo-50 font-semibold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300'
                      : 'font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  <div className='min-w-0 flex-1'>
                    <div className='truncate'>{opt.label}</div>
                    {opt.hint && (
                      <div className='truncate text-[11px] font-normal text-slate-500 dark:text-slate-400'>
                        {opt.hint}
                      </div>
                    )}
                  </div>
                  {isSelected && (
                    <Check
                      className='h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400'
                      aria-hidden='true'
                    />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  }
);

ThemedSelect.propTypes = {
  value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  onChange: PropTypes.func,
  options: PropTypes.array,
  name: PropTypes.string,
  placeholder: PropTypes.string,
  disabled: PropTypes.bool,
  className: PropTypes.string,
  ariaLabel: PropTypes.string,
};

ThemedSelect.displayName = 'ThemedSelect';

export default ThemedSelect;
