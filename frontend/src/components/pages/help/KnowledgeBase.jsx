import { memo, useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarDays,
  ChevronRight,
  Clock,
  ExternalLink,
  FileBarChart,
  FileText,
  FolderKanban,
  HelpCircle,
  Headphones,
  KeyRound,
  Search,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import PageHeader from '../../common/PageHeader';
import api from '../../../utils/api';

const TONE_STYLES = {
  blue: 'bg-blue-50 text-blue-600 ring-blue-100 dark:bg-blue-500/15 dark:text-blue-400 dark:ring-blue-500/25',
  indigo:
    'bg-indigo-50 text-indigo-600 ring-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-400 dark:ring-indigo-500/25',
  emerald:
    'bg-emerald-50 text-emerald-600 ring-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-400 dark:ring-emerald-500/25',
  amber:
    'bg-amber-50 text-amber-600 ring-amber-100 dark:bg-amber-500/15 dark:text-amber-400 dark:ring-amber-500/25',
  purple:
    'bg-purple-50 text-purple-600 ring-purple-100 dark:bg-purple-500/15 dark:text-purple-400 dark:ring-purple-500/25',
  rose: 'bg-rose-50 text-rose-600 ring-rose-100 dark:bg-rose-500/15 dark:text-rose-400 dark:ring-rose-500/25',
};

const DEFAULT_KB_ARTICLES = [
  {
    id: 'kb-login-otp',
    categoryId: 'getting-started',
    category: 'Getting Started',
    title: 'Signing in & OTP email verification',
    summary:
      'Learn how to register a student account, verify your 6-digit OTP, and sign in securely.',
    readTime: '2 min read',
    popular: true,
    content: [
      'New student accounts are created from the Sign Up page with your full name, institutional email, department, semester, and academic year.',
      'After registration, a 6-digit One-Time Password (OTP) is emailed to activate your account before your first sign-in.',
      'Use "Remember me" on the Sign In screen to keep your email filled on trusted devices, or click "Forgot password?" to request a secure reset link.',
    ],
    steps: [
      'Open Create Account and complete all 3 profile sections.',
      'Check your inbox (and spam folder) for the 6-digit verification code.',
      'Verify the OTP code and continue directly to your dashboard.',
    ],
    ctaLabel: 'Open User Guide',
    ctaPath: '/user-guide',
  },
  {
    id: 'kb-dashboards',
    categoryId: 'getting-started',
    category: 'Getting Started',
    title: 'Understanding role-based dashboards',
    summary:
      'Overview of Student, Faculty, and Administrator dashboards and quick-access navigation.',
    readTime: '2 min read',
    popular: false,
    content: [
      'Each role receives a tailored workspace with the tools and metrics relevant to its responsibilities.',
      'Students track assigned projects, milestones, schedules, and alerts. Faculty monitor guided groups, reviews, and meetings. Administrators oversee users, departments, audits, and global reports.',
      'On mobile, use the Dashboard dock or the All Menus icon inside any page header to jump across sections instantly.',
    ],
    ctaLabel: 'Go to Dashboard',
    ctaPath: '/dashboard',
  },
  {
    id: 'kb-submit-proposal',
    categoryId: 'projects',
    category: 'Projects & Teams',
    title: 'Submitting & updating a project proposal',
    summary:
      'Step-by-step instructions to create a project proposal, attach team members, and select a domain.',
    readTime: '3 min read',
    popular: true,
    content: [
      'Navigate to Projects → New Proposal to start a new submission.',
      'Fill in your project title, abstract, technology domain, project type (Major, Minor, UDP, IDP), and team roster.',
      'Once submitted, progress and review statuses update in real time as faculty evaluate your proposal.',
    ],
    steps: [
      'Prepare a concise title, problem statement, and scope summary.',
      'Add teammates from your active cohort and select a preferred guide.',
      'Submit for review and monitor updates in Project Details.',
    ],
    ctaLabel: 'Browse Projects',
    ctaPath: '/projects',
  },
  {
    id: 'kb-guide-allocation',
    categoryId: 'projects',
    category: 'Projects & Teams',
    title: 'Faculty guide allocation & team limits',
    summary:
      'How guides are assigned to student groups and how administrators balance workloads.',
    readTime: '2 min read',
    popular: false,
    content: [
      'Faculty guides mentor multiple project groups while keeping supervision balanced across departments.',
      'Administrators can assign or reassign guides dynamically from the Guide Allocation page.',
      'Any reassignment immediately triggers notifications for affected students and faculty members.',
    ],
    ctaLabel: 'Open Guide Allocation',
    ctaPath: '/projects',
  },
  {
    id: 'kb-meetings',
    categoryId: 'meetings',
    category: 'Meetings & Reviews',
    title: 'Scheduling & tracking review meetings',
    summary:
      'Create review sessions, check upcoming calendars, and view meeting notes and agendas.',
    readTime: '2 min read',
    popular: true,
    content: [
      'Review meetings synchronize live across Student, Faculty, and Admin views.',
      'Open the Meetings list or Calendar view to inspect time slots, locations, agendas, and linked project groups.',
      'Automated alert reminders appear inside the Notification Center before important reviews.',
    ],
    ctaLabel: 'Open Meetings',
    ctaPath: '/meetings',
  },
  {
    id: 'kb-milestones',
    categoryId: 'meetings',
    category: 'Meetings & Reviews',
    title: 'Tracking milestones & project progress',
    summary:
      'Keep your completion percentage current with timelines, deliverables, and faculty reviews.',
    readTime: '3 min read',
    popular: false,
    content: [
      'Break your academic project into measurable milestones with clear target dates.',
      'Teams update progress from Project Details while faculty record review feedback and grades.',
      'Progress metrics flow directly into dashboards and downloadable institutional reports.',
    ],
    ctaLabel: 'View Milestones',
    ctaPath: '/milestones',
  },
  {
    id: 'kb-resources',
    categoryId: 'resources',
    category: 'Resources & Reports',
    title: 'Using the Document Library & templates',
    summary:
      'Browse rubrics, SRS templates, policy documents, and download reference files.',
    readTime: '2 min read',
    popular: true,
    content: [
      'The Resources section centralizes official guidelines, SRS/report templates, and tutorial materials.',
      'Preview metadata and file sizes from Resource Details, then download approved documents directly.',
      'Administrators and faculty can upload new resources and organize categories for students.',
    ],
    ctaLabel: 'Open Resources',
    ctaPath: '/resources',
  },
  {
    id: 'kb-reports',
    categoryId: 'resources',
    category: 'Resources & Reports',
    title: 'Exporting analytics & progress reports',
    summary:
      'Generate institutional PDF, Excel, or CSV exports from live project telemetry.',
    readTime: '2 min read',
    popular: false,
    content: [
      'Administrators can review department completion trends, grade distributions, and guide workloads.',
      'Use Reports to compile filtered summaries and export data in PDF, Excel, or CSV formats.',
    ],
    ctaLabel: 'Open Reports',
    ctaPath: '/reports',
  },
  {
    id: 'kb-notifications',
    categoryId: 'account',
    category: 'Account & Support',
    title: 'Managing notifications & real-time alerts',
    summary:
      'Filter unread alerts, mark items as read, and stay ahead of project deadlines.',
    readTime: '1 min read',
    popular: false,
    content: [
      'Every project update, guide allocation, and meeting invite appears in the Notification Center.',
      'Filter between All, Unread, and Read alerts, mark items read individually or in bulk, and remove old entries anytime.',
    ],
    ctaLabel: 'Open Notifications',
    ctaPath: '/notifications',
  },
  {
    id: 'kb-profile-settings',
    categoryId: 'account',
    category: 'Account & Support',
    title: 'Customizing profile, theme & preferences',
    summary:
      'Update contact details, switch between Light/Dark mode, and configure notifications.',
    readTime: '2 min read',
    popular: false,
    content: [
      'Visit Profile to edit your phone number, bio, and avatar image.',
      'Open Settings to choose Light, Dark, or Auto theme, font size, density, privacy visibility, and email/push preferences.',
      'If you ever encounter an account issue, submit a ticket or reach out via the Contact Us page.',
    ],
    ctaLabel: 'Open Settings',
    ctaPath: '/settings',
  },
];

const CATEGORY_META = [
  {
    id: 'getting-started',
    name: 'Getting Started',
    description: 'Sign in, OTP verification, and dashboard orientation',
    icon: Sparkles,
    tone: 'blue',
  },
  {
    id: 'projects',
    name: 'Projects & Teams',
    description: 'Proposals, team rosters, and faculty guide allocation',
    icon: FolderKanban,
    tone: 'indigo',
  },
  {
    id: 'meetings',
    name: 'Meetings & Reviews',
    description: 'Review schedules, milestones, and progress updates',
    icon: CalendarDays,
    tone: 'emerald',
  },
  {
    id: 'resources',
    name: 'Resources & Reports',
    description: 'Templates, guidelines, and exportable analytics',
    icon: FileBarChart,
    tone: 'amber',
  },
  {
    id: 'account',
    name: 'Account & Support',
    description: 'Notifications, profile customization, and theme options',
    icon: KeyRound,
    tone: 'purple',
  },
];

const mapFaqCategoryToKb = (faqCategory = '') => {
  const lower = faqCategory.toLowerCase();
  if (lower.includes('login') || lower.includes('registr')) {
    return { id: 'getting-started', name: 'Getting Started' };
  }
  if (lower.includes('project') || lower.includes('guide')) {
    return { id: 'projects', name: 'Projects & Teams' };
  }
  if (lower.includes('meeting')) {
    return { id: 'meetings', name: 'Meetings & Reviews' };
  }
  if (lower.includes('resource') || lower.includes('report')) {
    return { id: 'resources', name: 'Resources & Reports' };
  }
  return { id: 'account', name: 'Account & Support' };
};

const KnowledgeBase = memo(() => {
  const navigate = useNavigate();
  const [articles, setArticles] = useState(DEFAULT_KB_ARTICLES);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [activeArticle, setActiveArticle] = useState(null);

  useEffect(() => {
    let isMounted = true;

    const loadKnowledgeBase = async () => {
      try {
        const [guideRes, overviewRes] = await Promise.allSettled([
          api.get('/help/guide'),
          api.get('/help/overview'),
        ]);

        if (!isMounted) return;

        const merged = [...DEFAULT_KB_ARTICLES];

        // Append any extra FAQ articles returned by /help/overview
        if (
          overviewRes.status === 'fulfilled' &&
          overviewRes.value?.success &&
          Array.isArray(overviewRes.value?.data?.faqs)
        ) {
          overviewRes.value.data.faqs.forEach((faq, idx) => {
            const cat = mapFaqCategoryToKb(faq.category);
            const id = `faq-${faq.id || faq._id || idx}`;
            const exists = merged.some(
              (a) => a.title.toLowerCase() === (faq.question || '').toLowerCase()
            );
            if (!exists && faq.question && faq.answer) {
              merged.push({
                id,
                categoryId: cat.id,
                category: cat.name,
                title: faq.question,
                summary: faq.answer,
                readTime: '1 min read',
                popular: false,
                content: [faq.answer],
                ctaLabel: 'Browse FAQs',
                ctaPath: '/faq',
              });
            }
          });
        }

        // Enrich default articles if /help/guide returns additional sections
        if (
          guideRes.status === 'fulfilled' &&
          guideRes.value?.success &&
          Array.isArray(guideRes.value?.data)
        ) {
          guideRes.value.data.forEach((chapter, idx) => {
            const cleanTitle = String(chapter.title || '').replace(
              /^\d+\.\s*/,
              ''
            );
            if (!cleanTitle || !Array.isArray(chapter.sections)) return;
            chapter.sections.forEach((sec, sIdx) => {
              const secTitle = sec.title || cleanTitle;
              const secBody = sec.content || sec.body || '';
              if (!secBody) return;
              const exists = merged.some(
                (a) => a.title.toLowerCase() === secTitle.toLowerCase()
              );
              if (!exists) {
                const cat = mapFaqCategoryToKb(cleanTitle);
                merged.push({
                  id: `guide-${chapter.id || idx}-${sIdx}`,
                  categoryId: cat.id,
                  category: cat.name,
                  title: secTitle,
                  summary: secBody,
                  readTime: '2 min read',
                  popular: false,
                  content: [secBody],
                  ctaLabel: 'Open User Guide',
                  ctaPath: '/user-guide',
                });
              }
            });
          });
        }

        setArticles(merged);
      } catch (err) {
        console.warn('Knowledge base using default articles:', err?.message);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadKnowledgeBase();
    return () => {
      isMounted = false;
    };
  }, []);

  // Close reader modal on Escape
  useEffect(() => {
    if (!activeArticle) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') setActiveArticle(null);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [activeArticle]);

  const normalizedQuery = searchTerm.trim().toLowerCase();

  const filteredArticles = useMemo(() => {
    return articles.filter((article) => {
      const matchesCategory =
        selectedCategory === 'all' || article.categoryId === selectedCategory;
      if (!matchesCategory) return false;
      if (!normalizedQuery) return true;
      return (
        article.title.toLowerCase().includes(normalizedQuery) ||
        article.summary.toLowerCase().includes(normalizedQuery) ||
        article.category.toLowerCase().includes(normalizedQuery) ||
        article.content.some((p) => p.toLowerCase().includes(normalizedQuery))
      );
    });
  }, [articles, selectedCategory, normalizedQuery]);

  const groupedCategories = useMemo(() => {
    return CATEGORY_META.map((cat) => ({
      ...cat,
      articles: filteredArticles.filter((a) => a.categoryId === cat.id),
    })).filter((cat) => cat.articles.length > 0);
  }, [filteredArticles]);

  const popularArticles = useMemo(() => {
    return filteredArticles.filter((a) => a.popular);
  }, [filteredArticles]);

  const handleOpenArticle = useCallback((article) => {
    setActiveArticle(article);
  }, []);

  const handleClearFilters = useCallback(() => {
    setSearchTerm('');
    setSelectedCategory('all');
  }, []);

  return (
    <div className='sps-kb-page space-y-5 sm:space-y-6 animate-fade-in pt-0 pb-8'>
      <style>{`
        .sps-kb-page input.sps-kb-search-input {
          padding: 0 !important;
          margin: 0 !important;
          min-height: 24px !important;
          height: 28px !important;
          border: none !important;
          border-radius: 0 !important;
          background: transparent !important;
          box-shadow: none !important;
          outline: none !important;
        }
      `}</style>
      <PageHeader
        title='Knowledge Base'
        subtitle='Search guides, step-by-step tutorials, and documentation for every feature'
        icon={BookOpen}
        badge={`${articles.length} Articles`}
        actions={
          <button
            type='button'
            onClick={() => navigate('/help')}
            className='inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-xs transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
          >
            <ArrowLeft className='h-3.5 w-3.5' aria-hidden='true' />
            <span>Help Center</span>
          </button>
        }
      />

      {/* Search & Category Filter Card */}
      <div className='rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5 space-y-3.5'>
        <div className='flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 transition-all focus-within:border-indigo-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-indigo-500/15 dark:border-slate-700 dark:bg-slate-800/70 dark:focus-within:border-indigo-400 dark:focus-within:bg-slate-900'>
          <Search
            className='h-4.5 w-4.5 shrink-0 text-slate-400 dark:text-slate-500'
            aria-hidden='true'
          />
          <input
            type='text'
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder='Search guides, proposals, meetings, OTP...'
            aria-label='Search knowledge base articles'
            className='sps-kb-search-input min-w-0 flex-1 text-sm font-medium text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:outline-none dark:text-white dark:placeholder:text-slate-500'
          />
          {searchTerm && (
            <button
              type='button'
              onClick={() => setSearchTerm('')}
              aria-label='Clear search'
              className='no-touch-target flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200'
            >
              <X className='h-3.5 w-3.5' aria-hidden='true' />
            </button>
          )}
        </div>

        {/* Category Filter Pills */}
        <div className='no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5'>
          <button
            type='button'
            onClick={() => setSelectedCategory('all')}
            className={`no-touch-target shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-all ${
              selectedCategory === 'all'
                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-600 hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-indigo-500/40 dark:hover:text-indigo-300'
            }`}
          >
            All ({articles.length})
          </button>
          {CATEGORY_META.map((cat) => {
            const count = articles.filter(
              (a) => a.categoryId === cat.id
            ).length;
            const isActive = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type='button'
                onClick={() => setSelectedCategory(cat.id)}
                className={`no-touch-target shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm'
                    : 'border border-slate-200 bg-white text-slate-600 hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-indigo-500/40 dark:hover:text-indigo-300'
                }`}
              >
                {cat.name} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Quick Help Shortcuts */}
      {!normalizedQuery && selectedCategory === 'all' && (
        <div className='grid grid-cols-1 gap-3 sm:grid-cols-3'>
          {[
            {
              title: 'System User Guide',
              desc: 'Chapter-by-chapter manual',
              path: '/user-guide',
              icon: FileText,
              tone: 'blue',
            },
            {
              title: 'Frequently Asked Questions',
              desc: 'Quick answers & troubleshooting',
              path: '/faq',
              icon: HelpCircle,
              tone: 'indigo',
            },
            {
              title: 'Submit Support Ticket',
              desc: 'Direct help from administrators',
              path: '/support-ticket',
              icon: Headphones,
              tone: 'emerald',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.path}
                type='button'
                onClick={() => navigate(item.path)}
                className='group flex items-center gap-3.5 rounded-2xl border border-slate-200/90 bg-white p-3.5 text-left shadow-xs transition-all hover:border-indigo-300 hover:shadow-sm active:scale-[0.99] dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-500/40 sm:p-4'
              >
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ${TONE_STYLES[item.tone]}`}
                >
                  <Icon className='h-5 w-5' aria-hidden='true' />
                </span>
                <div className='min-w-0 flex-1'>
                  <p className='truncate text-sm font-bold text-slate-900 dark:text-white'>
                    {item.title}
                  </p>
                  <p className='mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400'>
                    {item.desc}
                  </p>
                </div>
                <ChevronRight className='h-4 w-4 shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-indigo-500 dark:text-slate-600' />
              </button>
            );
          })}
        </div>
      )}

      {/* Results Header when Filtering */}
      {(normalizedQuery || selectedCategory !== 'all') && (
        <div className='flex items-center justify-between gap-3 px-1'>
          <p className='text-xs font-semibold text-slate-500 dark:text-slate-400'>
            Showing{' '}
            <span className='font-bold text-slate-900 dark:text-white'>
              {filteredArticles.length}
            </span>{' '}
            {filteredArticles.length === 1 ? 'article' : 'articles'}
            {normalizedQuery ? ` for "${searchTerm.trim()}"` : ''}
          </p>
          <button
            type='button'
            onClick={handleClearFilters}
            className='no-touch-target text-xs font-bold text-indigo-600 hover:underline dark:text-indigo-400'
          >
            Reset filters
          </button>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading ? (
        <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3'>
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className='animate-pulse rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 space-y-3'
            >
              <div className='flex items-center gap-3'>
                <div className='h-10 w-10 rounded-xl bg-slate-200 dark:bg-slate-800' />
                <div className='h-4 w-32 rounded bg-slate-200 dark:bg-slate-800' />
              </div>
              <div className='h-12 w-full rounded-xl bg-slate-100 dark:bg-slate-800/60' />
              <div className='h-12 w-full rounded-xl bg-slate-100 dark:bg-slate-800/60' />
            </div>
          ))}
        </div>
      ) : groupedCategories.length === 0 ? (
        /* Empty Search State */
        <div className='rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-900'>
          <div className='mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500'>
            <Search className='h-6 w-6' aria-hidden='true' />
          </div>
          <h3 className='text-base font-bold text-slate-900 dark:text-white'>
            No matching articles found
          </h3>
          <p className='mx-auto mt-1 max-w-sm text-xs leading-relaxed text-slate-500 dark:text-slate-400'>
            Try a different keyword, clear your filters, or submit a ticket if
            you need personalized help.
          </p>
          <div className='mt-5 flex flex-wrap items-center justify-center gap-2.5'>
            <button
              type='button'
              onClick={handleClearFilters}
              className='no-touch-target rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
            >
              Clear Search
            </button>
            <button
              type='button'
              onClick={() => navigate('/support-ticket')}
              className='no-touch-target rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:from-blue-700 hover:to-indigo-700'
            >
              Submit Ticket
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Categorized Article Cards */}
          <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3'>
            {groupedCategories.map((category) => {
              const Icon = category.icon;
              return (
                <section
                  key={category.id}
                  className='flex flex-col rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5'
                >
                  <div className='mb-3.5 flex items-start gap-3'>
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ${TONE_STYLES[category.tone]}`}
                    >
                      <Icon className='h-5 w-5' aria-hidden='true' />
                    </span>
                    <div className='min-w-0 flex-1'>
                      <div className='flex items-center justify-between gap-2'>
                        <h3 className='truncate text-[15px] font-bold text-slate-900 dark:text-white'>
                          {category.name}
                        </h3>
                        <span className='shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10.5px] font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-400'>
                          {category.articles.length}
                        </span>
                      </div>
                      <p className='mt-0.5 text-xs text-slate-500 dark:text-slate-400'>
                        {category.description}
                      </p>
                    </div>
                  </div>

                  <div className='space-y-2'>
                    {category.articles.map((article) => (
                      <button
                        key={article.id}
                        type='button'
                        onClick={() => handleOpenArticle(article)}
                        className='group flex w-full items-start gap-2.5 rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-left transition-all hover:border-indigo-200 hover:bg-indigo-50/40 active:scale-[0.99] dark:border-slate-800 dark:bg-slate-800/40 dark:hover:border-indigo-500/35 dark:hover:bg-indigo-500/10'
                      >
                        <div className='min-w-0 flex-1'>
                          <p className='text-[13px] font-semibold leading-snug text-slate-900 group-hover:text-indigo-700 dark:text-slate-100 dark:group-hover:text-indigo-300'>
                            {article.title}
                          </p>
                          <p className='mt-1 line-clamp-2 text-[11.5px] leading-relaxed text-slate-500 dark:text-slate-400'>
                            {article.summary}
                          </p>
                          <span className='mt-1.5 inline-flex items-center gap-1 text-[10.5px] font-semibold text-slate-400 dark:text-slate-500'>
                            <Clock className='h-3 w-3' aria-hidden='true' />
                            {article.readTime}
                          </span>
                        </div>
                        <ChevronRight className='mt-0.5 h-4 w-4 shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-indigo-500 dark:text-slate-600' />
                      </button>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>

          {/* Popular Articles */}
          {popularArticles.length > 0 && (
            <section className='rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6'>
              <div className='mb-4 flex items-center justify-between gap-2'>
                <div>
                  <h3 className='text-base font-bold text-slate-900 dark:text-white'>
                    Popular Guides
                  </h3>
                  <p className='text-xs text-slate-500 dark:text-slate-400'>
                    Most-referenced workflows across students, faculty, and
                    admins
                  </p>
                </div>
                <span className='hidden sm:inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300'>
                  <Users className='h-3 w-3' aria-hidden='true' />
                  Recommended
                </span>
              </div>

              <div className='grid grid-cols-1 gap-2.5 md:grid-cols-2'>
                {popularArticles.map((article) => (
                  <button
                    key={article.id}
                    type='button'
                    onClick={() => handleOpenArticle(article)}
                    className='group flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5 text-left transition-all hover:border-indigo-300 hover:bg-white hover:shadow-xs active:scale-[0.99] dark:border-slate-800 dark:bg-slate-800/40 dark:hover:border-indigo-500/40 dark:hover:bg-slate-800/80'
                  >
                    <div className='min-w-0 flex-1'>
                      <p className='truncate text-[13.5px] font-bold text-slate-900 group-hover:text-indigo-700 dark:text-white dark:group-hover:text-indigo-300'>
                        {article.title}
                      </p>
                      <p className='mt-0.5 text-[11.5px] font-medium text-slate-500 dark:text-slate-400'>
                        {article.category} • {article.readTime}
                      </p>
                    </div>
                    <span className='inline-flex shrink-0 items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400'>
                      Read
                      <ArrowRight
                        className='h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5'
                        aria-hidden='true'
                      />
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {/* Bottom Support CTA */}
      <div className='flex flex-col items-start justify-between gap-4 rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-50/80 via-white to-blue-50/80 p-5 dark:border-indigo-500/20 dark:from-indigo-950/35 dark:via-slate-900 dark:to-blue-950/35 sm:flex-row sm:items-center'>
        <div className='space-y-1'>
          <h4 className='text-[15px] font-bold text-slate-900 dark:text-white'>
            Still need assistance?
          </h4>
          <p className='text-xs text-slate-600 dark:text-slate-400'>
            Submit a support ticket or contact our team for account and project
            help.
          </p>
        </div>
        <div className='flex w-full shrink-0 items-center gap-2 sm:w-auto'>
          <button
            type='button'
            onClick={() => navigate('/contact')}
            className='no-touch-target flex-1 sm:flex-none rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
          >
            Contact Us
          </button>
          <button
            type='button'
            onClick={() => navigate('/support-ticket')}
            className='no-touch-target flex-1 sm:flex-none rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:from-blue-700 hover:to-indigo-700'
          >
            Submit Ticket
          </button>
        </div>
      </div>

      {/* Article Reader Drawer / Modal */}
      <AnimatePresence>
        {activeArticle && (
          <div
            className='fixed inset-0 z-[500] flex items-end justify-center p-0 sm:items-center sm:p-4'
            role='dialog'
            aria-modal='true'
            aria-label={activeArticle.title}
          >
            <motion.div
              key='kb-backdrop'
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setActiveArticle(null)}
              className='fixed inset-0 bg-slate-950/50 backdrop-blur-[2px]'
              aria-hidden='true'
            />

            <motion.div
              key='kb-panel'
              initial={{ y: 40, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 40, opacity: 0, scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              className='relative z-10 flex max-h-[86dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:rounded-3xl'
            >
              {/* Header */}
              <div className='flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800'>
                <div className='min-w-0 flex-1'>
                  <div className='flex flex-wrap items-center gap-2'>
                    <span className='inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10.5px] font-bold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'>
                      {activeArticle.category}
                    </span>
                    <span className='inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 dark:text-slate-500'>
                      <Clock className='h-3 w-3' aria-hidden='true' />
                      {activeArticle.readTime}
                    </span>
                  </div>
                  <h2 className='mt-2 text-lg font-bold leading-snug text-slate-900 dark:text-white'>
                    {activeArticle.title}
                  </h2>
                </div>
                <button
                  type='button'
                  onClick={() => setActiveArticle(null)}
                  aria-label='Close article'
                  className='no-touch-target flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500 transition-colors hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700'
                >
                  <X className='h-4.5 w-4.5' aria-hidden='true' />
                </button>
              </div>

              {/* Body */}
              <div className='no-scrollbar flex-1 space-y-4 overflow-y-auto px-5 py-4'>
                {activeArticle.content.map((paragraph, idx) => (
                  <p
                    key={idx}
                    className='text-[13.5px] leading-relaxed text-slate-600 dark:text-slate-300'
                  >
                    {paragraph}
                  </p>
                ))}

                {Array.isArray(activeArticle.steps) &&
                  activeArticle.steps.length > 0 && (
                    <div className='rounded-2xl border border-slate-200/80 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/40'>
                      <p className='mb-2.5 text-[11px] font-bold uppercase tracking-[0.08em] text-indigo-600 dark:text-indigo-400'>
                        Quick Steps
                      </p>
                      <ol className='space-y-2'>
                        {activeArticle.steps.map((step, idx) => (
                          <li
                            key={idx}
                            className='flex items-start gap-2.5 text-[13px] leading-snug text-slate-700 dark:text-slate-300'
                          >
                            <span className='flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-indigo-600 text-[10.5px] font-bold text-white'>
                              {idx + 1}
                            </span>
                            <span className='pt-0.5'>{step}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}
              </div>

              {/* Footer */}
              <div
                className='flex items-center justify-between gap-2.5 border-t border-slate-100 bg-slate-50/70 px-5 pt-3.5 dark:border-slate-800 dark:bg-slate-900/60'
                style={{
                  paddingBottom:
                    'calc(env(safe-area-inset-bottom, 0px) + 14px)',
                }}
              >
                <button
                  type='button'
                  onClick={() => setActiveArticle(null)}
                  className='no-touch-target rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                >
                  Close
                </button>
                {activeArticle.ctaPath && (
                  <button
                    type='button'
                    onClick={() => {
                      const target = activeArticle.ctaPath;
                      setActiveArticle(null);
                      navigate(target);
                    }}
                    className='no-touch-target inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:from-blue-700 hover:to-indigo-700'
                  >
                    <span>{activeArticle.ctaLabel || 'Open Page'}</span>
                    <ExternalLink className='h-3.5 w-3.5' aria-hidden='true' />
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
});

KnowledgeBase.displayName = 'KnowledgeBase';

export default KnowledgeBase;
