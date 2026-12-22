/**
 * StudentSelector Component
 * Shared, mobile-friendly searchable multi-select UI for students (and users).
 * Displays profile avatars (with initials fallback), clear metadata, selected chips,
 * optional role filter pills, and aligned selection indicators.
 */
import { useMemo, useState } from 'react';
import {
  Search,
  X,
  Check,
  Users,
  RefreshCw,
  Building2,
  Hash,
} from 'lucide-react';

const getInitials = (item) => {
  const full =
    item?.name ||
    `${item?.firstName || ''} ${item?.lastName || ''}`.trim() ||
    item?.email ||
    'S';
  const parts = String(full).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'S';
  return (parts[0][0] + (parts[1]?.[0] || '')).toUpperCase().slice(0, 2);
};

const getDisplayName = (item) =>
  item?.name ||
  `${item?.firstName || ''} ${item?.lastName || ''}`.trim() ||
  item?.email ||
  'Unnamed Student';

const ROLE_STYLES = {
  admin:
    'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60',
  faculty:
    'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-800/60',
  student:
    'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800/60',
};

const AVATAR_TONES = [
  'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300',
  'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300',
  'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300',
  'bg-purple-100 text-purple-700 dark:bg-purple-900/50 dark:text-purple-300',
  'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/50 dark:text-cyan-300',
  'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300',
];

const getTone = (seed = '') => {
  let hash = 0;
  const s = String(seed);
  for (let i = 0; i < s.length; i += 1) {
    hash = (hash * 31 + s.charCodeAt(i)) % AVATAR_TONES.length;
  }
  return AVATAR_TONES[Math.abs(hash) % AVATAR_TONES.length];
};

