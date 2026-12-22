/**
 * ProjectDashboard Component
 * Dedicated dashboard view for Project Module overview metrics, status breakdown, and guide workload.
 */
import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FolderKanban,
  CheckCircle2,
  Clock,
  AlertCircle,
  Plus,
  BarChart2,
  Layers,
  RefreshCw,
} from 'lucide-react';
import projectService from '../../../services/projectService';
import { useAuth } from '../../../hooks/useAuth';
import {
  PageHeader,
  SectionHeader,
  StatsCard,
  Card,
  PrimaryButton,
  SecondaryButton,
  LoadingState,
  EmptyState,
} from './ui';

const ProjectDashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadStats = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await projectService.getDashboardStats();
      setStats(data);
    } catch (err) {
      console.error('Failed to load project dashboard stats', err);
      setError('Unable to load project dashboard statistics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadStats();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadStats]);

  if (loading) {
    return <LoadingState message='Loading Project Dashboard...' />;
  }

  const cards = [
    {
      title: 'Total Projects',
      value: stats?.totalProjects || 0,
      icon: FolderKanban,
      textColor: 'text-indigo-600 dark:text-indigo-400',
      bgColor: 'bg-indigo-50 dark:bg-indigo-900/30',
      link: '/projects',
    },
    {
      title: 'In Progress',
      value: stats?.activeProjects || 0,
      icon: Clock,
      textColor: 'text-blue-600 dark:text-blue-400',
      bgColor: 'bg-blue-50 dark:bg-blue-900/30',
      link: '/projects',
    },
    {
      title: 'Under Review',
      value: stats?.underReviewProjects || 0,
      icon: AlertCircle,
      textColor: 'text-amber-600 dark:text-amber-400',
      bgColor: 'bg-amber-50 dark:bg-amber-900/30',
      link: '/projects',
    },
    {
      title: 'Completed',
      value: stats?.completedProjects || 0,
      icon: CheckCircle2,
      textColor: 'text-emerald-600 dark:text-emerald-400',
      bgColor: 'bg-emerald-50 dark:bg-emerald-900/30',
      link: '/projects',
    },
  ];

  return (
    <div className='space-y-4 md:space-y-6 pt-0 pb-6 animate-fade-in'>
      <PageHeader
        title='Project Governance Dashboard'
        subtitle='Real-time analytics and management for academic final year projects'
        icon={FolderKanban}
        actions={
          <div className='flex flex-wrap items-center gap-2'>
            <SecondaryButton onClick={() => navigate('/projects')}>
              Project Catalog
            </SecondaryButton>
            {isAdmin && (
              <PrimaryButton
                icon={Plus}
                onClick={() => navigate('/projects/new')}
              >
                Create Project
              </PrimaryButton>
            )}
          </div>
        }
      />

      {error ? (
        <div className='flex flex-col items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50/70 p-10 text-center dark:border-rose-900/40 dark:bg-rose-950/20'>
          <AlertCircle className='h-8 w-8 text-rose-500' />
          <p className='text-sm font-semibold text-rose-700 dark:text-rose-300'>
            {error}
          </p>
          <button
            type='button'
            onClick={loadStats}
            className='no-touch-target inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white'
          >
            <RefreshCw size={14} /> Retry
          </button>
        </div>
      ) : (
        <>
          {/* Mobile Compact 2×2 KPI Grid */}
          <div className='grid grid-cols-2 gap-2.5 md:hidden'>
            {cards.map((card, idx) => {
              const Icon = card.icon;
              return (
                <button
                  key={idx}
                  type='button'
                  onClick={() => navigate(card.link)}
                  className='no-touch-target flex flex-col items-start gap-2 rounded-2xl border border-slate-200/90 bg-white p-3.5 text-left shadow-xs active:scale-[0.98] transition-transform dark:border-slate-800 dark:bg-slate-900'
                >
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-xl ${card.bgColor} ${card.textColor}`}
                  >
                    <Icon size={18} />
                  </span>
                  <div>
                    <p className='font-mono text-xl font-extrabold text-slate-900 dark:text-white leading-tight'>
                      {card.value}
                    </p>
                    <p className='text-[11px] font-semibold text-slate-500 dark:text-slate-400'>
                      {card.title}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Desktop Metric Cards Grid */}
          <div className='hidden md:grid gap-5 sm:grid-cols-2 lg:grid-cols-4'>
            {cards.map((card, idx) => (
              <StatsCard
                key={idx}
                title={card.title}
                value={card.value}
                icon={card.icon}
                textColor={card.textColor}
                bgColor={card.bgColor}
                onClick={() => navigate(card.link)}
              />
            ))}
          </div>

          {/* Detailed Analytics Grid */}
          <div className='grid grid-cols-1 gap-4 md:gap-6 lg:grid-cols-3'>
            <Card className='lg:col-span-2 !p-4 md:!p-6'>
              <SectionHeader
                title='Department Distribution'
                subtitle='Projects count by academic branch'
                icon={BarChart2}
              />

              <div className='space-y-3.5 md:space-y-4 mt-4 md:mt-6'>
                {!stats?.departmentBreakdown ||
                stats.departmentBreakdown.length === 0 ? (
                  <EmptyState
                    title='No Department Data'
                    description='No department distribution records available.'
                    icon={BarChart2}
                  />
                ) : (
                  stats.departmentBreakdown.map((dept, idx) => {
                    const total = stats?.totalProjects || 1;
                    const pct = Math.round((dept.count / total) * 100);
                    return (
                      <div key={idx} className='space-y-1.5'>
                        <div className='flex justify-between gap-2 text-xs font-bold text-gray-700 dark:text-gray-300'>
                          <span className='truncate'>{dept.department}</span>
                          <span className='shrink-0'>
                            {dept.count} ({pct}%)
                          </span>
                        </div>
                        <div className='h-2 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-slate-900'>
                          <div
                            className='h-full bg-indigo-600 dark:bg-indigo-500 transition-all duration-500 rounded-full'
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </Card>

            <Card className='!p-4 md:!p-6'>
              <SectionHeader
                title='Domain Categories'
                subtitle='Technology domain distribution'
                icon={Layers}
              />

              <div className='space-y-2.5 md:space-y-3 mt-4 md:mt-6'>
                {!stats?.categoryBreakdown ||
                stats.categoryBreakdown.length === 0 ? (
                  <EmptyState
                    title='No Category Data'
                    description='No domain category records available.'
                    icon={Layers}
                  />
                ) : (
                  stats.categoryBreakdown.map((cat, idx) => (
                    <div
                      key={idx}
                      className='flex items-center justify-between gap-2 rounded-xl border border-gray-100 bg-gray-50 p-3 dark:border-slate-700 dark:bg-slate-900/50'
                    >
                      <span className='truncate text-xs font-bold text-gray-800 dark:text-gray-200'>
                        {cat.category}
                      </span>
                      <span className='shrink-0 rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-extrabold text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300'>
                        {cat.count}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
};

export default ProjectDashboard;
