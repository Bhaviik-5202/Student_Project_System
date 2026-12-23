import { Link } from 'react-router-dom';
import { Shield } from 'lucide-react';
import PageHeader from '../../common/PageHeader';

const PrivacyPolicy = () => {
  return (
    <div className='sps-public-page space-y-8 animate-fade-in pt-6 pb-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'>
      <PageHeader
        title='Privacy Policy'
        subtitle='How we collect, protect, retain, and permanently delete academic user data.'
        icon={Shield}
      />

      <div className='rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 space-y-6 text-xs leading-relaxed text-slate-700 dark:text-slate-300 shadow-sm'>
        <div className='space-y-2 border-b border-slate-100 dark:border-slate-800 pb-4'>
          <h2 className='text-lg font-bold text-slate-900 dark:text-white'>
            1. Institutional Data Privacy Commitment
          </h2>
          <p>
            Student Project System is committed to safeguarding the privacy and
            integrity of student records, project deliverables, and faculty
            evaluation metrics in accordance with educational data protection
            standards.
          </p>
        </div>

        <div className='space-y-2 border-b border-slate-100 dark:border-slate-800 pb-4'>
          <h2 className='text-lg font-bold text-slate-900 dark:text-white'>
            2. Information Collected
          </h2>
          <ul className='list-disc list-inside space-y-1 text-slate-600 dark:text-slate-400'>
            <li>
              Personal Identifiers: Full Name, Institutional Email, Phone
              Number.
            </li>
            <li>
              Academic Profiles: Department, Academic Year, Enrolled Courses,
              Role Assignments.
            </li>
            <li>
              Project Artifacts: Proposal Descriptions, Uploaded Resource
              Documents, GitHub Repository URLs.
            </li>
          </ul>
        </div>

        <div className='space-y-2 border-b border-slate-100 dark:border-slate-800 pb-4'>
          <h2 className='text-lg font-bold text-slate-900 dark:text-white'>
            3. How Information is Used
          </h2>
          <p>
            Data collected is exclusively utilized for academic governance,
            project tracking, faculty allocation, evaluation rubrics generation,
            and system communications.
          </p>
        </div>

        <div className='space-y-2 border-b border-slate-100 dark:border-slate-800 pb-4'>
          <h2 className='text-lg font-bold text-slate-900 dark:text-white'>
            4. Data Protection &amp; Security
          </h2>
          <p>
            All user credentials and sensitive records are protected with
            industry-standard encryption, tokenized authentication, and strict
            Role-Based Access Control (RBAC).
          </p>
        </div>

        <div className='space-y-2'>
          <h2 className='text-lg font-bold text-slate-900 dark:text-white'>
            5. Permanent Account Deletion &amp; Data Retention
          </h2>
          <p>
            Student and Faculty users can request permanent deletion of their
            account at any time:
          </p>
          <ul className='list-disc list-inside space-y-1 text-slate-600 dark:text-slate-400'>
            <li>
              <strong>In-App / Web Dashboard:</strong> Open{' '}
              <em>Application Settings → Account → Delete Account</em>, verify
              your password, and type <code>DELETE</code>.
            </li>
            <li>
              <strong>Without Installing the App:</strong> Submit a request at{' '}
              <Link
                to='/delete-account'
                className='font-semibold text-indigo-600 underline dark:text-indigo-400'
              >
                /delete-account
              </Link>{' '}
              using your password or a 6-digit email verification code.
            </li>
            <li>
              <strong>Processing Timeframe:</strong> An administrator is notified
              immediately to review and confirm deletion. You may cancel your
              request while it is pending. If not confirmed sooner, pending
              requests are{' '}
              <strong>automatically and permanently deleted after 7 days</strong>.
            </li>
            <li>
              <strong>What Is Permanently Deleted:</strong> Your user account,
              password hash, active login sessions (immediately invalidated),
              Student/Staff profile, notifications, personal activity entries,
              pending OTPs, draft resources, solo meetings, and solo
              draft/proposed projects.
            </li>
            <li>
              <strong>Retention Exceptions:</strong> Collaborative team projects,
              active shared academic resources, and institutional reports are
              retained with your identity unlinked/anonymized so other team
              members and academic records remain intact. Anonymized security
              audit entries (using a non-reversible SHA-256 reference instead of
              plaintext email) are retained for security and compliance.
            </li>
            <li>
              <strong>Administrator Accounts:</strong> Institution Super Admin
              accounts cannot be deleted through self-service.
            </li>
          </ul>
          <p className='pt-1 text-slate-600 dark:text-slate-400'>
            For deletion assistance, contact{' '}
            <a
              href='mailto:er.bhavik5202@gmail.com'
              className='font-semibold text-indigo-600 underline dark:text-indigo-400'
            >
              er.bhavik5202@gmail.com
            </a>
            .
          </p>
        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicy;
