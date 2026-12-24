import { Link } from 'react-router-dom';
import { Shield, Mail, Phone } from 'lucide-react';
import PageHeader from '../../common/PageHeader';

const PrivacyPolicy = () => {
  return (
    <div className='sps-public-page space-y-6 animate-fade-in pt-4 pb-12 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8'>
      <PageHeader
        title='Privacy Policy'
        subtitle='How the Student Project Management System collects, stores, protects, and deletes account and academic data.'
        icon={Shield}
      />

      <div className='rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6 text-xs sm:text-sm leading-relaxed text-slate-700 dark:text-slate-300 shadow-xs'>
        <section className='space-y-2 border-b border-slate-100 dark:border-slate-800 pb-4'>
          <h2 className='text-base font-extrabold text-slate-900 dark:text-white'>
            1. Information Collected
          </h2>
          <p>SPS collects information provided directly by users and institutional administrators:</p>
          <ul className='list-disc list-inside space-y-1 text-slate-600 dark:text-slate-400'>
            <li><strong>Students:</strong> Full name, email, phone number, department, semester, academic year, automatically assigned enrollment number, project submissions, meeting attendance, and reviews.</li>
            <li><strong>Faculty:</strong> Full name, email, phone number, department, designation, qualification, specialization, faculty ID, guided projects, meetings, and evaluation reviews.</li>
            <li><strong>Administrators:</strong> Name, email, admin identifier, system configuration changes, and administrative audit activity.</li>
          </ul>
        </section>

        <section className='space-y-2 border-b border-slate-100 dark:border-slate-800 pb-4'>
          <h2 className='text-base font-extrabold text-slate-900 dark:text-white'>
            2. Account &amp; Academic Information
          </h2>
          <p>
            Students cannot self-modify locked institutional fields (department, semester, academic year, or enrollment number). Unique enrollment numbers and faculty IDs are generated on the backend to maintain record integrity.
          </p>
        </section>

        <section className='space-y-2 border-b border-slate-100 dark:border-slate-800 pb-4'>
          <h2 className='text-base font-extrabold text-slate-900 dark:text-white'>
            3. Data Usage &amp; Storage
          </h2>
          <p>
            Collected records are stored in the platform MongoDB database and uploaded attachments are stored in configured server storage solely to operate project tracking, guide allocation, meeting scheduling, document sharing, notifications, and authorized academic reporting.
          </p>
        </section>

        <section className='space-y-2 border-b border-slate-100 dark:border-slate-800 pb-4'>
          <h2 className='text-base font-extrabold text-slate-900 dark:text-white'>
            4. Authentication &amp; Security
          </h2>
          <p>
            Passwords are stored as salted cryptographic hashes rather than plaintext. Authenticated sessions use signed JWT tokens, and on mobile devices tokens are stored using platform secure storage. Role-based checks are enforced on backend API routes.
          </p>
        </section>

        <section className='space-y-2 border-b border-slate-100 dark:border-slate-800 pb-4'>
          <h2 className='text-base font-extrabold text-slate-900 dark:text-white'>
            5. Data Sharing &amp; Access Permissions
          </h2>
          <p>
            SPS does not sell personal data. Within the system, access is scoped by role: Students see only their assigned projects, meetings, timelines, and shared resources; Faculty see guided projects, assigned timelines, student/staff directories, and meetings; Administrators manage platform configuration, user accounts, audit logs, and backups.
          </p>
        </section>

        <section className='space-y-2 border-b border-slate-100 dark:border-slate-800 pb-4'>
          <h2 className='text-base font-extrabold text-slate-900 dark:text-white'>
            6. Account Deletion Requests
          </h2>
          <p>
            Student and Faculty accounts may request permanent deletion from <em>Settings → Account → Delete Account</em> or via{' '}
            <Link to='/delete-account' className='font-semibold text-indigo-600 underline dark:text-indigo-400'>
              /delete-account
            </Link>{' '}
            without installing the mobile app. Requests notify an Administrator for review, can be cancelled while pending, and are automatically completed after 7 days if not processed earlier. Collaborative team projects, active shared resources, and anonymized audit logs may remain unlinked to preserve institutional continuity.
          </p>
        </section>

        <section className='space-y-2 border-b border-slate-100 dark:border-slate-800 pb-4'>
          <h2 className='text-base font-extrabold text-slate-900 dark:text-white'>
            7. User Privacy Rights
          </h2>
          <p>
            Users may view their personal profile data, update editable fields (such as name, phone, and bio), manage notification preferences, change passwords, cancel pending deletion requests, and contact support regarding record corrections.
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

export default PrivacyPolicy;
