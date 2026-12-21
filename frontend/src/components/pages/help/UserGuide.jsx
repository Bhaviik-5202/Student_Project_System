import React, { memo, useState, useEffect, useCallback, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  FileText,
} from 'lucide-react';
import PageHeader from '../../common/PageHeader';
import api from '../../../utils/api';

const DEFAULT_CHAPTERS = [
  {
    id: 1,
    title: '1. Login & Authentication',
    sections: [
      {
        title: 'Account Authentication & OTP Verification',
        content:
          'Access the system by selecting your assigned role (Student, Faculty, or Admin) on the Login screen. Enter your institutional email address and password. First-time registrations generate a 6-digit One-Time Password (OTP) sent to your inbox to activate your credentials.',
      },
    ],
  },
  {
    id: 2,
    title: '2. Role-Based Dashboards',
    sections: [
      {
        title: 'Personalized Workspace Dashboards',
        content:
          'The system renders customized dashboards based on user permissions: Admin Dashboard provides system oversight, user management, and global reports. Faculty Dashboard displays guided projects, review queues, and sync meetings. Student Dashboard tracks assigned projects, guide updates, upcoming deadlines, and notifications.',
      },
    ],
  },
  {
    id: 3,
    title: '3. Project Management',
    sections: [
      {
        title: 'Submitting & Editing Project Proposals',
        content:
          'Students create proposals under Projects -> New Proposal. Select project category (Web, Mobile, AI/ML, Cyber Security, etc.), classification (Major Project, Minor Project, UDP, IDP, Academic), assign active student teammates, and choose a Faculty Guide.',
      },
    ],
  },
  {
    id: 4,
    title: '4. Faculty Guide Allocation',
    sections: [
      {
        title: 'Guide Assignment & Workload Distribution',
        content:
          'Faculty members guide up to 5 project groups. Department heads and administrators can allocate or reassign faculty guides dynamically via the Guide Allocation tool.',
      },
    ],
  },
  {
    id: 5,
    title: '5. Meeting Management',
    sections: [
      {
        title: 'Review Meetings & Event Synchronization',
        content:
          'Faculty guides and admins schedule evaluation meetings. Scheduled meetings appear live across Student, Faculty, and Admin dashboards without requiring manual page refreshes.',
      },
    ],
  },
  {
    id: 6,
    title: '6. Resource Management',
    sections: [
      {
        title: 'Document Library, Preview & Downloads',
        content:
          'Access project guidelines, SRS templates, evaluation rubrics, and video tutorials under Resources. Authenticated users can preview documents in-browser or download attachments directly.',
      },
    ],
  },
  {
    id: 7,
    title: '7. Reports & Export Capabilities',
    sections: [
      {
        title: 'Dynamic Analytics & Multi-Format Exports',
        content:
          'Generate dynamic database reports on project status distribution, guide workloads, and student progress. Export reports to PDF, Excel, or CSV formats with single-click actions.',
      },
    ],
  },
  {
    id: 8,
    title: '8. Notifications & Real-Time Alerts',
    sections: [
      {
        title: 'System Activity Alerts',
        content:
          'Receive instant notifications for project status updates, meeting invitations, guide assignments, and milestone deadlines through the top navigation alert bell.',
      },
    ],
  },
  {
    id: 9,
    title: '9. Profile & Settings Management',
    sections: [
      {
        title: 'Account Customization & Security',
        content:
          'Update your contact details, profile picture, department information, and change password securely in Profile Settings.',
      },
    ],
  },
  {
    id: 10,
    title: '10. Troubleshooting & Support',
    sections: [
      {
        title: 'Common Issues & Help Contact',
        content:
          'If you encounter login errors or document download issues, check your internet connectivity or request a new OTP code. Contact institutional IT support at support@sps-univ.edu for assistance.',
      },
    ],
  },
];

