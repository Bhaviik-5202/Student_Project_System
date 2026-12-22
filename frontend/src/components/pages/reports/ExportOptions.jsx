import React, { useState, useCallback, memo } from 'react';
import {
  Download,
  FileText,
  FileSpreadsheet,
  Table2,
  Calendar,
  Check,
  Users,
  FolderKanban,
  CalendarCheck,
  Award,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import PageHeader from '../../common/PageHeader';
import studentService from '../../../services/studentService';
import projectService from '../../../services/projectService';
import meetingService from '../../../services/meetingService';
import analyticsService from '../../../services/analyticsService';
import {
  filterItemsByDateRange,
  formatExportDate,
  downloadCSV,
  downloadExcel,
  downloadPrintableReport,
} from '../../../utils/exportUtils';

const FORMAT_META = [
  {
    id: 'pdf',
    title: 'PDF',
    desc: 'Portable Document Format',
    icon: FileText,
  },
  {
    id: 'excel',
    title: 'EXCEL',
    desc: 'Microsoft Excel (.xlsx)',
    icon: FileSpreadsheet,
  },
  {
    id: 'csv',
    title: 'CSV',
    desc: 'Comma Separated Values',
    icon: Table2,
  },
];

const DATASET_META = [
  {
    key: 'students',
    label: 'Students',
    hint: 'Directory & enrollments',
    icon: Users,
  },
  {
    key: 'projects',
    label: 'Projects',
    hint: 'Status, progress & guides',
    icon: FolderKanban,
  },
  {
    key: 'meetings',
    label: 'Meetings',
    hint: 'Schedules & attendance',
    icon: CalendarCheck,
  },
  {
    key: 'grades',
    label: 'Grades',
    hint: 'Distribution summaries',
    icon: Award,
  },
];

const ExportOptions = memo(() => {
  const [exportType, setExportType] = useState('excel');
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  const [includeData, setIncludeData] = useState({
    students: true,
    projects: true,
    meetings: true,
    grades: false,
  });
  const [loading, setLoading] = useState(false);

  const selectedCount = Object.values(includeData).filter(Boolean).length;

  const handleExport = useCallback(async () => {
    const selectedKeys = Object.entries(includeData)
      .filter(([, checked]) => checked)
      .map(([key]) => key);

    if (selectedKeys.length === 0) {
      toast.error('Please select at least one dataset to export.');
      return;
    }

    if (
      dateRange.start &&
      dateRange.end &&
      new Date(dateRange.start) > new Date(dateRange.end)
    ) {
      toast.error('Start date must be before or equal to end date.');
      return;
    }

    setLoading(true);
    try {
      const sections = [];

      if (includeData.students) {
        const res = await studentService.getAllStudents({ limit: 500 });
        const raw = Array.isArray(res?.data)
          ? res.data
          : Array.isArray(res?.data?.students)
            ? res.data.students
            : [];
        const filtered = filterItemsByDateRange(
          raw,
          dateRange.start,
          dateRange.end
        );
        sections.push({
          name: 'Students',
          rows: filtered.map((s) => ({
            Name: s.name || '—',
            Email: s.email || '—',
            Enrollment: s.enrollmentNumber || s.rollNumber || '—',
            Department: s.department || '—',
            Semester: s.semester || '—',
            Status: s.status || '—',
            Created: formatExportDate(s.createdAt),
          })),
        });
      }

      if (includeData.projects) {
        const res = await projectService.getAllProjects({ limit: 500 });
        const raw = Array.isArray(res?.projects) ? res.projects : [];
        const filtered = filterItemsByDateRange(
          raw,
          dateRange.start,
          dateRange.end
        );
        sections.push({
          name: 'Projects',
          rows: filtered.map((p) => ({
            Title: p.title || '—',
            Status: p.status || '—',
            'Progress (%)': p.progress ?? 0,
            Department: p.department || '—',
            Semester: p.semester || '—',
            Guide: p.guide?.name || p.guide?.email || 'Unassigned',
            Members: Array.isArray(p.members) ? p.members.length : 0,
            Created: formatExportDate(p.createdAt),
          })),
        });
      }

      if (includeData.meetings) {
        const res = await meetingService.getAllMeetings({ limit: 500 });
        const raw = Array.isArray(res?.data)
          ? res.data
          : Array.isArray(res?.data?.meetings)
            ? res.data.meetings
            : [];
        const filtered = filterItemsByDateRange(
          raw,
          dateRange.start,
          dateRange.end,
          ['date', 'createdAt']
        );
        sections.push({
          name: 'Meetings',
          rows: filtered.map((m) => ({
            Title: m.title || '—',
            Date: formatExportDate(m.date),
            Time: m.time || '—',
            Type: m.type || '—',
            Status: m.status || '—',
            Location: m.location || '—',
            Participants: Array.isArray(m.participants)
              ? m.participants.length
              : 0,
          })),
        });
      }

      if (includeData.grades) {
        const res = await analyticsService.getGradeDistribution();
        const raw = Array.isArray(res?.data) ? res.data : [];
        sections.push({
          name: 'Grades',
          rows: raw.map((g) => ({
            Track: g.name || g.courseName || '—',
            'Avg (%)': g.avgGrade ?? 0,
            A: g.a ?? 0,
            B: g.b ?? 0,
            C: g.c ?? 0,
            D: g.d ?? 0,
            F: g.f ?? 0,
          })),
        });
      }

      const filename = `sps_export_${new Date().toISOString().slice(0, 10)}`;
      const totalRows = sections.reduce((sum, s) => sum + s.rows.length, 0);

      if (exportType === 'excel') {
        downloadExcel(sections, filename);
        toast.success(
          `Exported ${totalRows} record(s) across ${sections.length} Excel sheet(s).`
        );
      } else if (exportType === 'csv') {
        const rows =
          sections.length > 1
            ? sections.flatMap((s) =>
                s.rows.map((r) => ({ Dataset: s.name, ...r }))
              )
            : sections[0]?.rows || [];
        downloadCSV(rows, filename);
        toast.success(`Exported ${totalRows} record(s) as CSV.`);
      } else {
        const rangeLabel =
          dateRange.start || dateRange.end
            ? `${dateRange.start || 'Start'} to ${dateRange.end || 'Present'}`
            : 'All dates';
        const mode = downloadPrintableReport({
          title: 'Student Project System Data Export',
          subtitle: `Datasets: ${selectedKeys.join(', ')} · Range: ${rangeLabel}`,
          sections,
          filename,
        });
        toast.success(
          mode === 'print'
            ? `Print preview ready (${totalRows} records) — save as PDF.`
            : `Printable report downloaded (${totalRows} records).`
        );
      }
    } catch (err) {
      console.error('Export failed:', err);
      toast.error('Failed to fetch backend data for export.');
    } finally {
      setLoading(false);
    }
  }, [exportType, dateRange, includeData]);

  return (
    <div className='space-y-4 md:space-y-6 animate-fade-in pt-0 pb-8 md:pb-6'>
      <PageHeader
        title='Export Reports'
        subtitle='Generate and download live system data reports in PDF, Excel, or CSV formats'
        icon={Download}
      />

      <div className='max-w-3xl rounded-2xl md:rounded-lg border border-slate-200 bg-white p-4 md:p-6 shadow-xs md:shadow-none dark:border-slate-800 md:dark:border-gray-700 dark:bg-slate-900 md:dark:bg-gray-800'>
        <div className='space-y-6 md:space-y-8'>
          {/* Export Format */}
          <div>
            <h2 className='mb-3 md:mb-4 text-[15px] md:text-lg font-bold md:font-semibold text-gray-900 dark:text-white'>
              Export Format
            </h2>

            {/* Mobile Compact 3-Col Format Pills */}
            <div className='grid grid-cols-3 gap-2 md:hidden'>
              {FORMAT_META.map((fmt) => {
                const Icon = fmt.icon;
                const active = exportType === fmt.id;
                return (
                  <button
                    key={fmt.id}
                    type='button'
                    onClick={() => setExportType(fmt.id)}
                    className={`no-touch-target flex flex-col items-center justify-center gap-1.5 rounded-xl border px-2 py-3 text-center transition-colors ${
                      active
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-950/50 dark:text-indigo-300'
                        : 'border-slate-200 bg-slate-50/70 text-slate-600 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-300'
                    }`}
                  >
                    <Icon className='h-4 w-4' />
                    <span className='text-xs font-extrabold'>{fmt.title}</span>
                  </button>
                );
              })}
            </div>

            {/* Desktop Format Cards */}
            <div className='hidden md:grid grid-cols-3 gap-4'>
              {FORMAT_META.map((fmt) => (
                <button
                  key={fmt.id}
                  type='button'
                  onClick={() => setExportType(fmt.id)}
                  className={`rounded-lg border px-4 py-3 text-center transition-colors ${
                    exportType === fmt.id
                      ? 'border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                      : 'border-gray-300 text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700'
                  }`}
                >
                  <div className='font-medium'>{fmt.title}</div>
                  <div className='mt-1 text-sm text-gray-500 dark:text-gray-400'>
                    {fmt.desc}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Date Range */}
          <div>
            <div className='mb-3 md:mb-4 flex items-center justify-between'>
              <h2 className='text-[15px] md:text-lg font-bold md:font-semibold text-gray-900 dark:text-white'>
                Date Range
              </h2>
              {(dateRange.start || dateRange.end) && (
                <button
                  type='button'
                  onClick={() => setDateRange({ start: '', end: '' })}
                  className='no-touch-target text-[11px] font-bold text-indigo-600 dark:text-indigo-400'
                >
                  Clear dates
                </button>
              )}
            </div>
            <div className='grid grid-cols-1 gap-3 md:gap-6 md:grid-cols-2'>
              <div>
                <label className='mb-1.5 flex items-center gap-1.5 sps-inline-label text-xs md:text-sm font-semibold md:font-medium text-gray-700 dark:text-gray-300'>
                  <Calendar className='h-3.5 w-3.5 text-slate-400 md:hidden' />
                  Start Date
                </label>
                <input
                  type='date'
                  className='w-full rounded-xl md:rounded-lg border border-slate-200 md:border-gray-300 bg-white px-3 py-2.5 md:py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-gray-600 dark:bg-slate-800 md:dark:bg-gray-700 dark:text-white'
                  value={dateRange.start}
                  onChange={(e) =>
                    setDateRange({ ...dateRange, start: e.target.value })
                  }
                />
              </div>
              <div>
                <label className='mb-1.5 flex items-center gap-1.5 sps-inline-label text-xs md:text-sm font-semibold md:font-medium text-gray-700 dark:text-gray-300'>
                  <Calendar className='h-3.5 w-3.5 text-slate-400 md:hidden' />
                  End Date
                </label>
                <input
                  type='date'
                  className='w-full rounded-xl md:rounded-lg border border-slate-200 md:border-gray-300 bg-white px-3 py-2.5 md:py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-gray-600 dark:bg-slate-800 md:dark:bg-gray-700 dark:text-white'
                  value={dateRange.end}
                  onChange={(e) =>
                    setDateRange({ ...dateRange, end: e.target.value })
                  }
                />
              </div>
            </div>
          </div>

          {/* Include Data */}
          <div>
            <div className='mb-3 md:mb-4 flex items-center justify-between'>
              <h2 className='text-[15px] md:text-lg font-bold md:font-semibold text-gray-900 dark:text-white'>
                Include Data
              </h2>
              <span className='md:hidden rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300'>
                {selectedCount} selected
              </span>
            </div>

            {/* Mobile Selectable 2x2 Cards */}
            <div className='grid grid-cols-2 gap-2.5 md:hidden'>
              {DATASET_META.map((item) => {
                const Icon = item.icon;
                const checked = includeData[item.key];
                return (
                  <button
                    key={item.key}
                    type='button'
                    onClick={() =>
                      setIncludeData((prev) => ({
                        ...prev,
                        [item.key]: !prev[item.key],
                      }))
                    }
                    className={`no-touch-target relative flex flex-col items-start rounded-xl border p-3 text-left transition-colors ${
                      checked
                        ? 'border-indigo-500 bg-indigo-50/70 dark:border-indigo-400 dark:bg-indigo-950/40'
                        : 'border-slate-200 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-800/40'
                    }`}
                  >
                    <div className='flex w-full items-center justify-between'>
                      <Icon
                        className={`h-4 w-4 ${
                          checked
                            ? 'text-indigo-600 dark:text-indigo-400'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      />
                      <span
                        className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                          checked
                            ? 'border-indigo-600 bg-indigo-600 text-white'
                            : 'border-slate-300 dark:border-slate-600'
                        }`}
                      >
                        {checked && <Check className='h-2.5 w-2.5 stroke-[3]' />}
                      </span>
                    </div>
                    <span className='mt-2 text-[13px] font-bold text-slate-900 dark:text-white'>
                      {item.label}
                    </span>
                    <span className='text-[10.5px] text-slate-500 dark:text-slate-400'>
                      {item.hint}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Desktop Checkboxes */}
            <div className='hidden md:grid grid-cols-2 gap-4'>
              {DATASET_META.map((item) => (
                <label key={item.key} className='flex items-center cursor-pointer'>
                  <input
                    type='checkbox'
                    checked={includeData[item.key]}
                    onChange={(e) =>
                      setIncludeData((prev) => ({
                        ...prev,
                        [item.key]: e.target.checked,
                      }))
                    }
                    className='h-4 w-4 rounded text-blue-600 focus:ring-blue-500'
                  />
                  <span className='ml-2 capitalize text-gray-700 dark:text-gray-300'>
                    {item.label}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Export Button */}
          <div className='border-t border-slate-200 pt-4 md:pt-6 dark:border-gray-700'>
            <button
              type='button'
              onClick={handleExport}
              disabled={loading || selectedCount === 0}
              className='flex w-full md:w-auto items-center justify-center rounded-xl md:rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-3 text-sm font-bold text-white hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 dark:from-blue-500 dark:to-indigo-500 dark:hover:from-blue-600 dark:hover:to-indigo-600'
            >
              {loading ? (
                <>
                  <div className='mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent' />
                  Exporting...
                </>
              ) : (
                <>
                  <Download className='mr-2 h-4 w-4 md:h-5 md:w-5' />
                  Export Report as {exportType.toUpperCase()}
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
});

ExportOptions.displayName = 'ExportOptions';

export default ExportOptions;
