import React from 'react';
import { Search, X } from 'lucide-react';

const SearchInput = ({
  value,
  onChange,
  onClear,
  placeholder = 'Search...',
  className = '',
  id = 'search-input',
}) => {
  return (
    <div
      className={`flex min-h-[44px] w-full items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3.5 shadow-xs transition-colors focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900 dark:focus-within:border-indigo-400 ${className}`}
    >
      <Search className='h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500' aria-hidden='true' />
      <input
        id={id}
        type='search'
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className='sps-search-bare w-full min-w-0 flex-1 py-2 text-sm text-slate-900 placeholder-slate-400 dark:text-white dark:placeholder-slate-500'
      />
      {value && (
        <button
          type='button'
          aria-label='Clear search'
          onClick={() => {
            if (onClear) onClear();
            else onChange('');
          }}
          className='no-touch-target flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
        >
          <X className='h-4 w-4' />
        </button>
      )}
    </div>
  );
};

export default SearchInput;
