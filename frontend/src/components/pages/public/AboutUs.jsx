import { memo } from 'react';
import PageHeader from '../../common/PageHeader';
import {
  Info,
  Target,
  Users,
  FolderKanban,
  CalendarDays,
  BookOpen,
  ShieldCheck,
  BarChart3,
  Mail,
  Phone,
} from 'lucide-react';

const WORKFLOW_HIGHLIGHTS = [
  {
    title: 'Project Management',
    description:
      'Submit proposals, organize project codes and categories, assign student teams, and manage lifecycles from planning through completion.',
    icon: FolderKanban,
    color: 'text-blue-600 bg-blue-50 dark:bg-blue-950/50 dark:text-blue-400',
  },
  {
    title: 'Student–Faculty Collaboration',
    description:
      'Assign faculty guides, exchange structured evaluation reviews, and coordinate team progress with clear role-based responsibilities.',
    icon: Users,
    color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 dark:text-emerald-400',
  },
  {
    title: 'Project Tracking & Milestones',
    description:
      'Track project timelines, milestones, deadlines, and completion percentages accurately across each academic semester.',
    icon: Target,
    color: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 dark:text-indigo-400',
  },
  {
    title: 'Meetings & Schedules',
    description:
      'Schedule reviews, browse Month/Week/Day calendars, record notes and outcomes, and confirm student attendance.',
    icon: CalendarDays,
    color: 'text-purple-600 bg-purple-50 dark:bg-purple-950/50 dark:text-purple-400',
  },
  {
    title: 'Resource Library',
    description:
      'Centralized academic templates, documentation guidelines, reference files, and project attachments with configurable upload limits.',
    icon: BookOpen,
    color: 'text-amber-600 bg-amber-50 dark:bg-amber-950/50 dark:text-amber-400',
  },
  {
    title: 'Reports & Role Security',
    description:
      'Role-scoped dashboards, audit logs, real database snapshots, and live CSV/summary reporting for authorized faculty and administrators.',
    icon: BarChart3,
    color: 'text-rose-600 bg-rose-50 dark:bg-rose-950/50 dark:text-rose-400',
  },
];

const AboutUs = memo(() => {
  return (
    <div className='sps-public-page w-full space-y-6 animate-fade-in pt-0 pb-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'>
      <PageHeader
        title='About Student Project Management System'
        subtitle='Unified academic workflow for proposals, team collaboration, guide allocation, meetings, and project tracking.'
        icon={Info}
      />

      <section className='rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-3 shadow-xs'>
        <h2 className='text-lg font-extrabold text-slate-900 dark:text-white'>
          Purpose of SPS
        </h2>
        <p className='text-sm leading-relaxed text-slate-600 dark:text-slate-300'>
          The Student Project Management System (SPS) brings together Administrators, Faculty Guides,
          and Students inside one structured workspace for academic project delivery. Rather than
          scattering proposals, team rosters, meeting notes, templates, and evaluation feedback
          across disconnected spreadsheets and chat groups, SPS keeps every stage connected to the
          correct academic term, enrollment record, and role.
        </p>
      </section>

      <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5'>
        {WORKFLOW_HIGHLIGHTS.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className='rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3 shadow-xs'
            >
              <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${item.color}`}>
                <Icon className='h-5 w-5' aria-hidden='true' />
              </div>
              <h3 className='text-base font-bold text-slate-900 dark:text-white'>
                {item.title}
              </h3>
              <p className='text-xs sm:text-[13px] leading-relaxed text-slate-600 dark:text-slate-400'>
                {item.description}
              </p>
            </div>
          );
        })}
      </div>

      <section className='rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3 shadow-xs'>
        <div className='flex items-center gap-2 text-indigo-600 dark:text-indigo-400'>
          <ShieldCheck className='h-5 w-5' />
          <h2 className='text-base font-bold text-slate-900 dark:text-white'>
            Support Desk
          </h2>
        </div>
        <p className='text-xs sm:text-sm text-slate-600 dark:text-slate-400'>
          Need assistance with your account, enrollment number, or academic workflow? Reach out directly:
        </p>
        <div className='flex flex-wrap gap-4 text-xs sm:text-sm font-bold'>
          <a
            href='mailto:er.bhavik5202@gmail.com'
            className='inline-flex items-center gap-1.5 text-indigo-600 hover:underline dark:text-indigo-400'
          >
            <Mail className='h-4 w-4' /> er.bhavik5202@gmail.com
          </a>
          <a
            href='tel:1234567890'
            className='inline-flex items-center gap-1.5 text-indigo-600 hover:underline dark:text-indigo-400'
          >
            <Phone className='h-4 w-4' /> 1234567890
          </a>
        </div>
      </section>
    </div>
  );
});

AboutUs.displayName = 'AboutUs';
export default AboutUs;
