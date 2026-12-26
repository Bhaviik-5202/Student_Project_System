import { Link } from 'react-router-dom';
import { Shield, Mail } from 'lucide-react';
import PageHeader from '../../common/PageHeader';

const PrivacyPolicy = () => {
  return (
    <div className='sps-public-page space-y-6 animate-fade-in pt-4 pb-12 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8'>
      <PageHeader
        title='Privacy Policy'
        subtitle='How the Student Project Management System (SPS Academic) collects, stores, protects, and deletes account and academic data.'
        icon={Shield}
      />

      <div className='rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6 text-xs sm:text-sm leading-relaxed text-slate-700 dark:text-slate-300 shadow-xs'>
        <p className='text-xs text-slate-500 dark:text-slate-400'>
          <strong>Application:</strong> SPS Academic (Android package:{' '}
          <code>com.bhavik.sps</code>) &nbsp;|&nbsp;{' '}
          <strong>Last Updated:</strong> December 26, 2026
        </p>

        <section className='space-y-2 border-b border-slate-100 dark:border-slate-800 pb-4'>
          <h2 className='text-base font-extrabold text-slate-900 dark:text-white'>
            1. Information We Collect
          </h2>
          <p>
            SPS collects only the account, academic, and operational information
            provided directly by users and institutional administrators:
          </p>
          <ul className='list-disc list-inside space-y-1 text-slate-600 dark:text-slate-400'>
            <li>
              <strong>Account &amp; Authentication:</strong> Full name, email
              address, salted bcrypt password hash (never plaintext), role,
              account status, session version counter, and temporary email OTP
              verification hashes.
            </li>
            <li>
              <strong>Students:</strong> Department, year, semester, academic
              year, automatically assigned unique Enrollment Number (
              <code>YY + DEPT + SEQ</code>), optional phone number and bio,
              assigned projects, and grades.
            </li>
            <li>
              <strong>Faculty &amp; Staff:</strong> Department, designation,
              qualification, specialization, joining date, backend-assigned
              Faculty ID, and optional phone number.
            </li>
            <li>
              <strong>Administrators:</strong> Full name, email address,
              administrator identifier, configuration updates, and
              administrative audit activity.
            </li>
            <li>
              <strong>Academic Content &amp; Files:</strong> Project proposals,
              milestones, timelines, reviews, meetings, shared resources,
              uploaded documents or links, in-app notifications, and
              feedback/contact inquiries.
            </li>
            <li>
              <strong>Security &amp; Operational Logs:</strong> Audit logs,
              personal activity entries, and IP addresses recorded for security
              auditing and account deletion requests.
            </li>
            <li>
              <strong>Local Device Preferences (Android):</strong> Theme mode (
              <code>light</code>, <code>dark</code>, or <code>system</code>)
              stored in AsyncStorage, plus network connectivity checks via
              NetInfo.
            </li>
          </ul>
          <p className='text-slate-600 dark:text-slate-400'>
            SPS does not collect GPS location, contacts, SMS/call logs, health
            data, microphone audio, or financial/payment card information.
          </p>
        </section>

        <section className='space-y-2 border-b border-slate-100 dark:border-slate-800 pb-4'>
          <h2 className='text-base font-extrabold text-slate-900 dark:text-white'>
            2. Account &amp; Academic Information
          </h2>
          <p>
            Students cannot self-modify locked institutional fields (department,
            semester, academic year, or enrollment number). Unique enrollment
            numbers and faculty IDs are generated on the backend to maintain
            record integrity and are never reused after account deletion.
          </p>
        </section>

        <section className='space-y-2 border-b border-slate-100 dark:border-slate-800 pb-4'>
          <h2 className='text-base font-extrabold text-slate-900 dark:text-white'>
            3. Infrastructure, Service Providers &amp; Storage
          </h2>
          <p>
            SPS uses the following infrastructure and service providers solely
            to operate the platform — never for advertising, profiling, or data
            resale:
          </p>
          <ul className='list-disc list-inside space-y-1 text-slate-600 dark:text-slate-400'>
            <li>
              <strong>MongoDB Atlas:</strong> Cloud database storing account and
              academic records.
            </li>
            <li>
              <strong>Render:</strong> Hosts the Node.js / Express REST API (
              <code>https://student-project-system-py2b.onrender.com/api/v1</code>
              ).
            </li>
            <li>
              <strong>Vercel:</strong> Hosts the React web portal (
              <code>https://student-project-system-beta.vercel.app</code>).
            </li>
            <li>
              <strong>Transactional Email Providers:</strong> Depending on
              server configuration, OTP codes, password resets, and deletion
              notices are dispatched via Brevo REST API, Resend REST API, and/or
              Nodemailer SMTP.
            </li>
            <li>
              <strong>File Attachments:</strong> Uploaded project and resource
              attachments are stored in configured server storage alongside
              database metadata.
            </li>
            <li>
              <strong>Web Portal Only:</strong> Google Fonts and Font Awesome
              CSS CDN are loaded in web browsers only (not inside the native
              Android app).
            </li>
          </ul>
          <p className='text-slate-600 dark:text-slate-400'>
            SPS embeds no third-party advertising SDKs, in-app purchase SDKs, or
            behavioral analytics trackers.
          </p>
        </section>

        <section className='space-y-2 border-b border-slate-100 dark:border-slate-800 pb-4'>
          <h2 className='text-base font-extrabold text-slate-900 dark:text-white'>
            4. Authentication, Security &amp; On-Device Permissions
          </h2>
          <p>
            Passwords are stored exclusively as salted <code>bcrypt</code>{' '}
            hashes. Production API traffic uses HTTPS/TLS, and Android release
            builds disable cleartext HTTP traffic. Signed JWT sessions are
            validated against a server-side <code>tokenVersion</code> counter
            and stored on Android using hardware-backed{' '}
            <code>expo-secure-store</code> (
            <code>WHEN_UNLOCKED_THIS_DEVICE_ONLY</code>).
          </p>
          <p className='text-slate-600 dark:text-slate-400'>
            On Android, document uploads use the system document picker (
            <code>expo-document-picker</code>), resource downloads and sharing
            use app storage and system share sheets (
            <code>expo-file-system</code>, <code>expo-sharing</code>), and local
            academic alerts use <code>POST_NOTIFICATIONS</code>. Legacy broad
            storage permissions, microphone access (<code>RECORD_AUDIO</code>),
            camera access (<code>CAMERA</code>), and overlay permissions (
            <code>SYSTEM_ALERT_WINDOW</code>) are blocked in app configuration.
          </p>
        </section>

        <section className='space-y-2 border-b border-slate-100 dark:border-slate-800 pb-4'>
          <h2 className='text-base font-extrabold text-slate-900 dark:text-white'>
            5. Role-Based Access &amp; Data Sharing
          </h2>
          <p>
            SPS does not sell personal data. Access is strictly enforced by
            backend API role checks:
          </p>
          <ul className='list-disc list-inside space-y-1 text-slate-600 dark:text-slate-400'>
            <li>
              <strong>Students:</strong> View only their assigned projects, team
              details, meetings, timelines, notifications, and shared resources,
              and submit reviews.
            </li>
            <li>
              <strong>Faculty Guides:</strong> View assigned projects, attach
              files and reviews, manage timelines, browse a read-only student
              directory, and view meetings and shared resources. Faculty do not
              have access to the Staff Directory or user, project, or meeting
              administration.
            </li>
            <li>
              <strong>Administrators:</strong> Provision faculty and student
              accounts, manage projects, meetings, resources, backups, system
              settings, audit logs, and review account deletion requests.
            </li>
          </ul>
        </section>

        <section className='space-y-2 border-b border-slate-100 dark:border-slate-800 pb-4'>
          <h2 className='text-base font-extrabold text-slate-900 dark:text-white'>
            6. Permanent Account Deletion &amp; Data Retention
          </h2>
          <p>
            Users may request permanent account deletion inside the app (
            <em>Profile → Delete Account</em>) or on the web without installing
            the app at{' '}
            <Link
              to='/delete-account'
              className='font-semibold text-indigo-600 underline dark:text-indigo-400'
            >
              /delete-account
            </Link>
            . Requests require identity verification (current password in-app;
            current password or 6-digit email OTP on the web) and typing{' '}
            <code>DELETE</code>. Administrators receive a real-time alert to
            review the request, users may cancel while status is pending, and
            pending requests automatically execute permanent database removal (
            <strong>hard delete</strong>) after <strong>7 days</strong> if not
            processed earlier.
          </p>
          <p className='text-slate-600 dark:text-slate-400'>
            Upon execution, active JWT sessions are immediately invalidated via{' '}
            <code>tokenVersion</code>. Account records, OTPs, notifications,
            personal activities, draft resources, solo meetings, and solo
            draft/proposed/rejected projects are deleted, and PII inside the
            completed deletion request is scrubbed. Shared collaborative team
            projects, shared meetings, active shared resources, and
            institutional reports remain unlinked/anonymized for academic
            continuity. Security audit logs retain anonymized records with
            plaintext email addresses replaced by a non-reversible SHA-256
            prefix.
          </p>
        </section>

        <section className='space-y-2 border-b border-slate-100 dark:border-slate-800 pb-4'>
          <h2 className='text-base font-extrabold text-slate-900 dark:text-white'>
            7. User Privacy Rights &amp; Target Audience
          </h2>
          <p>
            SPS Academic is intended for college/university students, faculty
            members, and academic administrators (ages 16+) and is not directed
            at children under 13. Users may view their profile data, update
            editable fields (such as name, phone, and bio), manage notification
            preferences, change passwords, cancel pending deletion requests, and
            contact support regarding institutional record corrections.
          </p>
        </section>

        <section className='space-y-2'>
          <h2 className='text-base font-extrabold text-slate-900 dark:text-white'>
            Support Contact
          </h2>
          <p className='text-slate-600 dark:text-slate-400'>
            For privacy questions, record corrections, or deletion assistance,
            contact us by email:
          </p>
          <div className='flex flex-wrap gap-4 font-bold'>
            <a
              href='mailto:er.bhavik5202@gmail.com'
              className='inline-flex items-center gap-1.5 text-indigo-600 hover:underline dark:text-indigo-400'
            >
              <Mail className='h-4 w-4' /> er.bhavik5202@gmail.com
            </a>
          </div>
        </section>
      </div>
    </div>
  );
};

export default PrivacyPolicy;
