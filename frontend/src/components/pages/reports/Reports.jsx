import React, { useState, useEffect, useCallback } from 'react';
import {
  FileText,
  Download,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import PageHeader from '../../common/PageHeader';
import SectionHeader from '../../ui/SectionHeader';
import Select from '../../ui/Select';
import Button from '../../ui/Button';
import LoadingSpinner from '../../ui/LoadingSpinner';
import ErrorState from '../../ui/ErrorState';
import EmptyState from '../../ui/EmptyState';
import StatusBadge from '../../ui/StatusBadge';
import reportService from '../../../services/reportService';
import analyticsService from '../../../services/analyticsService';
import projectService from '../../../services/projectService';
import meetingService from '../../../services/meetingService';
import useNotification from '../../../hooks/useNotification';
import { useAuth } from '../../../hooks/useAuth';
import {
  formatExportDate,
  downloadCSV,
  downloadExcel,
  downloadPrintableReport,
} from '../../../utils/exportUtils';

const TYPE_OPTIONS = [
  { value: 'project-status', label: 'Project Status & Progress' },
  { value: 'student-performance', label: 'Student Performance' },
  { value: 'attendance', label: 'Meeting & Activity Attendance' },
  { value: 'guide-performance', label: 'Faculty Mentorship Audit' },
];

const FORMAT_OPTIONS = [
  { value: 'pdf', label: 'PDF Document (.pdf)' },
  { value: 'csv', label: 'CSV Spreadsheet (.csv)' },
  { value: 'excel', label: 'Excel Workbook (.xlsx)' },
];

const TIMEFRAME_OPTIONS = [
  { value: 'fall-2026', label: 'Fall 2026' },
  { value: 'spring-2026', label: 'Spring 2026' },
  { value: 'year-2025-2026', label: 'Academic Year 2025-26' },
];

const DEPARTMENT_OPTIONS = [
  { value: 'all', label: 'All Departments' },
  { value: 'cs', label: 'Computer Science' },
  { value: 'it', label: 'Information Technology' },
  { value: 'se', label: 'Software Engineering' },
  { value: 'ds', label: 'Data Science' },
];

const buildLiveReportSections = async (type, isAdmin = true) => {
  if (type === 'student-performance') {
    if (!isAdmin) {
      const projRes = await projectService.getAllProjects({ limit: 200 });
      const projects = Array.isArray(projRes?.projects) ? projRes.projects : [];
      return [
        {
          name: 'Guided Projects Progress',
          rows: projects.map((p) => ({
            Project: p.title || '—',
            Status: p.status || '—',
            'Progress (%)': p.progress ?? 0,
            Members: Array.isArray(p.members) ? p.members.length : 0,
          })),
        },
      ];
    }
    const [gradesRes, dashRes] = await Promise.all([
      analyticsService.getGradeDistribution(),
      analyticsService.getDashboardStats(),
    ]);
    const grades = Array.isArray(gradesRes?.data) ? gradesRes.data : [];
    const progress = Array.isArray(dashRes?.data?.projectProgress)
      ? dashRes.data.projectProgress
      : [];
    return [
      {
        name: 'Grade Distribution',
        rows: grades.map((g) => ({
          Track: g.name || g.courseName || '—',
          'Avg (%)': g.avgGrade ?? 0,
          A: g.a ?? 0,
          B: g.b ?? 0,
          C: g.c ?? 0,
          D: g.d ?? 0,
          F: g.f ?? 0,
        })),
      },
      {
        name: 'Project Progress',
        rows: progress.map((p) => ({
          Project: p.name || p.title || '—',
          Status: p.status || '—',
          'Progress (%)': p.progress ?? 0,
          Members: p.students ?? 0,
        })),
      },
    ];
  }

  if (type === 'attendance') {
    const meetRes = await meetingService.getAllMeetings({ limit: 200 });
    const meetings = Array.isArray(meetRes?.data)
      ? meetRes.data
      : Array.isArray(meetRes?.data?.meetings)
        ? meetRes.data.meetings
        : [];
    return [
      {
        name: 'Meetings Log',
        rows: meetings.map((m) => ({
          Title: m.title || '—',
          Date: formatExportDate(m.date),
          Time: m.time || '—',
          Type: m.type || '—',
          Status: m.status || '—',
          Participants: Array.isArray(m.participants)
            ? m.participants.length
            : 0,
          Location: m.location || '—',
        })),
      },
    ];
  }

  if (type === 'guide-performance') {
    const projRes = await projectService.getAllProjects({ limit: 200 });
    const projects = Array.isArray(projRes?.projects) ? projRes.projects : [];
    return [
      {
        name: 'Faculty Supervision',
        rows: projects.map((p) => ({
          Project: p.title || '—',
          Guide: p.guide?.name || p.guide?.email || 'Unassigned',
          Status: p.status || '—',
          'Progress (%)': p.progress ?? 0,
          TeamSize: Array.isArray(p.members) ? p.members.length : 0,
        })),
      },
    ];
  }

  if (!isAdmin) {
    const projRes = await projectService.getAllProjects({ limit: 200 });
    const projects = Array.isArray(projRes?.projects) ? projRes.projects : [];
    const completed = projects.filter((p) => p.status === 'completed').length;
    const avgProgress =
      projects.length > 0
        ? Math.round(
            projects.reduce((sum, p) => sum + (Number(p.progress) || 0), 0) /
              projects.length
          )
        : 0;
    return [
      {
        name: 'Summary',
        rows: [
          { Metric: 'Total Guided Projects', Value: projects.length },
          { Metric: 'Completed Projects', Value: completed },
          { Metric: 'Average Progress (%)', Value: avgProgress },
        ],
      },
      {
        name: 'Projects',
        rows: projects.map((p) => ({
          Title: p.title || '—',
          Status: p.status || '—',
          'Progress (%)': p.progress ?? 0,
          Department: p.department || '—',
          Semester: p.semester || '—',
        })),
      },
    ];
  }

  const [reportAnalyticsRes, projRes] = await Promise.all([
    analyticsService.getReportsAnalytics(),
    projectService.getAllProjects({ limit: 200 }),
  ]);
  const summary = reportAnalyticsRes?.data?.summary || {};
  const projects = Array.isArray(projRes?.projects) ? projRes.projects : [];
  return [
    {
      name: 'Summary',
      rows: Object.entries(summary).map(([k, v]) => ({
        Metric: k.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase()),
        Value: v,
      })),
    },
    {
      name: 'Projects',
      rows: projects.map((p) => ({
        Title: p.title || '—',
        Status: p.status || '—',
        'Progress (%)': p.progress ?? 0,
        Department: p.department || '—',
        Semester: p.semester || '—',
      })),
    },
  ];
};

