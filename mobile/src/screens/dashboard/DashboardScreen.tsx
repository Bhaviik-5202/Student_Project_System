import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  Bell,
  BookOpen,
  Calendar,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Flag,
  FolderKanban,
  GraduationCap,
  LineChart,
  MapPin,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sun,
  Tag,
  UserCog,
  Users,
} from 'lucide-react-native';
import { ScreenContainer } from '../../components/ScreenContainer';
import { AnimatedScreenTransition } from '../../components/animations';
import {
  Avatar,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  ProgressBar,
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
import { formatDate, getAdminId, timeAgo } from '../../utils/formatters';

function getGreeting(): string {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good Morning';
  if (hr < 17) return 'Good Afternoon';
  return 'Good Evening';
}

function formatShortDate(): string {
  const now = new Date();
  const weekday = now.toLocaleDateString('en-US', { weekday: 'short' });
  const day = now.getDate();
  const month = now.toLocaleDateString('en-US', { month: 'short' });
  return `${weekday}, ${day} ${month}`;
}

export const DashboardScreen: React.FC = () => {
  const { user } = useAuth();
  const { colors, isDark, setThemeMode } = useTheme();
  const { unreadCount } = useNotifications();
  const navigation = useNavigation<any>();
  const reducedMotion = useReducedMotion();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showAllAgenda, setShowAllAgenda] = useState(false);
  const [adminData, setAdminData] = useState<AdminDashboardData | null>(null);
  const [facultyData, setFacultyData] = useState<FacultyDashboardData | null>(null);
  const [studentData, setStudentData] = useState<StudentDashboardData | null>(null);

  const spin = useSharedValue(0);
  const livePulse = useSharedValue(1);

  useEffect(() => {
    if (reducedMotion) {
      livePulse.value = 1;
      return;
    }
    livePulse.value = withRepeat(
      withSequence(
        withTiming(0.35, { duration: 900, easing: Easing.inOut(Easing.sin) }),
        withTiming(1, { duration: 900, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );
  }, [livePulse, reducedMotion]);

  useEffect(() => {
    if (refreshing && !reducedMotion) {
      spin.value = withRepeat(
        withTiming(360, { duration: 750, easing: Easing.linear }),
        -1,
        false
      );
    } else {
      spin.value = 0;
    }
  }, [reducedMotion, refreshing, spin]);

  const refreshIconStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spin.value}deg` }],
  }));

  const liveDotStyle = useAnimatedStyle(() => ({
    opacity: livePulse.value,
  }));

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
    void loadDashboard(false);
  }, [loadDashboard]);

  const isAdmin = user?.role === 'admin';
  const roleLabel = user ? ROLE_LABELS[user.role] : 'Member';
  const headerSubtitle = isAdmin
    ? `${roleLabel} • ${getAdminId(user)}`
    : user?.department
      ? `${roleLabel} • ${user.department}`
      : roleLabel;

  const formattedDate = useMemo(() => formatShortDate(), []);

  const activeData =
    user?.role === 'admin'
      ? adminData
      : user?.role === 'faculty'
        ? facultyData
        : studentData;

  const spotlight = useMemo(() => {
    if (user?.role === 'admin') {
      return {
        badge: 'ADMIN',
        title: 'Administrator Console',
        subtitle: `${adminData?.pendingApprovals ?? 0} pending approvals`,
        Icon: ShieldCheck,
        route: 'UserManagement',
        metrics: [
          { label: 'PROJECTS', value: adminData?.totalProjects ?? 0, route: 'ProjectsTab' },
          { label: 'STUDENTS', value: adminData?.activeStudents ?? adminData?.totalStudents ?? 0, route: 'StudentsList' },
          { label: 'FACULTY', value: adminData?.activeFaculty ?? 0, route: 'StaffList' },
        ],
      };
    }
    if (user?.role === 'faculty') {
      return {
        badge: 'FACULTY',
        title: 'Guided Projects Workspace',
        subtitle: `${facultyData?.pendingReviews ?? 0} reviews pending`,
        Icon: Users,
        route: 'ProjectsTab',
        metrics: [
          { label: 'PROJECTS', value: facultyData?.myProjects ?? 0, route: 'ProjectsTab' },
          { label: 'STUDENTS', value: facultyData?.activeStudents ?? 0, route: 'StudentsList' },
          { label: 'REVIEWS', value: facultyData?.pendingReviews ?? 0, route: 'ProjectsTab' },
        ],
      };
    }
    const statusLabel = studentData?.projectStatus
      ? String(studentData.projectStatus)
          .replace(/_/g, ' ')
          .replace(/\b\w/g, (l) => l.toUpperCase())
      : 'Pending Allocation';

    return {
      badge: 'STUDENT',
      title: studentData?.projectProgress?.[0]?.name || 'My Academic Project',
      subtitle: statusLabel,
      Icon: FolderKanban,
      route: 'ProjectsTab',
      metrics: [
        { label: 'PROJECTS', value: studentData?.myProjects ?? 0, route: 'ProjectsTab' },
        { label: 'MEETINGS', value: studentData?.todayMeetings?.length ?? 0, route: 'MeetingsTab' },
        { label: 'MILESTONES', value: studentData?.myMilestones ?? 0, route: 'Timelines' },
      ],
    };
  }, [adminData, facultyData, studentData, user?.role]);

  const SpotlightIcon = spotlight.Icon;

  // Medium square role-aware Quick Access tiles matching screenshot
  const quickCards = useMemo(() => {
    if (user?.role === 'admin') {
      return [
        {
          title: 'Projects',
          subtitle: 'Manage all proposals',
          icon: FolderKanban,
          route: 'ProjectsTab',
          gradient: isDark ? ['#172554', '#0f172a'] as const : ['#eff6ff', '#f8fbff'] as const,
          border: isDark ? 'rgba(59,130,246,0.28)' : '#dbeafe',
          iconBg: '#3b82f6',
          arrowBg: isDark ? 'rgba(59,130,246,0.22)' : '#e0e7ff',
          arrowFg: isDark ? '#93c5fd' : '#3b82f6',
        },
        {
          title: 'Students',
          subtitle: 'Directory & cohorts',
          icon: GraduationCap,
          route: 'StudentsList',
          gradient: isDark ? ['#052e16', '#0f172a'] as const : ['#ecfdf5', '#f7fefa'] as const,
          border: isDark ? 'rgba(16,185,129,0.28)' : '#d1fae5',
          iconBg: '#059669',
          arrowBg: isDark ? 'rgba(16,185,129,0.22)' : '#d1fae5',
          arrowFg: isDark ? '#6ee7b7' : '#059669',
        },
        {
          title: 'Users',
          subtitle: 'Roles & accounts',
          icon: UserCog,
          route: 'UserManagement',
          gradient: isDark ? ['#1e1b4b', '#0f172a'] as const : ['#eef2ff', '#f8faff'] as const,
          border: isDark ? 'rgba(99,102,241,0.28)' : '#e0e7ff',
          iconBg: '#4f46e5',
          arrowBg: isDark ? 'rgba(99,102,241,0.22)' : '#e0e7ff',
          arrowFg: isDark ? '#a5b4fc' : '#4f46e5',
        },
        {
          title: 'Analytics',
          subtitle: 'Metrics & reports',
          icon: BarChart3,
          route: 'Analytics',
          gradient: isDark ? ['#431407', '#0f172a'] as const : ['#fff7ed', '#fffcf7'] as const,
          border: isDark ? 'rgba(249,115,22,0.28)' : '#ffedd5',
          iconBg: '#f97316',
          arrowBg: isDark ? 'rgba(249,115,22,0.22)' : '#ffedd5',
          arrowFg: isDark ? '#fdba74' : '#ea580c',
        },
      ];
    }
    if (user?.role === 'faculty') {
      return [
        {
          title: 'Projects',
          subtitle: 'Guided proposals',
          icon: FolderKanban,
          route: 'ProjectsTab',
          gradient: isDark ? ['#172554', '#0f172a'] as const : ['#eff6ff', '#f8fbff'] as const,
          border: isDark ? 'rgba(59,130,246,0.28)' : '#dbeafe',
          iconBg: '#3b82f6',
          arrowBg: isDark ? 'rgba(59,130,246,0.22)' : '#e0e7ff',
          arrowFg: isDark ? '#93c5fd' : '#3b82f6',
        },
        {
          title: 'Students',
          subtitle: 'Assigned learners',
          icon: GraduationCap,
          route: 'StudentsList',
          gradient: isDark ? ['#052e16', '#0f172a'] as const : ['#ecfdf5', '#f7fefa'] as const,
          border: isDark ? 'rgba(16,185,129,0.28)' : '#d1fae5',
          iconBg: '#059669',
          arrowBg: isDark ? 'rgba(16,185,129,0.22)' : '#d1fae5',
          arrowFg: isDark ? '#6ee7b7' : '#059669',
        },
        {
          title: 'Meetings',
          subtitle: 'Schedule & reviews',
          icon: Calendar,
          route: 'MeetingsTab',
          gradient: isDark ? ['#1e1b4b', '#0f172a'] as const : ['#eef2ff', '#f8faff'] as const,
          border: isDark ? 'rgba(99,102,241,0.28)' : '#e0e7ff',
          iconBg: '#4f46e5',
          arrowBg: isDark ? 'rgba(99,102,241,0.22)' : '#e0e7ff',
          arrowFg: isDark ? '#a5b4fc' : '#4f46e5',
        },
        {
          title: 'Timelines',
          subtitle: 'Milestones & sprints',
          icon: Flag,
          route: 'Timelines',
          gradient: isDark ? ['#431407', '#0f172a'] as const : ['#fff7ed', '#fffcf7'] as const,
          border: isDark ? 'rgba(249,115,22,0.28)' : '#ffedd5',
          iconBg: '#f97316',
          arrowBg: isDark ? 'rgba(249,115,22,0.22)' : '#ffedd5',
          arrowFg: isDark ? '#fdba74' : '#ea580c',
        },
      ];
    }
    return [
      {
        title: 'My Projects',
        subtitle: 'Track deliverables',
        icon: FolderKanban,
        route: 'ProjectsTab',
        gradient: isDark ? ['#172554', '#0f172a'] as const : ['#eff6ff', '#f8fbff'] as const,
        border: isDark ? 'rgba(59,130,246,0.28)' : '#dbeafe',
        iconBg: '#3b82f6',
        arrowBg: isDark ? 'rgba(59,130,246,0.22)' : '#e0e7ff',
        arrowFg: isDark ? '#93c5fd' : '#3b82f6',
      },
      {
        title: 'Meetings',
        subtitle: 'Upcoming reviews',
        icon: Calendar,
        route: 'MeetingsTab',
        gradient: isDark ? ['#1e1b4b', '#0f172a'] as const : ['#eef2ff', '#f8faff'] as const,
        border: isDark ? 'rgba(99,102,241,0.28)' : '#e0e7ff',
        iconBg: '#4f46e5',
        arrowBg: isDark ? 'rgba(99,102,241,0.22)' : '#e0e7ff',
        arrowFg: isDark ? '#a5b4fc' : '#4f46e5',
      },
      {
        title: 'Milestones',
        subtitle: 'Roadmap & deadlines',
        icon: Flag,
        route: 'Timelines',
        gradient: isDark ? ['#431407', '#0f172a'] as const : ['#fff7ed', '#fffcf7'] as const,
        border: isDark ? 'rgba(249,115,22,0.28)' : '#ffedd5',
        iconBg: '#f97316',
        arrowBg: isDark ? 'rgba(249,115,22,0.22)' : '#ffedd5',
        arrowFg: isDark ? '#fdba74' : '#ea580c',
      },
      {
        title: 'Resources',
        subtitle: 'Templates & guides',
        icon: BookOpen,
        route: 'ResourcesTab',
        gradient: isDark ? ['#052e16', '#0f172a'] as const : ['#ecfdf5', '#f7fefa'] as const,
        border: isDark ? 'rgba(16,185,129,0.28)' : '#d1fae5',
        iconBg: '#059669',
        arrowBg: isDark ? 'rgba(16,185,129,0.22)' : '#d1fae5',
        arrowFg: isDark ? '#6ee7b7' : '#059669',
      },
    ];
  }, [isDark, user?.role]);

  // Unified Today's Schedule (meetings first, otherwise upcoming deadlines)
  const agendaItems = useMemo(() => {
    const todayMeetings = activeData?.todayMeetings || [];
    if (todayMeetings.length > 0) {
      return todayMeetings.map((m, idx) => ({
        id: m.id || `m-${idx}`,
        title: m.title || 'Scheduled Meeting',
        timePrimary: m.time || 'Today',
        timeSecondary: m.type ? String(m.type).replace(/_/g, ' ') : 'Meeting',
        location: m.location || 'Academic Venue',
        tag: m.participants ? `${m.participants} members` : 'Meeting',
        badge: 'M',
        pillBg: colors.indigoSoft,
        pillFg: colors.indigo,
        badgeBg: colors.primarySoft,
        badgeFg: colors.primary,
        route: 'MeetingDetails',
        params: m.id ? { id: m.id } : undefined,
        fallbackRoute: 'MeetingsTab',
      }));
    }
    const deadlines = activeData?.upcomingDeadlines || [];
    return deadlines.map((d, idx) => {
      const done = (d.status || '').toLowerCase() === 'completed';
      return {
        id: d.id || `d-${idx}`,
        title: d.title || 'Upcoming Milestone',
        timePrimary: d.due || formatDate(d.date),
        timeSecondary:
          typeof d.daysLeft === 'number'
            ? d.daysLeft <= 0
              ? 'Today'
              : `${d.daysLeft}d left`
            : 'Due',
        location: d.projectTitle || 'Project Deliverable',
        tag: d.status
          ? String(d.status).replace(/_/g, ' ')
          : d.priority || 'Task',
        badge: done ? '✓' : 'P',
        pillBg: done ? colors.successSoft : colors.warningSoft,
        pillFg: done ? colors.success : colors.warning,
        badgeBg: done ? colors.successSoft : colors.warningSoft,
        badgeFg: done ? colors.success : colors.warning,
        route: 'Timelines',
        params: undefined,
        fallbackRoute: 'Timelines',
      };
    });
  }, [activeData?.todayMeetings, activeData?.upcomingDeadlines, colors]);

  const visibleAgenda = showAllAgenda ? agendaItems : agendaItems.slice(0, 3);
  const hiddenAgendaCount = Math.max(0, agendaItems.length - 3);

  const avgProgress = useMemo(() => {
    const progressArr = activeData?.projectProgress || [];
    if (progressArr.length > 0) {
      const total = progressArr.reduce((acc, p) => acc + (Number(p.progress) || 0), 0);
      return `${Math.round(total / progressArr.length)}%`;
    }
    if (user?.role === 'admin' && typeof adminData?.completionRate === 'number') {
      return `${Math.round(adminData.completionRate)}%`;
    }
    return agendaItems.length > 0 ? `${agendaItems.length} due` : '0%';
  }, [activeData?.projectProgress, adminData?.completionRate, agendaItems.length, user?.role]);

  const telemetryData = useMemo(
    () => adminData?.telemetry || adminData?.chartData || [],
    [adminData?.chartData, adminData?.telemetry]
  );

  const maxTelemetryUsers = useMemo(
    () => Math.max(1, ...telemetryData.map((d) => Number(d.users) || 0)),
    [telemetryData]
  );

  const avgPerfDisplay =
    typeof adminData?.systemPerformance === 'number'
      ? `${adminData.systemPerformance}%`
      : typeof adminData?.systemHealth === 'number'
        ? `${adminData.systemHealth}%`
        : 'N/A';

  return (
    <ScreenContainer scroll={false}>
      {/* Custom Screenshot-Matched Dashboard Header */}
      <View
        style={[
          styles.header,
          {
            backgroundColor: isDark ? '#0f182e' : '#f1f5ff',
            borderBottomColor: isDark
              ? 'rgba(129, 140, 248, 0.2)'
              : 'rgba(37, 99, 235, 0.12)',
          },
        ]}
      >
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => navigation.navigate('ProfileTab')}
          style={styles.headerLeft}
          accessibilityRole="button"
          accessibilityLabel="Open profile screen"
        >
          <View style={[styles.headerAvatarWrap, { borderColor: colors.primary + '35' }]}>
            <Avatar name={user?.name} uri={user?.avatar} role={user?.role} size={40} />
          </View>
          <View style={styles.headerTextWrap}>
            <Text style={[styles.headerName, { color: colors.text }]} numberOfLines={1}>
              {user?.name || 'User'}
            </Text>
            <Text style={[styles.headerSub, { color: colors.textMuted }]} numberOfLines={1}>
              {headerSubtitle}
            </Text>
          </View>
        </TouchableOpacity>

        <View style={styles.headerRight}>
          <View
            style={[
              styles.headerBrandBadge,
              {
                backgroundColor: isDark ? 'rgba(15, 23, 42, 0.8)' : '#ffffff',
                borderColor: isDark ? 'rgba(148, 163, 184, 0.18)' : 'rgba(37, 99, 235, 0.14)',
              },
            ]}
            accessibilityLabel="Student Project System Logo"
          >
            <Image
              source={require('../../../assets/splash-icon.png')}
              style={styles.headerBrandLogo}
              resizeMode="contain"
            />
          </View>
          <TouchableOpacity
            activeOpacity={0.78}
            onPress={() => setThemeMode(isDark ? 'light' : 'dark')}
            style={[
              styles.headerIconBtn,
              {
                backgroundColor: isDark ? 'rgba(255, 255, 255, 0.07)' : '#ffffff',
                borderColor: isDark ? 'rgba(148, 163, 184, 0.16)' : 'rgba(37, 99, 235, 0.12)',
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {isDark ? (
              <Sun size={18} color={colors.warning} strokeWidth={2} />
            ) : (
              <Moon size={18} color={colors.textSecondary} strokeWidth={2} />
            )}
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.78}
            onPress={() => navigation.navigate('Notifications')}
            style={[
              styles.headerIconBtn,
              {
                backgroundColor: isDark ? 'rgba(255, 255, 255, 0.07)' : '#ffffff',
                borderColor: isDark ? 'rgba(148, 163, 184, 0.16)' : 'rgba(37, 99, 235, 0.12)',
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Open notifications screen"
          >
            <Bell size={18} color={colors.textSecondary} strokeWidth={2} />
            {unreadCount > 0 ? (
              <View
                style={[
                  styles.unreadBadge,
                  { backgroundColor: colors.error, borderColor: colors.card },
                ]}
              >
                <Text style={styles.unreadBadgeText}>
                  {unreadCount > 9 ? '9+' : unreadCount}
                </Text>
              </View>
            ) : null}
          </TouchableOpacity>
        </View>
      </View>

      {loading && !activeData ? (
        <LoadingState message="Loading your workspace..." />
      ) : error && !activeData ? (
        <ScreenContainer edges={['left', 'right']}>
          <ErrorState message={error} onRetry={() => void loadDashboard(false)} />
        </ScreenContainer>
      ) : (
        <ScreenContainer
          edges={['left', 'right']}
          refreshing={refreshing}
          onRefresh={() => void loadDashboard(true)}
          contentStyle={{ paddingBottom: 108 }}
        >
          {/* 1. Signature Dark-Navy → Royal-Blue Banner (exact match to screenshot) */}
          <AnimatedScreenTransition delay={20} offsetY={10}>
            <LinearGradient
              colors={['#0f172a', '#1e3a8a', '#1d4ed8']}
              start={{ x: 0.08, y: 0 }}
              end={{ x: 0.92, y: 1 }}
              style={styles.heroBanner}
            >
              {/* Subtle translucent glass ambient glows */}
              <View style={styles.heroGlowA} pointerEvents="none" />
              <View style={styles.heroGlowB} pointerEvents="none" />

              {/* Top Bar: Role Pill + Date + Refresh */}
              <View style={styles.heroTopRow}>
                <View style={styles.heroMetaLeft}>
                  <View style={styles.roleBadgePill}>
                    <View style={styles.roleDot} />
                    <Text style={styles.roleBadgeText}>{spotlight.badge}</Text>
                  </View>
                  <Text style={styles.heroDateText}>{formattedDate}</Text>
                </View>

                <TouchableOpacity
                  activeOpacity={0.78}
                  disabled={refreshing}
                  onPress={() => void loadDashboard(true)}
                  style={styles.heroCircleBtn}
                  accessibilityRole="button"
                  accessibilityLabel="Refresh dashboard"
                >
                  <Animated.View style={refreshIconStyle}>
                    <RefreshCw size={16} color="#ffffff" strokeWidth={2.2} />
                  </Animated.View>
                </TouchableOpacity>
              </View>

              {/* Greeting + Name + Role Emblem */}
              <View style={styles.heroGreetRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.heroGreeting}>{getGreeting()},</Text>
                  <Text style={styles.heroUserName} numberOfLines={1}>
                    {user?.name || 'User'}
                  </Text>
                </View>
                <View style={styles.heroCircleBtn}>
                  <SpotlightIcon size={18} color="#e0e7ff" strokeWidth={2} />
                </View>
              </View>

              {/* Embedded Glass Console Panel with 3-Column Metrics */}
              <View style={styles.consoleBox}>
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => navigation.navigate(spotlight.route)}
                  style={styles.consoleHeader}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.consoleTitle} numberOfLines={1}>
                      {spotlight.title}
                    </Text>
                    <Text style={styles.consoleSub} numberOfLines={1}>
                      {spotlight.subtitle}
                    </Text>
                  </View>
                  <ArrowUpRight size={17} color="rgba(255,255,255,0.82)" strokeWidth={2.1} />
                </TouchableOpacity>

                <View style={styles.consoleDivider} />

                <View style={styles.consoleMetricsRow}>
                  {spotlight.metrics.map((metric, idx) => (
                    <TouchableOpacity
                      key={metric.label}
                      activeOpacity={0.78}
                      onPress={() => navigation.navigate(metric.route)}
                      style={[
                        styles.consoleMetricCell,
                        idx > 0 && styles.consoleMetricBorder,
                      ]}
                    >
                      <Text style={styles.consoleMetricVal}>{metric.value}</Text>
                      <Text style={styles.consoleMetricLabel}>{metric.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </LinearGradient>
          </AnimatedScreenTransition>

          {/* 2. Quick Access — Medium Square 2x2 Role-Aware Pastel Cards */}
          <AnimatedScreenTransition delay={70} offsetY={10}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Quick Access
            </Text>
            <View style={styles.quickGrid}>
              {quickCards.map((item) => {
                const IconComp = item.icon;
                return (
                  <TouchableOpacity
                    key={item.title}
                    activeOpacity={0.8}
                    onPress={() => navigation.navigate(item.route)}
                    style={styles.quickWrap}
                  >
                    <LinearGradient
                      colors={item.gradient}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={[styles.quickCard, { borderColor: item.border }]}
                    >
                      <View style={styles.quickTopRow}>
                        <View style={[styles.quickIconBox, { backgroundColor: item.iconBg }]}>
                          <IconComp size={18} color="#ffffff" strokeWidth={2.1} />
                        </View>
                        <View style={[styles.quickArrowCircle, { backgroundColor: item.arrowBg }]}>
                          <ChevronRight size={14} color={item.arrowFg} strokeWidth={2.4} />
                        </View>
                      </View>
                      <View style={styles.quickTextBlock}>
                        <Text style={[styles.quickTitle, { color: colors.text }]} numberOfLines={1}>
                          {item.title}
                        </Text>
                        <Text
                          style={[styles.quickSub, { color: colors.textMuted }]}
                          numberOfLines={1}
                        >
                          {item.subtitle}
                        </Text>
                      </View>
                    </LinearGradient>
                  </TouchableOpacity>
                );
              })}
            </View>
          </AnimatedScreenTransition>

          {/* 3. Today's Schedule */}
          <View style={styles.sectionHeaderRow}>
            <View style={styles.sectionTitleLeft}>
              <Text style={[styles.sectionTitleInline, { color: colors.text }]}>
                Today&apos;s Schedule
              </Text>
              <View style={[styles.pctPill, { backgroundColor: colors.successSoft }]}>
                <Text style={[styles.pctPillText, { color: colors.success }]}>
                  {avgProgress}
                </Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={() =>
                navigation.navigate(
                  (activeData?.todayMeetings?.length || 0) > 0 ? 'MeetingsTab' : 'Timelines'
                )
              }
              style={[
                styles.viewAllPill,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.viewAllText, { color: colors.primary }]}>
                View all
              </Text>
            </TouchableOpacity>
          </View>

          <Card style={styles.scheduleCard}>
            <View style={styles.scheduleTopRow}>
              <TouchableOpacity
                onPress={() => navigation.navigate('MeetingsTab')}
                style={[styles.dateChip, { backgroundColor: colors.surface }]}
              >
                <CalendarDays size={13} color={colors.indigo} />
                <Text style={[styles.dateChipText, { color: colors.text }]}>
                  {formattedDate}
                </Text>
                <ChevronRight size={13} color={colors.textMuted} />
              </TouchableOpacity>
              <Text style={[styles.itemCountText, { color: colors.textMuted }]}>
                {agendaItems.length} {agendaItems.length === 1 ? 'item' : 'items'}
              </Text>
            </View>

            {agendaItems.length === 0 ? (
              <View style={styles.clearScheduleBox}>
                <View style={[styles.clearIconCircle, { backgroundColor: colors.successSoft }]}>
                  <CheckCircle2 size={22} color={colors.success} />
                </View>
                <Text style={[styles.clearTitle, { color: colors.text }]}>
                  Clear schedule today
                </Text>
                <Text style={[styles.clearSub, { color: colors.textMuted }]}>
                  No meetings or urgent milestones due.
                </Text>
              </View>
            ) : (
              <View style={{ gap: 8 }}>
                {visibleAgenda.map((item) => (
                  <TouchableOpacity
                    key={item.id}
                    activeOpacity={0.78}
                    onPress={() => {
                      if (item.params) {
                        navigation.navigate(item.route, item.params);
                      } else {
                        navigation.navigate(item.fallbackRoute);
                      }
                    }}
                    style={[
                      styles.agendaTile,
                      { backgroundColor: colors.surface, borderColor: colors.border },
                    ]}
                  >
                    <View style={[styles.timePill, { backgroundColor: item.pillBg }]}>
                      <Text style={[styles.timePrimary, { color: item.pillFg }]} numberOfLines={1}>
                        {item.timePrimary}
                      </Text>
                      <Text style={[styles.timeSecondary, { color: item.pillFg }]} numberOfLines={1}>
                        {item.timeSecondary}
                      </Text>
                    </View>

                    <View style={{ flex: 1 }}>
                      <Text style={[styles.agendaTitle, { color: colors.text }]} numberOfLines={1}>
                        {item.title}
                      </Text>
                      <View style={styles.agendaMetaRow}>
                        <View style={styles.agendaMetaItem}>
                          <MapPin size={11} color={colors.textMuted} />
                          <Text style={[styles.agendaMetaText, { color: colors.textMuted }]} numberOfLines={1}>
                            {item.location}
                          </Text>
                        </View>
                        <View style={styles.agendaMetaItem}>
                          <Tag size={11} color={colors.textMuted} />
                          <Text style={[styles.agendaMetaText, { color: colors.textMuted }]} numberOfLines={1}>
                            {item.tag}
                          </Text>
                        </View>
                      </View>
                    </View>

                    <View style={[styles.agendaBadge, { backgroundColor: item.badgeBg }]}>
                      <Text style={[styles.agendaBadgeText, { color: item.badgeFg }]}>
                        {item.badge}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}

                {hiddenAgendaCount > 0 && (
                  <TouchableOpacity
                    onPress={() => setShowAllAgenda((prev) => !prev)}
                    style={styles.showMoreBtn}
                  >
                    <Text style={[styles.showMoreText, { color: colors.indigo }]}>
                      {showAllAgenda ? 'Show Less' : `Show More (${hiddenAgendaCount})`}
                    </Text>
                    {showAllAgenda ? (
                      <ChevronUp size={15} color={colors.indigo} />
                    ) : (
                      <ChevronDown size={15} color={colors.indigo} />
                    )}
                  </TouchableOpacity>
                )}
              </View>
            )}
          </Card>

          {/* 4. System Telemetry (Admin only — real backend metrics, zero dummy data) */}
          {isAdmin && (
            <>
              <View style={styles.sectionHeaderRow}>
                <Text style={[styles.sectionTitleInline, { color: colors.text }]}>
                  System Telemetry
                </Text>
                <View style={styles.liveRow}>
                  <View style={[styles.livePill, { backgroundColor: colors.successSoft }]}>
                    <Text style={[styles.livePillText, { color: colors.success }]}>LIVE</Text>
                  </View>
                  <Animated.View
                    style={[
                      styles.liveDot,
                      { backgroundColor: colors.success },
                      liveDotStyle,
                    ]}
                  />
                </View>
              </View>

              <Card style={styles.telemetryCard}>
                <View style={styles.telemetryHead}>
                  <View style={[styles.telemetryIconBox, { backgroundColor: colors.primarySoft }]}>
                    <LineChart size={16} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.telemetryTitle, { color: colors.text }]}>
                      Performance vs Active Users
                    </Text>
                    <Text style={[styles.telemetrySub, { color: colors.textMuted }]}>
                      Live backend telemetry snapshot
                    </Text>
                  </View>
                </View>

                {telemetryData.length === 0 ? (
                  <View style={[styles.telemetryEmpty, { backgroundColor: colors.surface }]}>
                    <Text style={{ fontSize: 12.5, color: colors.textMuted, textAlign: 'center' }}>
                      No live telemetry data recorded yet.
                    </Text>
                  </View>
                ) : (
                  <View style={styles.chartWrap}>
                    {telemetryData.slice(-8).map((point, idx) => {
                      const perfHeight = Math.max(
                        6,
                        Math.min(100, Number(point.performance) || 0)
                      );
                      const userHeight = Math.max(
                        6,
                        Math.round(((Number(point.users) || 0) / maxTelemetryUsers) * 100)
                      );
                      return (
                        <View key={`${point.time || idx}`} style={styles.chartCol}>
                          <View style={styles.barPair}>
                            <View
                              style={[
                                styles.bar,
                                {
                                  height: `${perfHeight}%`,
                                  backgroundColor: colors.primary,
                                },
                              ]}
                            />
                            <View
                              style={[
                                styles.bar,
                                {
                                  height: `${userHeight}%`,
                                  backgroundColor: colors.success,
                                },
                              ]}
                            />
                          </View>
                          <Text style={[styles.chartLabel, { color: colors.textMuted }]} numberOfLines={1}>
                            {point.time || `${idx + 1}`}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                )}

                <View style={[styles.telemetryFooter, { borderTopColor: colors.divider }]}>
                  <View>
                    <Text style={[styles.telemetryKpiLabel, { color: colors.textMuted }]}>
                      AVG PERFORMANCE
                    </Text>
                    <Text style={[styles.telemetryKpiVal, { color: colors.primary }]}>
                      {avgPerfDisplay}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={[styles.telemetryKpiLabel, { color: colors.textMuted }]}>
                      ACTIVE USERS
                    </Text>
                    <Text style={[styles.telemetryKpiVal, { color: colors.success }]}>
                      {adminData?.activeUsers ?? 0}
                    </Text>
                  </View>
                </View>
              </Card>
            </>
          )}

          {/* 5. Project Progress */}
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.sectionTitleInline, { color: colors.text }]}>
              Project Progress
            </Text>
            <TouchableOpacity
              onPress={() => navigation.navigate('ProjectsTab')}
              style={[
                styles.viewAllPill,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.viewAllText, { color: colors.primary }]}>View all</Text>
            </TouchableOpacity>
          </View>
          {activeData?.projectProgress && activeData.projectProgress.length > 0 ? (
            <Card style={styles.sectionCard}>
              {activeData.projectProgress.slice(0, 5).map((p, idx) => (
                <View
                  key={`${p.id || p.name}-${idx}`}
                  style={[
                    styles.progressItem,
                    idx > 0 && {
                      borderTopWidth: StyleSheet.hairlineWidth,
                      borderTopColor: colors.divider,
                      paddingTop: 12,
                    },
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
                  <ProgressBar value={p.progress ?? 0} height={7} />
                </View>
              ))}
            </Card>
          ) : (
            <EmptyState
              title="No project progress yet"
              message="Projects assigned to you will appear here with live progress tracking."
            />
          )}

          {/* 6. Recent Activity */}
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.sectionTitleInline, { color: colors.text }]}>
              Recent Activity
            </Text>
          </View>
          {activeData?.recentActivities && activeData.recentActivities.length > 0 ? (
            <Card style={styles.sectionCard}>
              {activeData.recentActivities.slice(0, 5).map((act, idx) => (
                <View
                  key={`${act.id}-${idx}`}
                  style={[
                    styles.activityRow,
                    idx > 0 && {
                      borderTopWidth: StyleSheet.hairlineWidth,
                      borderTopColor: colors.divider,
                      paddingTop: 10,
                    },
                  ]}
                >
                  <View style={[styles.activityDot, { backgroundColor: colors.primarySoft }]}>
                    <Activity size={16} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.activityTitle, { color: colors.text }]} numberOfLines={2}>
                      {act.description || act.title}
                    </Text>
                    <Text style={[styles.activityMeta, { color: colors.textMuted }]}>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    minHeight: 62,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    marginRight: 8,
  },
  headerAvatarWrap: {
    borderRadius: 24,
    borderWidth: 1.5,
    padding: 1,
  },
  headerTextWrap: { flex: 1 },
  headerName: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.25,
  },
  headerSub: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 1,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerBrandBadge: {
    width: 34,
    height: 34,
    borderRadius: 11,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 3,
  },
  headerBrandLogo: {
    width: '100%',
    height: '100%',
  },
  headerIconBtn: {
    width: 39,
    height: 39,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  unreadBadge: {
    position: 'absolute',
    top: -1,
    right: -1,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3.5,
  },
  unreadBadgeText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '800',
  },

  /* Hero Banner matching uploaded screenshot */
  heroBanner: {
    borderRadius: 26,
    padding: 16,
    marginBottom: 16,
    overflow: 'hidden',
    position: 'relative',
  },
  heroGlowA: {
    position: 'absolute',
    top: -36,
    right: -24,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(56, 189, 248, 0.16)',
  },
  heroGlowB: {
    position: 'absolute',
    bottom: -44,
    left: -30,
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: 'rgba(99, 102, 241, 0.2)',
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroMetaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  roleBadgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  roleDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#34d399',
  },
  roleBadgeText: {
    color: '#ffffff',
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  heroDateText: {
    color: 'rgba(226,232,240,0.88)',
    fontSize: 12,
    fontWeight: '600',
  },
  heroCircleBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroGreetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    marginBottom: 14,
    gap: 10,
  },
  heroGreeting: {
    color: 'rgba(226,232,240,0.86)',
    fontSize: 13,
    fontWeight: '500',
  },
  heroUserName: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: -0.3,
    marginTop: 1,
  },
  consoleBox: {
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    overflow: 'hidden',
  },
  consoleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  consoleTitle: {
    color: '#ffffff',
    fontSize: 14.5,
    fontWeight: '800',
  },
  consoleSub: {
    color: 'rgba(226,232,240,0.8)',
    fontSize: 12,
    fontWeight: '500',
    marginTop: 1,
  },
  consoleDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  consoleMetricsRow: {
    flexDirection: 'row',
    paddingVertical: 12,
  },
  consoleMetricCell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  consoleMetricBorder: {
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderLeftColor: 'rgba(255,255,255,0.2)',
  },
  consoleMetricVal: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '900',
  },
  consoleMetricLabel: {
    color: 'rgba(226,232,240,0.75)',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.7,
    marginTop: 2,
  },

  /* Section Titles */
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.25,
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16,
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  sectionTitleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitleInline: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  pctPill: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2.5,
  },
  pctPillText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  viewAllPill: {
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  viewAllText: {
    fontSize: 11.5,
    fontWeight: '700',
  },

  /* Medium Square Role-Aware Quick Access Cards */
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  quickWrap: {
    width: '48%',
    flexGrow: 1,
  },
  quickCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 13,
    minHeight: 112,
    justifyContent: 'space-between',
  },
  quickTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  quickIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickArrowCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickTextBlock: {
    marginTop: 12,
  },
  quickTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    letterSpacing: -0.15,
  },
  quickSub: {
    fontSize: 11.5,
    fontWeight: '500',
    marginTop: 2,
  },

  /* Today's Schedule */
  scheduleCard: {
    borderRadius: 22,
    padding: 14,
  },
  scheduleTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  dateChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  dateChipText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  itemCountText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  clearScheduleBox: {
    alignItems: 'center',
    paddingVertical: 18,
    gap: 4,
  },
  clearIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  clearTitle: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  clearSub: {
    fontSize: 11.5,
  },
  agendaTile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  timePill: {
    width: 68,
    borderRadius: 12,
    paddingHorizontal: 6,
    paddingVertical: 8,
    alignItems: 'center',
  },
  timePrimary: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  timeSecondary: {
    fontSize: 9.5,
    fontWeight: '600',
    marginTop: 1,
    textTransform: 'capitalize',
  },
  agendaTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  agendaMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 3,
  },
  agendaMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    maxWidth: 125,
  },
  agendaMetaText: {
    fontSize: 10.5,
    fontWeight: '500',
  },
  agendaBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  agendaBadgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  showMoreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 6,
  },
  showMoreText: {
    fontSize: 12,
    fontWeight: '700',
  },

  /* System Telemetry */
  liveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  livePill: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2.5,
  },
  livePillText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  telemetryCard: {
    borderRadius: 22,
    padding: 15,
    gap: 12,
  },
  telemetryHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  telemetryIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  telemetryTitle: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  telemetrySub: {
    fontSize: 11.5,
  },
  telemetryEmpty: {
    borderRadius: 14,
    paddingVertical: 22,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  chartWrap: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 110,
    paddingTop: 8,
    gap: 6,
  },
  chartCol: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
  },
  barPair: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 2,
  },
  bar: {
    width: 7,
    borderRadius: 4,
  },
  chartLabel: {
    fontSize: 9.5,
    fontWeight: '600',
  },
  telemetryFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 10,
  },
  telemetryKpiLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  telemetryKpiVal: {
    fontSize: 19,
    fontWeight: '900',
    marginTop: 1,
  },

  /* Progress & Activity */
  sectionCard: {
    borderRadius: 22,
    gap: 12,
  },
  progressItem: { gap: 6 },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  progressTitle: { fontSize: 13.5, fontWeight: '700', flex: 1 },
  progressPct: { fontSize: 12.5, fontWeight: '800' },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  activityDot: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityTitle: { fontSize: 13, fontWeight: '700' },
  activityMeta: { fontSize: 11, marginTop: 2 },
});
