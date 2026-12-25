import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useIsFocused, useNavigation, useRoute } from '@react-navigation/native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import {
  Activity,
  Award,
  BarChart3,
  Bell,
  BookOpen,
  CalendarClock,
  CalendarDays,
  CalendarPlus,
  Compass,
  Database,
  Download,
  FileBarChart,
  FileCheck,
  Flag,
  FolderKanban,
  GanttChart,
  GraduationCap,
  HelpCircle,
  Info,
  Layers,
  LayoutGrid,
  LineChart,
  Lock,
  LogOut,
  Mail,
  MessageSquare,
  PieChart,
  PlusCircle,
  Search,
  SearchX,
  Send,
  Server,
  Settings,
  Shield,
  UploadCloud,
  User as UserIcon,
  UserCog,
  Users,
  X,
} from 'lucide-react-native';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { ScreenContainer, useSmartSafeInsets } from '../../components/ScreenContainer';
import { AppHeader } from '../../components/AppHeader';
import { ROLE_COMBINATIONS, ROLE_LABELS, hasRole } from '../../config/roles';
import { UserRole } from '../../types';

interface MenuEntry {
  id: string;
  label: string;
  route: string;
  params?: Record<string, unknown>;
  icon: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
  color: string;
  darkColor: string;
  roles: UserRole[];
  keywords?: string;
}

interface MenuSection {
  id: string;
  title: string;
  items: MenuEntry[];
}

