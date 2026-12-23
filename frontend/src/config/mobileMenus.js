/**
 * Mobile Full-Menu Catalog & Quick Access Configuration
 * Role-filtered directory referencing real application routes from AppRoutes.jsx.
 */
import {
  LayoutDashboard,
  Shield,
  Bell,
  User,
  Settings,
  FolderKanban,
  LayoutGrid,
  PlusCircle,
  Users,
  UsersRound,
  UserCheck,
  Layers,
  GanttChart,
  Flag,
  Map,
  KanbanSquare,
  CalendarDays,
  CalendarClock,
  CalendarPlus,
  Library,
  FileText,
  Files,
  PlayCircle,
  UploadCloud,
  GraduationCap,
  UserCog,
  KeyRound,
  BarChart3,
  Activity,
  TrendingUp,
  PieChart,
  LineChart,
  Award,
  FileBarChart,
  Download,
  SlidersHorizontal,
  ShieldCheck,
  DatabaseBackup,
  Send,
  Headphones,
  HelpCircle,
  Compass,
  MessageSquare,
  Server,
  Mail,
  Info,
  Lock,
  FileCheck,
} from 'lucide-react';
import { ROLE_COMBINATIONS } from './roles';

// Soft pastel icon container themes for both Light & Dark modes
export const MENU_TONES = {
  blue: {
    tile: 'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400',
    ring: 'ring-blue-200/70 dark:ring-blue-500/30',
  },
  indigo: {
    tile: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400',
    ring: 'ring-indigo-200/70 dark:ring-indigo-500/30',
  },
  emerald: {
    tile: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400',
    ring: 'ring-emerald-200/70 dark:ring-emerald-500/30',
  },
  amber: {
    tile: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400',
    ring: 'ring-amber-200/70 dark:ring-amber-500/30',
  },
  rose: {
    tile: 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400',
    ring: 'ring-rose-200/70 dark:ring-rose-500/30',
  },
  purple: {
    tile: 'bg-purple-50 text-purple-600 dark:bg-purple-500/15 dark:text-purple-400',
    ring: 'ring-purple-200/70 dark:ring-purple-500/30',
  },
  cyan: {
    tile: 'bg-cyan-50 text-cyan-600 dark:bg-cyan-500/15 dark:text-cyan-400',
    ring: 'ring-cyan-200/70 dark:ring-cyan-500/30',
  },
  teal: {
    tile: 'bg-teal-50 text-teal-600 dark:bg-teal-500/15 dark:text-teal-400',
    ring: 'ring-teal-200/70 dark:ring-teal-500/30',
  },
  slate: {
    tile: 'bg-slate-100 text-slate-600 dark:bg-slate-700/60 dark:text-slate-300',
    ring: 'ring-slate-200/70 dark:ring-slate-600/40',
  },
};

