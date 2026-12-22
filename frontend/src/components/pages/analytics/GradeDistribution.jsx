import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  PieChart as PieIcon,
  Award,
  Download,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import PageHeader from '../../common/PageHeader';
import StatisticsCard from '../../ui/StatisticsCard';
import Select from '../../ui/Select';
import Button from '../../ui/Button';
import LoadingSpinner from '../../ui/LoadingSpinner';
import ErrorState from '../../ui/ErrorState';
import EmptyState from '../../ui/EmptyState';
import analyticsService from '../../../services/analyticsService';
import useNotification from '../../../hooks/useNotification';
import { downloadCSV } from '../../../utils/exportUtils';

const GRADE_COLORS = {
  A: '#10b981',
  B: '#3b82f6',
  C: '#f59e0b',
  D: '#f97316',
  F: '#ef4444',
};

const shortLabel = (name = '') =>
  name.length > 14 ? `${name.slice(0, 12)}…` : name;

export const GradeDistribution = () => {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('all');

  const { showSuccess, showError } = useNotification();

  const fetchGrades = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await analyticsService.getGradeDistribution();
      if (res?.success === false) {
        setCourses([]);
        setError(res.message || 'Failed to load grade distribution data.');
        return;
      }
      const raw = Array.isArray(res?.data)
        ? res.data
        : Array.isArray(res?.data?.courses)
          ? res.data.courses
          : [];
      setCourses(
        raw.map((c, idx) => ({
          id: c.id || c._id || idx,
          name: c.name || c.courseName || 'Untitled Group',
          shortName: shortLabel(c.name || c.courseName || 'Untitled'),
          avgGrade: Number(c.avgGrade ?? 0),
          a: Number(c.a ?? 0),
          b: Number(c.b ?? 0),
          c: Number(c.c ?? 0),
          d: Number(c.d ?? 0),
          f: Number(c.f ?? 0),
        }))
      );
    } catch (err) {
      console.error('Grade distribution fetch error:', err);
      setCourses([]);
      setError('Failed to fetch grade distributions. Please check backend connection.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchGrades();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchGrades]);

  const filterOptions = useMemo(
    () => [
      { value: 'all', label: 'All Tracks' },
      ...courses.map((c) => ({ value: String(c.id), label: c.name })),
    ],
    [courses]
  );

  const visibleCourses = useMemo(() => {
    if (selectedCategory === 'all') return courses;
    return courses.filter((c) => String(c.id) === selectedCategory);
  }, [courses, selectedCategory]);

  const totals = useMemo(() => {
    let a = 0,
      b = 0,
      c = 0,
      d = 0,
      f = 0,
      weightedSum = 0,
      weightTotal = 0;

    visibleCourses.forEach((item) => {
      const count = item.a + item.b + item.c + item.d + item.f;
      a += item.a;
      b += item.b;
      c += item.c;
      d += item.d;
      f += item.f;
      if (count > 0) {
        weightedSum += item.avgGrade * count;
        weightTotal += count;
      }
    });

    const total = a + b + c + d + f;
    const avgPercent =
      weightTotal > 0 ? Math.round((weightedSum / weightTotal) * 10) / 10 : 0;
    const gpa = total > 0 ? ((avgPercent / 100) * 4).toFixed(2) : null;
    const aRate = total > 0 ? `${((a / total) * 100).toFixed(1)}%` : '0.0%';
    const passRate =
      total > 0 ? `${(((a + b + c + d) / total) * 100).toFixed(1)}%` : '0.0%';

    return { a, b, c, d, f, total, avgPercent, gpa, aRate, passRate };
  }, [visibleCourses]);

  const aggregatedGradeChart = useMemo(
    () =>
      [
        { name: 'Grade A (90-100%)', short: 'A', count: totals.a, fill: GRADE_COLORS.A },
        { name: 'Grade B (80-89%)', short: 'B', count: totals.b, fill: GRADE_COLORS.B },
        { name: 'Grade C (70-79%)', short: 'C', count: totals.c, fill: GRADE_COLORS.C },
        { name: 'Grade D (60-69%)', short: 'D', count: totals.d, fill: GRADE_COLORS.D },
        { name: 'Grade F (<60%)', short: 'F', count: totals.f, fill: GRADE_COLORS.F },
      ].filter((g) => g.count > 0),
    [totals]
  );

  const handleExportCSV = () => {
    if (visibleCourses.length === 0) {
      showError('No grade records available to export.');
      return;
    }
    try {
      downloadCSV(
        visibleCourses.map((c) => ({
          Course: c.name,
          'Average (%)': c.avgGrade,
          'Grade A': c.a,
          'Grade B': c.b,
          'Grade C': c.c,
          'Grade D': c.d,
          'Grade F': c.f,
          Total: c.a + c.b + c.c + c.d + c.f,
        })),
        'grade_distribution'
      );
      showSuccess('Grade distribution dataset exported to CSV.');
    } catch {
      showError('Failed to export grade distribution CSV.');
    }
  };

  return (
    <div className='space-y-4 md:space-y-6 pb-8 md:pb-12'>
      <PageHeader
        title='Grade Distribution Analytics'
        subtitle='Comprehensive grade spectrums, class averages, and GPA distributions across project courses.'
        icon={PieIcon}
        badge='Evaluation Telemetry'
        actions={
          <div className='hidden md:flex items-center gap-2'>
            <Select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              options={filterOptions}
              placeholder=''
              className='w-52'
            />
            <Button
              variant='outline'
              size='sm'
              icon={RefreshCw}
              onClick={fetchGrades}
            >
              Refresh
            </Button>
            <Button
              variant='primary'
              size='sm'
              icon={Download}
              onClick={handleExportCSV}
              disabled={loading || visibleCourses.length === 0}
            >
              Export CSV
            </Button>
          </div>
        }
      />

      {/* Mobile Compact Action Bar */}
      <div className='flex items-center gap-2 md:hidden'>
        <div className='flex-1 min-w-0'>
          <Select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            options={filterOptions}
            placeholder=''
            className='w-full'
          />
        </div>
        <button
          type='button'
          onClick={fetchGrades}
          aria-label='Refresh grades'
          className='no-touch-target flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 active:scale-95 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
        >
          <RefreshCw className='h-4 w-4' />
        </button>
        <button
          type='button'
          onClick={handleExportCSV}
          disabled={loading || visibleCourses.length === 0}
          className='no-touch-target flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-3 text-xs font-bold text-white shadow-sm active:scale-95 disabled:opacity-50'
        >
          <Download className='h-3.5 w-3.5' />
          CSV
        </button>
      </div>

      {loading ? (
        <LoadingSpinner message='Calculating grade distributions...' />
      ) : error ? (
        <ErrorState
          title='Error Loading Grade Data'
          message={error}
          onRetry={fetchGrades}
        />
      ) : visibleCourses.length === 0 ? (
        <EmptyState
          title='No Grade Data Available'
          description='No evaluation grade distributions were returned by the server.'
          icon={PieIcon}
        />
      ) : (
        <>
          {/* Mobile Compact 3-Column KPI Strip */}
          <div className='grid grid-cols-3 gap-2 md:hidden'>
            <div className='rounded-2xl border border-slate-200/80 bg-white p-3 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900'>
              <p className='text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400'>
                Avg GPA
              </p>
              <p className='mt-1 text-lg font-extrabold text-indigo-600 dark:text-indigo-400'>
                {totals.gpa ?? '—'}
              </p>
              <p className='text-[10px] text-slate-400'>/ 4.0</p>
            </div>
            <div className='rounded-2xl border border-slate-200/80 bg-white p-3 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900'>
              <p className='text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400'>
                Grade A
              </p>
              <p className='mt-1 text-lg font-extrabold text-emerald-600 dark:text-emerald-400'>
                {totals.aRate}
              </p>
              <p className='text-[10px] text-slate-400'>{totals.a} students</p>
            </div>
            <div className='rounded-2xl border border-slate-200/80 bg-white p-3 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900'>
              <p className='text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400'>
                Pass Rate
              </p>
              <p className='mt-1 text-lg font-extrabold text-blue-600 dark:text-blue-400'>
                {totals.passRate}
              </p>
              <p className='text-[10px] text-slate-400'>{totals.total} total</p>
            </div>
          </div>

          {/* Desktop Summary Metric Cards */}
          <div className='hidden md:grid grid-cols-1 gap-4 sm:grid-cols-3'>
            <StatisticsCard
              title='Class Average GPA'
              value={totals.gpa ? `${totals.gpa} / 4.0` : '—'}
              icon={Award}
              color='indigo'
              description={`Mean score: ${totals.avgPercent}%`}
            />
            <StatisticsCard
              title='A Grade Honor Rate'
              value={totals.aRate}
              icon={TrendingUp}
              color='emerald'
              description={`${totals.a} of ${totals.total} evaluations`}
            />
            <StatisticsCard
              title='Pass Completion Rate'
              value={totals.passRate}
              icon={PieIcon}
              color='blue'
              description='Students scoring D or above'
            />
          </div>

          {/* Visual Charts Row */}
          <div className='grid grid-cols-1 gap-4 md:gap-6 lg:grid-cols-2'>
            {/* Overall Grade Distribution Pie Chart */}
            <div className='rounded-2xl border border-slate-200 bg-white p-4 md:p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900'>
              <h3 className='text-[15px] md:text-base font-bold text-slate-900 dark:text-white'>
                System-wide Grade Proportion
              </h3>
              <p className='mt-0.5 text-[11px] md:text-xs text-slate-500 dark:text-slate-400'>
                Proportional breakdown of letter grades across all evaluations.
              </p>

              {/* Mobile Donut + Wrapped Pill Legend */}
              <div className='mt-3 md:hidden'>
                <div className='h-44 w-full'>
                  <ResponsiveContainer width='100%' height='100%'>
                    <PieChart>
                      <Pie
                        data={aggregatedGradeChart}
                        cx='50%'
                        cy='50%'
                        innerRadius={42}
                        outerRadius={68}
                        paddingAngle={4}
                        dataKey='count'
                      >
                        {aggregatedGradeChart.map((entry) => (
                          <Cell key={`m-${entry.short}`} fill={entry.fill} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0f172a',
                          borderColor: '#334155',
                          borderRadius: '10px',
                          color: '#ffffff',
                          fontSize: '12px',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className='mt-2 flex flex-wrap gap-1.5'>
                  {aggregatedGradeChart.map((entry) => (
                    <span
                      key={entry.short}
                      className='inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                    >
                      <span
                        className='h-2 w-2 rounded-full'
                        style={{ backgroundColor: entry.fill }}
                      />
                      Grade {entry.short}: {entry.count}
                    </span>
                  ))}
                </div>
              </div>

              {/* Desktop Donut Chart */}
              <div className='mt-4 hidden md:block h-72 w-full'>
                <ResponsiveContainer width='100%' height='100%'>
                  <PieChart>
                    <Pie
                      data={aggregatedGradeChart}
                      cx='50%'
                      cy='50%'
                      innerRadius={60}
                      outerRadius={90}
                      paddingAngle={4}
                      dataKey='count'
                    >
                      {aggregatedGradeChart.map((entry) => (
                        <Cell key={`cell-${entry.short}`} fill={entry.fill} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#334155',
                        borderRadius: '12px',
                        color: '#ffffff',
                      }}
                    />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Course Grade Comparison Bar Chart */}
            <div className='rounded-2xl border border-slate-200 bg-white p-4 md:p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900'>
              <h3 className='text-[15px] md:text-base font-bold text-slate-900 dark:text-white'>
                Course Grade Breakdown
              </h3>
              <p className='mt-0.5 text-[11px] md:text-xs text-slate-500 dark:text-slate-400'>
                Comparison of Grade A, B & C counts across project tracks.
              </p>

              <div className='mt-2.5 flex items-center gap-3 md:hidden'>
                <span className='inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300'>
                  <span className='h-2 w-2 rounded-sm bg-emerald-500' />A
                </span>
                <span className='inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300'>
                  <span className='h-2 w-2 rounded-sm bg-blue-500' />B
                </span>
                <span className='inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300'>
                  <span className='h-2 w-2 rounded-sm bg-amber-500' />C
                </span>
              </div>

              <div className='mt-3 md:mt-4 h-52 md:h-72 w-full'>
                <ResponsiveContainer width='100%' height='100%'>
                  <BarChart
                    data={visibleCourses}
                    margin={{ top: 8, right: 6, left: -24, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray='3 3'
                      vertical={false}
                      stroke='#e2e8f0'
                    />
                    <XAxis dataKey='shortName' tick={{ fontSize: 10 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip
                      labelFormatter={(_, payload) =>
                        payload?.[0]?.payload?.name || ''
                      }
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#334155',
                        borderRadius: '12px',
                        color: '#ffffff',
                        fontSize: '12px',
                      }}
                    />
                    <Bar
                      dataKey='a'
                      name='Grade A'
                      fill='#10b981'
                      radius={[6, 6, 0, 0]}
                      maxBarSize={28}
                    />
                    <Bar
                      dataKey='b'
                      name='Grade B'
                      fill='#3b82f6'
                      radius={[6, 6, 0, 0]}
                      maxBarSize={28}
                    />
                    <Bar
                      dataKey='c'
                      name='Grade C'
                      fill='#f59e0b'
                      radius={[6, 6, 0, 0]}
                      maxBarSize={28}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Detailed Course Breakdown */}
          <div className='rounded-2xl border border-slate-200 bg-white p-4 md:p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900'>
            <h3 className='text-[15px] md:text-base font-bold text-slate-900 dark:text-white'>
              Course Grade Distribution Details
            </h3>

            {/* Mobile Course Grade Cards */}
            <div className='mt-3 space-y-2.5 md:hidden'>
              {visibleCourses.map((course) => (
                <div
                  key={course.id}
                  className='rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40'
                >
                  <div className='mb-2.5 flex items-center justify-between gap-2'>
                    <p className='min-w-0 truncate text-[13.5px] font-bold text-slate-900 dark:text-white'>
                      {course.name}
                    </p>
                    <span className='shrink-0 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'>
                      Avg {course.avgGrade}%
                    </span>
                  </div>
                  <div className='grid grid-cols-4 gap-1.5 text-center'>
                    <div className='rounded-lg bg-emerald-50/80 py-1.5 dark:bg-emerald-950/30'>
                      <p className='text-[10px] font-bold text-emerald-700 dark:text-emerald-400'>
                        A
                      </p>
                      <p className='text-xs font-extrabold text-slate-900 dark:text-white'>
                        {course.a}
                      </p>
                    </div>
                    <div className='rounded-lg bg-blue-50/80 py-1.5 dark:bg-blue-950/30'>
                      <p className='text-[10px] font-bold text-blue-700 dark:text-blue-400'>
                        B
                      </p>
                      <p className='text-xs font-extrabold text-slate-900 dark:text-white'>
                        {course.b}
                      </p>
                    </div>
                    <div className='rounded-lg bg-amber-50/80 py-1.5 dark:bg-amber-950/30'>
                      <p className='text-[10px] font-bold text-amber-700 dark:text-amber-400'>
                        C
                      </p>
                      <p className='text-xs font-extrabold text-slate-900 dark:text-white'>
                        {course.c}
                      </p>
                    </div>
                    <div className='rounded-lg bg-rose-50/80 py-1.5 dark:bg-rose-950/30'>
                      <p className='text-[10px] font-bold text-rose-700 dark:text-rose-400'>
                        D/F
                      </p>
                      <p className='text-xs font-extrabold text-slate-900 dark:text-white'>
                        {course.d + course.f}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Course Table */}
            <div className='mt-4 hidden md:block overflow-x-auto'>
              <table className='w-full text-left text-sm text-slate-600 dark:text-slate-400'>
                <thead className='border-b border-slate-200 bg-slate-50 dark:bg-slate-800 text-xs uppercase text-slate-500 dark:text-slate-400 dark:border-slate-800'>
                  <tr>
                    <th className='px-6 py-3.5 font-semibold'>Course Name</th>
                    <th className='px-6 py-3.5 font-semibold'>Avg Grade</th>
                    <th className='px-6 py-3.5 font-semibold'>Grade A</th>
                    <th className='px-6 py-3.5 font-semibold'>Grade B</th>
                    <th className='px-6 py-3.5 font-semibold'>Grade C</th>
                    <th className='px-6 py-3.5 font-semibold'>Grade D/F</th>
                  </tr>
                </thead>
                <tbody className='divide-y divide-slate-100 dark:divide-slate-800'>
                  {visibleCourses.map((course) => (
                    <tr
                      key={course.id}
                      className='hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    >
                      <td className='px-6 py-4 font-bold text-slate-900 dark:text-white'>
                        {course.name}
                      </td>
                      <td className='px-6 py-4 font-bold text-indigo-600 dark:text-indigo-400'>
                        {course.avgGrade}%
                      </td>
                      <td className='px-6 py-4 font-semibold text-emerald-600'>
                        {course.a}
                      </td>
                      <td className='px-6 py-4 font-semibold text-blue-600'>
                        {course.b}
                      </td>
                      <td className='px-6 py-4 font-semibold text-amber-600'>
                        {course.c}
                      </td>
                      <td className='px-6 py-4 font-semibold text-rose-600'>
                        {course.d + course.f}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default GradeDistribution;