const MENU_SECTIONS: MenuSection[] = [
  {
    id: 'workspace',
    title: 'WORKSPACE',
    items: [
      {
        id: 'dashboard',
        label: 'Dashboard',
        route: 'HomeTab',
        icon: LayoutGrid,
        color: '#2563eb',
        darkColor: '#60a5fa',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'home overview summary',
      },
      {
        id: 'alerts',
        label: 'Alerts',
        route: 'Notifications',
        icon: Bell,
        color: '#e11d48',
        darkColor: '#fb7185',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'notifications inbox',
      },
      {
        id: 'my-profile',
        label: 'My Profile',
        route: 'ProfileTab',
        icon: UserIcon,
        color: '#0891b2',
        darkColor: '#22d3ee',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'account settings theme password',
      },
      {
        id: 'admin-panel',
        label: 'Admin Control Panel',
        route: 'AdminControlPanel',
        icon: Shield,
        color: '#4f46e5',
        darkColor: '#818cf8',
        roles: ROLE_COMBINATIONS.ADMIN_ONLY,
        keywords: 'admin console governance deletion requests',
      },
    ],
  },
  {
    id: 'projects',
    title: 'PROJECTS & TEAMS',
    items: [
      {
        id: 'all-projects',
        label: 'All Projects',
        route: 'ProjectsTab',
        icon: FolderKanban,
        color: '#2563eb',
        darkColor: '#60a5fa',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'catalog proposals list',
      },
      {
        id: 'new-project',
        label: 'New Project',
        route: 'ProjectForm',
        icon: PlusCircle,
        color: '#059669',
        darkColor: '#34d399',
        roles: ROLE_COMBINATIONS.ADMIN_ONLY,
        keywords: 'create add proposal submit',
      },
      {
        id: 'groups',
        label: 'Groups',
        route: 'ProjectGroups',
        icon: Users,
        color: '#7c3aed',
        darkColor: '#a78bfa',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'teams project groups collaboration',
      },
      {
        id: 'guide-assign',
        label: 'Guide Assign',
        route: 'GuideAllocation',
        icon: Award,
        color: '#d97706',
        darkColor: '#fbbf24',
        roles: ROLE_COMBINATIONS.ADMIN_ONLY,
        keywords: 'mentor faculty allocate',
      },
      {
        id: 'project-types',
        label: 'Project Types',
        route: 'ProjectTypes',
        icon: Layers,
        color: '#0891b2',
        darkColor: '#22d3ee',
        roles: ROLE_COMBINATIONS.ADMIN_ONLY,
        keywords: 'categories domains',
      },
    ],
  },
  {
    id: 'timeline',
    title: 'TIMELINE & PROGRESS',
    items: [
      {
        id: 'timeline',
        label: 'Timeline',
        route: 'Timelines',
        params: { mode: 'timeline' },
        icon: GanttChart,
        color: '#4f46e5',
        darkColor: '#818cf8',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'schedule roadmap progress',
      },
      {
        id: 'milestone',
        label: 'Milestone',
        route: 'Timelines',
        params: { mode: 'milestone' },
        icon: Flag,
        color: '#d97706',
        darkColor: '#fbbf24',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'milestones checkpoints deliverables',
      },
    ],
  },
  {
    id: 'meetings',
    title: 'MEETING & SCHEDULE',
    items: [
      {
        id: 'meetings',
        label: 'Meetings',
        route: 'MeetingsTab',
        icon: CalendarDays,
        color: '#e11d48',
        darkColor: '#fb7185',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'schedule sessions list',
      },
      {
        id: 'calendar',
        label: 'Calendar',
        route: 'MeetingsCalendar',
        icon: CalendarClock,
        color: '#2563eb',
        darkColor: '#60a5fa',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'month dates agenda',
      },
      {
        id: 'new-schedule',
        label: 'New Schedule',
        route: 'MeetingForm',
        icon: CalendarPlus,
        color: '#059669',
        darkColor: '#34d399',
        roles: ROLE_COMBINATIONS.ADMIN_ONLY,
        keywords: 'create meeting book schedule',
      },
    ],
  },
  {
    id: 'resources',
    title: 'RESOURCES & LIBRARY',
    items: [
      {
        id: 'library',
        label: 'Library',
        route: 'ResourcesTab',
        icon: BookOpen,
        color: '#0d9488',
        darkColor: '#2dd4bf',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'documents templates resources',
      },
      {
        id: 'upload-file',
        label: 'Upload File',
        route: 'ResourcesTab',
        params: { openUpload: true },
        icon: UploadCloud,
        color: '#059669',
        darkColor: '#34d399',
        roles: ROLE_COMBINATIONS.ADMIN_ONLY,
        keywords: 'add resource document upload',
      },
    ],
  },
  {
    id: 'people',
    title: 'PEOPLE & ACCESS',
    items: [
      {
        id: 'student-list',
        label: 'Student List',
        route: 'StudentsList',
        icon: GraduationCap,
        color: '#059669',
        darkColor: '#34d399',
        roles: ROLE_COMBINATIONS.ADMIN_FACULTY,
        keywords: 'directory learners enrollment',
      },
      {
        id: 'staff-list',
        label: 'Staff List',
        route: 'StaffList',
        icon: Users,
        color: '#0284c7',
        darkColor: '#38bdf8',
        roles: ROLE_COMBINATIONS.ADMIN_ONLY,
        keywords: 'faculty guides teachers',
      },
      {
        id: 'users',
        label: 'Users',
        route: 'UserManagement',
        icon: UserCog,
        color: '#4f46e5',
        darkColor: '#818cf8',
        roles: ROLE_COMBINATIONS.ADMIN_ONLY,
        keywords: 'accounts permissions roles',
      },
    ],
  },
  {
    id: 'analytics',
    title: 'ANALYTICS & REPORTS',
    items: [
      {
        id: 'analytics',
        label: 'Analytics',
        route: 'Analytics',
        params: { initialTab: 'overview' },
        icon: BarChart3,
        color: '#2563eb',
        darkColor: '#60a5fa',
        roles: ROLE_COMBINATIONS.ADMIN_ONLY,
        keywords: 'metrics insights overview grades',
      },
      {
        id: 'usage-analytics',
        label: 'Usage Statistics & User Analytics',
        route: 'Analytics',
        params: { initialTab: 'usage' },
        icon: PieChart,
        color: '#0891b2',
        darkColor: '#22d3ee',
        roles: ROLE_COMBINATIONS.ADMIN_ONLY,
        keywords: 'usage stats user analytics daily logins',
      },
      {
        id: 'visualizations',
        label: 'Data Visualizations',
        route: 'Analytics',
        params: { initialTab: 'visualizations' },
        icon: LineChart,
        color: '#7c3aed',
        darkColor: '#a78bfa',
        roles: ROLE_COMBINATIONS.ADMIN_ONLY,
        keywords: 'charts graphs visual breakdown',
      },
      {
        id: 'reports',
        label: 'Reports',
        route: 'Analytics',
        params: { initialTab: 'reports' },
        icon: FileBarChart,
        color: '#0d9488',
        darkColor: '#2dd4bf',
        roles: ROLE_COMBINATIONS.ADMIN_FACULTY,
        keywords: 'summary share report',
      },
      {
        id: 'export-data',
        label: 'Export Data',
        route: 'Analytics',
        params: { initialTab: 'export' },
        icon: Download,
        color: '#475569',
        darkColor: '#94a3b8',
        roles: ROLE_COMBINATIONS.ADMIN_ONLY,
        keywords: 'csv export download share',
      },
    ],
  },
  {
    id: 'system-admin',
    title: 'SYSTEM ADMINISTRATION',
    items: [
      {
        id: 'audit-logs',
        label: 'Audit Logs',
        route: 'AuditLogs',
        icon: Activity,
        color: '#e11d48',
        darkColor: '#fb7185',
        roles: ROLE_COMBINATIONS.ADMIN_ONLY,
        keywords: 'security activity history',
      },
      {
        id: 'backups',
        label: 'Backups',
        route: 'Backups',
        icon: Database,
        color: '#0d9488',
        darkColor: '#2dd4bf',
        roles: ROLE_COMBINATIONS.ADMIN_ONLY,
        keywords: 'recovery restore database snapshot',
      },
      {
        id: 'batch-operations',
        label: 'Batch Operations',
        route: 'BatchOperations',
        icon: Send,
        color: '#4f46e5',
        darkColor: '#818cf8',
        roles: ROLE_COMBINATIONS.ADMIN_ONLY,
        keywords: 'bulk email notification export',
      },
      {
        id: 'sys-settings',
        label: 'Sys Settings',
        route: 'SystemSettings',
        icon: Settings,
        color: '#475569',
        darkColor: '#94a3b8',
        roles: ROLE_COMBINATIONS.ADMIN_ONLY,
        keywords: 'configuration platform',
      },
    ],
  },
  {
    id: 'support',
    title: 'HELP & SUPPORT',
    items: [
      {
        id: 'help-center',
        label: 'Help Center',
        route: 'HelpCenter',
        params: { section: 'help' },
        icon: HelpCircle,
        color: '#059669',
        darkColor: '#34d399',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'support assistance',
      },
      {
        id: 'faqs',
        label: 'FAQs',
        route: 'HelpCenter',
        params: { section: 'faqs' },
        icon: HelpCircle,
        color: '#2563eb',
        darkColor: '#60a5fa',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'questions answers faq',
      },
      {
        id: 'user-guide',
        label: 'User Guide',
        route: 'HelpCenter',
        params: { section: 'guide' },
        icon: Compass,
        color: '#0d9488',
        darkColor: '#2dd4bf',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'manual walkthrough tutorial',
      },
      {
        id: 'feedback',
        label: 'Feedback',
        route: 'HelpCenter',
        params: { section: 'feedback' },
        icon: MessageSquare,
        color: '#d97706',
        darkColor: '#fbbf24',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'rating suggestion bug',
      },
      {
        id: 'system-status',
        label: 'System Status',
        route: 'HelpCenter',
        params: { section: 'status' },
        icon: Server,
        color: '#0891b2',
        darkColor: '#22d3ee',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'health uptime api latency',
      },
      {
        id: 'contact-us',
        label: 'Contact Us',
        route: 'HelpCenter',
        params: { section: 'contact' },
        icon: Mail,
        color: '#e11d48',
        darkColor: '#fb7185',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'email inquiry support',
      },
      {
        id: 'about-us',
        label: 'About Us',
        route: 'HelpCenter',
        params: { section: 'about' },
        icon: Info,
        color: '#475569',
        darkColor: '#94a3b8',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'info platform version',
      },
      {
        id: 'privacy-policy',
        label: 'Privacy Policy',
        route: 'HelpCenter',
        params: { section: 'privacy' },
        icon: Lock,
        color: '#4f46e5',
        darkColor: '#818cf8',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'data deletion security privacy',
      },
      {
        id: 'terms',
        label: 'Terms & Conditions',
        route: 'HelpCenter',
        params: { section: 'terms' },
        icon: FileCheck,
        color: '#475569',
        darkColor: '#94a3b8',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'legal conditions rules',
      },
    ],
  },
];

