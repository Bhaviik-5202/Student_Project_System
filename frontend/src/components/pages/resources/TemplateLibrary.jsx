import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Layout,
  Plus,
  Download,
  Eye,
  Trash2,
  HardDrive,
  FileCode,
  Presentation,
  FileText,
  RefreshCw,
} from 'lucide-react';
import PageHeader from '../../common/PageHeader';
import StatisticsCard from '../../ui/StatisticsCard';
import SearchInput from '../../ui/SearchInput';
import Select from '../../ui/Select';
import Button from '../../ui/Button';
import LoadingSpinner from '../../ui/LoadingSpinner';
import EmptyState from '../../ui/EmptyState';
import ErrorState from '../../ui/ErrorState';
import resourceService from '../../../services/resourceService';
import useNotification from '../../../hooks/useNotification';
import { PreviewModal, DetailsModal } from './ResourceModals';
import { useAuth } from '../../../hooks/useAuth';

export const TemplateLibrary = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isUploadOpen, setIsUploadOpen] = useState(false);

  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadCategory, setUploadCategory] = useState('Report Templates');
  const [uploadDescription, setUploadDescription] = useState('');
  const [uploadFile, setUploadFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const { showSuccess, showError } = useNotification();

  const fetchTemplates = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await resourceService.getAll({
        type: 'template',
        q: searchTerm,
      });

      if (res?.success && Array.isArray(res.data)) {
        setTemplates(res.data);
      } else {
        setTemplates(res?.data?.resources || []);
      }
    } catch {
      setError('Unable to fetch template library from server.');
    } finally {
      setLoading(false);
    }
  }, [searchTerm]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchTemplates();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchTemplates]);

  const filteredTemplates = useMemo(() => {
    const q = searchTerm.toLowerCase();
    return templates.filter((tpl) => {
      const matchesSearch =
        !q ||
        tpl.title?.toLowerCase().includes(q) ||
        tpl.description?.toLowerCase().includes(q);
      const matchesCat =
        categoryFilter === 'all' ||
        tpl.category?.toLowerCase() === categoryFilter.toLowerCase();
      return matchesSearch && matchesCat;
    });
  }, [templates, searchTerm, categoryFilter]);

  const slideCount = templates.filter(
    (t) =>
      t.fileType === 'pptx' ||
      (t.title || '').toLowerCase().includes('presentation')
  ).length;
  const docCount = templates.filter(
    (t) =>
      t.fileType === 'docx' || (t.title || '').toLowerCase().includes('srs')
  ).length;

  const handleDownload = async (tpl) => {
    try {
      showSuccess(`Downloading ${tpl.title}...`);
      await resourceService.download(tpl._id || tpl.id, tpl.title);
    } catch {
      showError('Failed to download template.');
    }
  };

  const handleDelete = async (tpl) => {
    if (!window.confirm(`Delete template "${tpl.title}"?`)) return;
    try {
      const res = await resourceService.delete(tpl._id || tpl.id);
      if (res?.success) {
        showSuccess('Template deleted.');
        setTemplates((prev) =>
          prev.filter((t) => (t._id || t.id) !== (tpl._id || tpl.id))
        );
      } else {
        showError(res?.message || 'Failed to delete.');
      }
    } catch {
      showError('Error deleting template.');
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!uploadTitle.trim()) {
      showError('Please enter a template title.');
      return;
    }
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('title', uploadTitle);
      formData.append('category', uploadCategory);
      formData.append('type', 'template');
      formData.append('description', uploadDescription);
      if (uploadFile) formData.append('files', uploadFile);

      const res = await resourceService.upload(formData);
      if (res?.success) {
        showSuccess('Template uploaded successfully!');
        setIsUploadOpen(false);
        setUploadTitle('');
        setUploadDescription('');
        setUploadFile(null);
        fetchTemplates();
      } else {
        showError(res?.message || 'Upload failed.');
      }
    } catch {
      showError('Upload error.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className='space-y-4 md:space-y-6 pb-8 md:pb-12'>
      <PageHeader
        title='Project Template Library'
        subtitle='Standardized project report skeletons, slide decks, IEEE documents, and code boilerplates.'
        icon={Layout}
        badge={`${templates.length} Templates`}
        actions={
          <div className='flex flex-wrap items-center gap-2'>
            <Button
              variant='outline'
              size='sm'
              icon={RefreshCw}
              onClick={fetchTemplates}
            >
              Refresh
            </Button>
            {isAdmin && (
              <Button
                variant='primary'
                size='sm'
                icon={Plus}
                onClick={() => setIsUploadOpen(true)}
              >
                Upload Template
              </Button>
            )}
          </div>
        }
      />

      {/* Mobile Compact 3-Col Stats Strip */}
      <div className='grid grid-cols-3 gap-2 md:hidden'>
        <div className='rounded-2xl border border-slate-200/80 bg-white p-2.5 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900'>
          <div className='font-mono text-lg font-extrabold text-indigo-600 dark:text-indigo-400'>
            {templates.length}
          </div>
          <div className='text-[10px] font-semibold text-slate-500 dark:text-slate-400'>
            Total
          </div>
        </div>
        <div className='rounded-2xl border border-slate-200/80 bg-white p-2.5 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900'>
          <div className='font-mono text-lg font-extrabold text-amber-600 dark:text-amber-400'>
            {slideCount}
          </div>
          <div className='text-[10px] font-semibold text-slate-500 dark:text-slate-400'>
            Decks
          </div>
        </div>
        <div className='rounded-2xl border border-slate-200/80 bg-white p-2.5 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900'>
          <div className='font-mono text-lg font-extrabold text-emerald-600 dark:text-emerald-400'>
            {docCount}
          </div>
          <div className='text-[10px] font-semibold text-slate-500 dark:text-slate-400'>
            Reports
          </div>
        </div>
      </div>

      {/* Desktop Stats */}
      <div className='hidden md:grid grid-cols-1 gap-4 sm:grid-cols-3'>
        <StatisticsCard
          title='Total Templates'
          value={templates.length}
          icon={Layout}
          color='indigo'
          description='Ready-to-use project formats'
        />
        <StatisticsCard
          title='Slide Decks'
          value={slideCount}
          icon={Presentation}
          color='amber'
          description='Defense & presentation decks'
        />
        <StatisticsCard
          title='SRS & Reports'
          value={docCount}
          icon={FileCode}
          color='emerald'
          description='IEEE & synopsis templates'
        />
      </div>

      {/* Search & Category Filters */}
      <div className='rounded-2xl border border-slate-200 bg-white dark:bg-slate-900 p-3 md:p-4 shadow-xs dark:border-slate-800 space-y-2.5 md:space-y-0'>
        <div className='flex w-full flex-col sm:flex-row sm:flex-1 items-stretch sm:items-center gap-2.5 md:gap-3'>
          <SearchInput
            value={searchTerm}
            onChange={setSearchTerm}
            placeholder='Search templates (e.g. IEEE, Synopsis, Deck)...'
            className='w-full sm:max-w-md'
          />
          <Select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            options={[
              { value: 'all', label: 'All Categories' },
              { value: 'Report Templates', label: 'Report Templates' },
              { value: 'Presentation Decks', label: 'Presentation Decks' },
              { value: 'Code Skeletons', label: 'Code Skeletons' },
            ]}
            className='hidden md:block w-full sm:w-48'
          />
        </div>
        <div className='flex md:hidden items-center gap-1.5 overflow-x-auto no-scrollbar'>
          {[
            { value: 'all', label: 'All' },
            { value: 'Report Templates', label: 'Reports' },
            { value: 'Presentation Decks', label: 'Decks' },
            { value: 'Code Skeletons', label: 'Code' },
          ].map((cat) => (
            <button
              key={cat.value}
              type='button'
              onClick={() => setCategoryFilter(cat.value)}
              className={`no-touch-target shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold transition-all ${
                categoryFilter === cat.value
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <LoadingSpinner message='Loading template library...' />
      ) : error ? (
        <ErrorState
          title='Error Loading Templates'
          message={error}
          onRetry={fetchTemplates}
        />
      ) : filteredTemplates.length === 0 ? (
        <EmptyState
          title='No Templates Available'
          description='No project templates found matching your criteria.'
          icon={Layout}
          {...(isAdmin && {
            actionText: 'Upload Template',
            onAction: () => setIsUploadOpen(true),
          })}
        />
      ) : (
        <div className='grid grid-cols-1 gap-3.5 md:gap-5 sm:grid-cols-2 lg:grid-cols-3'>
          {filteredTemplates.map((tpl) => {
            const isPptx =
              tpl.fileType === 'pptx' ||
              (tpl.title || '').toLowerCase().includes('presentation');
            const isDocx =
              tpl.fileType === 'docx' ||
              (tpl.title || '').toLowerCase().includes('srs');
            const tplId = tpl._id || tpl.id;

            return (
              <div
                key={tplId}
                className='flex flex-col justify-between rounded-2xl border border-slate-200 bg-white dark:bg-slate-900 p-4 md:p-5 shadow-xs transition-all hover:border-indigo-300 hover:shadow-md dark:border-slate-800'
              >
                <div>
                  <div className='mb-3 flex items-start justify-between gap-2'>
                    <div className='flex items-center gap-3 min-w-0'>
                      <div
                        className={`flex h-10 w-10 md:h-11 md:w-11 shrink-0 items-center justify-center rounded-xl ${
                          isPptx
                            ? 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400'
                            : isDocx
                              ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400'
                              : 'bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400'
                        }`}
                      >
                        {isPptx ? (
                          <Presentation className='h-5 w-5 md:h-6 md:w-6' />
                        ) : isDocx ? (
                          <FileCode className='h-5 w-5 md:h-6 md:w-6' />
                        ) : (
                          <FileText className='h-5 w-5 md:h-6 md:w-6' />
                        )}
                      </div>
                      <div className='min-w-0'>
                        <span className='inline-block truncate rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300'>
                          {tpl.category || 'Academic Template'}
                        </span>
                        <p className='mt-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-400'>
                          {tpl.fileType?.toUpperCase() || 'TEMPLATE'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <h3 className='text-sm md:text-base font-bold text-slate-900 dark:text-white line-clamp-2 md:line-clamp-1'>
                    {tpl.title}
                  </h3>
                  <p className='mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400'>
                    {tpl.description ||
                      'Standardized template for student project requirements.'}
                  </p>
                </div>

                <div className='mt-4 border-t border-slate-100 pt-3 dark:border-slate-800 space-y-2.5'>
                  <div className='flex items-center justify-between text-[11px] md:text-xs text-slate-500 dark:text-slate-400'>
                    <span className='flex items-center gap-1'>
                      <HardDrive className='h-3.5 w-3.5' />
                      {tpl.fileSize || '—'}
                    </span>
                    <span className='font-semibold text-slate-700 dark:text-slate-300'>
                      {tpl.downloadsCount || tpl.downloads || 0} downloads
                    </span>
                  </div>

                  <div className='flex items-center gap-2'>
                    <Button
                      variant='outline'
                      size='sm'
                      icon={Eye}
                      onClick={() => {
                        setSelectedTemplate(tpl);
                        setIsPreviewOpen(true);
                      }}
                      className='flex-1 justify-center'
                    >
                      Preview
                    </Button>
                    <Button
                      variant='primary'
                      size='sm'
                      icon={Download}
                      onClick={() => handleDownload(tpl)}
                      className='flex-1 justify-center'
                    >
                      Download
                    </Button>
                    {isAdmin && (
                      <button
                        type='button'
                        aria-label='Delete template'
                        onClick={() => handleDelete(tpl)}
                        className='no-touch-target flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40'
                        title='Delete'
                      >
                        <Trash2 className='h-4 w-4' />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Upload Modal (bottom-sheet on mobile) */}
      {isUploadOpen && (
        <div className='fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 p-0 sm:p-4 backdrop-blur-xs'>
          <div className='w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl border border-slate-200 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xl dark:border-slate-800'>
            <h3 className='text-base sm:text-lg font-bold text-slate-900 dark:text-white'>
              Upload Template
            </h3>
            <form onSubmit={handleUpload} className='mt-4 space-y-4'>
              <div>
                <label className='block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase'>
                  Template Title
                </label>
                <input
                  type='text'
                  required
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  placeholder='e.g. IEEE Conference Paper Template (DOCX)'
                  className='mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-sm text-slate-900 dark:text-white'
                />
              </div>
              <Select
                label='Category'
                value={uploadCategory}
                onChange={(e) => setUploadCategory(e.target.value)}
                options={[
                  'Report Templates',
                  'Presentation Decks',
                  'Code Skeletons',
                ]}
              />
              <div>
                <label className='block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase'>
                  Description
                </label>
                <textarea
                  rows={3}
                  value={uploadDescription}
                  onChange={(e) => setUploadDescription(e.target.value)}
                  placeholder='Details about template format and structure...'
                  className='mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-sm text-slate-900 dark:text-white'
                />
              </div>
              <div>
                <label className='block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase'>
                  File
                </label>
                <input
                  type='file'
                  onChange={(e) => setUploadFile(e.target.files[0])}
                  className='mt-1 w-full text-xs text-slate-500 dark:text-slate-400 file:mr-3 file:rounded-xl file:border-0 file:bg-indigo-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-indigo-600 dark:file:bg-indigo-950/60 dark:file:text-indigo-300'
                />
              </div>
              <div className='flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-2'>
                <Button
                  variant='outline'
                  type='button'
                  onClick={() => setIsUploadOpen(false)}
                >
                  Cancel
                </Button>
                <Button variant='primary' type='submit' loading={uploading}>
                  Upload Template
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      <PreviewModal
        resource={selectedTemplate}
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        onDownload={handleDownload}
      />
      <DetailsModal
        resource={selectedTemplate}
        isOpen={isDetailsOpen}
        onClose={() => setIsDetailsOpen(false)}
        onDownload={handleDownload}
      />
    </div>
  );
};

export default TemplateLibrary;