const MobileReportCard = ({ rep, downloading, onDownload, onDelete }) => {
  const repId = rep.id || rep._id;
  const generatedDate = formatExportDate(rep.date || rep.createdAt);
  const categoryLabel =
    TYPE_OPTIONS.find((t) => t.value === rep.type)?.label ||
    rep.type ||
    'Academic Report';

  return (
    <div className='rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900'>
      <div className='flex items-start gap-3'>
        <div className='flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400'>
          <FileText size={18} />
        </div>
        <div className='min-w-0 flex-1'>
          <div className='line-clamp-2 text-[13.5px] font-bold leading-snug text-slate-900 dark:text-white'>
            {rep.title}
          </div>
          <div className='mt-1 flex flex-wrap items-center gap-1.5'>
            <span className='rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold uppercase text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'>
              {rep.format || 'pdf'}
            </span>
            <span className='truncate text-[11px] font-medium text-slate-500 dark:text-slate-400'>
              {categoryLabel}
            </span>
          </div>
        </div>
      </div>

      <div className='mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800'>
        <span className='text-[11px] font-medium text-slate-500 dark:text-slate-400'>
          {generatedDate}
        </span>
        <div className='flex items-center gap-1.5'>
          <button
            type='button'
            onClick={() => onDownload(rep)}
            disabled={downloading}
            className='no-touch-target inline-flex h-9 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 text-xs font-bold text-white active:scale-95 disabled:opacity-60'
          >
            <Download size={13} />
            {downloading ? 'Exporting...' : 'Download'}
          </button>
          <button
            type='button'
            onClick={() => onDelete(repId)}
            aria-label='Delete report'
            className='no-touch-target flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 active:scale-95 dark:bg-rose-500/15 dark:text-rose-400'
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>
    </div>
  );
};

