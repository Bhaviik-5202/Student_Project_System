import React from 'react';
import { Search } from 'lucide-react';

export const Label = ({ children, required = false, className = '' }) => {
  return (
    <label
      className={`mb-1.5 block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400 ${className}`}
    >
      {children}{' '}
      {required && <span className='text-red-500 dark:text-red-400'>*</span>}
    </label>
  );
};

export const FormGroup = ({
  label,
  required,
  children,
  error,
  className = '',
}) => {
  return (
    <div className={`space-y-1 ${className}`}>
      {label && <Label required={required}>{label}</Label>}
      {children}
      {error && (
        <p className='text-[11px] font-medium text-red-500 dark:text-red-400 mt-1'>
          {error}
        </p>
      )}
    </div>
  );
};

export const Input = ({ className = '', ...props }) => {
  return (
    <input
      className={`w-full rounded-xl border border-gray-200 bg-gray-50 p-3 text-sm font-medium text-gray-900 outline-none transition-all focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-900 dark:focus:border-indigo-400 ${className}`}
      {...props}
    />
  );
};

export const Select = ({ children, className = '', ...props }) => {
  return (
    <select
      className={`w-full rounded-xl border border-gray-200 bg-gray-50 p-3 text-sm font-medium text-gray-900 outline-none transition-all focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-900 dark:focus:border-indigo-400 ${className}`}
      {...props}
    >
      {children}
    </select>
  );
};

export const TextArea = ({ className = '', rows = 3, ...props }) => {
  return (
    <textarea
      rows={rows}
      className={`w-full rounded-xl border border-gray-200 bg-gray-50 p-3 text-sm font-medium text-gray-900 outline-none transition-all focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-900 dark:focus:border-indigo-400 ${className}`}
      {...props}
    />
  );
};

export const SearchInput = ({
  value,
  onChange,
  placeholder = 'Search...',
  className = '',
  ...props
}) => {
  return (
    <div
      className={`flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 transition-colors focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/15 dark:border-slate-700 dark:bg-slate-900 dark:focus-within:border-indigo-400 ${className}`}
    >
      <Search
        size={16}
        className='shrink-0 text-slate-400 dark:text-slate-500'
        aria-hidden='true'
      />
      <input
        type='search'
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className='sps-search-bare w-full min-w-0 flex-1 py-2 text-sm font-medium text-slate-900 placeholder-slate-400 dark:text-white dark:placeholder-slate-500'
        {...props}
      />
    </div>
  );
};
