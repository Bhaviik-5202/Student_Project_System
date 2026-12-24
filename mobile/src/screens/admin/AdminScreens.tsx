import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  Share,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useRoute } from '@react-navigation/native';
import {
  Activity,
  Award,
  BarChart3,
  BookOpen,
  Calendar,
  Database,
  Download,
  FileBarChart,
  LineChart,
  Mail,
  PieChart,
  Plus,
  RotateCcw,
  Save,
  Share2,
  ShieldAlert,
  Trash2,
  TrendingUp,
  Users,
  X,
} from 'lucide-react-native';
import { ScrollView } from 'react-native';
import { ScreenContainer, useSmartSafeInsets } from '../../components/ScreenContainer';
import { KeyboardModalSheet } from '../../components/KeyboardModalBackdrop';
import { AppHeader } from '../../components/AppHeader';
import { StatusPopup, StatusPopupType } from '../../components/StatusPopup';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  InputField,
  LoadingState,
  ProgressBar,
  SectionHeader,
  SelectPickerField,
  StatCard,
  StatusBadge,
} from '../../components/UI';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { adminService } from '../../services/adminService';
import { projectService } from '../../services/projectService';
import { meetingService } from '../../services/meetingService';
import { peopleService } from '../../services/peopleService';
import { AuditLogEntry, BackupEntry } from '../../types';
import { getErrorMessage } from '../../utils/errorHandler';
import { formatDate, formatDateTime } from '../../utils/formatters';

type AnalyticsTab = 'overview' | 'usage' | 'visualizations' | 'reports' | 'export';

const ALL_ANALYTICS_TABS: Array<{
  id: AnalyticsTab;
  label: string;
  Icon: React.ComponentType<{ size?: number; color?: string }>;
  adminOnly?: boolean;
}> = [
  { id: 'overview', label: 'Analytics', Icon: BarChart3, adminOnly: true },
  { id: 'usage', label: 'Usage & Users', Icon: PieChart, adminOnly: true },
  { id: 'visualizations', label: 'Visualizations', Icon: LineChart, adminOnly: true },
  { id: 'reports', label: 'Reports', Icon: FileBarChart },
  { id: 'export', label: 'Export Data', Icon: Download, adminOnly: true },
];

function csvCell(v: unknown): string {
  return `"${String(v ?? '').replace(/"/g, '""')}"`;
}