const StudentSelector = ({
  items = [],
  selectedIds = [],
  onToggle,
  onSelectAll,
  onClearAll,
  searchValue,
  onSearchChange,
  placeholder = 'Search by name, roll no, email, or department...',
  loading = false,
  emptyTitle,
  emptyMessage,
  showRoleFilter = false,
  showSelectedChips = true,
  maxHeightClass = 'max-h-72',
  noun = 'student',
  disabled = false,
}) => {
  const [internalSearch, setInternalSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [failedAvatars, setFailedAvatars] = useState({});

  const query = searchValue !== undefined ? searchValue : internalSearch;
  const handleQueryChange = (val) => {
    if (onSearchChange) onSearchChange(val);
    else setInternalSearch(val);
  };

  const getItemId = (item) => item?._id || item?.id;

  const filteredItems = useMemo(() => {
    const q = String(query || '').trim().toLowerCase();
    return (Array.isArray(items) ? items : []).filter((item) => {
      if (showRoleFilter && roleFilter !== 'all') {
        if (String(item.role || '').toLowerCase() !== roleFilter) return false;
      }
      if (!q) return true;
      const name = getDisplayName(item).toLowerCase();
      const email = String(item.email || '').toLowerCase();
      const roll = String(item.rollNumber || item.studentId || '').toLowerCase();
      const dept = String(item.department || '').toLowerCase();
      return (
        name.includes(q) ||
        email.includes(q) ||
        roll.includes(q) ||
        dept.includes(q)
      );
    });
  }, [items, query, showRoleFilter, roleFilter]);

  const selectedItems = useMemo(
    () =>
      (Array.isArray(items) ? items : []).filter((item) =>
        selectedIds.includes(getItemId(item))
      ),
    [items, selectedIds]
  );

  const pluralNoun = `${noun}${selectedIds.length === 1 ? '' : 's'}`;
  const allFilteredSelected =
    filteredItems.length > 0 &&
    filteredItems.every((item) => selectedIds.includes(getItemId(item)));

  return (
    <div className='space-y-3'>
      {/* Selected Preview Chips */}
      {showSelectedChips && selectedIds.length > 0 && (
        <div className='rounded-xl border border-indigo-100 bg-indigo-50/60 p-2.5 dark:border-indigo-900/40 dark:bg-indigo-950/25'>
          <div className='mb-1.5 flex items-center justify-between gap-2 px-0.5'>
            <span className='text-[10.5px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300'>
              Selected ({selectedIds.length} {pluralNoun})
            </span>
            {onClearAll && !disabled && (
              <button
                type='button'
                onClick={onClearAll}
                className='no-touch-target text-[11px] font-bold text-rose-600 hover:underline dark:text-rose-400'
              >
                Clear all
              </button>
            )}
          </div>
          <div className='flex flex-wrap gap-1.5 max-h-24 overflow-y-auto'>
            {selectedItems.map((item) => {
              const id = getItemId(item);
              const name = getDisplayName(item);
              const avatarUrl = item.avatar && !failedAvatars[id] ? item.avatar : null;
              return (
                <span
                  key={id}
                  className='inline-flex items-center gap-1.5 rounded-full bg-white pl-1 pr-2 py-0.5 text-[11px] font-semibold text-slate-800 shadow-2xs ring-1 ring-slate-200/80 dark:bg-slate-800 dark:text-slate-100 dark:ring-slate-700'
                >
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={name}
                      onError={() =>
                        setFailedAvatars((prev) => ({ ...prev, [id]: true }))
                      }
                      className='h-5 w-5 rounded-full object-cover'
                    />
                  ) : (
                    <span className='flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-[9px] font-extrabold text-white'>
                      {getInitials(item)}
                    </span>
                  )}
                  <span className='max-w-[130px] truncate'>{name}</span>
                  {!disabled && (
                    <button
                      type='button'
                      aria-label={`Remove ${name}`}
                      onClick={() => onToggle(id)}
                      className='no-touch-target rounded-full p-0.5 text-slate-400 hover:text-rose-500'
                    >
                      <X size={11} />
                    </button>
                  )}
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* Search Bar (flex-row — zero icon overlap on mobile) */}
      <div className='flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-3 transition-all focus-within:border-indigo-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-indigo-500/15 dark:border-slate-700 dark:bg-slate-800/70 dark:focus-within:bg-slate-900'>
        <Search className='h-4 w-4 shrink-0 text-slate-400' aria-hidden='true' />
        <input
          type='text'
          value={query}
          onChange={(e) => handleQueryChange(e.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          className='w-full min-w-0 bg-transparent text-sm font-medium text-slate-900 placeholder-slate-400 outline-none dark:text-white dark:placeholder-slate-500'
          style={{
            border: 'none',
            minHeight: '42px',
            padding: '0.5rem 0',
          }}
        />
        {query && !disabled && (
          <button
            type='button'
            aria-label='Clear search'
            onClick={() => handleQueryChange('')}
            className='no-touch-target rounded-lg p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
          >
            <X size={15} />
          </button>
        )}
      </div>

      {/* Role Filter Pills + Select All Bar */}
      {(showRoleFilter || onSelectAll) && (
        <div className='flex flex-wrap items-center justify-between gap-2'>
          {showRoleFilter ? (
            <div className='flex items-center gap-1.5 overflow-x-auto no-scrollbar'>
              {['all', 'student', 'faculty', 'admin'].map((r) => (
                <button
                  key={r}
                  type='button'
                  onClick={() => setRoleFilter(r)}
                  className={`no-touch-target shrink-0 rounded-full px-2.5 py-1 text-[10.5px] font-bold capitalize transition-all ${
                    roleFilter === r
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          ) : (
            <span className='text-[11px] font-semibold text-slate-500 dark:text-slate-400'>
              {filteredItems.length} shown
            </span>
          )}

          {onSelectAll && !disabled && filteredItems.length > 0 && (
            <button
              type='button'
              onClick={() => onSelectAll(filteredItems.map(getItemId), allFilteredSelected)}
              className='no-touch-target shrink-0 rounded-lg bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:text-indigo-300'
            >
              {allFilteredSelected ? 'Deselect shown' : 'Select shown'}
            </button>
          )}
        </div>
      )}

      {/* List Container */}
      <div
        className={`${maxHeightClass} overflow-y-auto rounded-2xl border border-slate-200/80 bg-slate-50/50 p-2 space-y-1.5 dark:border-slate-800 dark:bg-slate-950/30`}
      >
        {loading ? (
          <div className='flex flex-col items-center justify-center gap-2 py-10 text-center'>
            <RefreshCw className='h-5 w-5 animate-spin text-indigo-600' />
            <span className='text-xs font-medium text-slate-500 dark:text-slate-400'>
              Loading {noun} directory...
            </span>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className='flex flex-col items-center justify-center gap-1.5 py-10 px-4 text-center'>
            <Users className='h-8 w-8 text-slate-300 dark:text-slate-600' />
            <p className='text-xs font-bold text-slate-700 dark:text-slate-300'>
              {emptyTitle || `No matching ${noun}s found`}
            </p>
            <p className='text-[11px] text-slate-500 dark:text-slate-400'>
              {emptyMessage || 'Try searching with a different name, ID, or department.'}
            </p>
          </div>
        ) : (
          filteredItems.map((item) => {
            const id = getItemId(item);
            const name = getDisplayName(item);
            const isSelected = selectedIds.includes(id);
            const avatarUrl =
              item.avatar && !failedAvatars[id] ? item.avatar : null;
            const roll = item.rollNumber || item.studentId;
            const roleKey = String(item.role || '').toLowerCase();

            return (
              <button
                key={id}
                type='button'
                disabled={disabled}
                onClick={() => onToggle(id)}
                aria-pressed={isSelected}
                className={`no-touch-target flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-all active:scale-[0.99] disabled:cursor-default ${
                  isSelected
                    ? 'border-indigo-400 bg-indigo-50/80 shadow-2xs dark:border-indigo-600/80 dark:bg-indigo-950/45'
                    : 'border-slate-200/70 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
                }`}
              >
                {/* Avatar */}
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={name}
                    onError={() =>
                      setFailedAvatars((prev) => ({ ...prev, [id]: true }))
                    }
                    className='h-10 w-10 shrink-0 rounded-full object-cover ring-2 ring-white dark:ring-slate-800'
                  />
                ) : (
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                      isSelected
                        ? 'bg-indigo-600 text-white'
                        : getTone(id || name)
                    }`}
                  >
                    {getInitials(item)}
                  </span>
                )}

                {/* Details */}
                <div className='min-w-0 flex-1 space-y-0.5'>
                  <div className='flex items-center gap-1.5 min-w-0'>
                    <span className='truncate text-[13px] font-bold text-slate-900 dark:text-white leading-tight'>
                      {name}
                    </span>
                    {roleKey && showRoleFilter && (
                      <span
                        className={`shrink-0 rounded-full border px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wide ${ROLE_STYLES[roleKey] || ROLE_STYLES.student}`}
                      >
                        {roleKey}
                      </span>
                    )}
                  </div>

                  {item.email && (
                    <p className='truncate text-[11px] text-slate-500 dark:text-slate-400 leading-tight'>
                      {item.email}
                    </p>
                  )}

                  {(roll || item.department || item.semester) && (
                    <div className='flex flex-wrap items-center gap-x-2.5 gap-y-0.5 pt-0.5 text-[10.5px] font-semibold text-slate-500 dark:text-slate-400'>
                      {roll && (
                        <span className='inline-flex items-center gap-0.5 font-mono text-indigo-600 dark:text-indigo-400'>
                          <Hash size={10} />
                          {roll}
                        </span>
                      )}
                      {item.department && (
                        <span className='inline-flex items-center gap-1 truncate max-w-[160px]'>
                          <Building2 size={10} className='shrink-0' />
                          <span className='truncate'>{item.department}</span>
                        </span>
                      )}
                      {item.semester && (
                        <span className='rounded bg-slate-100 px-1.5 py-0.2 text-[9.5px] text-slate-600 dark:bg-slate-800 dark:text-slate-300'>
                          {item.semester}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Selection Indicator */}
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-all ${
                    isSelected
                      ? 'border-indigo-600 bg-indigo-600 text-white'
                      : 'border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-800'
                  }`}
                >
                  {isSelected && <Check size={13} strokeWidth={3} />}
                </span>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};

export default StudentSelector;
