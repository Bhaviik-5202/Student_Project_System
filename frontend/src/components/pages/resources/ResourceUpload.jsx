import { useState, useCallback, memo } from 'react';
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import {
  Upload,
  FileText,
  CheckCircle,
  Tag,
  X,
  Save,
  Shield,
  ChevronDown,
  RefreshCw,
} from 'lucide-react';
import PageHeader from '../../common/PageHeader';
import useNotification from '../../../hooks/useNotification';
import resourceService from '../../../services/resourceService';

const fieldClass =
  'w-full rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 text-sm font-medium text-slate-900 placeholder-slate-400 outline-none transition-all focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/15 dark:border-slate-700 dark:bg-slate-800/70 dark:text-white dark:placeholder-slate-500 dark:focus:bg-slate-900';

const selectClass =
  'w-full appearance-none truncate rounded-xl border border-slate-200 bg-slate-50/80 pl-3.5 pr-10 py-2.5 text-sm font-semibold text-slate-900 outline-none transition-all focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/15 dark:border-slate-700 dark:bg-slate-800/70 dark:text-white dark:focus:bg-slate-900';

const getInitialDefaults = (pathname, typeParam) => {
  if (pathname.includes('/templates') || typeParam === 'template') {
    return { type: 'template', category: 'Academic Templates' };
  }
  if (pathname.includes('/documents') || typeParam === 'document') {
    return { type: 'document', category: 'Project Documentation' };
  }
  if (typeParam === 'video') {
    return { type: 'video', category: 'Tutorials' };
  }
  return { type: 'document', category: 'Project Documentation' };
};