const UserGuide = memo(() => {
  const [chapters, setChapters] = useState(DEFAULT_CHAPTERS);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const contentTopRef = useRef(null);

  useEffect(() => {
    const fetchGuide = async () => {
      try {
        const response = await api.get('/help/guide');
        if (
          response.success &&
          Array.isArray(response.data) &&
          response.data.length > 0
        ) {
          setChapters(response.data);
        }
      } catch (error) {
        console.error('Failed to fetch user guide', error);
      }
    };
    fetchGuide();
  }, []);

  const [activeChapter, setActiveChapter] = useState(1);

  const getChapterId = (chapter, idx) => chapter.id || chapter._id || idx + 1;

  const rawActiveIndex = chapters.findIndex(
    (ch, idx) => getChapterId(ch, idx) === activeChapter
  );
  const activeIndex = rawActiveIndex >= 0 ? rawActiveIndex : 0;
  const currentChapter = chapters[activeIndex] || chapters[0];
  const progressPct =
    chapters.length > 0
      ? Math.round(((activeIndex + 1) / chapters.length) * 100)
      : 0;

  const handleChapterChange = useCallback((chapterId, options = {}) => {
    setActiveChapter(chapterId);
    setIsMobileMenuOpen(false);
    if (options.scrollToContent && contentTopRef.current) {
      contentTopRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }
  }, []);

  const handlePrevChapter = useCallback(() => {
    if (activeIndex <= 0) return;
    const prev = chapters[activeIndex - 1];
    handleChapterChange(getChapterId(prev, activeIndex - 1), {
      scrollToContent: true,
    });
  }, [activeIndex, chapters, handleChapterChange]);

  const handleNextChapter = useCallback(() => {
    if (activeIndex >= chapters.length - 1) return;
    const next = chapters[activeIndex + 1];
    handleChapterChange(getChapterId(next, activeIndex + 1), {
      scrollToContent: true,
    });
  }, [activeIndex, chapters, handleChapterChange]);

  const stripLeadingNumber = (title = '') => title.replace(/^\d+\.\s*/, '');

  return (
    <div className='space-y-4 lg:space-y-6 animate-fade-in pt-0 pb-6'>
      <PageHeader
        title='System User Guide'
        subtitle='Complete user manual and technical documentation for the Student Project Management System'
        icon={FileText}
      />

      {/* Mobile Compact Chapter Switcher (hidden on desktop lg+) */}
      <div ref={contentTopRef} className='lg:hidden scroll-mt-4'>
        <div className='overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900'>
          <button
            type='button'
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            aria-expanded={isMobileMenuOpen}
            aria-label='Toggle chapters list'
            className='no-touch-target flex w-full items-center gap-3 px-3.5 py-3 text-left transition-colors active:bg-slate-50 dark:active:bg-slate-800/70'
          >
            <span className='flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-[12px] font-extrabold text-white shadow-sm'>
              {String(activeIndex + 1).padStart(2, '0')}
            </span>
            <div className='min-w-0 flex-1'>
              <div className='flex items-center gap-2'>
                <span className='text-[10.5px] font-bold uppercase tracking-[0.08em] text-indigo-600 dark:text-indigo-400'>
                  Chapter {activeIndex + 1} of {chapters.length}
                </span>
                <span className='text-[10.5px] font-semibold text-slate-400 dark:text-slate-500'>
                  {progressPct}%
                </span>
              </div>
              <p className='mt-0.5 truncate text-[13.5px] font-bold text-slate-900 dark:text-white leading-tight'>
                {stripLeadingNumber(currentChapter?.title)}
              </p>
            </div>
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 transition-transform duration-200 dark:bg-slate-800 dark:text-slate-400 ${
                isMobileMenuOpen ? 'rotate-180' : ''
              }`}
            >
              <ChevronDown className='h-4 w-4' aria-hidden='true' />
            </span>
          </button>

          {/* Subtle reading progress bar */}
          <div className='h-0.5 w-full bg-slate-100 dark:bg-slate-800'>
            <div
              className='h-full bg-gradient-to-r from-blue-600 to-indigo-600 transition-all duration-300'
              style={{ width: `${progressPct}%` }}
            />
          </div>

          {/* Collapsible Mobile Chapters Sheet */}
          <AnimatePresence initial={false}>
            {isMobileMenuOpen && (
              <motion.div
                key='mobile-chapters-list'
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className='overflow-hidden border-t border-slate-100 dark:border-slate-800'
              >
                <div className='max-h-[55vh] space-y-1 overflow-y-auto p-2.5'>
                  {chapters.map((chapter, idx) => {
                    const id = getChapterId(chapter, idx);
                    const isActive = idx === activeIndex;
                    return (
                      <button
                        key={id}
                        type='button'
                        onClick={() => handleChapterChange(id)}
                        className={`no-touch-target flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-all active:scale-[0.99] ${
                          isActive
                            ? 'bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-200/80 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-500/30'
                            : 'text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800/70'
                        }`}
                      >
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold ${
                            isActive
                              ? 'bg-indigo-600 text-white'
                              : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                          }`}
                        >
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className='min-w-0 flex-1 truncate text-[13px] font-semibold'>
                          {stripLeadingNumber(chapter.title)}
                        </span>
                        {isActive && (
                          <Check
                            className='h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400'
                            aria-hidden='true'
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className='grid grid-cols-1 gap-6 lg:grid-cols-4'>
        {/* Desktop Chapters Navigation (unchanged, hidden on mobile) */}
        <div className='hidden lg:block lg:col-span-1'>
          <div className='rounded-lg border border-slate-200 bg-white dark:bg-slate-900 p-6 dark:border-slate-700 dark:bg-slate-800'>
            <h3 className='mb-4 text-lg font-semibold text-slate-900 dark:text-white'>
              Chapters
            </h3>
            <div className='space-y-2'>
              {chapters.map((chapter, idx) => {
                const id = getChapterId(chapter, idx);
                return (
                  <button
                    key={id}
                    type='button'
                    onClick={() => handleChapterChange(id)}
                    className={`w-full rounded-lg p-3 text-left transition-colors ${
                      idx === activeIndex
                        ? 'border border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-900/30 dark:text-blue-300'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    <div className='font-medium'>{chapter.title}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Chapter Content */}
        <div className='lg:col-span-3'>
          <div className='rounded-2xl lg:rounded-lg border border-slate-200/90 lg:border-slate-200 bg-white dark:bg-slate-900 p-4 sm:p-6 shadow-sm lg:shadow-none dark:border-slate-800 lg:dark:border-slate-700 lg:dark:bg-slate-800'>
            {currentChapter && (
              <>
                <div className='mb-4 lg:mb-6 flex items-center gap-2.5 lg:block'>
                  <span className='inline-flex lg:hidden items-center rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300'>
                    {String(activeIndex + 1).padStart(2, '0')}
                  </span>
                  <h2 className='text-[17px] sm:text-xl lg:text-2xl font-bold leading-snug text-slate-900 dark:text-white'>
                    <span className='lg:hidden'>
                      {stripLeadingNumber(currentChapter.title)}
                    </span>
                    <span className='hidden lg:inline'>
                      {currentChapter.title}
                    </span>
                  </h2>
                </div>

                <div className='prose max-w-none space-y-4 lg:space-y-6'>
                  {currentChapter.sections?.map((section, idx) => (
                    <div
                      key={idx}
                      className='rounded-xl bg-slate-50/80 p-3.5 lg:rounded-none lg:bg-transparent lg:p-0 dark:bg-slate-800/40 lg:dark:bg-transparent'
                    >
                      <h3 className='mb-1.5 lg:mb-3 text-[14.5px] lg:text-xl font-semibold leading-snug text-slate-900 dark:text-white'>
                        {section.title || section}
                      </h3>
                      {section.content && (
                        <div
                          className='text-[13.5px] lg:text-base leading-relaxed text-slate-600 lg:text-slate-700 dark:text-slate-300'
                          dangerouslySetInnerHTML={{
                            __html: section.content,
                          }}
                        />
                      )}
                      {!section.content && section.body && (
                        <p className='text-[13.5px] lg:text-base leading-relaxed text-slate-600 lg:text-slate-700 dark:text-slate-300'>
                          {section.body}
                        </p>
                      )}
                    </div>
                  ))}
                </div>

                <div className='mt-5 lg:mt-8 border-t border-slate-100 lg:border-slate-200 pt-4 lg:pt-6 dark:border-slate-800 lg:dark:border-slate-700'>
                  {/* Mobile compact side-by-side navigation */}
                  <div className='grid grid-cols-2 gap-2.5 lg:hidden'>
                    <button
                      type='button'
                      onClick={handlePrevChapter}
                      disabled={activeIndex === 0}
                      className='no-touch-target flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-[13px] font-semibold text-slate-700 transition-colors active:scale-[0.98] disabled:opacity-45 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                    >
                      <ArrowLeft className='h-3.5 w-3.5' aria-hidden='true' />
                      <span>Previous</span>
                    </button>
                    <button
                      type='button'
                      onClick={handleNextChapter}
                      disabled={activeIndex >= chapters.length - 1}
                      className='no-touch-target flex h-10 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-3 text-[13px] font-semibold text-white shadow-sm transition-transform active:scale-[0.98] disabled:opacity-45'
                    >
                      <span>Next</span>
                      <ArrowRight className='h-3.5 w-3.5' aria-hidden='true' />
                    </button>
                  </div>

                  {/* Desktop navigation (unchanged) */}
                  <div className='hidden lg:flex justify-between'>
                    <button
                      type='button'
                      onClick={handlePrevChapter}
                      className='rounded-lg border border-slate-300 px-4 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 dark:bg-slate-800 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700 disabled:opacity-50'
                      disabled={activeIndex === 0}
                    >
                      <ArrowLeft className='mr-2 inline' size={16} /> Previous
                      Chapter
                    </button>
                    <button
                      type='button'
                      onClick={handleNextChapter}
                      className='rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 disabled:opacity-50'
                      disabled={activeIndex >= chapters.length - 1}
                    >
                      Next Chapter{' '}
                      <ArrowRight className='ml-2 inline' size={16} />
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
});

UserGuide.displayName = 'UserGuide';

export default UserGuide;
