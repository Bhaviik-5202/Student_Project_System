import React, { useMemo, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView, useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import {
  Activity,
  Award,
  BarChart3,
  Bell,
  BookOpen,
  CalendarDays,
  Database,
  Flag,
  FolderKanban,
  GraduationCap,
  HelpCircle,
  Layers,
  LayoutGrid,
  LogOut,
  PlusCircle,
  Search,
  SearchX,
  Settings,
  Shield,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react-native';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { ROLE_COMBINATIONS, ROLE_LABELS, hasRole } from '../../config/roles';
import { UserRole } from '../../types';

interface MenuEntry {
  label: string;
  route: string;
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
        label: 'Dashboard',
        route: 'HomeTab',
        icon: LayoutGrid,
        color: '#2563eb',
        darkColor: '#60a5fa',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'home overview summary',
      },
      {
        label: 'Alerts',
        route: 'Notifications',
        icon: Bell,
        color: '#e11d48',
        darkColor: '#fb7185',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'notifications inbox',
      },
      {
        label: 'My Profile',
        route: 'ProfileTab',
        icon: UserIcon,
        color: '#0891b2',
        darkColor: '#22d3ee',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'account settings theme password',
      },
    ],
  },
  {
    id: 'projects',
    title: 'PROJECTS & TEAMS',
    items: [
      {
        label: 'All Projects',
        route: 'ProjectsTab',
        icon: FolderKanban,
        color: '#2563eb',
        darkColor: '#60a5fa',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'catalog proposals list',
      },
      {
        label: 'New Project',
        route: 'ProjectForm',
        icon: PlusCircle,
        color: '#059669',
        darkColor: '#34d399',
        roles: ROLE_COMBINATIONS.ADMIN_ONLY,
        keywords: 'create add proposal',
      },
      {
        label: 'Guide Assign',
        route: 'GuideAllocation',
        icon: Award,
        color: '#7c3aed',
        darkColor: '#a78bfa',
        roles: ROLE_COMBINATIONS.ADMIN_ONLY,
        keywords: 'mentor faculty allocate',
      },
      {
        label: 'Project Types',
        route: 'ProjectTypes',
        icon: Layers,
        color: '#d97706',
        darkColor: '#fbbf24',
        roles: ROLE_COMBINATIONS.ADMIN_ONLY,
        keywords: 'categories domains',
      },
      {
        label: 'Timelines',
        route: 'Timelines',
        icon: Flag,
        color: '#4f46e5',
        darkColor: '#818cf8',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'milestones roadmap sprint',
      },
    ],
  },
  {
    id: 'schedule',
    title: 'MEETINGS & RESOURCES',
    items: [
      {
        label: 'Meetings',
        route: 'MeetingsTab',
        icon: CalendarDays,
        color: '#4f46e5',
        darkColor: '#818cf8',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'schedule calendar',
      },
      {
        label: 'New Meeting',
        route: 'MeetingForm',
        icon: PlusCircle,
        color: '#0891b2',
        darkColor: '#22d3ee',
        roles: ROLE_COMBINATIONS.ADMIN_FACULTY,
        keywords: 'schedule create meeting',
      },
      {
        label: 'Resources',
        route: 'ResourcesTab',
        icon: BookOpen,
        color: '#059669',
        darkColor: '#34d399',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'documents templates library',
      },
    ],
  },
  {
    id: 'directory',
    title: 'PEOPLE & ADMINISTRATION',
    items: [
      {
        label: 'Students',
        route: 'StudentsList',
        icon: GraduationCap,
        color: '#059669',
        darkColor: '#34d399',
        roles: ROLE_COMBINATIONS.ADMIN_FACULTY,
        keywords: 'directory learners',
      },
      {
        label: 'Staff List',
        route: 'StaffList',
        icon: Users,
        color: '#0284c7',
        darkColor: '#38bdf8',
        roles: ROLE_COMBINATIONS.ADMIN_FACULTY,
        keywords: 'faculty guides teachers',
      },
      {
        label: 'Users',
        route: 'UserManagement',
        icon: Shield,
        color: '#4f46e5',
        darkColor: '#818cf8',
        roles: ROLE_COMBINATIONS.ADMIN_ONLY,
        keywords: 'accounts permissions roles',
      },
      {
        label: 'Analytics',
        route: 'Analytics',
        icon: BarChart3,
        color: '#2563eb',
        darkColor: '#60a5fa',
        roles: ROLE_COMBINATIONS.ADMIN_ONLY,
        keywords: 'reports stats grades',
      },
      {
        label: 'Audit Logs',
        route: 'AuditLogs',
        icon: Activity,
        color: '#e11d48',
        darkColor: '#fb7185',
        roles: ROLE_COMBINATIONS.ADMIN_ONLY,
        keywords: 'security activity history',
      },
      {
        label: 'Sys Settings',
        route: 'SystemSettings',
        icon: Settings,
        color: '#475569',
        darkColor: '#94a3b8',
        roles: ROLE_COMBINATIONS.ADMIN_ONLY,
        keywords: 'configuration platform',
      },
      {
        label: 'Backups',
        route: 'Backups',
        icon: Database,
        color: '#0d9488',
        darkColor: '#2dd4bf',
        roles: ROLE_COMBINATIONS.ADMIN_ONLY,
        keywords: 'recovery restore database',
      },
    ],
  },
  {
    id: 'support',
    title: 'HELP & SUPPORT',
    items: [
      {
        label: 'Help Center',
        route: 'HelpCenter',
        icon: HelpCircle,
        color: '#4f46e5',
        darkColor: '#818cf8',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'faq privacy terms support',
      },
    ],
  },
];