const TAB_ROUTES = new Set(['HomeTab', 'ProjectsTab', 'MeetingsTab', 'ResourcesTab']);

interface AnimatedMenuTileProps {
  item: MenuEntry;
  index: number;
  isFocused: boolean;
  isDark: boolean;
  cardBg: string;
  borderColor: string;
  textColor: string;
  reducedMotion: boolean;
  onPress: () => void;
}

const AnimatedMenuTile: React.FC<AnimatedMenuTileProps> = ({
  item,
  index,
  isFocused,
  isDark,
  cardBg,
  borderColor,
  textColor,
  reducedMotion,
  onPress,
}) => {
  const Icon = item.icon;
  const opacity = useSharedValue(reducedMotion ? 1 : 0);
  const translateY = useSharedValue(reducedMotion ? 0 : 14);
  const enterScale = useSharedValue(reducedMotion ? 1 : 0.92);
  const pressScale = useSharedValue(1);

  useEffect(() => {
    if (reducedMotion) {
      opacity.value = 1;
      translateY.value = 0;
      enterScale.value = 1;
      return;
    }

    if (isFocused) {
      const delayMs = Math.min(index, 10) * 28;
      opacity.value = 0;
      translateY.value = 14;
      enterScale.value = 0.92;
      opacity.value = withDelay(
        delayMs,
        withTiming(1, { duration: 210, easing: Easing.out(Easing.cubic) })
      );
      translateY.value = withDelay(
        delayMs,
        withTiming(0, { duration: 230, easing: Easing.out(Easing.cubic) })
      );
      enterScale.value = withDelay(
        delayMs,
        withSpring(1, { stiffness: 320, damping: 26, mass: 0.72 })
      );
    } else {
      opacity.value = withTiming(0, { duration: 130, easing: Easing.in(Easing.quad) });
      enterScale.value = withTiming(0.94, { duration: 130, easing: Easing.in(Easing.quad) });
    }
  }, [enterScale, index, isFocused, opacity, reducedMotion, translateY]);

  const tileAnimStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [
      { translateY: translateY.value },
      { scale: enterScale.value * pressScale.value },
    ],
  }));

  const rippleColor = isDark
    ? 'rgba(147, 197, 253, 0.14)'
    : 'rgba(37, 99, 235, 0.1)';

  return (
    <Animated.View style={[styles.tileSlot, tileAnimStyle]}>
      <Pressable
        onPress={onPress}
        onPressIn={() => {
          if (!reducedMotion) {
            pressScale.value = withSpring(0.94, { stiffness: 400, damping: 24, mass: 0.6 });
          }
        }}
        onPressOut={() => {
          if (!reducedMotion) {
            pressScale.value = withSpring(1, { stiffness: 360, damping: 22, mass: 0.6 });
          }
        }}
        android_ripple={{ color: rippleColor, foreground: true }}
        style={[
          styles.tile,
          {
            backgroundColor: cardBg,
            borderColor,
          },
        ]}
      >
        <Icon
          size={26}
          color={isDark ? item.darkColor : item.color}
          strokeWidth={1.5}
        />
        <Text style={[styles.tileLabel, { color: textColor }]} numberOfLines={3}>
          {item.label}
        </Text>
      </Pressable>
    </Animated.View>
  );
};