export const MOBILE_MENU_SECTIONS = [
  {
    id: 'workspace',
    title: 'Workspace',
    items: [
      {
        label: 'Dashboard',
        path: '/dashboard',
        icon: LayoutDashboard,
        tone: 'blue',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'home overview stats summary',
      },
      {
        label: 'Admin Panel',
        path: '/admin-dashboard',
        icon: Shield,
        tone: 'indigo',
        roles: ROLE_COMBINATIONS.ADMIN_ONLY,
        keywords: 'console overview governance',
      },
      {
        label: 'Alerts',
        path: '/notifications',
        icon: Bell,
        tone: 'rose',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'notifications inbox messages',
      },
      {
        label: 'My Profile',
        path: '/profile',
        icon: User,
        tone: 'cyan',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'account bio avatar identity',
      },
      {
        label: 'Settings',
        path: '/settings',
        icon: Settings,
        tone: 'slate',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'preferences theme password security',
      },
    ],
  },
  {
    id: 'projects',
    title: 'Projects & Teams',
    items: [
      {
        label: 'All Projects',
        path: '/projects',
        icon: FolderKanban,
        tone: 'blue',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'project list catalog browse',
      },
      {
        label: 'Project Stats',
        path: '/projects/dashboard',
        icon: LayoutGrid,
        tone: 'indigo',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'project dashboard summary',
      },
      {
        label: 'New Proposal',
        path: '/projects/new',
        icon: PlusCircle,
        tone: 'emerald',
        roles: ROLE_COMBINATIONS.ADMIN_ONLY,
        keywords: 'create add project',
      },
      {
        label: 'Groups',
        path: '/project-groups',
        icon: Users,
        tone: 'purple',
        roles: ROLE_COMBINATIONS.ADMIN_ONLY,
        keywords: 'project groups allocation',
      },
      {
        label: 'My Teams',
        path: '/teams',
        icon: UsersRound,
        tone: 'teal',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'team members group',
      },
      {
        label: 'Guide Assign',
        path: '/guide-allocation',
        icon: UserCheck,
        tone: 'amber',
        roles: ROLE_COMBINATIONS.ADMIN_ONLY,
        keywords: 'mentor faculty allocation',
      },
      {
        label: 'Project Types',
        path: '/project-types',
        icon: Layers,
        tone: 'cyan',
        roles: ROLE_COMBINATIONS.ADMIN_ONLY,
        keywords: 'categories architecture classification',
      },
    ],
  },
  {
    id: 'timeline',
    title: 'Timeline & Progress',
    items: [
      {
        label: 'Timeline',
        path: '/timeline',
        icon: GanttChart,
        tone: 'indigo',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'schedule tracker progress',
      },
      {
        label: 'Milestones',
        path: '/milestones',
        icon: Flag,
        tone: 'amber',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'goals checkpoints deliverables',
      },
      {
        label: 'Gantt Chart',
        path: '/gantt',
        icon: GanttChart,
        tone: 'blue',
        roles: ROLE_COMBINATIONS.ADMIN_ONLY,
        keywords: 'chart schedule bars',
      },
      {
        label: 'Roadmap',
        path: '/roadmap',
        icon: Map,
        tone: 'emerald',
        roles: ROLE_COMBINATIONS.ADMIN_ONLY,
        keywords: 'plan stages phases',
      },
      {
        label: 'Sprints',
        path: '/sprint-planner',
        icon: KanbanSquare,
        tone: 'purple',
        roles: ROLE_COMBINATIONS.ADMIN_ONLY,
        keywords: 'planner tasks agile',
      },
    ],
  },
  {
    id: 'meetings',
    title: 'Meetings & Schedule',
    items: [
      {
        label: 'Meetings',
        path: '/meetings',
        icon: CalendarDays,
        tone: 'rose',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'schedule sessions appointments',
      },
      {
        label: 'Calendar',
        path: '/meetings/calendar',
        icon: CalendarClock,
        tone: 'blue',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'dates agenda month',
      },
      {
        label: 'Schedule New',
        path: '/meetings/new',
        icon: CalendarPlus,
        tone: 'emerald',
        roles: ROLE_COMBINATIONS.ADMIN_ONLY,
        keywords: 'create meeting book',
      },
    ],
  },
  {
    id: 'resources',
    title: 'Resources & Library',
    items: [
      {
        label: 'Library',
        path: '/resources',
        icon: Library,
        tone: 'teal',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'resources browse files',
      },
      {
        label: 'Documents',
        path: '/documents',
        icon: FileText,
        tone: 'blue',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'docs pdf guidelines',
      },
      {
        label: 'Templates',
        path: '/templates',
        icon: Files,
        tone: 'purple',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'report presentation formats',
      },
      {
        label: 'Tutorials',
        path: '/resources/tutorials',
        icon: PlayCircle,
        tone: 'rose',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'videos learning guides',
      },
      {
        label: 'Upload File',
        path: '/resource-upload',
        icon: UploadCloud,
        tone: 'emerald',
        roles: ROLE_COMBINATIONS.ADMIN_ONLY,
        keywords: 'add share resource',
      },
    ],
  },
  {
    id: 'people',
    title: 'People & Access',
    items: [
      {
        label: 'Students',
        path: '/students',
        icon: GraduationCap,
        tone: 'emerald',
        roles: ROLE_COMBINATIONS.ADMIN_FACULTY,
        keywords: 'student directory list',
      },
      {
        label: 'Staff List',
        path: '/staff',
        icon: Users,
        tone: 'purple',
        roles: ROLE_COMBINATIONS.ADMIN_ONLY,
        keywords: 'faculty teachers guides',
      },
      {
        label: 'Users',
        path: '/user-management',
        icon: UserCog,
        tone: 'indigo',
        roles: ROLE_COMBINATIONS.ADMIN_ONLY,
        keywords: 'accounts roles manage',
      },
      {
        label: 'Permissions',
        path: '/permissions',
        icon: KeyRound,
        tone: 'amber',
        roles: ROLE_COMBINATIONS.ADMIN_ONLY,
        keywords: 'rbac access control',
      },
    ],
  },
  {
    id: 'analytics',
    title: 'Analytics & Reports',
    items: [
      {
        label: 'Analytics',
        path: '/analytics',
        icon: BarChart3,
        tone: 'blue',
        roles: ROLE_COMBINATIONS.ADMIN_ONLY,
        keywords: 'metrics insights charts',
      },
      {
        label: 'Performance',
        path: '/analytics/performance',
        icon: Activity,
        tone: 'emerald',
        roles: ROLE_COMBINATIONS.ADMIN_ONLY,
        keywords: 'speed kpi scores',
      },
      {
        label: 'Progress',
        path: '/analytics/progress',
        icon: TrendingUp,
        tone: 'indigo',
        roles: ROLE_COMBINATIONS.ADMIN_ONLY,
        keywords: 'completion trends',
      },
      {
        label: 'Usage Stats',
        path: '/analytics/usage',
        icon: PieChart,
        tone: 'cyan',
        roles: ROLE_COMBINATIONS.ADMIN_ONLY,
        keywords: 'activity stats',
      },
      {
        label: 'Charts',
        path: '/analytics/visualizations',
        icon: LineChart,
        tone: 'purple',
        roles: ROLE_COMBINATIONS.ADMIN_ONLY,
        keywords: 'visualizations graphs',
      },
      {
        label: 'Grades',
        path: '/grade',
        icon: Award,
        tone: 'amber',
        roles: ROLE_COMBINATIONS.ADMIN_ONLY,
        keywords: 'marks scores distribution',
      },
      {
        label: 'Reports',
        path: '/reports',
        icon: FileBarChart,
        tone: 'teal',
        roles: ROLE_COMBINATIONS.ADMIN_FACULTY,
        keywords: 'summary print pdf',
      },
      {
        label: 'Export Data',
        path: '/export',
        icon: Download,
        tone: 'slate',
        roles: ROLE_COMBINATIONS.ADMIN_ONLY,
        keywords: 'csv excel download',
      },
    ],
  },
  {
    id: 'admin',
    title: 'System Administration',
    items: [
      {
        label: 'System Config',
        path: '/system-settings',
        icon: SlidersHorizontal,
        tone: 'slate',
        roles: ROLE_COMBINATIONS.ADMIN_ONLY,
        keywords: 'global configuration year semester',
      },
      {
        label: 'Audit Log',
        path: '/audit-log',
        icon: ShieldCheck,
        tone: 'indigo',
        roles: ROLE_COMBINATIONS.ADMIN_ONLY,
        keywords: 'security events history',
      },
      {
        label: 'Backups',
        path: '/backup',
        icon: DatabaseBackup,
        tone: 'cyan',
        roles: ROLE_COMBINATIONS.ADMIN_ONLY,
        keywords: 'restore database snapshot',
      },
      {
        label: 'Batch Ops',
        path: '/batch-operations',
        icon: Send,
        tone: 'rose',
        roles: ROLE_COMBINATIONS.ADMIN_ONLY,
        keywords: 'bulk email notification export',
      },
    ],
  },
  {
    id: 'support',
    title: 'Help & Support',
    items: [
      {
        label: 'Help Center',
        path: '/help',
        icon: Headphones,
        tone: 'emerald',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'support assistance',
      },
      {
        label: 'FAQs',
        path: '/faq',
        icon: HelpCircle,
        tone: 'blue',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'questions answers',
      },
      {
        label: 'User Guide',
        path: '/user-guide',
        icon: Compass,
        tone: 'teal',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'walkthrough manual tutorial',
      },
      {
        label: 'Feedback',
        path: '/feedback',
        icon: MessageSquare,
        tone: 'amber',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'review rating suggestion',
      },
      {
        label: 'System Status',
        path: '/status',
        icon: Server,
        tone: 'cyan',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'health uptime api',
      },
      {
        label: 'Contact Us',
        path: '/contact',
        icon: Mail,
        tone: 'rose',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'email support inquiry',
      },
      {
        label: 'About Us',
        path: '/about',
        icon: Info,
        tone: 'slate',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'info platform',
      },
      {
        label: 'Privacy',
        path: '/privacy',
        icon: Lock,
        tone: 'indigo',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'policy data security',
      },
      {
        label: 'Terms',
        path: '/terms',
        icon: FileCheck,
        tone: 'slate',
        roles: ROLE_COMBINATIONS.ALL,
        keywords: 'conditions legal',
      },
    ],
  },
];