const TAB_ROUTES = new Set(['HomeTab', 'ProjectsTab', 'MeetingsTab', 'ResourcesTab', 'ProfileTab']);

/**
 * AllMenusScreen
 * Clean, minimal square-grid mobile menu inspired by the web AllMenusModal.
 * Flat square tiles, bare lightweight icons (zero circular backgrounds or heavy
 * shadows), single search box, Light & Dark theme support, and Exit Confirmation.
 */
export const AllMenusScreen: React.FC = () => {
  const { user, logout } = useAuth();
  const { colors, isDark } = useTheme();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const frame = useSafeAreaFrame();
  const [query, setQuery] = useState('');

  const nativeTopPadding =
    Platform.OS === 'android'
      ? Math.max(0, insets.top - Math.max(0, frame.y))
      : insets.top;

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

  const handleOpen = (route: string) => {
    if (TAB_ROUTES.has(route)) {
      navigation.navigate('MainTabs', { screen: route });
    } else {
      navigation.navigate(route);
    }
  };

  return (
    <SafeAreaView
      edges={['left', 'right']}
      style={[
        styles.safe,
        {
          backgroundColor: isDark ? '#030712' : '#f6f7f9',
          paddingTop: nativeTopPadding,
        },
      ]}
    >
      {/* Compact Sticky Top Bar */}
      <View
        style={[
          styles.header,
          {
            backgroundColor: isDark ? '#030712' : '#ffffff',
            borderBottomColor: colors.border,
          },
        ]}
      >
        <View style={styles.titleRow}>
          <Text style={[styles.title, { color: colors.text }]}>All Menus</Text>
          <View
            style={[
              styles.rolePill,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={[styles.roleDot, { backgroundColor: colors.indigo }]} />
            <Text style={[styles.roleText, { color: colors.textSecondary }]}>
              {user ? ROLE_LABELS[user.role] : 'Member'}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.searchBox,
            {
              backgroundColor: isDark ? '#0f172a' : '#f8fafc',
              borderColor: colors.border,
            },
          ]}
        >
          <Search size={17} color={colors.textMuted} strokeWidth={1.6} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={`Search ${totalCount} menus`}
            placeholderTextColor={colors.textMuted}
            style={[styles.searchInput, { color: colors.text }]}
            returnKeyType="search"
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery('')} accessibilityLabel="Clear search">
              <X size={16} color={colors.textMuted} strokeWidth={1.75} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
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
          filteredSections.map((section) => (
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
                  const Icon = item.icon;
                  return (
                    <TouchableOpacity
                      key={`${section.id}-${item.route}`}
                      onPress={() => handleOpen(item.route)}
                      activeOpacity={0.72}
                      style={[
                        styles.tile,
                        {
                          backgroundColor: colors.card,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <Icon
                        size={26}
                        color={isDark ? item.darkColor : item.color}
                        strokeWidth={1.5}
                      />
                      <Text
                        style={[styles.tileLabel, { color: colors.text }]}
                        numberOfLines={2}
                      >
                        {item.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          ))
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
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  rolePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  roleDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  roleText: {
    fontSize: 11,
    fontWeight: '600',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 9,
    paddingHorizontal: 11,
    height: 40,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    paddingVertical: 4,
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
    fontWeight: '600',
    letterSpacing: 0.85,
  },
  sectionCount: {
    fontSize: 10.5,
    fontWeight: '500',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tile: {
    width: '31.5%',
    flexGrow: 1,
    aspectRatio: 1,
    minHeight: 92,
    maxWidth: '32.2%',
    borderRadius: 9,
    borderWidth: 1,
    padding: 9,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  tileLabel: {
    fontSize: 11.5,
    fontWeight: '500',
    textAlign: 'center',
    lineHeight: 15,
  },
  emptyCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 32,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: { fontSize: 15, fontWeight: '700', marginTop: 4 },
  emptySub: { fontSize: 13, textAlign: 'center' },
  clearBtn: {
    marginTop: 8,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 18,
  },
  signOutBtn: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  signOutText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
