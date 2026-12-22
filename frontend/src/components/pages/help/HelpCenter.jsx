import { memo, useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import Mobile3DLoader from '../../common/Mobile3DLoader';
import {
  Search,
  X,
  BookOpen,
  HelpCircle,
  Loader2,
  ShieldCheck,
  MessageSquare,
} from 'lucide-react';
import api from '../../../utils/api';
import PageHeader from '../../common/PageHeader';
import { useAuth } from '../../../hooks/useAuth';
import {
  getHelpAudience,
  getRoleFaqs,
  getAudienceMeta,
} from './roleHelpContent';

const HelpCenter = memo(() => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const audience = getHelpAudience(user);
  const meta = getAudienceMeta(audience);

  const [apiFaqs, setApiFaqs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  useEffect(() => {
    const fetchHelpData = async () => {
      try {
        const response = await api.get('/help/overview');
        if (response?.success && response?.data?.faqs) {
          setApiFaqs(response.data.faqs);
        }
      } catch (error) {
        console.error('Failed to fetch help center data', error);
      } finally {
        setLoading(false);
      }
    };
    fetchHelpData();
  }, []);

  const faqs = useMemo(
    () => getRoleFaqs(apiFaqs, audience),
    [apiFaqs, audience]
  );

  const categories = useMemo(() => {
    const set = new Set(faqs.map((f) => f.category).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [faqs]);

  const effectiveCategory = categories.includes(selectedCategory)
    ? selectedCategory
    : 'All';

  const filteredFaqs = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return faqs.filter(
      (faq) =>
        (effectiveCategory === 'All' || faq.category === effectiveCategory) &&
        (!q ||
          (faq.question || '').toLowerCase().includes(q) ||
          (faq.answer || '').toLowerCase().includes(q))
    );
  }, [faqs, effectiveCategory, searchTerm]);

  const handleCategoryChange = useCallback((category) => {
    setSelectedCategory(category);
  }, []);

  const quickCards = useMemo(() => {
    const base = [
      {
        title: 'User Guide',
        icon: BookOpen,
        desc:
          audience === 'admin'
            ? 'Browse student, faculty & admin manuals'
            : audience === 'faculty'
              ? 'Step-by-step faculty mentoring guide'
              : 'Step-by-step student workspace guide',
        link: '/user-guide',
        iconBox:
          'bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-400',
      },
      {
        title: 'FAQs',
        icon: HelpCircle,
        desc:
          audience === 'admin'
            ? 'System & administrative questions'
            : audience === 'faculty'
              ? 'Mentoring & evaluation questions'
              : 'Common student questions & answers',
        link: '/faq',
        iconBox:
          'bg-indigo-100 text-indigo-600 dark:bg-indigo-900/40 dark:text-indigo-400',
      },
    ];

    if (audience === 'admin') {
      base.push({
        title: 'System Config & Status',
        icon: ShieldCheck,
        desc: 'Platform health, configuration & audit controls',
        link: '/system-settings',
        iconBox:
          'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-400',
      });
    } else {
      base.push({
        title: 'Contact Support',
        icon: MessageSquare,
        desc: 'Send a question to institutional support',
        link: '/contact',
        iconBox:
          'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-400',
      });
    }

    return base;
  }, [audience]);

  return (
    <div className='space-y-4 md:space-y-6 animate-fade-in pt-0 pb-6'>
      <PageHeader
        title='Help Center'
        subtitle={meta.subtitle}
        icon={HelpCircle}
        badge={meta.badge}
      />

      {/* Search Bar */}
      <div className='max-w-xl'>
        <div className='flex min-h-[44px] items-center gap-2.5 rounded-2xl border border-slate-200 bg-white px-3.5 shadow-xs transition-colors focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900 dark:focus-within:border-indigo-400'>
          <Search size={17} className='shrink-0 text-slate-400 dark:text-slate-500' aria-hidden='true' />
          <input
            type='search'
            placeholder='Search help topics...'
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className='sps-search-bare w-full min-w-0 flex-1 py-2.5 text-sm text-slate-900 placeholder-slate-400 dark:text-white dark:placeholder-slate-500'
          />
          {searchTerm && (
            <button
              type='button'
              aria-label='Clear search'
              onClick={() => setSearchTerm('')}
              className='no-touch-target flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200'
            >
              <X size={15} />
            </button>
          )}
        </div>
      </div>

      {/* Navigation Cards */}
      <div className='grid grid-cols-1 gap-3 md:gap-5 md:grid-cols-3'>
        {quickCards.map((card) => {
          const CardIcon = card.icon;
          return (
            <button
              key={card.title}
              type='button'
              onClick={() => navigate(card.link)}
              className='no-touch-target rounded-2xl border border-slate-200 bg-white p-4 md:p-5 text-left shadow-xs transition-all hover:border-indigo-400 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-500'
            >
              <div className='mb-2.5 flex items-center gap-3'>
                <div
                  className={`flex h-9 w-9 md:h-10 md:w-10 shrink-0 items-center justify-center rounded-xl ${card.iconBox}`}
                >
                  <CardIcon size={18} />
                </div>
                <h3 className='text-sm md:text-base font-bold text-slate-900 dark:text-white'>
                  {card.title}
                </h3>
              </div>
              <p className='text-xs text-slate-500 dark:text-slate-400 leading-relaxed'>
                {card.desc}
              </p>
            </button>
          );
        })}
      </div>

      {/* Category Filters */}
      <div className='flex flex-nowrap md:flex-wrap overflow-x-auto no-scrollbar gap-1.5 md:gap-2 pb-0.5'>
        {categories.map((category) => (
          <button
            key={category}
            type='button'
            onClick={() => handleCategoryChange(category)}
            className={`no-touch-target shrink-0 rounded-full md:rounded-xl border px-3.5 py-1.5 text-xs font-bold transition-all ${
              effectiveCategory === category
                ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs'
                : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            {category}
          </button>
        ))}
      </div>

      {/* FAQ Section */}
      <div className='overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900'>
        <div className='flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-3 md:px-6 md:py-4 dark:border-slate-800 dark:bg-slate-800/60'>
          <h2 className='text-sm md:text-base font-bold text-slate-900 dark:text-white'>
            {meta.label} Articles
          </h2>
          <span className='text-[11px] font-semibold text-slate-500 dark:text-slate-400'>
            {filteredFaqs.length} item{filteredFaqs.length === 1 ? '' : 's'}
          </span>
        </div>
        <div className='divide-y divide-slate-100 dark:divide-slate-800'>
          {loading ? (
            <>
              <Mobile3DLoader
                variant='help'
                message='Loading help articles...'
                compact
              />
              <div className='hidden md:block p-8 text-center text-xs text-slate-500 dark:text-slate-400'>
                <Loader2 size={20} className='mr-2 inline-block animate-spin' />{' '}
                Loading help articles...
              </div>
            </>
          ) : filteredFaqs.length > 0 ? (
            filteredFaqs.map((faq) => (
              <div
                key={faq.id || faq._id || faq.question}
                className='p-4 md:p-6 transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
              >
                <div className='mb-1.5 flex items-start justify-between gap-2.5'>
                  <h3 className='text-sm font-bold text-slate-900 dark:text-white leading-snug'>
                    {faq.question}
                  </h3>
                  <span className='shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300'>
                    {faq.category}
                  </span>
                </div>
                <p className='text-xs md:text-sm leading-relaxed text-slate-600 dark:text-slate-400'>
                  {faq.answer}
                </p>
              </div>
            ))
          ) : (
            <div className='p-8 text-center text-xs text-slate-500 dark:text-slate-400'>
              No matching help articles found.
            </div>
          )}
        </div>
      </div>

      {/* Contact Support */}
      <div className='rounded-2xl border border-slate-200 bg-slate-50 dark:bg-slate-900 p-5 md:p-8 text-center dark:border-slate-800 space-y-3.5'>
        <h3 className='text-base md:text-xl font-bold text-slate-900 dark:text-white'>
          Can&apos;t find what you&apos;re looking for?
        </h3>
        <p className='text-xs text-slate-600 dark:text-slate-400 max-w-lg mx-auto'>
          {meta.supportCopy}
        </p>

        <div className='flex flex-wrap items-center justify-center gap-4 md:gap-6 text-xs font-semibold py-1'>
          <div className='flex items-center gap-1.5'>
            <span className='text-slate-500 dark:text-slate-400'>Email:</span>
            <a
              href='mailto:er.bhavik5202@gmail.com'
              className='text-indigo-600 dark:text-indigo-400 font-bold hover:underline'
            >
              er.bhavik5202@gmail.com
            </a>
          </div>

          <div className='flex items-center gap-1.5'>
            <span className='text-slate-500 dark:text-slate-400'>
              Helpline:
            </span>
            <a
              href='tel:6353712057'
              className='text-slate-900 dark:text-white font-bold hover:text-indigo-600'
            >
              6353712057
            </a>
          </div>
        </div>

        <div>
          <button
            type='button'
            onClick={() => navigate('/contact')}
            className='no-touch-target rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-indigo-700'
          >
            Contact Support Form
          </button>
        </div>
      </div>
    </div>
  );
});

HelpCenter.displayName = 'HelpCenter';

export default HelpCenter;
