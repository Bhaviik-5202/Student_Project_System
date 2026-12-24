import { Scale, Mail, Phone } from 'lucide-react';
import PageHeader from '../../common/PageHeader';

const TermsAndConditions = () => {
  return (
    <div className='sps-public-page space-y-6 animate-fade-in pt-4 pb-12 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8'>
      <PageHeader
        title='Terms & Conditions'
        subtitle='Rules governing access, acceptable use, project submissions, and responsibilities in the Student Project Management System.'
        icon={Scale}
      />

      <div className='rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6 text-xs sm:text-sm leading-relaxed text-slate-700 dark:text-slate-300 shadow-xs'>
        <section className='space-y-2 border-b border-slate-100 dark:border-slate-800 pb-4'>
          <h2 className='text-base font-extrabold text-slate-900 dark:text-white'>
            1. User Responsibilities
          </h2>
          <p>
            Users agree to provide accurate registration and academic details, comply with institutional rules, and use only the features authorized for their assigned role (Student, Faculty, or Administrator).
          </p>
        </section>

        <section className='space-y-2 border-b border-slate-100 dark:border-slate-800 pb-4'>
          <h2 className='text-base font-extrabold text-slate-900 dark:text-white'>
            2. Account Security
          </h2>
          <p>
            Keep login credentials confidential and do not share passwords or verification codes (OTPs). Only Administrators may register Faculty accounts. Report suspected unauthorized account activity to the support desk immediately.
          </p>
        </section>

        <section className='space-y-2 border-b border-slate-100 dark:border-slate-800 pb-4'>
          <h2 className='text-base font-extrabold text-slate-900 dark:text-white'>
            3. Acceptable System Usage
          </h2>
          <p>
            Users must not attempt to bypass role permissions, probe restricted endpoints, upload prohibited or malicious files, or disrupt platform operations for other teams and faculty members.
          </p>
        </section>

        <section className='space-y-2 border-b border-slate-100 dark:border-slate-800 pb-4'>
          <h2 className='text-base font-extrabold text-slate-900 dark:text-white'>
            4. Project Submission Rules
          </h2>
          <p>
            All project titles, descriptions, repository links, milestone updates, and uploaded documents must reflect authentic team work and follow configured file size and format limits.
          </p>
        </section>

        <section className='space-y-2 border-b border-slate-100 dark:border-slate-800 pb-4'>
          <h2 className='text-base font-extrabold text-slate-900 dark:text-white'>
            5. Faculty &amp; Student Responsibilities
          </h2>
          <p>
            Students track assigned milestones, attend scheduled meetings, and submit constructive project reviews where enabled. Faculty guides review progress, manage meeting notes and outcomes, update milestones, and evaluate assigned projects accurately.
          </p>
        </section>

        <section className='space-y-2 border-b border-slate-100 dark:border-slate-800 pb-4'>
          <h2 className='text-base font-extrabold text-slate-900 dark:text-white'>
            6. Intellectual Property &amp; Project Content
          </h2>
          <p>
            Students and teams retain ownership of original work they submit, subject to applicable institutional academic policies. Users are responsible for properly attributing third-party code, media, and references.
          </p>
        </section>

        <section className='space-y-2 border-b border-slate-100 dark:border-slate-800 pb-4'>
          <h2 className='text-base font-extrabold text-slate-900 dark:text-white'>
            7. Account Suspension &amp; Termination
          </h2>
          <p>
            Administrators may deactivate or remove accounts that violate acceptable use or institutional conduct rules. Non-admin users may request permanent deletion of their own account via the Account Deletion workflow.
          </p>
        </section>

        <section className='space-y-2 border-b border-slate-100 dark:border-slate-800 pb-4'>
          <h2 className='text-base font-extrabold text-slate-900 dark:text-white'>
            8. System Availability &amp; Limitations
          </h2>
          <p>
            SPS is provided on a best-effort basis and may occasionally pause non-admin write actions during scheduled maintenance windows. Users should retain personal copies of critical academic submissions.
          </p>
        </section>

        <section className='space-y-2'>
          <h2 className='text-base font-extrabold text-slate-900 dark:text-white'>
            Support Contact
          </h2>
          <div className='flex flex-wrap gap-4 font-bold'>
            <a href='mailto:er.bhavik5202@gmail.com' className='inline-flex items-center gap-1.5 text-indigo-600 hover:underline dark:text-indigo-400'>
              <Mail className='h-4 w-4' /> er.bhavik5202@gmail.com
            </a>
            <a href='tel:1234567890' className='inline-flex items-center gap-1.5 text-indigo-600 hover:underline dark:text-indigo-400'>
              <Phone className='h-4 w-4' /> 1234567890
            </a>
          </div>
        </section>
      </div>
    </div>
  );
};

export default TermsAndConditions;