function normalizeMenuRole(role = 'student') {
  const normalized = String(role || 'student')
    .toLowerCase()
    .trim();
  if (normalized === 'super_admin' || normalized === 'superadmin') {
    return 'admin';
  }
  return normalized || 'student';
}

export function getMobileMenuSections(role = 'student') {
  const safeRole = normalizeMenuRole(role);
  return MOBILE_MENU_SECTIONS.map((section) => ({
    ...section,
    items: section.items.filter((item) => item.roles.includes(safeRole)),
  })).filter((section) => section.items.length > 0);
}

export function getQuickAccessShortcuts(role = 'student') {
  const safeRole = normalizeMenuRole(role);
  if (safeRole === 'admin') {
    return [
      {
        label: 'Projects',
        subtitle: 'Manage all proposals',
        path: '/projects',
        icon: FolderKanban,
        tone: 'blue',
      },
      {
        label: 'Students',
        subtitle: 'Directory & cohorts',
        path: '/students',
        icon: GraduationCap,
        tone: 'emerald',
      },
      {
        label: 'Users',
        subtitle: 'Roles & accounts',
        path: '/user-management',
        icon: UserCog,
        tone: 'indigo',
      },
      {
        label: 'Analytics',
        subtitle: 'Metrics & reports',
        path: '/analytics',
        icon: BarChart3,
        tone: 'amber',
      },
    ];
  }
  if (safeRole === 'faculty') {
    return [
      {
        label: 'Projects',
        subtitle: 'Guided submissions',
        path: '/projects',
        icon: FolderKanban,
        tone: 'blue',
      },
      {
        label: 'Students',
        subtitle: 'Assigned members',
        path: '/students',
        icon: GraduationCap,
        tone: 'emerald',
      },
      {
        label: 'Meetings',
        subtitle: 'Review sessions',
        path: '/meetings',
        icon: CalendarDays,
        tone: 'rose',
      },
      {
        label: 'Library',
        subtitle: 'Guides & templates',
        path: '/resources',
        icon: Library,
        tone: 'purple',
      },
    ];
  }
  return [
    {
      label: 'Projects',
      subtitle: 'Track your work',
      path: '/projects',
      icon: FolderKanban,
      tone: 'blue',
    },
    {
      label: 'Milestones',
      subtitle: 'Goals & deadlines',
      path: '/milestones',
      icon: Flag,
      tone: 'amber',
    },
    {
      label: 'Meetings',
      subtitle: 'Schedule & notes',
      path: '/meetings',
      icon: CalendarDays,
      tone: 'rose',
    },
    {
      label: 'Library',
      subtitle: 'Docs & templates',
      path: '/resources',
      icon: Library,
      tone: 'emerald',
    },
  ];
}