/* ─── Admin Analytics & Reports Screen ──────────────────────────── */
export const AnalyticsScreen: React.FC = () => {
  const { user } = useAuth();
  const { colors } = useTheme();
  const safe = useSmartSafeInsets();
  const route = useRoute<any>();
  const isAdmin = user?.role === 'admin';

  const visibleTabs = ALL_ANALYTICS_TABS.filter((t) => !t.adminOnly || isAdmin);
  const requestedTab = route.params?.initialTab as AnalyticsTab | undefined;
  const resolveTab = (tab?: AnalyticsTab): AnalyticsTab => {
    if (tab && visibleTabs.some((t) => t.id === tab)) return tab;
    return isAdmin ? 'overview' : 'reports';
  };

  const [activeTab, setActiveTab] = useState<AnalyticsTab>(() => resolveTab(requestedTab));
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [exporting, setExporting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reports, setReports] = useState<Record<string, any>>({});
  const [grades, setGrades] = useState<Array<Record<string, any>>>([]);
  const [usageStats, setUsageStats] = useState<Record<string, any>>({});
  const [userStats, setUserStats] = useState<Record<string, any>>({});
  const [projectStats, setProjectStats] = useState<Record<string, any>>({});
  const [facultyProjects, setFacultyProjects] = useState<Array<Record<string, any>>>([]);
  const [facultyMeetings, setFacultyMeetings] = useState<Array<Record<string, any>>>([]);

  useEffect(() => {
    if (requestedTab) {
      setActiveTab(resolveTab(requestedTab));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestedTab, isAdmin]);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      if (isAdmin) {
        const [rep, grd, usg, usr, prj] = await Promise.all([
          adminService.getReportsAnalytics(),
          adminService.getGradeDistribution(),
          adminService.getUsageStatistics().catch(() => ({})),
          adminService.getUserAnalytics().catch(() => ({})),
          adminService.getProjectAnalytics().catch(() => ({})),
        ]);
        setReports(rep);
        setGrades(grd);
        setUsageStats(usg);
        setUserStats(usr);
        setProjectStats(prj);
      } else {
        const [projRes, meetRes] = await Promise.all([
          projectService.getAllProjects({ limit: 100 }),
          meetingService.getAllMeetings(),
        ]);
        setFacultyProjects(projRes.projects as unknown as Array<Record<string, any>>);
        setFacultyMeetings(meetRes as unknown as Array<Record<string, any>>);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isAdmin]);

  useFocusEffect(
    useCallback(() => {
      void load(false);
    }, [load])
  );

  const summary = reports.summary || {};
  const statusDist: Array<{ label: string; count: number; color?: string }> =
    reports.statusDistribution || [];
  const deptDist: Array<{ label: string; count: number; color?: string }> =
    reports.departmentDistribution || [];
  const totalProjects = Math.max(0, Number(summary.totalProjects || 0));

  const headerMeta: Record<AnalyticsTab, { title: string; subtitle: string }> = {
    overview: { title: 'Analytics & Reports', subtitle: 'Live Institutional Metrics' },
    usage: { title: 'Usage & User Analytics', subtitle: 'Platform adoption & roles' },
    visualizations: { title: 'Data Visualizations', subtitle: 'Interactive metric breakdowns' },
    reports: { title: 'Reports', subtitle: isAdmin ? 'System & academic summaries' : 'Guided projects & sessions' },
    export: { title: 'Export Data', subtitle: 'Download & share live CSVs' },
  };

  const handleShareReport = async (kind: 'summary' | 'projects' | 'meetings' = 'summary') => {
    try {
      if (!isAdmin || kind === 'projects') {
        const list = isAdmin
          ? (await projectService.getAllProjects({ limit: 200 })).projects
          : facultyProjects;
        const lines = [
          'Student Project System — Projects Report',
          `Generated: ${new Date().toLocaleString()}`,
          `Total: ${list.length}`,
          '',
          ...list.map(
            (p: any) =>
              `• ${p.code || 'PRJ'} | ${p.title} | ${p.status} | ${p.progress ?? 0}%`
          ),
        ];
        await Share.share({ message: lines.join('\n') });
        return;
      }
      if (kind === 'meetings') {
        const list = await meetingService.getAllMeetings();
        const lines = [
          'Student Project System — Meetings Report',
          `Generated: ${new Date().toLocaleString()}`,
          `Total: ${list.length}`,
          '',
          ...list.map(
            (m) => `• ${formatDate(m.date)} ${m.time || ''} | ${m.title} (${m.status})`
          ),
        ];
        await Share.share({ message: lines.join('\n') });
        return;
      }
      const lines = [
        'Student Project System — Analytics Report',
        `Generated: ${reports.generatedAt ? formatDateTime(reports.generatedAt) : new Date().toLocaleString()}`,
        '',
        `Total Projects: ${totalProjects}`,
        `Completed: ${summary.completedProjects ?? 0} (${summary.completionRate ?? 0}%)`,
        `Avg Progress: ${summary.averageProgress ?? 0}%`,
        `Students: ${summary.activeStudents ?? 0}/${summary.totalStudents ?? 0} active`,
        `Faculty: ${summary.activeFaculty ?? 0}/${summary.totalFaculty ?? 0} active`,
        `Meetings: ${summary.totalMeetings ?? 0} | Resources: ${summary.totalResources ?? 0}`,
        '',
        'Status Breakdown:',
        ...statusDist.map((s) => `• ${s.label}: ${s.count}`),
      ];
      if (deptDist.length > 0) {
        lines.push('', 'Departments:', ...deptDist.map((d) => `• ${d.label}: ${d.count}`));
      }
      await Share.share({ message: lines.join('\n') });
    } catch {
      // User dismissed share sheet
    }
  };

  const handleExportCsv = async (dataset: 'projects' | 'students' | 'staff' | 'users' | 'meetings') => {
    setExporting(dataset);
    try {
      let lines: string[] = [];
      if (dataset === 'projects') {
        const res = await projectService.getAllProjects({ limit: 250 });
        lines = [
          ['Code', 'Title', 'Department', 'Category', 'Type', 'Semester', 'Status', 'Progress'].map(csvCell).join(','),
          ...res.projects.map((p) =>
            [p.code, p.title, p.department, p.category, p.projectType, p.semester, p.status, `${p.progress ?? 0}%`]
              .map(csvCell)
              .join(',')
          ),
        ];
      } else if (dataset === 'students') {
        const list = await peopleService.getAllStudents();
        lines = [
          ['Enrollment No', 'Name', 'Email', 'Department', 'Semester', 'Status'].map(csvCell).join(','),
          ...list.map((s) =>
            [s.enrollmentNumber, s.name, s.email, s.department, s.semester || '', s.status]
              .map(csvCell)
              .join(',')
          ),
        ];
      } else if (dataset === 'staff') {
        const list = await peopleService.getAllStaff();
        lines = [
          ['Faculty ID', 'Name', 'Email', 'Department', 'Designation', 'Status'].map(csvCell).join(','),
          ...list.map((s) =>
            [s.facultyId || '', s.name, s.email, s.department || '', s.designation || '', s.status]
              .map(csvCell)
              .join(',')
          ),
        ];
      } else if (dataset === 'users') {
        const list = await peopleService.getAllUsers({ limit: 250 });
        lines = [
          ['Name', 'Email', 'Role', 'Department', 'Status'].map(csvCell).join(','),
          ...list.map((u) =>
            [u.name, u.email, u.role, u.department || '', u.status].map(csvCell).join(',')
          ),
        ];
      } else {
        const list = await meetingService.getAllMeetings();
        lines = [
          ['Title', 'Date', 'Time', 'Type', 'Location', 'Status', 'Participants'].map(csvCell).join(','),
          ...list.map((m) =>
            [m.title, formatDate(m.date), m.time || '', m.type, m.location || '', m.status, m.participants?.length || 0]
              .map(csvCell)
              .join(',')
          ),
        ];
      }
      await Share.share({ message: lines.join('\n'), title: `SPS_${dataset}.csv` });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setExporting(null);
    }
  };

  const renderOverview = () => (
    <>
      <View style={styles.grid}>
        <StatCard
          title="Total Projects"
          value={totalProjects}
          tintBg={colors.primarySoft}
          icon={<BarChart3 size={18} color={colors.primary} />}
        />
        <StatCard
          title="Completed"
          value={summary.completedProjects ?? 0}
          subtitle={`${summary.completionRate ?? 0}% rate`}
          tintBg={colors.successSoft}
          icon={<Award size={18} color={colors.success} />}
        />
        <StatCard
          title="Students"
          value={summary.totalStudents ?? 0}
          subtitle={`${summary.activeStudents ?? 0} active`}
          tintBg={colors.infoSoft}
          icon={<Activity size={18} color={colors.info} />}
        />
        <StatCard
          title="Faculty"
          value={summary.totalFaculty ?? 0}
          subtitle={`${summary.activeFaculty ?? 0} active`}
          tintBg={colors.purpleSoft}
          icon={<Activity size={18} color={colors.purple} />}
        />
      </View>

      <Card style={styles.metricStrip}>
        <View style={styles.metricStripCell}>
          <TrendingUp size={15} color={colors.primary} />
          <Text style={[styles.metricStripVal, { color: colors.text }]}>
            {summary.averageProgress ?? 0}%
          </Text>
          <Text style={[styles.metricStripLabel, { color: colors.textMuted }]}>Avg Progress</Text>
        </View>
        <View style={[styles.metricStripDivider, { backgroundColor: colors.divider }]} />
        <View style={styles.metricStripCell}>
          <Calendar size={15} color={colors.info} />
          <Text style={[styles.metricStripVal, { color: colors.text }]}>
            {summary.totalMeetings ?? 0}
          </Text>
          <Text style={[styles.metricStripLabel, { color: colors.textMuted }]}>Meetings</Text>
        </View>
        <View style={[styles.metricStripDivider, { backgroundColor: colors.divider }]} />
        <View style={styles.metricStripCell}>
          <BookOpen size={15} color={colors.purple} />
          <Text style={[styles.metricStripVal, { color: colors.text }]}>
            {summary.totalResources ?? 0}
          </Text>
          <Text style={[styles.metricStripLabel, { color: colors.textMuted }]}>Resources</Text>
        </View>
      </Card>

      <SectionHeader title="Project Status Breakdown" />
      <Card style={{ gap: 12, marginBottom: 16 }}>
        {statusDist.length === 0 ? (
          <Text style={{ fontSize: 13, color: colors.textMuted }}>No project status data yet.</Text>
        ) : (
          statusDist.map((item) => {
            const denom = Math.max(1, totalProjects);
            const pct = Math.round(((item.count || 0) / denom) * 100);
            return (
              <View key={item.label} style={{ gap: 5 }}>
                <View style={styles.rowBetween}>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: colors.text }}>
                    {item.label}
                  </Text>
                  <Text style={{ fontSize: 12.5, fontWeight: '800', color: colors.textSecondary }}>
                    {item.count} ({pct}%)
                  </Text>
                </View>
                <ProgressBar value={pct} color={item.color || colors.primary} />
              </View>
            );
          })
        )}
      </Card>

      {deptDist.length > 0 && (
        <>
          <SectionHeader title="Projects by Department" />
          <Card style={{ gap: 12, marginBottom: 16 }}>
            {deptDist.map((d) => {
              const denom = Math.max(1, totalProjects);
              const pct = Math.round(((d.count || 0) / denom) * 100);
              return (
                <View key={d.label} style={{ gap: 5 }}>
                  <View style={styles.rowBetween}>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: colors.text, flex: 1 }} numberOfLines={1}>
                      {d.label}
                    </Text>
                    <Text style={{ fontSize: 12.5, fontWeight: '800', color: colors.textSecondary }}>
                      {d.count} ({pct}%)
                    </Text>
                  </View>
                  <ProgressBar value={pct} color={d.color || colors.primary} />
                </View>
              );
            })}
          </Card>
        </>
      )}

      <SectionHeader title="Evaluation & Grade Distribution" />
      {grades.length === 0 ? (
        <EmptyState
          title="No evaluations yet"
          message="Real grade distributions appear here once faculty submit project reviews."
        />
      ) : (
        <View style={{ gap: 10 }}>
          {grades.map((g, idx) => (
            <Card key={g.id || `${idx}`} style={{ gap: 8 }}>
              <View style={styles.rowBetween}>
                <Text style={{ fontSize: 14, fontWeight: '800', color: colors.text, flex: 1 }} numberOfLines={1}>
                  {g.name}
                </Text>
                <Badge label={`Avg ${g.avgGrade}%`} tone="success" />
              </View>
              <View style={styles.chipMetaRow}>
                <Badge label={`A: ${g.a}`} tone="success" />
                <Badge label={`B: ${g.b}`} tone="primary" />
                <Badge label={`C: ${g.c}`} tone="info" />
                <Badge label={`D: ${g.d}`} tone="warning" />
                <Badge label={`F: ${g.f}`} tone="error" />
              </View>
            </Card>
          ))}
        </View>
      )}
    </>
  );

  const renderUsage = () => {
    const activeUsersVal = usageStats.activeUsers?.current ?? userStats.active ?? 0;
    const dailyLoginsVal = usageStats.dailyLogins?.current ?? 0;
    const storageVal = usageStats.storageUsed?.current ?? '0 MB';
    const usageItems: Array<{ feature: string; usage: number; users: number }> =
      Array.isArray(usageStats.usageData) ? usageStats.usageData : [];
    const dailyUsers: Array<{ day: string; users: number }> =
      Array.isArray(usageStats.dailyUsers) ? usageStats.dailyUsers : [];
    const maxDaily = Math.max(1, ...dailyUsers.map((d) => Number(d.users || 0)));

    return (
      <>
        <View style={styles.grid}>
          <StatCard
            title="Total Users"
            value={userStats.total ?? summary.totalStudents ?? 0}
            tintBg={colors.primarySoft}
            icon={<Users size={18} color={colors.primary} />}
          />
          <StatCard
            title="Active Users"
            value={activeUsersVal}
            subtitle={usageStats.activeUsers?.change || undefined}
            tintBg={colors.successSoft}
            icon={<Activity size={18} color={colors.success} />}
          />
          <StatCard
            title="Daily Logins"
            value={dailyLoginsVal}
            tintBg={colors.infoSoft}
            icon={<TrendingUp size={18} color={colors.info} />}
          />
          <StatCard
            title="Storage Used"
            value={storageVal}
            tintBg={colors.purpleSoft}
            icon={<Database size={18} color={colors.purple} />}
          />
        </View>

        <SectionHeader title="Feature Usage" />
        <Card style={{ gap: 12, marginBottom: 16 }}>
          {usageItems.length === 0 ? (
            <Text style={{ fontSize: 13, color: colors.textMuted }}>No usage metrics available yet.</Text>
          ) : (
            usageItems.map((u) => (
              <View key={u.feature} style={{ gap: 5 }}>
                <View style={styles.rowBetween}>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: colors.text }}>
                    {u.feature}
                  </Text>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textSecondary }}>
                    {u.usage}% • {u.users} users
                  </Text>
                </View>
                <ProgressBar value={Math.min(100, Number(u.usage || 0))} color={colors.primary} />
              </View>
            ))
          )}
        </Card>

        {dailyUsers.length > 0 && (
          <>
            <SectionHeader title="Weekly Active Users" />
            <Card style={styles.barChartCard}>
              {dailyUsers.map((d) => {
                const hPct = Math.max(8, Math.round((Number(d.users || 0) / maxDaily) * 100));
                return (
                  <View key={d.day} style={styles.barCol}>
                    <Text style={{ fontSize: 11, fontWeight: '800', color: colors.textSecondary }}>
                      {d.users}
                    </Text>
                    <View style={[styles.barTrack, { backgroundColor: colors.surface }]}>
                      <View
                        style={[
                          styles.barFill,
                          { height: `${hPct}%`, backgroundColor: colors.primary },
                        ]}
                      />
                    </View>
                    <Text style={{ fontSize: 11, fontWeight: '700', color: colors.textMuted }}>
                      {d.day}
                    </Text>
                  </View>
                );
              })}
            </Card>
          </>
        )}

        <SectionHeader title="User Role Breakdown" />
        <Card style={{ gap: 10 }}>
          {[
            { label: 'Administrators', val: Number(userStats.admins ?? 0), color: colors.warning },
            { label: 'Faculty Guides', val: Number(userStats.faculty ?? summary.totalFaculty ?? 0), color: colors.purple },
            { label: 'Students', val: Number(userStats.students ?? summary.totalStudents ?? 0), color: colors.success },
          ].map((row) => {
            const total = Math.max(1, Number(userStats.total ?? 1));
            const pct = Math.round((row.val / total) * 100);
            return (
              <View key={row.label} style={{ gap: 5 }}>
                <View style={styles.rowBetween}>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: colors.text }}>{row.label}</Text>
                  <Text style={{ fontSize: 12.5, fontWeight: '800', color: colors.textSecondary }}>{row.val}</Text>
                </View>
                <ProgressBar value={pct} color={row.color} />
              </View>
            );
          })}
        </Card>
      </>
    );
  };

  const renderVisualizations = () => {
    const pTotal = Math.max(1, Number(projectStats.total ?? totalProjects));
    const completionPct = Math.round(Number(projectStats.completionRate ?? summary.completionRate ?? 0));
    return (
      <>
        <Card style={styles.metricStrip}>
          <View style={styles.metricStripCell}>
            <Text style={[styles.metricStripVal, { color: colors.primary }]}>{projectStats.total ?? totalProjects}</Text>
            <Text style={[styles.metricStripLabel, { color: colors.textMuted }]}>Projects</Text>
          </View>
          <View style={[styles.metricStripDivider, { backgroundColor: colors.divider }]} />
          <View style={styles.metricStripCell}>
            <Text style={[styles.metricStripVal, { color: colors.success }]}>{completionPct}%</Text>
            <Text style={[styles.metricStripLabel, { color: colors.textMuted }]}>Completed</Text>
          </View>
          <View style={[styles.metricStripDivider, { backgroundColor: colors.divider }]} />
          <View style={styles.metricStripCell}>
            <Text style={[styles.metricStripVal, { color: colors.info }]}>{projectStats.inProgress ?? 0}</Text>
            <Text style={[styles.metricStripLabel, { color: colors.textMuted }]}>In Progress</Text>
          </View>
        </Card>

        <SectionHeader title="Status Distribution Chart" />
        <Card style={{ gap: 12, marginBottom: 16 }}>
          {statusDist.length === 0 ? (
            <EmptyState title="No chart data" message="Create projects to populate live status charts." />
          ) : (
            statusDist.map((item) => {
              const pct = Math.round(((item.count || 0) / pTotal) * 100);
              return (
                <View key={item.label} style={{ gap: 5 }}>
                  <View style={styles.rowBetween}>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: colors.text }}>{item.label}</Text>
                    <Badge label={`${item.count} (${pct}%)`} tone="primary" />
                  </View>
                  <ProgressBar value={pct} height={11} color={item.color || colors.primary} />
                </View>
              );
            })
          )}
        </Card>

        <SectionHeader title="Department Distribution Chart" />
        <Card style={{ gap: 12 }}>
          {deptDist.length === 0 ? (
            <Text style={{ fontSize: 13, color: colors.textMuted }}>No department breakdown available yet.</Text>
          ) : (
            deptDist.map((item) => {
              const pct = Math.round(((item.count || 0) / pTotal) * 100);
              return (
                <View key={item.label} style={{ gap: 5 }}>
                  <View style={styles.rowBetween}>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: colors.text, flex: 1 }} numberOfLines={1}>
                      {item.label}
                    </Text>
                    <Text style={{ fontSize: 12.5, fontWeight: '800', color: colors.textSecondary }}>
                      {item.count} ({pct}%)
                    </Text>
                  </View>
                  <ProgressBar value={pct} height={11} color={item.color || colors.info} />
                </View>
              );
            })
          )}
        </Card>
      </>
    );
  };

  const renderReports = () => {
    const guidedCompleted = facultyProjects.filter((p) => p.status === 'completed').length;
    const guidedAvg =
      facultyProjects.length > 0
        ? Math.round(
            facultyProjects.reduce((sum, p) => sum + Number(p.progress || 0), 0) /
              facultyProjects.length
          )
        : 0;
    return (
      <>
        {!isAdmin && (
          <View style={styles.grid}>
            <StatCard
              title="Guided Projects"
              value={facultyProjects.length}
              tintBg={colors.primarySoft}
              icon={<BarChart3 size={18} color={colors.primary} />}
            />
            <StatCard
              title="Completed"
              value={guidedCompleted}
              subtitle={`${guidedAvg}% avg`}
              tintBg={colors.successSoft}
              icon={<Award size={18} color={colors.success} />}
            />
            <StatCard
              title="Meetings"
              value={facultyMeetings.length}
              tintBg={colors.infoSoft}
              icon={<Calendar size={18} color={colors.info} />}
            />
          </View>
        )}

        <SectionHeader title="Instant Live Reports" />
        <View style={{ gap: 10 }}>
          {isAdmin && (
            <Card style={{ gap: 8 }}>
              <Text style={{ fontSize: 15, fontWeight: '800', color: colors.text }}>
                Executive Institutional Summary
              </Text>
              <Text style={{ fontSize: 12.5, color: colors.textSecondary }}>
                Live snapshot of projects, students, faculty, meetings, resources, and department metrics.
              </Text>
              <Button
                title="Share Summary Report"
                onPress={() => handleShareReport('summary')}
                icon={<Share2 size={15} color="#ffffff" />}
              />
            </Card>
          )}
          <Card style={{ gap: 8 }}>
            <Text style={{ fontSize: 15, fontWeight: '800', color: colors.text }}>
              {isAdmin ? 'All Projects Progress Report' : 'Guided Projects Progress Report'}
            </Text>
            <Text style={{ fontSize: 12.5, color: colors.textSecondary }}>
              Code, title, current status, and live completion percentage for every accessible project.
            </Text>
            <Button
              title="Share Projects Report"
              variant="secondary"
              onPress={() => handleShareReport('projects')}
              icon={<Share2 size={15} color={colors.text} />}
            />
          </Card>
          <Card style={{ gap: 8 }}>
            <Text style={{ fontSize: 15, fontWeight: '800', color: colors.text }}>
              Meetings & Review Log
            </Text>
            <Text style={{ fontSize: 12.5, color: colors.textSecondary }}>
              Scheduled and completed sessions with dates, times, and statuses.
            </Text>
            <Button
              title="Share Meetings Report"
              variant="secondary"
              onPress={() => handleShareReport('meetings')}
              icon={<Share2 size={15} color={colors.text} />}
            />
          </Card>
        </View>
      </>
    );
  };

  const renderExport = () => (
    <>
      <SectionHeader title="Export Live CSV Datasets" />
      <View style={{ gap: 10 }}>
        {([
          { key: 'projects', title: 'Projects Catalog (CSV)', desc: 'Codes, titles, departments, categories, statuses & progress.' },
          { key: 'students', title: 'Student Directory (CSV)', desc: 'Enrollment numbers, names, emails, departments & semesters.' },
          { key: 'staff', title: 'Staff Directory (CSV)', desc: 'Faculty IDs, names, emails, departments & designations.' },
          { key: 'users', title: 'All User Accounts (CSV)', desc: 'Complete account roster with roles and active status.' },
          { key: 'meetings', title: 'Meetings Schedule (CSV)', desc: 'Dates, times, locations, types & participant counts.' },
        ] as const).map((ds) => (
          <Card key={ds.key} style={{ gap: 8 }}>
            <Text style={{ fontSize: 15, fontWeight: '800', color: colors.text }}>{ds.title}</Text>
            <Text style={{ fontSize: 12.5, color: colors.textSecondary }}>{ds.desc}</Text>
            <Button
              title={exporting === ds.key ? 'Preparing CSV...' : 'Export & Share CSV'}
              loading={exporting === ds.key}
              onPress={() => handleExportCsv(ds.key)}
              icon={<Download size={15} color="#ffffff" />}
            />
          </Card>
        ))}
      </View>
    </>
  );

  const meta = headerMeta[activeTab];

  return (
    <ScreenContainer scroll={false}>
      <AppHeader
        title={meta.title}
        subtitle={meta.subtitle}
        rightAction={
          !loading && !error ? (
            <TouchableOpacity
              onPress={() => handleShareReport(isAdmin ? 'summary' : 'projects')}
              style={[styles.headerActionBtn, { backgroundColor: colors.primarySoft }]}
              accessibilityLabel="Share report summary"
            >
              <Share2 size={17} color={colors.primary} />
            </TouchableOpacity>
          ) : null
        }
      />

      {visibleTabs.length > 1 && (
        <View style={[styles.tabWrap, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tabRow}
          >
            {visibleTabs.map(({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <TouchableOpacity
                  key={id}
                  onPress={() => setActiveTab(id)}
                  style={[
                    styles.tabChip,
                    {
                      backgroundColor: active ? colors.primary : colors.surface,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Icon size={14} color={active ? '#ffffff' : colors.textSecondary} />
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '700',
                      color: active ? '#ffffff' : colors.textSecondary,
                    }}
                  >
                    {label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {loading && Object.keys(reports).length === 0 && facultyProjects.length === 0 ? (
        <LoadingState message="Calculating live metrics..." />
      ) : error && Object.keys(reports).length === 0 && facultyProjects.length === 0 ? (
        <View style={{ padding: 16 }}>
          <ErrorState message={error} onRetry={() => load(false)} />
        </View>
      ) : (
        <ScreenContainer
          edges={['left', 'right', 'bottom']}
          refreshing={refreshing}
          onRefresh={() => load(true)}
          contentStyle={{ paddingBottom: Math.max(28, safe.bottom + 16) }}
        >
          {activeTab === 'overview' && isAdmin && renderOverview()}
          {activeTab === 'usage' && isAdmin && renderUsage()}
          {activeTab === 'visualizations' && isAdmin && renderVisualizations()}
          {activeTab === 'reports' && renderReports()}
          {activeTab === 'export' && isAdmin && renderExport()}

          {reports.generatedAt && isAdmin ? (
            <Text style={{ textAlign: 'center', fontSize: 11, color: colors.textMuted, marginTop: 16 }}>
              Updated: {formatDateTime(reports.generatedAt)}
            </Text>
          ) : null}
        </ScreenContainer>
      )}
    </ScreenContainer>
  );
};

/* ─── Audit Logs Screen ─────────────────────────────────────────── */
export const AuditLogsScreen: React.FC = () => {
  const { colors } = useTheme();
  const safe = useSmartSafeInsets();
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const list = await adminService.getAuditLogs({ limit: 50 });
      setLogs(list);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load(false);
  }, [load]);

  return (
    <ScreenContainer scroll={false}>
      <AppHeader title="Audit Logs" subtitle="Security & System Events" />
      {loading && logs.length === 0 ? (
        <LoadingState message="Loading audit trail..." />
      ) : error && logs.length === 0 ? (
        <View style={{ padding: 16 }}>
          <ErrorState message={error} onRetry={() => load(false)} />
        </View>
      ) : (
        <FlatList
          data={logs}
          keyExtractor={(item, idx) => (item._id || item.id || `${idx}`).toString()}
          contentContainerStyle={[styles.list, { paddingBottom: Math.max(28, safe.bottom + 16) }]}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => load(true)} colors={[colors.primary]} />
          }
          renderItem={({ item }) => (
            <Card style={{ gap: 6 }}>
              <View style={styles.rowBetween}>
                <Text style={{ fontSize: 14, fontWeight: '800', color: colors.text }}>
                  {item.action}
                </Text>
                <StatusBadge status={item.status} />
              </View>
              {item.details ? (
                <Text style={{ fontSize: 13, color: colors.textSecondary }}>{item.details}</Text>
              ) : null}
              <Text style={{ fontSize: 11, color: colors.textMuted }}>
                {formatDateTime(item.createdAt)} {item.ip ? `• IP ${item.ip}` : ''}
              </Text>
            </Card>
          )}
          ListEmptyComponent={<EmptyState title="No audit logs" message="Security events will appear here." />}
        />
      )}
    </ScreenContainer>
  );
};

/* ─── System Settings Screen ────────────────────────────────────── */
const DEFAULT_SYSTEM_SETTINGS = {
  academicYear: '2025-26',
  currentSemester: 'Semester 7',
  maintenanceMode: false,
  emailNotifications: true,
  fileUploadLimit: 25,
  allowedFileFormats: 'pdf, doc, docx, ppt, pptx, xls, xlsx, txt, zip, png, jpg, jpeg',
};

const ACADEMIC_YEAR_OPTIONS = [
  { label: '2024-25', value: '2024-25' },
  { label: '2025-26', value: '2025-26' },
  { label: '2026-27', value: '2026-27' },
  { label: '2027-28', value: '2027-28' },
  { label: '2028-29', value: '2028-29' },
];

const SEMESTER_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({
  label: `Semester ${n}`,
  value: `Semester ${n}`,
}));

interface PopupState {
  visible: boolean;
  type: StatusPopupType;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm?: () => void;
}

const CLOSED_POPUP: PopupState = {
  visible: false,
  type: 'info',
  title: '',
  message: '',
};

export const SystemSettingsScreen: React.FC = () => {
  const { colors } = useTheme();
  const safe = useSmartSafeInsets();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState<Record<string, any>>(DEFAULT_SYSTEM_SETTINGS);
  const [initialSettings, setInitialSettings] = useState<Record<string, any>>(DEFAULT_SYSTEM_SETTINGS);
  const [popup, setPopup] = useState<PopupState>(CLOSED_POPUP);

  const loadSettings = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const data = await adminService.getSystemSettings();
      const merged: Record<string, any> = { ...DEFAULT_SYSTEM_SETTINGS };
      Object.keys(DEFAULT_SYSTEM_SETTINGS).forEach((key) => {
        if (data && data[key] !== undefined) merged[key] = data[key];
      });
      setSettings(merged);
      setInitialSettings(merged);
    } catch (err) {
      if (isRefresh) {
        setPopup({
          visible: true,
          type: 'error',
          title: 'Refresh Failed',
          message: getErrorMessage(err, 'Could not load system settings.'),
        });
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadSettings(false);
  }, [loadSettings]);

  const snapshotOf = (s: Record<string, any>) =>
    JSON.stringify({
      academicYear: String(s.academicYear || ''),
      currentSemester: String(s.currentSemester || ''),
      maintenanceMode: Boolean(s.maintenanceMode),
      emailNotifications: Boolean(s.emailNotifications),
      fileUploadLimit: Number(s.fileUploadLimit || 25),
      allowedFileFormats: String(s.allowedFileFormats || '').trim(),
    });

  const isDirty = snapshotOf(settings) !== snapshotOf(initialSettings);

  const handleToggleMaintenance = (nextVal: boolean) => {
    if (nextVal) {
      setPopup({
        visible: true,
        type: 'warning',
        title: 'Enable Maintenance?',
        message: 'Non-admin write requests will return 503 until maintenance mode is disabled.',
        cancelLabel: 'Cancel',
        confirmLabel: 'Enable',
        onConfirm: () => {
          setSettings((p) => ({ ...p, maintenanceMode: true }));
          setPopup(CLOSED_POPUP);
        },
      });
    } else {
      setSettings((p) => ({ ...p, maintenanceMode: false }));
    }
  };

  const handleReset = () => {
    setSettings(initialSettings);
  };

  const handleSave = async () => {
    const mb = Number(settings.fileUploadLimit);
    if (!Number.isFinite(mb) || mb < 1 || mb > 50) {
      setPopup({
        visible: true,
        type: 'warning',
        title: 'Invalid Limit',
        message: 'Max upload size must be between 1 and 50 MB.',
      });
      return;
    }

    const payload = {
      academicYear: String(settings.academicYear || '2025-26'),
      currentSemester: String(settings.currentSemester || 'Semester 7'),
      maintenanceMode: Boolean(settings.maintenanceMode),
      emailNotifications: Boolean(settings.emailNotifications),
      fileUploadLimit: Math.round(mb),
      allowedFileFormats: String(settings.allowedFileFormats || '').trim(),
    };

    setSaving(true);
    try {
      await adminService.bulkUpdateSystemSettings(payload);
      setSettings(payload);
      setInitialSettings(payload);
      setPopup({
        visible: true,
        type: 'success',
        title: 'Settings Saved',
        message: 'System configuration updated and enforced live.',
      });
    } catch (err) {
      setPopup({
        visible: true,
        type: 'error',
        title: 'Save Failed',
        message: getErrorMessage(err, 'Could not update system settings.'),
      });
    } finally {
      setSaving(false);
    }
  };

  const yearOptions = ACADEMIC_YEAR_OPTIONS.some((o) => o.value === String(settings.academicYear || ''))
    ? ACADEMIC_YEAR_OPTIONS
    : [
        { label: String(settings.academicYear), value: String(settings.academicYear) },
        ...ACADEMIC_YEAR_OPTIONS,
      ];

  const semOptions = SEMESTER_OPTIONS.some((o) => o.value === String(settings.currentSemester || ''))
    ? SEMESTER_OPTIONS
    : [
        { label: String(settings.currentSemester), value: String(settings.currentSemester) },
        ...SEMESTER_OPTIONS,
      ];

  const parsedFormats = String(settings.allowedFileFormats || '')
    .split(',')
    .map((e) => e.trim().replace(/^\./, '').toUpperCase())
    .filter(Boolean);

  const isMaintenance = Boolean(settings.maintenanceMode);

  return (
    <ScreenContainer scroll={false}>
      <AppHeader
        title="System Settings"
        subtitle="Term, Uploads & Availability"
      />
      {loading ? (
        <LoadingState message="Loading settings..." />
      ) : (
        <ScreenContainer
          edges={['left', 'right', 'bottom']}
          refreshing={refreshing}
          onRefresh={() => {
            void loadSettings(true);
          }}
          contentStyle={{ paddingBottom: Math.max(28, safe.bottom + 18) }}
        >
          {/* Live Status Summary */}
          <Card
            style={[
              styles.summaryBanner,
              {
                borderColor: isMaintenance ? colors.warning : colors.border,
                backgroundColor: isMaintenance ? colors.warningSoft : colors.card,
              },
            ]}
          >
            <View style={styles.rowBetween}>
              <Text style={{ fontSize: 15, fontWeight: '800', color: colors.text, flex: 1 }}>
                {String(settings.currentSemester || 'Semester 7')} • {String(settings.academicYear || '2025-26')}
              </Text>
              <Badge
                label={isMaintenance ? 'Maintenance' : 'Online'}
                tone={isMaintenance ? 'warning' : 'success'}
              />
            </View>
            <View style={styles.chipMetaRow}>
              <Badge label={`Max ${settings.fileUploadLimit ?? 25} MB`} tone="primary" />
              <Badge label={settings.emailNotifications ? 'Emails On' : 'Emails Off'} tone="info" />
              {isDirty ? <Badge label="Unsaved" tone="warning" /> : null}
            </View>
          </Card>

          {/* Active Academic Term */}
          <SectionHeader title="Active Academic Term" />
          <Card style={styles.sectionCard}>
            <View style={styles.twoCol}>
              <SelectPickerField
                label="Academic Year"
                compact
                style={styles.colItem}
                value={String(settings.academicYear || '')}
                onSelect={(v) => setSettings((p) => ({ ...p, academicYear: v }))}
                options={yearOptions}
              />
              <SelectPickerField
                label="Semester"
                compact
                style={styles.colItem}
                value={String(settings.currentSemester || '')}
                onSelect={(v) => setSettings((p) => ({ ...p, currentSemester: v }))}
                options={semOptions}
              />
            </View>
          </Card>

          {/* Upload Enforcement */}
          <SectionHeader title="Upload & Storage Limits" />
          <Card style={styles.sectionCard}>
            <InputField
              label="Max File Upload Size (1–50 MB)"
              required
              value={String(settings.fileUploadLimit ?? '')}
              onChangeText={(v) => setSettings((p) => ({ ...p, fileUploadLimit: v.replace(/[^0-9]/g, '') }))}
              keyboardType="number-pad"
              placeholder="25"
            />
            <InputField
              label="Allowed File Extensions (comma-separated)"
              value={String(settings.allowedFileFormats || '')}
              onChangeText={(v) => setSettings((p) => ({ ...p, allowedFileFormats: v }))}
              autoCapitalize="none"
              placeholder="pdf, doc, docx, ppt, pptx, zip, png, jpg"
            />
            {parsedFormats.length > 0 && (
              <View style={styles.chipMetaRow}>
                {parsedFormats.slice(0, 12).map((ext) => (
                  <Badge key={ext} label={`.${ext}`} tone="neutral" />
                ))}
              </View>
            )}
          </Card>

          {/* Security & Availability */}
          <SectionHeader title="Security & Availability" />
          <Card
            style={[
              styles.sectionCard,
              { paddingVertical: 6 },
              isMaintenance && { borderColor: colors.warning },
            ]}
          >
            <View style={styles.settingRow}>
              <View style={[styles.settingIcon, { backgroundColor: colors.warningSoft }]}>
                <ShieldAlert size={17} color={colors.warning} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.settingTitle, { color: colors.text }]}>
                  Maintenance Mode
                </Text>
                <Text style={[styles.settingSub, { color: colors.textMuted }]}>
                  Block non-admin edits (503) during updates
                </Text>
              </View>
              <Switch
                value={isMaintenance}
                onValueChange={handleToggleMaintenance}
                trackColor={{ false: colors.border, true: colors.warning }}
                thumbColor="#ffffff"
              />
            </View>

            <View style={[styles.settingRow, { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.divider }]}>
              <View style={[styles.settingIcon, { backgroundColor: colors.primarySoft }]}>
                <Mail size={17} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.settingTitle, { color: colors.text }]}>
                  Email Notifications
                </Text>
                <Text style={[styles.settingSub, { color: colors.textMuted }]}>
                  Allow automated project &amp; review alerts
                </Text>
              </View>
              <Switch
                value={Boolean(settings.emailNotifications)}
                onValueChange={(v) => setSettings((p) => ({ ...p, emailNotifications: v }))}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor="#ffffff"
              />
            </View>
          </Card>

          <View style={styles.saveActions}>
            {isDirty && (
              <Button
                title="Reset"
                variant="outline"
                onPress={handleReset}
                icon={<RotateCcw size={15} color={colors.text} />}
                style={{ minWidth: 104 }}
              />
            )}
            <Button
              title="Save Changes"
              onPress={handleSave}
              loading={saving}
              icon={<Save size={16} color="#ffffff" />}
              style={{ flex: 1 }}
            />
          </View>
        </ScreenContainer>
      )}

      <StatusPopup
        visible={popup.visible}
        type={popup.type}
        title={popup.title}
        message={popup.message}
        confirmLabel={popup.confirmLabel}
        cancelLabel={popup.cancelLabel}
        onConfirm={popup.onConfirm}
        onClose={() => setPopup(CLOSED_POPUP)}
      />
    </ScreenContainer>
  );
};