export const Reports = () => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);

  const [reportType, setReportType] = useState('project-status');
  const [format, setFormat] = useState('pdf');
  const [timeframe, setTimeframe] = useState('fall-2026');
  const [department, setDepartment] = useState('all');
  const [generating, setGenerating] = useState(false);

  const { showSuccess, showError } = useNotification();
  const { user } = useAuth();
  const isAdmin = String(user?.role || '').toLowerCase() === 'admin';

  const fetchReports = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await reportService.getRecentReports();
      if (res?.success === false) {
        setError(res.message || 'Failed to fetch reports.');
        return;
      }
      setReports(
        Array.isArray(res?.data) ? res.data : res?.data?.reports || []
      );
    } catch (err) {
      console.error('Failed to load recent reports:', err);
      setError('Failed to fetch reports. Please verify backend connection.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchReports();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchReports]);

  const handleGenerateReport = async (e) => {
    e.preventDefault();
    setGenerating(true);
    try {
      const titleMap = {
        'project-status': 'Project Status & Milestone Progress Report',
        'student-performance':
          'Student Performance & Grade Distribution Report',
        attendance: 'Meeting Attendance & Activity Telemetry Report',
        'guide-performance': 'Faculty Supervision & Workload Audit Report',
      };

      const newReportData = {
        title: `${titleMap[reportType] || 'Custom Academic Report'} (${timeframe.toUpperCase()})`,
        type: reportType,
        format: format.toLowerCase(),
        status: 'ready',
        parameters: {
          department,
          timeframe,
          generatedOn: new Date().toISOString(),
        },
      };

      const res = await reportService.createReport(newReportData);
      if (res?.success === false) {
        showError(res.message || 'Report generation failed.');
        return;
      }
      showSuccess(
        `Report generated successfully in ${format.toUpperCase()} format.`
      );

      const created = res?.data || {
        ...newReportData,
        createdAt: new Date().toISOString(),
      };
      setReports((prev) => [created, ...prev]);
    } catch {
      showError('Report generation failed.');
    } finally {
      setGenerating(false);
    }
  };

  const handleDownloadReport = async (rep) => {
    const repId = rep.id || rep._id;
    setDownloadingId(repId);
    try {
      const sections = await buildLiveReportSections(rep.type, isAdmin);
      const fmt = (rep.format || 'pdf').toLowerCase();

      if (fmt === 'excel') {
        downloadExcel(sections, rep.title);
        showSuccess('Excel workbook downloaded.');
      } else if (fmt === 'csv') {
        const primary = sections.find((s) => s.rows.length > 0) || sections[0];
        const rows =
          sections.length > 1
            ? sections.flatMap((s) =>
                s.rows.map((r) => ({ Section: s.name, ...r }))
              )
            : primary?.rows || [];
        downloadCSV(rows, rep.title);
        showSuccess('CSV spreadsheet downloaded.');
      } else {
        const mode = downloadPrintableReport({
          title: rep.title,
          subtitle: `Type: ${rep.type || 'academic'} · Generated ${formatExportDate(rep.date || rep.createdAt)}`,
          sections,
          filename: rep.title,
        });
        showSuccess(
          mode === 'print'
            ? 'Print preview opened — choose Save as PDF.'
            : 'Printable report downloaded (.html).'
        );
      }
    } catch (err) {
      console.error('Failed to download report:', err);
      showError('Failed to export live report data.');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDeleteReport = async (id) => {
    if (
      !window.confirm(
        'Are you sure you want to delete this historical report entry?'
      )
    )
      return;
    try {
      await reportService.deleteReport(id);
      showSuccess('Report log entry removed.');
      setReports((prev) => prev.filter((r) => (r.id || r._id) !== id));
    } catch {
      showError('Error deleting report entry.');
    }
  };

  return (
    <div className='space-y-4 md:space-y-6 pb-8 md:pb-12'>
      <PageHeader
        title='Reports & Data Export'
        subtitle='Generate official institutional reports, student progress audits, and department telemetry.'
        icon={FileText}
        badge='Institutional Analytics'
        actions={
          <div className='hidden md:flex'>
            <Button
              variant='outline'
              size='sm'
              icon={RefreshCw}
              onClick={fetchReports}
            >
              Refresh Logs
            </Button>
          </div>
        }
      />

      {/* Generator Card */}
      <div className='rounded-2xl border border-slate-200 bg-white p-4 md:p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900'>
        <SectionHeader
          title='Instant Report Generator'
          description='Select parameters to generate multi-format analytical export documents.'
        />

        <form onSubmit={handleGenerateReport} className='mt-3 md:mt-4 space-y-3.5 md:space-y-4'>
          {/* Mobile Compact Format Pills */}
          <div className='md:hidden'>
            <p className='mb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400'>
              Export Format
            </p>
            <div className='grid grid-cols-3 gap-2'>
              {[
                { value: 'pdf', label: 'PDF' },
                { value: 'csv', label: 'CSV' },
                { value: 'excel', label: 'Excel' },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type='button'
                  onClick={() => setFormat(opt.value)}
                  className={`no-touch-target rounded-xl border py-2 text-xs font-bold transition-colors ${
                    format === opt.value
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-950/60 dark:text-indigo-300'
                      : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className='grid grid-cols-1 gap-3 md:gap-4 sm:grid-cols-2 lg:grid-cols-4'>
            <Select
              label='Report Category'
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              options={TYPE_OPTIONS}
              placeholder=''
            />

            <div className='hidden md:block'>
              <Select
                label='Export Format'
                value={format}
                onChange={(e) => setFormat(e.target.value)}
                options={FORMAT_OPTIONS}
                placeholder=''
              />
            </div>

            <Select
              label='Academic Term'
              value={timeframe}
              onChange={(e) => setTimeframe(e.target.value)}
              options={TIMEFRAME_OPTIONS}
              placeholder=''
            />

            <Select
              label='Target Department'
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              options={DEPARTMENT_OPTIONS}
              placeholder=''
            />
          </div>

          <div className='flex items-center justify-end pt-1 md:pt-2'>
            <Button
              type='submit'
              variant='primary'
              icon={Download}
              loading={generating}
              className='w-full md:w-auto justify-center'
            >
              Generate Report Document
            </Button>
          </div>
        </form>
      </div>

      {/* Historical Report Logs */}
      <div className='rounded-2xl border border-slate-200 bg-white p-4 md:p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900'>
        <div className='flex items-start justify-between gap-2'>
          <SectionHeader
            title='Generated Report Logs'
            description='Recent reports available for live data download or removal.'
          />
          <button
            type='button'
            onClick={fetchReports}
            aria-label='Refresh report logs'
            className='no-touch-target md:hidden flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 active:scale-95 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-200'
          >
            <RefreshCw className='h-4 w-4' />
          </button>
        </div>

        {loading ? (
          <LoadingSpinner message='Loading historical report logs...' />
        ) : error ? (
          <ErrorState
            title='Error Loading Report Logs'
            message={error}
            onRetry={fetchReports}
          />
        ) : reports.length === 0 ? (
          <EmptyState
            title='No Generated Reports'
            description='Use the generator above to produce your first analytical report.'
            icon={FileText}
          />
        ) : (
          <>
            {/* Desktop Table */}
            <div className='mt-4 hidden md:block overflow-x-auto'>
              <table className='w-full text-left text-sm text-slate-600 dark:text-slate-400'>
                <thead className='border-b border-slate-200 bg-slate-50 dark:bg-slate-800 text-xs uppercase text-slate-500 dark:text-slate-400 dark:border-slate-800'>
                  <tr>
                    <th className='px-6 py-3.5 font-semibold'>Report Title</th>
                    <th className='px-6 py-3.5 font-semibold'>Category</th>
                    <th className='px-6 py-3.5 font-semibold'>Format</th>
                    <th className='px-6 py-3.5 font-semibold'>
                      Generated Date
                    </th>
                    <th className='px-6 py-3.5 font-semibold'>Status</th>
                    <th className='px-6 py-3.5 font-semibold text-right'>
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className='divide-y divide-slate-100 dark:divide-slate-800'>
                  {reports.map((rep) => {
                    const repId = rep.id || rep._id;
                    return (
                      <tr
                        key={repId}
                        className='hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      >
                        <td className='px-6 py-4 font-bold text-slate-900 dark:text-white'>
                          <div className='flex items-center gap-3'>
                            <div className='flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400'>
                              <FileText className='h-5 w-5' />
                            </div>
                            <span>{rep.title}</span>
                          </div>
                        </td>
                        <td className='px-6 py-4 font-medium'>
                          {TYPE_OPTIONS.find((t) => t.value === rep.type)?.label ||
                            rep.type ||
                            'Academic Report'}
                        </td>
                        <td className='px-6 py-4 font-bold uppercase text-indigo-600 dark:text-indigo-400 text-xs'>
                          {rep.format || 'PDF'}
                        </td>
                        <td className='px-6 py-4 text-xs text-slate-500 dark:text-slate-400'>
                          {formatExportDate(rep.date || rep.createdAt)}
                        </td>
                        <td className='px-6 py-4'>
                          <StatusBadge status='completed' label='Ready' />
                        </td>
                        <td className='px-6 py-4 text-right'>
                          <div className='flex items-center justify-end gap-2'>
                            <Button
                              variant='primary'
                              size='sm'
                              icon={Download}
                              loading={downloadingId === repId}
                              onClick={() => handleDownloadReport(rep)}
                            >
                              Download
                            </Button>
                            <button
                              type='button'
                              onClick={() => handleDeleteReport(repId)}
                              className='rounded-lg p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40'
                              title='Delete Log'
                            >
                              <Trash2 className='h-4 w-4' />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className='mt-3 block md:hidden space-y-2.5'>
              {reports.map((rep) => {
                const repId = rep.id || rep._id;
                return (
                  <MobileReportCard
                    key={repId}
                    rep={rep}
                    downloading={downloadingId === repId}
                    onDownload={handleDownloadReport}
                    onDelete={handleDeleteReport}
                  />
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Reports;