/**
 * AllMenusScreen
 * Clean, minimal square-grid mobile menu organized in exact canonical order.
 * Flat square tiles, bare lightweight icons (zero circular backgrounds or heavy
 * shadows), single search box, Light & Dark theme support, smooth expand/zoom
 * focus transition with staggered tiles, and reverse exit animation.
 */
export const AllMenusScreen: React.FC = () => {
  const { user, logout } = useAuth();
  const { colors, isDark } = useTheme();
  const navigation = useNavigation<any>();
  const route = useRoute();
  const isFocused = useIsFocused();
  const reducedMotion = useReducedMotion();
  const safe = useSmartSafeInsets();
  const [query, setQuery] = useState('');

  const isStackScreen = route.name === 'AllMenus';

  // Unique expanding zoom + subtle fade open/close container animation
  const containerOpacity = useSharedValue(reducedMotion ? 1 : 0);
  const containerScale = useSharedValue(reducedMotion ? 1 : 0.94);
  const containerY = useSharedValue(reducedMotion ? 0 : 14);

  useEffect(() => {
    if (reducedMotion) {
      containerOpacity.value = 1;
      containerScale.value = 1;
      containerY.value = 0;
      return;
    }

    if (isFocused) {
      containerOpacity.value = withTiming(1, {
        duration: 240,
        easing: Easing.out(Easing.cubic),
      });
      containerScale.value = withTiming(1, {
        duration: 260,
        easing: Easing.out(Easing.cubic),
      });
      containerY.value = withTiming(0, {
        duration: 240,
        easing: Easing.out(Easing.cubic),
      });
    } else {
      containerOpacity.value = withTiming(0, {
        duration: 160,
        easing: Easing.in(Easing.cubic),
      });
      containerScale.value = withTiming(0.95, {
        duration: 160,
        easing: Easing.in(Easing.cubic),
      });
      containerY.value = withTiming(10, {
        duration: 160,
        easing: Easing.in(Easing.cubic),
      });
    }
  }, [containerOpacity, containerScale, containerY, isFocused, reducedMotion]);

  const containerAnimStyle = useAnimatedStyle(() => ({
    opacity: containerOpacity.value,
    transform: [
      { translateY: containerY.value },
      { scale: containerScale.value },
    ],
  }));

  const filteredSections = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MENU_SECTIONS.map((section) => ({
      ...section,
      items: section.items.filter((item) => {
        if (!hasRole(user?.role, item.roles)) return false;
        if (!q) return true;
        return `${item.label} ${item.keywords || ''} ${section.title}`
          .toLowerCase()
          .includes(q);
      }),
    })).filter((s) => s.items.length > 0);
  }, [query, user?.role]);

  const totalCount = useMemo(
    () =>
      MENU_SECTIONS.reduce(
        (sum, s) => sum + s.items.filter((i) => hasRole(user?.role, i.roles)).length,
        0
      ),
    [user?.role]
  );

  const handleOpen = (item: MenuEntry) => {
    if (TAB_ROUTES.has(item.route)) {
      navigation.navigate('MainTabs', {
        screen: item.route,
        ...(item.params ? { params: item.params } : {}),
      });
    } else {
      navigation.navigate(item.route, item.params);
    }
  };

  return (
    <ScreenContainer scroll={false}>
      <AppHeader
        title="All Menus"
        subtitle={`${totalCount} modules • ${user ? ROLE_LABELS[user.role] : 'Member'}`}
        showBack={isStackScreen}
      />

      <Animated.View style={[styles.menuBody, containerAnimStyle]}>
      <View
        style={[
          styles.searchWrap,
          {
            backgroundColor: colors.card,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <View
          style={[
            styles.searchBox,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <Search size={17} color={colors.textMuted} strokeWidth={1.8} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={`Search ${totalCount} menus...`}
            placeholderTextColor={colors.textMuted}
            style={[styles.searchInput, { color: colors.text }]}
            returnKeyType="search"
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery('')} accessibilityLabel="Clear search">
              <X size={16} color={colors.textMuted} strokeWidth={1.85} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: isStackScreen ? Math.max(24, safe.bottom + 14) : Math.max(108, safe.bottom + 94) },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {filteredSections.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <SearchX size={30} color={colors.textMuted} strokeWidth={1.5} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>No menus found</Text>
            <Text style={[styles.emptySub, { color: colors.textMuted }]}>
              Nothing matches &ldquo;{query.trim()}&rdquo;.
            </Text>
            <TouchableOpacity
              onPress={() => setQuery('')}
              style={[
                styles.clearBtn,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={{ color: colors.text, fontSize: 13, fontWeight: '600' }}>
                Clear search
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          (() => {
            let runningIndex = 0;
            return filteredSections.map((section) => (
              <View key={section.id} style={styles.section}>
                <View style={styles.sectionHeaderRow}>
                  <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>
                    {section.title}
                  </Text>
                  <Text style={[styles.sectionCount, { color: colors.textMuted }]}>
                    {section.items.length}
                  </Text>
                </View>
                <View style={styles.grid}>
                  {section.items.map((item) => {
                    const tileIndex = runningIndex++;
                    return (
                      <AnimatedMenuTile
                        key={`${section.id}-${item.id}`}
                        item={item}
                        index={tileIndex}
                        isFocused={isFocused}
                        isDark={isDark}
                        cardBg={colors.card}
                        borderColor={colors.border}
                        textColor={colors.text}
                        reducedMotion={Boolean(reducedMotion)}
                        onPress={() => handleOpen(item)}
                      />
                    );
                  })}
                </View>
              </View>
            ));
          })()
        )}

        {/* Minimal Sign Out Button (triggers ExitConfirmModal via AuthContext) */}
        <View style={[styles.footer, { borderTopColor: colors.border }]}>
          <TouchableOpacity
            onPress={() => logout()}
            activeOpacity={0.78}
            style={[
              styles.signOutBtn,
              {
                backgroundColor: colors.card,
                borderColor: isDark ? 'rgba(239,68,68,0.4)' : 'rgba(220,38,38,0.28)',
              },
            ]}
          >
            <LogOut size={17} color={colors.error} strokeWidth={1.6} />
            <Text style={[styles.signOutText, { color: colors.error }]}>Sign Out</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
      </Animated.View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  menuBody: {
    flex: 1,
  },
  searchWrap: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 999,
    paddingHorizontal: 14,
    height: 42,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },
  scrollContent: {
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 24,
    gap: 18,
  },
  section: {
    gap: 8,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.85,
  },
  sectionCount: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
  },
  tileSlot: {
    width: '31.2%',
    flexGrow: 1,
    aspectRatio: 1,
    minHeight: 98,
    maxWidth: '32%',
  },
  tile: {
    flex: 1,
    width: '100%',
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    padding: 8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  tileLabel: {
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 14,
  },
  emptyCard: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: { fontSize: 15, fontWeight: '700', marginTop: 4 },
  emptySub: { fontSize: 13, textAlign: 'center' },
  clearBtn: {
    marginTop: 8,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 18,
  },
  signOutBtn: {
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  signOutText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