/* ─── Real Database Backups Screen ──────────────────────────────── */
function formatTotalSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  if (bytes >= 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${bytes} B`;
}

export const BackupsScreen: React.FC = () => {
  const { colors } = useTheme();
  const safe = useSmartSafeInsets();
  const [backups, setBackups] = useState<BackupEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [createModal, setCreateModal] = useState(false);
  const [backupName, setBackupName] = useState('');
  const [backupType, setBackupType] = useState<'Full' | 'Incremental'>('Full');
  const [popup, setPopup] = useState<PopupState>(CLOSED_POPUP);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const list = await adminService.getBackups();
      setBackups(list);
    } catch (err) {
      const msg = getErrorMessage(err, 'Could not load database backups.');
      setError(msg);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load(false);
    }, [load])
  );

  const totalBytes = backups.reduce((sum, b) => sum + (b.sizeBytes || 0), 0);
  const totalDocs = backups.reduce((sum, b) => sum + (b.totalDocuments || 0), 0);

  const handleCreate = async () => {
    if (creating) return;
    setCreating(true);
    try {
      const res = await adminService.createBackup({
        name: backupName.trim() || undefined,
        type: backupType,
      });
      setCreateModal(false);
      setBackupName('');
      setBackupType('Full');
      setPopup({
        visible: true,
        type: 'success',
        title: 'Backup Created',
        message: res.message || 'Real database snapshot saved to MongoDB.',
      });
      await load(true);
    } catch (err) {
      setPopup({
        visible: true,
        type: 'error',
        title: 'Backup Failed',
        message: getErrorMessage(err, 'Failed to create backup snapshot.'),
      });
    } finally {
      setCreating(false);
    }
  };

  const handleRestore = (b: BackupEntry) => {
    const targetId = b.id || b._id || '';
    setPopup({
      visible: true,
      type: 'warning',
      title: 'Restore Snapshot?',
      message: `Restore "${b.name}" (${b.totalDocuments ?? 0} docs)? Your active admin account stays protected.`,
      cancelLabel: 'Cancel',
      confirmLabel: 'Restore',
      onConfirm: async () => {
        setPopup(CLOSED_POPUP);
        try {
          const res = await adminService.restoreBackup(targetId);
          setPopup({
            visible: true,
            type: 'success',
            title: 'Restored',
            message: res.message || 'Backup restored successfully.',
          });
          await load(true);
        } catch (err) {
          setPopup({
            visible: true,
            type: 'error',
            title: 'Restore Failed',
            message: getErrorMessage(err),
          });
        }
      },
    });
  };

  const handleDelete = (b: BackupEntry) => {
    const targetId = b.id || b._id || '';
    setPopup({
      visible: true,
      type: 'error',
      title: 'Delete Snapshot?',
      message: `Permanently remove "${b.name}"?`,
      cancelLabel: 'Cancel',
      confirmLabel: 'Delete',
      onConfirm: async () => {
        setPopup(CLOSED_POPUP);
        try {
          await adminService.deleteBackup(targetId);
          await load(true);
        } catch (err) {
          setPopup({
            visible: true,
            type: 'error',
            title: 'Delete Failed',
            message: getErrorMessage(err),
          });
        }
      },
    });
  };

  return (
    <ScreenContainer scroll={false}>
      <AppHeader
        title="Database Backups"
        subtitle={`${backups.length} real snapshot${backups.length === 1 ? '' : 's'}`}
      />
      {loading && backups.length === 0 ? (
        <LoadingState message="Loading backups..." />
      ) : error && backups.length === 0 ? (
        <View style={{ padding: 16 }}>
          <ErrorState message={error} onRetry={() => load(false)} />
        </View>
      ) : (
        <ScreenContainer
          edges={['left', 'right', 'bottom']}
          refreshing={refreshing}
          onRefresh={() => load(true)}
          contentStyle={{ paddingBottom: 88 }}
        >
          <Card style={styles.metricStrip}>
            <View style={styles.metricStripCell}>
              <Text style={[styles.metricStripVal, { color: colors.primary }]}>{backups.length}</Text>
              <Text style={[styles.metricStripLabel, { color: colors.textMuted }]}>Snapshots</Text>
            </View>
            <View style={[styles.metricStripDivider, { backgroundColor: colors.divider }]} />
            <View style={styles.metricStripCell}>
              <Text style={[styles.metricStripVal, { color: colors.text }]}>{formatTotalSize(totalBytes)}</Text>
              <Text style={[styles.metricStripLabel, { color: colors.textMuted }]}>Total Size</Text>
            </View>
            <View style={[styles.metricStripDivider, { backgroundColor: colors.divider }]} />
            <View style={styles.metricStripCell}>
              <Text style={[styles.metricStripVal, { color: colors.text }]}>{totalDocs}</Text>
              <Text style={[styles.metricStripLabel, { color: colors.textMuted }]}>Records</Text>
            </View>
          </Card>

          <View style={{ gap: 10 }}>
            {backups.length === 0 ? (
              <EmptyState
                title="No backups yet"
                message="Tap + below to capture a real MongoDB snapshot."
                actionLabel="Create Backup"
                onAction={() => setCreateModal(true)}
              />
            ) : (
              backups.map((b) => {
                const nonEmptyCols = (b.collections || []).filter((c) => c.count > 0);
                return (
                  <Card key={b.id || b._id} style={{ gap: 9 }}>
                    <View style={styles.rowBetween}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                        <Database size={18} color={colors.primary} />
                        <Text style={{ fontSize: 14, fontWeight: '800', color: colors.text, flex: 1 }} numberOfLines={1}>
                          {b.name}
                        </Text>
                      </View>
                      <StatusBadge status={b.status} />
                    </View>
                    <View style={styles.chipMetaRow}>
                      <Badge label={b.type} tone={b.type === 'Full' ? 'primary' : 'info'} />
                      <Badge label={b.size} tone="neutral" />
                      {typeof b.totalDocuments === 'number' ? (
                        <Badge label={`${b.totalDocuments} docs`} tone="purple" />
                      ) : null}
                    </View>
                    {nonEmptyCols.length > 0 && (
                      <Text style={{ fontSize: 11.5, color: colors.textSecondary, lineHeight: 16 }}>
                        {nonEmptyCols.map((c) => `${c.name}: ${c.count}`).join(' • ')}
                      </Text>
                    )}
                    <Text style={{ fontSize: 11.5, color: colors.textMuted }}>
                      Created: {b.createdAt ? formatDateTime(b.createdAt) : b.date}
                      {b.restoredAt ? `\nRestored: ${formatDateTime(b.restoredAt)}` : ''}
                    </Text>
                    <View style={{ flexDirection: 'row', gap: 10 }}>
                      <Button
                        title="Restore"
                        variant="secondary"
                        onPress={() => handleRestore(b)}
                        icon={<RotateCcw size={14} color={colors.text} />}
                        style={{ flex: 1, paddingVertical: 8 }}
                      />
                      <Button
                        title="Delete"
                        variant="danger"
                        onPress={() => handleDelete(b)}
                        icon={<Trash2 size={14} color="#ffffff" />}
                        style={{ flex: 1, paddingVertical: 8 }}
                      />
                    </View>
                  </Card>
                );
              })
            )}
          </View>
        </ScreenContainer>
      )}

      <TouchableOpacity
        activeOpacity={0.85}
        disabled={creating}
        onPress={() => setCreateModal(true)}
        style={[
          styles.fab,
          {
            backgroundColor: colors.primary,
            bottom: Math.max(16, safe.bottom + 12),
            opacity: creating ? 0.65 : 1,
          },
        ]}
        accessibilityLabel="Create database backup"
      >
        <Plus size={22} color="#ffffff" strokeWidth={2.4} />
      </TouchableOpacity>

      <Modal
        visible={createModal}
        transparent
        animationType="slide"
        onRequestClose={() => setCreateModal(false)}
      >
        <KeyboardModalSheet onClose={() => setCreateModal(false)}>
            <View style={styles.rowBetween}>
              <Text style={{ fontSize: 17, fontWeight: '800', color: colors.text }}>
                Create Snapshot
              </Text>
              <TouchableOpacity onPress={() => setCreateModal(false)}>
                <X size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            <InputField
              label="Snapshot Name (Optional)"
              value={backupName}
              onChangeText={setBackupName}
              placeholder="Auto-generated if left blank"
              maxLength={120}
            />
            <SelectPickerField
              label="Backup Type"
              value={backupType}
              onSelect={(v) => setBackupType(v as 'Full' | 'Incremental')}
              options={[
                { label: 'Full Snapshot', value: 'Full', subtitle: 'Captures all records across collections' },
                { label: 'Incremental Snapshot', value: 'Incremental', subtitle: 'Captures changes since last backup' },
              ]}
            />
            <Button
              title={creating ? 'Creating Snapshot...' : 'Create Backup Now'}
              onPress={handleCreate}
              loading={creating}
              icon={<Database size={16} color="#ffffff" />}
            />
        </KeyboardModalSheet>
      </Modal>

      <StatusPopup
        visible={popup.visible}
        type={popup.type}
        title={popup.title}
        message={popup.message}
        confirmLabel={popup.confirmLabel}
        cancelLabel={popup.cancelLabel}
        onConfirm={popup.onConfirm}
        onClose={() => setPopup(CLOSED_POPUP)}
      />
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 18 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  list: { padding: 14, gap: 10, paddingBottom: 30 },
  summaryBanner: { marginBottom: 14, gap: 9 },
  chipMetaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  sectionCard: { marginBottom: 14 },
  twoCol: { flexDirection: 'row', gap: 10 },
  colItem: { flex: 1 },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
  },
  settingIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingTitle: { fontSize: 14, fontWeight: '700' },
  settingSub: { fontSize: 11.5, marginTop: 1 },
  saveActions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  headerActionBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    marginBottom: 16,
    paddingVertical: 12,
  },
  metricStripCell: { flex: 1, alignItems: 'center', gap: 3 },
  metricStripVal: { fontSize: 17, fontWeight: '900' },
  metricStripLabel: { fontSize: 11, fontWeight: '600' },
  metricStripDivider: { width: StyleSheet.hairlineWidth, height: 32 },
  tabWrap: { borderBottomWidth: StyleSheet.hairlineWidth },
  tabRow: { paddingHorizontal: 14, paddingVertical: 10, gap: 8 },
  tabChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  barChartCard: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 8,
    height: 150,
    marginBottom: 16,
  },
  barCol: { flex: 1, alignItems: 'center', gap: 5, height: '100%', justifyContent: 'flex-end' },
  barTrack: { width: '70%', flex: 1, borderRadius: 8, overflow: 'hidden', justifyContent: 'flex-end' },
  barFill: { width: '100%', borderRadius: 8 },
  sheetBackdrop: { flex: 1, backgroundColor: 'rgba(2,6,23,0.55)', justifyContent: 'flex-end' },
  sheetBody: { borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 20, paddingTop: 10, gap: 6 },
  dragHandle: { width: 38, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 10 },
  fab: {
    position: 'absolute',
    right: 16,
    width: 54,
    height: 54,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0f172a',
    shadowOpacity: 0.22,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
});
