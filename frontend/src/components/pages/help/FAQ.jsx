import { memo, useState, useEffect, useCallback, useMemo } from 'react';
import { HelpCircle, ChevronDown } from 'lucide-react';
import PageHeader from '../../common/PageHeader';
import api from '../../../utils/api';
import { useAuth } from '../../../hooks/useAuth';
import {
  getHelpAudience,
  getRoleFaqs,
  getAudienceMeta,
} from './roleHelpContent';

const FAQ = memo(() => {
  const { user } = useAuth();
  const audience = getHelpAudience(user);
  const meta = getAudienceMeta(audience);

  const [activeKey, setActiveKey] = useState(null);
  const [apiFaqs, setApiFaqs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFaqs = async () => {
      try {
        const response = await api.get('/help/overview');
        if (response?.success && response?.data) {
          const rawFaqs = response.data.faqs || [];
          setApiFaqs(Array.isArray(rawFaqs) ? rawFaqs : []);
        }
      } catch (error) {
        console.error('Failed to fetch FAQs', error);
      } finally {
        setLoading(false);
      }
    };
    fetchFaqs();
  }, []);

  const groupedFaqs = useMemo(() => {
    const filtered = getRoleFaqs(apiFaqs, audience);
    return Object.values(
      filtered.reduce((acc, curr) => {
        const cat = curr.category || 'General';
        if (!acc[cat]) acc[cat] = { category: cat, questions: [] };
        acc[cat].questions.push(curr);
        return acc;
      }, {})
    );
  }, [apiFaqs, audience]);

  const toggleFAQ = useCallback((key) => {
    setActiveKey((prev) => (prev === key ? null : key));
  }, []);

  return (
    <div className='space-y-4 md:space-y-6 animate-fade-in pt-0 pb-6'>
      <PageHeader
        title='Frequently Asked Questions'
        subtitle={meta.faqSubtitle}
        icon={HelpCircle}
        badge={meta.badge}
      />

      <div className='w-full space-y-5 md:space-y-7'>
        {loading ? (
          <div className='rounded-2xl border border-slate-200 bg-white py-12 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400'>
            Loading FAQs...
          </div>
        ) : groupedFaqs.length === 0 ? (
          <div className='rounded-2xl border border-dashed border-slate-300 bg-white py-12 text-center text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400'>
            No FAQs available.
          </div>
        ) : (
          groupedFaqs.map((section) => (
            <div key={section.category} className='space-y-2.5'>
              <h2 className='text-sm md:text-lg font-bold text-slate-900 dark:text-white px-0.5'>
                {section.category}
              </h2>
              <div className='space-y-2'>
                {section.questions.map((faq, faqIndex) => {
                  const key = `${section.category}-${faq.id || faq._id || faqIndex}`;
                  const isOpen = activeKey === key;
                  return (
                    <div
                      key={key}
                      className='overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900'
                    >
                      <button
                        type='button'
                        onClick={() => toggleFAQ(key)}
                        className='no-touch-target flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      >
                        <span className='text-xs sm:text-sm font-semibold text-slate-900 dark:text-white leading-snug'>
                          {faq.q || faq.question}
                        </span>
                        <ChevronDown
                          size={16}
                          className={`shrink-0 text-slate-400 transition-transform duration-200 ${
                            isOpen ? 'rotate-180 text-indigo-600' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className='border-t border-slate-100 bg-slate-50/70 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/40'>
                          <p className='text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-300'>
                            {faq.a || faq.answer}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
});

FAQ.displayName = 'FAQ';

export default FAQ;
