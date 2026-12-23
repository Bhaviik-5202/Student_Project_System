import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  Activity,
  Award,
  BarChart3,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Database,
  Flag,
  FolderKanban,
  GraduationCap,
  Layers,
  Plus,
  Settings,
  Shield,
  Users,
} from 'lucide-react-native';
import { ScreenContainer } from '../../components/ScreenContainer';
import { AppHeader } from '../../components/AppHeader';
import { AnimatedScreenTransition } from '../../components/animations';
import {
  Avatar,
  Badge,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  ProgressBar,
  SectionHeader,
  StatCard,
  StatusBadge,
} from '../../components/UI';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useNotifications } from '../../context/NotificationContext';
import { adminService } from '../../services/adminService';
import { ROLE_LABELS } from '../../config/roles';
import {
  AdminDashboardData,
  FacultyDashboardData,
  StudentDashboardData,
} from '../../types';
import { getErrorMessage } from '../../utils/errorHandler';
import { formatDate, timeAgo } from '../../utils/formatters';

function getGreeting(): string {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good Morning';
  if (hr < 17) return 'Good Afternoon';
  return 'Good Evening';
}

export const DashboardScreen: React.FC = () => {
  const { user } = useAuth();
  const { colors } = useTheme();
  const { unreadCount } = useNotifications();
  const navigation = useNavigation<any>();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [adminData, setAdminData] = useState<AdminDashboardData | null>(null);
  const [facultyData, setFacultyData] = useState<FacultyDashboardData | null>(null);
  const [studentData, setStudentData] = useState<StudentDashboardData | null>(null);

  const loadDashboard = useCallback(async (isRefresh = false) => {
    if (!user) return;
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      if (user.role === 'admin') {
        const data = await adminService.getAdminDashboard();
        setAdminData(data);
      } else if (user.role === 'faculty') {
        const data = await adminService.getFacultyDashboard();
        setFacultyData(data);
      } else {
        const data = await adminService.getStudentDashboard();
        setStudentData(data);
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load dashboard.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useEffect(() => {
    loadDashboard(false);
  }, [loadDashboard]);

  const activeData =
    user?.role === 'admin'
      ? adminData
      : user?.role === 'faculty'
        ? facultyData
        : studentData;

  const quickActions = React.useMemo(() => {
    if (user?.role === 'admin') {
      return [
        { label: 'New Project', icon: Plus, color: colors.primary, bg: colors.primarySoft, route: 'ProjectForm' },
        { label: 'Users', icon: Shield, color: colors.indigo, bg: colors.indigoSoft, route: 'UserManagement' },
        { label: 'Students', icon: GraduationCap, color: colors.success, bg: colors.successSoft, route: 'StudentsList' },
        { label: 'Staff', icon: Users, color: colors.info, bg: colors.infoSoft, route: 'StaffList' },
        { label: 'Guides', icon: Award, color: colors.purple, bg: colors.purpleSoft, route: 'GuideAllocation' },
        { label: 'Project Types', icon: Layers, color: colors.warning, bg: colors.warningSoft, route: 'ProjectTypes' },
        { label: 'Analytics', icon: BarChart3, color: colors.primary, bg: colors.primarySoft, route: 'Analytics' },
        { label: 'Audit Logs', icon: Activity, color: colors.error, bg: colors.errorSoft, route: 'AuditLogs' },
        { label: 'Sys Settings', icon: Settings, color: colors.textSecondary, bg: colors.surface, route: 'SystemSettings' },
        { label: 'Backups', icon: Database, color: colors.success, bg: colors.successSoft, route: 'Backups' },
      ];
    }
    if (user?.role === 'faculty') {
      return [
        { label: 'Projects', icon: FolderKanban, color: colors.primary, bg: colors.primarySoft, route: 'ProjectsTab' },
        { label: 'Students', icon: GraduationCap, color: colors.success, bg: colors.successSoft, route: 'StudentsList' },
        { label: 'New Meeting', icon: Calendar, color: colors.indigo, bg: colors.indigoSoft, route: 'MeetingForm' },
        { label: 'Timelines', icon: Flag, color: colors.warning, bg: colors.warningSoft, route: 'Timelines' },
      ];
    }
    return [
      { label: 'My Projects', icon: FolderKanban, color: colors.primary, bg: colors.primarySoft, route: 'ProjectsTab' },
      { label: 'Milestones', icon: Flag, color: colors.warning, bg: colors.warningSoft, route: 'Timelines' },
      { label: 'Meetings', icon: Calendar, color: colors.indigo, bg: colors.indigoSoft, route: 'MeetingsTab' },
      { label: 'Resources', icon: BookOpen, color: colors.success, bg: colors.successSoft, route: 'ResourcesTab' },
    ];
  }, [user?.role, colors]);

  return (
    <ScreenContainer scroll={false}>
      <AppHeader
        title="Dashboard"
        subtitle={user ? `${ROLE_LABELS[user.role]} Portal` : undefined}
      />

      {loading && !activeData ? (
        <LoadingState message="Loading your workspace..." />
      ) : error && !activeData ? (
        <ScreenContainer edges={['left', 'right', 'bottom']}>
          <ErrorState message={error} onRetry={() => loadDashboard(false)} />
        </ScreenContainer>
      ) : (
        <ScreenContainer
          edges={['left', 'right', 'bottom']}
          refreshing={refreshing}
          onRefresh={() => loadDashboard(true)}
        >
          {/* Welcome Card */}
          <AnimatedScreenTransition delay={20} offsetY={12}>
            <Card style={styles.heroCard}>
            <View style={styles.heroTop}>
              <Avatar name={user?.name} uri={user?.avatar} size={52} />
              <View style={styles.heroInfo}>
                <Text style={[styles.greeting, { color: colors.textMuted }]}>
                  {getGreeting()},
                </Text>
                <Text style={[styles.userName, { color: colors.text }]} numberOfLines={1}>
                  {user?.name || 'User'}
                </Text>
                <View style={styles.badgeRow}>
                  <Badge
                    label={user ? ROLE_LABELS[user.role] : 'Member'}
                    tone="primary"
                  />
                  {user?.department ? (
                    <Badge label={user.department} tone="neutral" />
                  ) : null}
                  {user?.role === 'student' && user?.semester ? (
                    <Badge label={user.semester} tone="info" />
                  ) : null}
                </View>
              </View>
            </View>

            {unreadCount > 0 && (
              <TouchableOpacity
                onPress={() => navigation.navigate('Notifications')}
                style={[styles.unreadStrip, { backgroundColor: colors.primarySoft }]}
              >
                <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '700' }}>
                  You have {unreadCount} unread notification{unreadCount === 1 ? '' : 's'} — Tap to view
                </Text>
              </TouchableOpacity>
            )}
            </Card>
          </AnimatedScreenTransition>

          {/* Role-Aware Stats */}
          <SectionHeader title="Overview" />
          {user?.role === 'admin' && adminData && (
            <View style={styles.statsGrid}>
              <StatCard
                title="Total Projects"
                value={adminData.totalProjects ?? 0}
                subtitle={`${adminData.activeProjects ?? 0} active`}
                tintBg={colors.primarySoft}
                icon={<FolderKanban size={19} color={colors.primary} />}
                onPress={() => navigation.navigate('ProjectsTab')}
              />
              <StatCard
                title="Active Students"
                value={adminData.activeStudents ?? 0}
                subtitle={`${adminData.totalStudents ?? 0} total`}
                tintBg={colors.successSoft}
                icon={<GraduationCap size={19} color={colors.success} />}
                onPress={() => navigation.navigate('StudentsList')}
              />
              <StatCard
                title="Active Faculty"
                value={adminData.activeFaculty ?? 0}
                subtitle="Guides & mentors"
                tintBg={colors.purpleSoft}
                icon={<Users size={19} color={colors.purple} />}
                onPress={() => navigation.navigate('StaffList')}
              />
              <StatCard
                title="Completion Rate"
                value={`${adminData.completionRate ?? 0}%`}
                subtitle={`${adminData.pendingApprovals ?? 0} pending`}
                tintBg={colors.warningSoft}
                icon={<CheckCircle2 size={19} color={colors.warning} />}
                onPress={() => navigation.navigate('Analytics')}
              />
            </View>
          )}

          {user?.role === 'faculty' && facultyData && (
            <View style={styles.statsGrid}>
              <StatCard
                title="My Guided Projects"
                value={facultyData.myProjects ?? 0}
                subtitle={`${facultyData.totalProjects ?? 0} total`}
                tintBg={colors.primarySoft}
                icon={<FolderKanban size={19} color={colors.primary} />}
                onPress={() => navigation.navigate('ProjectsTab')}
              />
              <StatCard
                title="Assigned Students"
                value={facultyData.activeStudents ?? 0}
                tintBg={colors.successSoft}
                icon={<GraduationCap size={19} color={colors.success} />}
                onPress={() => navigation.navigate('StudentsList')}
              />
              <StatCard
                title="Pending Reviews"
                value={facultyData.pendingReviews ?? 0}
                tintBg={colors.warningSoft}
                icon={<Clock size={19} color={colors.warning} />}
                onPress={() => navigation.navigate('ProjectsTab')}
              />
              <StatCard
                title="Today's Meetings"
                value={facultyData.todayMeetings?.length ?? 0}
                tintBg={colors.indigoSoft}
                icon={<Calendar size={19} color={colors.indigo} />}
                onPress={() => navigation.navigate('MeetingsTab')}
              />
            </View>
          )}

          {user?.role === 'student' && studentData && (
            <View style={styles.statsGrid}>
              <StatCard
                title="My Projects"
                value={studentData.myProjects ?? 0}
                subtitle={studentData.projectStatus ? `Status: ${studentData.projectStatus}` : undefined}
                tintBg={colors.primarySoft}
                icon={<FolderKanban size={19} color={colors.primary} />}
                onPress={() => navigation.navigate('ProjectsTab')}
              />
              <StatCard
                title="Milestones"
                value={studentData.myMilestones ?? 0}
                tintBg={colors.warningSoft}
                icon={<Flag size={19} color={colors.warning} />}
                onPress={() => navigation.navigate('Timelines')}
              />
              <StatCard
                title="Today's Meetings"
                value={studentData.todayMeetings?.length ?? 0}
                tintBg={colors.indigoSoft}
                icon={<Calendar size={19} color={colors.indigo} />}
                onPress={() => navigation.navigate('MeetingsTab')}
              />
              <StatCard
                title="Current Grade"
                value={studentData.currentGrade || 'N/A'}
                tintBg={colors.successSoft}
                icon={<Award size={19} color={colors.success} />}
              />
            </View>
          )}

          {/* Quick Actions (flat pastel 2x2 grid for top 4 + clean overflow to All Menus) */}
          <AnimatedScreenTransition delay={90} offsetY={12}>
            <SectionHeader
              title="Quick Access"
              actionText="All Menus"
              onAction={() => navigation.navigate('AllMenusTab')}
            />
            <View style={styles.quickGrid}>
              {quickActions.slice(0, 4).map((item, idx) => {
                const IconComp = item.icon;
                const pastelPalette = [
                  { bg: '#eff6ff', darkBg: 'rgba(56,189,248,0.14)', border: '#bfdbfe', darkBorder: 'rgba(56,189,248,0.28)', icon: '#0369a1', darkIcon: '#7dd3fc' },
                  { bg: '#ecfdf5', darkBg: 'rgba(52,211,153,0.14)', border: '#a7f3d0', darkBorder: 'rgba(52,211,153,0.28)', icon: '#047857', darkIcon: '#6ee7b7' },
                  { bg: '#fffbeb', darkBg: 'rgba(251,191,36,0.14)', border: '#fde68a', darkBorder: 'rgba(251,191,36,0.28)', icon: '#b45309', darkIcon: '#fcd34d' },
                  { bg: '#f5f3ff', darkBg: 'rgba(167,139,250,0.14)', border: '#ddd6fe', darkBorder: 'rgba(167,139,250,0.28)', icon: '#6d28d9', darkIcon: '#c4b5fd' },
                ][idx % 4];
                return (
                  <TouchableOpacity
                    key={item.label}
                    onPress={() => navigation.navigate(item.route)}
                    style={[
                      styles.quickCardFlat,
                      {
                        backgroundColor: colors.statusBarStyle === 'light' ? pastelPalette.darkBg : pastelPalette.bg,
                        borderColor: colors.statusBarStyle === 'light' ? pastelPalette.darkBorder : pastelPalette.border,
                      },
                    ]}
                    activeOpacity={0.78}
                  >
                    <IconComp
                      size={20}
                      color={colors.statusBarStyle === 'light' ? pastelPalette.darkIcon : pastelPalette.icon}
                      strokeWidth={1.75}
                    />
                    <Text style={[styles.quickLabelFlat, { color: colors.text }]} numberOfLines={1}>
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </AnimatedScreenTransition>

          {/* Project Progress */}
          <SectionHeader
            title="Project Progress"
            actionText="View All"
            onAction={() => navigation.navigate('ProjectsTab')}
          />
          {activeData?.projectProgress && activeData.projectProgress.length > 0 ? (
            <Card style={styles.sectionCard}>
              {activeData.projectProgress.slice(0, 5).map((p, idx) => (
                <View
                  key={`${p.id || p.name}-${idx}`}
                  style={[
                    styles.progressItem,
                    idx > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.divider, paddingTop: 12 },
                  ]}
                >
                  <View style={styles.progressHeader}>
                    <Text style={[styles.progressTitle, { color: colors.text }]} numberOfLines={1}>
                      {p.name}
                    </Text>
                    <Text style={[styles.progressPct, { color: colors.primary }]}>
                      {p.progress ?? 0}%
                    </Text>
                  </View>
                  <ProgressBar value={p.progress ?? 0} />
                </View>
              ))}
            </Card>
          ) : (
            <EmptyState
              title="No project progress yet"
              message="Projects assigned to you will appear here with live progress tracking."
            />
          )}

          {/* Upcoming Deadlines & Today's Meetings */}
          <SectionHeader
            title="Upcoming Agenda"
            actionText="Meetings"
            onAction={() => navigation.navigate('MeetingsTab')}
          />
          {activeData?.todayMeetings && activeData.todayMeetings.length > 0 ? (
            <Card style={styles.sectionCard}>
              {activeData.todayMeetings.slice(0, 4).map((m, idx) => (
                <View
                  key={`${m.id}-${idx}`}
                  style={[
                    styles.agendaRow,
                    idx > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.divider, paddingTop: 10 },
                  ]}
                >
                  <View style={[styles.agendaDot, { backgroundColor: colors.indigoSoft }]}>
                    <Calendar size={16} color={colors.indigo} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.agendaTitle, { color: colors.text }]} numberOfLines={1}>
                      {m.title}
                    </Text>
                    <Text style={[styles.agendaMeta, { color: colors.textMuted }]}>
                      {m.time || formatDate(m.date)} • {m.location || 'Online'}
                    </Text>
                  </View>
                  <Badge label="Today" tone="primary" />
                </View>
              ))}
            </Card>
          ) : activeData?.upcomingDeadlines && activeData.upcomingDeadlines.length > 0 ? (
            <Card style={styles.sectionCard}>
              {activeData.upcomingDeadlines.slice(0, 4).map((d, idx) => (
                <View
                  key={`${d.id}-${idx}`}
                  style={[
                    styles.agendaRow,
                    idx > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.divider, paddingTop: 10 },
                  ]}
                >
                  <View style={[styles.agendaDot, { backgroundColor: colors.warningSoft }]}>
                    <Clock size={16} color={colors.warning} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.agendaTitle, { color: colors.text }]} numberOfLines={1}>
                      {d.title}
                    </Text>
                    <Text style={[styles.agendaMeta, { color: colors.textMuted }]}>
                      {d.due || formatDate(d.date)}
                      {typeof d.daysLeft === 'number' ? ` (${d.daysLeft}d left)` : ''}
                    </Text>
                  </View>
                  <StatusBadge status={d.status || 'pending'} />
                </View>
              ))}
            </Card>
          ) : (
            <EmptyState
              title="Schedule Clear"
              message="No meetings or urgent deadlines scheduled for today."
            />
          )}

          {/* Recent Activity */}
          <SectionHeader title="Recent Activity" />
          {activeData?.recentActivities && activeData.recentActivities.length > 0 ? (
            <Card style={styles.sectionCard}>
              {activeData.recentActivities.slice(0, 5).map((act, idx) => (
                <View
                  key={`${act.id}-${idx}`}
                  style={[
                    styles.agendaRow,
                    idx > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.divider, paddingTop: 10 },
                  ]}
                >
                  <View style={[styles.agendaDot, { backgroundColor: colors.primarySoft }]}>
                    <Activity size={16} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.agendaTitle, { color: colors.text }]} numberOfLines={2}>
                      {act.description || act.title}
                    </Text>
                    <Text style={[styles.agendaMeta, { color: colors.textMuted }]}>
                      {timeAgo(act.updatedAt)}
                    </Text>
                  </View>
                  {act.status ? <StatusBadge status={act.status} /> : null}
                </View>
              ))}
            </Card>
          ) : (
            <EmptyState title="No recent activity" message="Updates will appear here." />
          )}
        </ScreenContainer>
      )}
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  heroCard: { marginBottom: 16 },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  heroInfo: { flex: 1 },
  greeting: { fontSize: 12, fontWeight: '600' },
  userName: { fontSize: 20, fontWeight: '900', marginTop: 1 },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  unreadStrip: {
    marginTop: 14,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 18,
  },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 18,
  },
  quickCardFlat: {
    width: '48%',
    flexGrow: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 14,
    alignItems: 'flex-start',
    gap: 8,
  },
  quickLabelFlat: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  sectionCard: {
    marginBottom: 18,
    gap: 12,
  },
  progressItem: { gap: 6 },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  progressTitle: { fontSize: 13, fontWeight: '700', flex: 1 },
  progressPct: { fontSize: 12, fontWeight: '800' },
  agendaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  agendaDot: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  agendaTitle: { fontSize: 13, fontWeight: '700' },
  agendaMeta: { fontSize: 11, marginTop: 2 },
});
