import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  KeyRound,
  Loader2,
  Mail,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import PageHeader from '../../common/PageHeader';
import authService from '../../../services/authService';

const DeleteAccount = () => {
  const [method, setMethod] = useState('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [reason, setReason] = useState('');
  const [confirmationText, setConfirmationText] = useState('');
  const [acknowledged, setAcknowledged] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [statusLoading, setStatusLoading] = useState(false);
  const [cancelLoading, setCancelLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [requestRecord, setRequestRecord] = useState(null);

  const handleSendOtp = async () => {
    if (!email.trim()) {
      setFeedback({ type: 'error', text: 'Please enter your account email address.' });
      return;
    }
    setSendingOtp(true);
    setFeedback(null);
    const res = await authService.sendPublicDeletionOtp(email.trim());
    setSendingOtp(false);
    if (res.success) {
      setOtpSent(true);
      setFeedback({
        type: 'info',
        text:
          res.message ||
          'If a non-admin account exists for that email, a 6-digit verification code has been sent.',
      });
      toast.success('Verification code sent if account exists.');
    } else {
      setFeedback({ type: 'error', text: res.message || 'Could not send OTP.' });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback(null);

    if (!email.trim()) {
      setFeedback({ type: 'error', text: 'Please enter your email address.' });
      return;
    }
    if (method === 'password' && !password) {
      setFeedback({ type: 'error', text: 'Please enter your account password.' });
      return;
    }
    if (method === 'otp' && otp.trim().length !== 6) {
      setFeedback({ type: 'error', text: 'Please enter the 6-digit email verification code.' });
      return;
    }
    if (!acknowledged) {
      setFeedback({
        type: 'error',
        text: 'Please confirm that you understand permanent account deletion cannot be undone.',
      });
      return;
    }
    if (confirmationText.trim().toUpperCase() !== 'DELETE') {
      setFeedback({
        type: 'error',
        text: 'Type DELETE exactly in the confirmation box to proceed.',
      });
      return;
    }

    setLoading(true);
    const res = await authService.submitPublicDeletionRequest({
      email: email.trim(),
      password: method === 'password' ? password : '',
      otp: method === 'otp' ? otp.trim() : '',
      confirmationText: confirmationText.trim(),
      reason: reason.trim(),
    });
    setLoading(false);

    if (res.success) {
      setRequestRecord(res.data?.request || null);
      setConfirmationText('');
      setAcknowledged(false);
      setFeedback({ type: 'success', text: res.message });
      toast.success('Deletion request submitted.');
    } else {
      if (res.data?.request) {
        setRequestRecord(res.data.request);
      }
      setFeedback({ type: 'error', text: res.message });
    }
  };

  const handleCheckStatus = async () => {
    if (!email.trim()) {
      setFeedback({ type: 'error', text: 'Enter your email to check status.' });
      return;
    }
    setStatusLoading(true);
    setFeedback(null);
    const res = await authService.checkPublicDeletionStatus({
      email: email.trim(),
      password: method === 'password' ? password : '',
      otp: method === 'otp' ? otp.trim() : '',
    });
    setStatusLoading(false);
    if (res.success) {
      const pending = res.data?.pendingRequest || res.data?.latestRequest || null;
      setRequestRecord(pending);
      setFeedback({
        type: 'info',
        text: pending
          ? `Current deletion request status: ${pending.status.toUpperCase()}`
          : 'No active account deletion request was found for this account.',
      });
    } else {
      setFeedback({ type: 'error', text: res.message });
    }
  };

  const handleCancelRequest = async () => {
    setCancelLoading(true);
    setFeedback(null);
    const res = await authService.cancelPublicDeletionRequest({
      email: email.trim(),
      password: method === 'password' ? password : '',
      otp: method === 'otp' ? otp.trim() : '',
    });
    setCancelLoading(false);
    if (res.success) {
      setRequestRecord(res.data?.request || null);
      setFeedback({
        type: 'success',
        text: 'Your pending deletion request has been cancelled. Your account remains active.',
      });
      toast.success('Deletion request cancelled.');
    } else {
      setFeedback({ type: 'error', text: res.message });
    }
  };

  return (
    <div className='sps-public-page mx-auto max-w-3xl space-y-6 px-4 pt-6 pb-12 sm:px-6 animate-fade-in'>
      <PageHeader
        title='Delete Account'
        subtitle='Submit or manage a permanent account deletion request without installing the app.'
        icon={Trash2}
      />

      {/* Disclosure Card */}
      <div className='rounded-2xl border border-rose-200 bg-rose-50/80 p-5 text-xs leading-relaxed text-rose-900 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-100'>
        <div className='flex items-start gap-3'>
          <AlertTriangle className='mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400' />
          <div className='space-y-2'>
            <p className='text-sm font-bold text-rose-800 dark:text-rose-200'>
              Permanent Deletion Notice &amp; 7-Day Processing Guarantee
            </p>
            <ul className='list-disc space-y-1 pl-4'>
              <li>
                <strong>Permanently deleted:</strong> Your user account, login credentials, active
                sessions, Student/Staff profile, notifications, personal activity logs, pending
                OTPs, draft resources, solo meetings, and solo draft/proposed projects.
              </li>
              <li>
                <strong>Anonymized / retained for legal &amp; academic integrity:</strong>{' '}
                Shared team projects, shared institutional resources, and generated reports remain
                available with your user identity unlinked. Anonymized security audit records
                (plaintext email replaced by a non-reversible SHA-256 reference) are retained for
                security and compliance.
              </li>
              <li>
                <strong>Processing timeframe:</strong> An administrator is notified immediately.
                If not finalized sooner, your account is{' '}
                <strong>automatically and permanently deleted after 7 days</strong>. You may cancel
                any time before completion.
              </li>
              <li>
                Administrator accounts cannot be deleted via this public self-service form.
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-xs font-medium ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950/30 dark:text-emerald-200'
              : feedback.type === 'error'
                ? 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-200'
                : 'border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-500/30 dark:bg-blue-950/30 dark:text-blue-200'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className='mt-0.5 h-4 w-4 shrink-0' />
          ) : feedback.type === 'error' ? (
            <XCircle className='mt-0.5 h-4 w-4 shrink-0' />
          ) : (
            <Clock className='mt-0.5 h-4 w-4 shrink-0' />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Active Request Status Card */}
      {requestRecord && (
        <div className='rounded-2xl border border-amber-200 bg-amber-50/70 p-5 dark:border-amber-500/30 dark:bg-amber-950/20'>
          <div className='flex flex-wrap items-center justify-between gap-2'>
            <div>
              <p className='text-sm font-bold text-slate-900 dark:text-white'>
                Deletion Request Status:{' '}
                <span className='uppercase text-amber-700 dark:text-amber-300'>
                  {requestRecord.status}
                </span>
              </p>
              {requestRecord.requestedAt && (
                <p className='mt-1 text-xs text-slate-600 dark:text-slate-300'>
                  Requested: {new Date(requestRecord.requestedAt).toLocaleString()}
                </p>
              )}
              {requestRecord.status === 'pending' && requestRecord.scheduledDeletionAt && (
                <p className='mt-0.5 text-xs font-semibold text-rose-700 dark:text-rose-300'>
                  Scheduled permanent deletion:{' '}
                  {new Date(requestRecord.scheduledDeletionAt).toLocaleString()}
                </p>
              )}
            </div>
            {requestRecord.status === 'pending' && (
              <button
                type='button'
                onClick={handleCancelRequest}
                disabled={cancelLoading}
                className='no-touch-target inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              >
                {cancelLoading && <Loader2 className='h-3.5 w-3.5 animate-spin' />}
                Cancel Request
              </button>
            )}
          </div>
        </div>
      )}

      {/* Verification & Submission Form */}
      <form
        onSubmit={handleSubmit}
        className='space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6'
      >
        <div className='flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800'>
          <ShieldCheck className='h-4.5 w-4.5 text-indigo-600 dark:text-indigo-400' />
          <h2 className='text-sm font-bold text-slate-900 dark:text-white'>
            Verify Your Identity
          </h2>
        </div>

        {/* Method Toggle */}
        <div className='grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1 dark:bg-slate-800'>
          <button
            type='button'
            onClick={() => setMethod('password')}
            className={`no-touch-target flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-colors ${
              method === 'password'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <KeyRound className='h-3.5 w-3.5' />
            Password
          </button>
          <button
            type='button'
            onClick={() => setMethod('otp')}
            className={`no-touch-target flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-colors ${
              method === 'otp'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Mail className='h-3.5 w-3.5' />
            Email OTP
          </button>
        </div>

        <div className='space-y-1.5'>
          <label className='block text-xs font-semibold text-slate-700 dark:text-slate-300'>
            Registered Email Address
          </label>
          <input
            type='email'
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder='name@institution.edu'
            className='w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white'
          />
        </div>

        {method === 'password' ? (
          <div className='space-y-1.5'>
            <label className='block text-xs font-semibold text-slate-700 dark:text-slate-300'>
              Current Password
            </label>
            <input
              type='password'
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder='Enter your password'
              className='w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white'
            />
          </div>
        ) : (
          <div className='space-y-2'>
            <div className='flex flex-col gap-2 sm:flex-row'>
              <input
                type='text'
                inputMode='numeric'
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                placeholder='6-digit verification code'
                className='flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm tracking-widest text-slate-900 outline-none focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white'
              />
              <button
                type='button'
                onClick={handleSendOtp}
                disabled={sendingOtp}
                className='no-touch-target inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-60'
              >
                {sendingOtp && <Loader2 className='h-3.5 w-3.5 animate-spin' />}
                {otpSent ? 'Resend Code' : 'Send Code'}
              </button>
            </div>
          </div>
        )}

        <div className='space-y-1.5'>
          <label className='block text-xs font-semibold text-slate-700 dark:text-slate-300'>
            Reason (optional)
          </label>
          <textarea
            rows={2}
            maxLength={500}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder='Optional feedback about why you are deleting your account'
            className='w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white'
          />
        </div>

        <label className='sps-inline-label flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300'>
          <input
            type='checkbox'
            checked={acknowledged}
            onChange={(e) => setAcknowledged(e.target.checked)}
            className='mt-0.5 h-4 w-4 rounded border-slate-300 text-rose-600 focus:ring-rose-500'
          />
          <span>
            I understand that permanent account deletion cannot be undone once processed and all
            active login sessions will be invalidated.
          </span>
        </label>

        <div className='space-y-1.5'>
          <label className='block text-xs font-semibold text-slate-700 dark:text-slate-300'>
            Type <span className='font-mono font-bold text-rose-600'>DELETE</span> to confirm
          </label>
          <input
            type='text'
            value={confirmationText}
            onChange={(e) => setConfirmationText(e.target.value)}
            placeholder='DELETE'
            className='w-full rounded-xl border border-rose-200 bg-rose-50/40 px-3.5 py-2.5 font-mono text-sm text-slate-900 outline-none focus:border-rose-500 focus:bg-white dark:border-rose-500/40 dark:bg-rose-950/20 dark:text-white'
          />
        </div>

        <div className='flex flex-col gap-2.5 pt-2 sm:flex-row sm:items-center sm:justify-between'>
          <button
            type='button'
            onClick={handleCheckStatus}
            disabled={statusLoading}
            className='no-touch-target inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
          >
            {statusLoading && <Loader2 className='h-3.5 w-3.5 animate-spin' />}
            Check Existing Request
          </button>

          <button
            type='submit'
            disabled={loading}
            className='no-touch-target inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-60'
          >
            {loading ? (
              <Loader2 className='h-4 w-4 animate-spin' />
            ) : (
              <Trash2 className='h-4 w-4' />
            )}
            Request Permanent Deletion
          </button>
        </div>
      </form>

      <div className='flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400'>
        <Link to='/privacy' className='font-semibold text-indigo-600 hover:underline dark:text-indigo-400'>
          Read Privacy Policy
        </Link>
        <span>Support: er.bhavik5202@gmail.com</span>
      </div>
    </div>
  );
};

export default DeleteAccount;