const ResourceUpload = memo(() => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const defaults = getInitialDefaults(
    location.pathname,
    searchParams.get('type')
  );

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(defaults.category);
  const [type, setType] = useState(defaults.type);
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('active');
  const [visibility, setVisibility] = useState('public');
  const [tagsInput, setTagsInput] = useState('');
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);

  const { showSuccess, showError } = useNotification();

  const applySelectedFiles = useCallback(
    (incoming) => {
      if (!incoming || incoming.length === 0) return;
      setFiles(incoming);
      if (!title.trim()) {
        setTitle(incoming[0].name.replace(/\.[^/.]+$/, ''));
      }
    },
    [title]
  );

  const handleFileSelect = useCallback(
    (e) => {
      applySelectedFiles(Array.from(e.target.files || []));
    },
    [applySelectedFiles]
  );

  const handleDrop = useCallback(
    (e) => {
      e.preventDefault();
      applySelectedFiles(Array.from(e.dataTransfer?.files || []));
    },
    [applySelectedFiles]
  );

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
  }, []);

  const removeFile = useCallback((index) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!title.trim()) {
      showError('Please enter a resource title');
      return;
    }

    if (files.length === 0) {
      showError('Please select or attach a file to upload');
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('title', title.trim());
      formData.append('category', category.trim());
      formData.append('type', type);
      formData.append('description', description.trim());
      formData.append('status', status);
      formData.append('visibility', visibility);

      const tagsArray = tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      tagsArray.forEach((tag) => formData.append('tags', tag));

      files.forEach((file) => {
        formData.append('files', file);
      });

      const response = await resourceService.upload(formData);

      if (response?.success || !response?.error) {
        showSuccess(`"${title}" uploaded successfully!`);
        if (type === 'template') {
          navigate('/templates');
        } else if (type === 'document') {
          navigate('/documents');
        } else {
          navigate('/resources');
        }
      } else {
        showError(response?.message || 'Upload failed. Please try again.');
      }
    } catch (err) {
      console.error('Upload failed:', err);
      showError('Failed to upload resource. Please check server connection.');
    } finally {
      setUploading(false);
    }
  };

  const pageTitle =
    type === 'template'
      ? 'Upload Template'
      : type === 'document'
        ? 'Upload Document'
        : 'Upload Resource';

  return (
    <div className='space-y-4 md:space-y-6 animate-fade-in pt-0 pb-24 lg:pb-8 max-w-5xl mx-auto'>
      <PageHeader
        title={pageTitle}
        subtitle='Publish academic guidelines, templates, reports, or video tutorials to the repository'
        icon={Upload}
        badge={files.length > 0 ? `${files.length} File Ready` : undefined}
      />

      <form
        id='resource-upload-form'
        onSubmit={handleSubmit}
        className='grid grid-cols-1 gap-4 md:gap-6 lg:grid-cols-3'
      >
        {/* Main Column */}
        <div className='lg:col-span-2 space-y-4 md:space-y-6'>
          {/* 01: File Picker (shown first on mobile feel inside card flow? Keep Details & File clean!) */}
          <div className='rounded-2xl border border-slate-200 bg-white dark:bg-slate-900 p-4 sm:p-6 shadow-xs dark:border-slate-800 space-y-4'>
            <div className='flex items-center gap-2.5 border-b border-slate-100 pb-3 dark:border-slate-800'>
              <span className='flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400'>
                <Upload size={16} />
              </span>
              <div>
                <h3 className='text-sm font-bold text-slate-900 dark:text-white'>
                  Attachment File <span className='text-rose-500'>*</span>
                </h3>
                <p className='text-[11px] text-slate-500 dark:text-slate-400'>
                  PDF, DOCX, PPTX, XLSX, MP4, or WEBM (up to 50MB)
                </p>
              </div>
            </div>

            <div
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              className='relative rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/80 p-5 sm:p-8 text-center transition-colors hover:border-indigo-500 dark:border-slate-700 dark:bg-slate-800/40 dark:hover:border-indigo-400'
            >
              <input
                type='file'
                onChange={handleFileSelect}
                id='dedicated-file-upload'
                className='hidden'
              />
              <label
                htmlFor='dedicated-file-upload'
                className='cursor-pointer block space-y-2.5'
              >
                <div className='mx-auto flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400 shadow-2xs'>
                  <Upload size={24} />
                </div>
                <div>
                  <p className='text-xs sm:text-sm font-bold text-slate-800 dark:text-white'>
                    Tap to choose a file{' '}
                    <span className='hidden sm:inline font-normal text-slate-500'>
                      or drag and drop here
                    </span>
                  </p>
                  <p className='text-[11px] text-slate-500 dark:text-slate-400 mt-1'>
                    Title auto-fills from the selected file name
                  </p>
                </div>
              </label>
            </div>

            {files.length > 0 && (
              <div className='space-y-2'>
                {files.map((file, idx) => (
                  <div
                    key={`${file.name}-${idx}`}
                    className='flex items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50/60 p-3 dark:border-indigo-900/50 dark:bg-indigo-950/30'
                  >
                    <div className='flex items-center gap-3 min-w-0'>
                      <div className='flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white'>
                        <FileText size={16} />
                      </div>
                      <div className='min-w-0'>
                        <p className='truncate text-xs font-bold text-slate-900 dark:text-white'>
                          {file.name}
                        </p>
                        <p className='text-[10.5px] text-slate-500 dark:text-slate-400'>
                          {(file.size / 1024 / 1024).toFixed(2)} MB
                        </p>
                      </div>
                    </div>
                    <button
                      type='button'
                      aria-label='Remove attached file'
                      onClick={() => removeFile(idx)}
                      className='no-touch-target shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-rose-100 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400'
                    >
                      <X size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 02: Basic Details */}
          <div className='rounded-2xl border border-slate-200 bg-white dark:bg-slate-900 p-4 sm:p-6 shadow-xs dark:border-slate-800 space-y-4'>
            <div className='flex items-center gap-2.5 border-b border-slate-100 pb-3 dark:border-slate-800'>
              <span className='flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400'>
                <FileText size={16} />
              </span>
              <div>
                <h3 className='text-sm font-bold text-slate-900 dark:text-white'>
                  Resource Details
                </h3>
                <p className='text-[11px] text-slate-500 dark:text-slate-400'>
                  Help students find and understand this resource
                </p>
              </div>
            </div>

            <div>
              <label className='block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5'>
                Resource Title <span className='text-rose-500'>*</span>
              </label>
              <input
                type='text'
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder='e.g. SRS Formatting Guidelines v2'
                className={fieldClass}
              />
            </div>

            <div className='grid grid-cols-1 sm:grid-cols-2 gap-3.5'>
              <div>
                <label className='block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5'>
                  Resource Type <span className='text-rose-500'>*</span>
                </label>
                <div className='relative'>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                    className={selectClass}
                  >
                    <option value='document'>Document (PDF, Word, Text)</option>
                    <option value='template'>Template (DOCX, PPTX)</option>
                    <option value='video'>Video Tutorial</option>
                  </select>
                  <ChevronDown
                    size={16}
                    className='pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400'
                  />
                </div>
              </div>

              <div>
                <label className='block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5'>
                  Category <span className='text-rose-500'>*</span>
                </label>
                <div className='relative'>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className={selectClass}
                  >
                    <option value='Project Documentation'>
                      Project Documentation
                    </option>
                    <option value='Guidelines'>Guidelines & Policies</option>
                    <option value='Academic Templates'>
                      Academic Templates
                    </option>
                    <option value='Reports'>Reports & Rubrics</option>
                    <option value='Tutorials'>Tutorials & Lectures</option>
                    <option value='General'>General Resources</option>
                  </select>
                  <ChevronDown
                    size={16}
                    className='pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400'
                  />
                </div>
              </div>
            </div>

            <div>
              <label className='block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5'>
                Description
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder='Provide a concise overview of what this resource contains...'
                className={`${fieldClass} resize-y`}
              />
            </div>

            <div>
              <label className='sps-inline-label !mb-1.5 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300'>
                <Tag size={13} className='text-slate-400' />
                <span>Tags (comma-separated)</span>
              </label>
              <input
                type='text'
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder='e.g. IEEE, SRS, Format, Final Report'
                className={fieldClass}
              />
            </div>
          </div>
        </div>

        {/* Right Sidebar */}
        <div className='space-y-4 md:space-y-6'>
          <div className='rounded-2xl border border-slate-200 bg-white dark:bg-slate-900 p-4 sm:p-6 shadow-xs dark:border-slate-800 space-y-4'>
            <h3 className='sps-inline-label inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400'>
              <Shield size={14} />
              <span>Settings & Visibility</span>
            </h3>

            <div>
              <label className='block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5'>
                Initial Status
              </label>
              <div className='relative'>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className={selectClass}
                >
                  <option value='active'>Active / Published</option>
                  <option value='draft'>Draft Mode</option>
                  <option value='archived'>Archived</option>
                </select>
                <ChevronDown
                  size={16}
                  className='pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400'
                />
              </div>
            </div>

            <div>
              <label className='block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5'>
                Access Scope
              </label>
              <div className='relative'>
                <select
                  value={visibility}
                  onChange={(e) => setVisibility(e.target.value)}
                  className={selectClass}
                >
                  <option value='public'>Public (All Students & Faculty)</option>
                  <option value='faculty_only'>Faculty Only</option>
                  <option value='restricted'>Restricted Access</option>
                </select>
                <ChevronDown
                  size={16}
                  className='pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400'
                />
              </div>
            </div>

            <div className='hidden lg:block pt-2 border-t border-slate-100 dark:border-slate-800'>
              <button
                type='submit'
                disabled={uploading}
                className='w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 py-3 text-xs font-bold text-white shadow-sm hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 transition-all'
              >
                {uploading ? (
                  <>
                    <RefreshCw size={15} className='animate-spin' />
                    <span>Uploading & Saving...</span>
                  </>
                ) : (
                  <>
                    <Save size={16} />
                    <span>Upload & Publish</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className='rounded-2xl border border-slate-200 bg-slate-50 dark:bg-slate-900 p-4 sm:p-5 dark:border-slate-800 space-y-2.5'>
            <h4 className='sps-inline-label inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white'>
              <CheckCircle size={15} className='text-emerald-500' />
              <span>Upload Guidelines</span>
            </h4>
            <ul className='space-y-1.5 text-slate-600 dark:text-slate-400 leading-relaxed text-[11.5px]'>
              <li>• Follow official institutional formatting standards.</li>
              <li>• Add clear descriptions for easier discovery.</li>
              <li>• PDF is recommended for guidelines and rubrics.</li>
            </ul>
          </div>
        </div>
      </form>

      {/* Sticky Mobile Upload Bar */}
      <div
        className='fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/90 bg-white/95 px-3.5 pt-2.5 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 lg:hidden'
        style={{ paddingBottom: 'max(0.625rem, env(safe-area-inset-bottom))' }}
      >
        <button
          type='submit'
          form='resource-upload-form'
          disabled={uploading}
          className='no-touch-target flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 py-3 text-sm font-bold text-white shadow-sm active:scale-[0.99] disabled:opacity-50'
        >
          {uploading ? (
            <>
              <RefreshCw size={16} className='animate-spin' />
              <span>Uploading...</span>
            </>
          ) : (
            <>
              <Save size={16} />
              <span>Upload & Publish</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
});

ResourceUpload.displayName = 'ResourceUpload';

export default ResourceUpload;
