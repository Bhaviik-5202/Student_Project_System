/**
 * Role-based Help & Support content and strict filtering utilities.
 * Ensures students never see database details, admin controls, system
 * configurations, or confidential administrative documentation.
 */
import { isAdminOrSuperAdmin } from '../../../config/roles';

export const getHelpAudience = (user) => {
  if (!user) return 'student';
  if (isAdminOrSuperAdmin(user)) return 'admin';
  const role = String(user.role || '').toLowerCase();
  if (role === 'faculty') return 'faculty';
  return 'student';
};

// Patterns stripped from API-returned FAQs/chapters for non-admin roles
const ADMIN_ONLY_CONTENT_PATTERN =
  /mongodb|mongoose|database|express|jwt|bearer token|api architecture|backup|restore|audit log|audit trail|batch operation|system config|system settings|user management|permission|rbac|super admin|role assignment|full system control|admin dashboard|guide allocation tool|department coordinator/i;

const FACULTY_ONLY_CONTENT_PATTERN =
  /export reports?|pdf, excel, or csv|grade projects?|grading|workload distribution|schedule review meetings? via|allocate or reassign/i;

export const STUDENT_FAQS = [
  {
    id: 'stu-1',
    category: 'Login & Access',
    question: 'How do I sign in to my student account?',
    answer:
      'Use your registered institutional email and password on the Login screen. If you recently registered, verify your account using the 6-digit OTP sent to your email.',
  },
  {
    id: 'stu-2',
    category: 'Login & Access',
    question: 'What if I forget my password?',
    answer:
      'Click "Forgot Password" on the Login screen, enter your registered email address, and follow the verification instructions to set a new password.',
  },
  {
    id: 'stu-3',
    category: 'My Project',
    question: 'Where can I view my project details and assigned team?',
    answer:
      'Open All Projects from the bottom navigation or menu to view your assigned project, abstract, technologies, repository link, faculty guide, and teammates.',
  },
  {
    id: 'stu-4',
    category: 'Milestones & Timeline',
    question: 'How do I check my upcoming milestones and deadlines?',
    answer:
      'Visit Timeline or Milestones from the menu to track completed deliverables, pending goals, and target due dates for your project.',
  },
  {
    id: 'stu-5',
    category: 'Meetings',
    question: 'How do I view or join scheduled review meetings?',
    answer:
      'Open Meetings or the Meeting Calendar to see upcoming review sessions. When an online link is attached, tap View Details and choose Join Meeting.',
  },
  {
    id: 'stu-6',
    category: 'Resources',
    question: 'Where can I download templates and project guidelines?',
    answer:
      'Go to Resource Library, Document Library, or Templates to browse, preview, and download official report formats and reference guides.',
  },
  {
    id: 'stu-7',
    category: 'Notifications & Profile',
    question: 'How do I stay updated on project alerts and update my profile?',
    answer:
      'Check the Notification Center for meeting invites and project updates. Open My Profile or Settings to update your contact details, theme, and password.',
  },
];

export const FACULTY_FAQS = [
  {
    id: 'fac-1',
    category: 'Guided Projects',
    question: 'How do I review progress for my assigned project groups?',
    answer:
      'Open All Projects to inspect your guided teams, track milestone progress, leave evaluation feedback, and review submitted links or documents.',
  },
  {
    id: 'fac-2',
    category: 'Meetings',
    question: 'How can I track my review schedule with student teams?',
    answer:
      'Use Meetings and Meeting Calendar to view scheduled review sessions, participant lists, venues, or video call links.',
  },
  {
    id: 'fac-3',
    category: 'Students',
    question: 'Where can I look up student team information?',
    answer:
      'Open the Students directory or Teams view to review student details, departments, and project assignments.',
  },
  {
    id: 'fac-4',
    category: 'Reports',
    question: 'Can I view and download project status reports?',
    answer:
      'Yes. Open Reports from the menu to view summaries of guided projects and download available report formats.',
  },
  {
    id: 'fac-5',
    category: 'Resources',
    question: 'Where can I find evaluation rubrics and templates?',
    answer:
      'Visit Resource Library and Document Library to preview or download institutional guidelines, templates, and rubrics.',
  },
];

export const ADMIN_FAQS = [
  {
    id: 'adm-1',
    category: 'User & Access Management',
    question: 'How do I enroll new students or faculty and manage roles?',
    answer:
      'Open User Management → Add New User to create accounts, assign roles (Student or Faculty), configure departments/semesters, and manage account status.',
  },
  {
    id: 'adm-2',
    category: 'Project Governance',
    question: 'How do I create projects, project types, and assign guides?',
    answer:
      'Use Projects → New Proposal to create projects, Project Types to manage classification templates and team limits, and Guide Allocation to balance faculty workloads.',
  },
  {
    id: 'adm-3',
    category: 'Timeline & Sprints',
    question: 'How do Roadmap, Gantt Chart, and Sprint Planner work together?',
    answer:
      'Milestones configured in Milestone Tracker or Timeline Editor automatically populate Project Roadmap, Project Timeline, and Gantt Chart. Sprints are managed independently in Sprint Planner.',
  },
  {
    id: 'adm-4',
    category: 'System Administration',
    question: 'Where do I manage system settings, audit logs, and backups?',
    answer:
      'Use System Config for global academic parameters, Audit Log to review security and operational events, Batch Ops for bulk actions, and Backups for database snapshots.',
  },
  {
    id: 'adm-5',
    category: 'Analytics & Reports',
    question: 'How do I monitor institutional KPIs and export data?',
    answer:
      'Visit Admin Control Center, Analytics, and Reports to monitor completion trends, grade distributions, and export institutional datasets via Export Data.',
  },
];

export const STUDENT_CHAPTERS = [
  {
    id: 1,
    title: '1. Getting Started & Login',
    sections: [
      {
        title: 'Signing In & Verifying Your Account',
        content:
          'Open the Login page and sign in using your institutional email and password. New accounts require a quick 6-digit OTP verification sent to your email address before accessing your workspace.',
      },
    ],
  },
  {
    id: 2,
    title: '2. Student Dashboard',
    sections: [
      {
        title: 'Navigating Your Workspace',
        content:
          'Your Student Dashboard shows a quick overview of your project progress, upcoming review meetings, quick shortcuts, and recent alerts. Use the bottom bar or All Menus button on mobile to jump to any student feature.',
      },
    ],
  },
  {
    id: 3,
    title: '3. Viewing Your Project & Team',
    sections: [
      {
        title: 'Project Details & Team Members',
        content:
          'Visit All Projects or My Teams to check your assigned project abstract, objectives, technology stack, teammates, and faculty guide information. Select a project to open its full details page.',
      },
    ],
  },
  {
    id: 4,
    title: '4. Milestones & Timeline',
    sections: [
      {
        title: 'Tracking Deadlines & Deliverables',
        content:
          'Open Timeline or Milestones to stay on top of upcoming deliverables, view completion percentages, and see which project goals are completed or still pending.',
      },
    ],
  },
  {
    id: 5,
    title: '5. Meetings & Schedule',
    sections: [
      {
        title: 'Attending Project Review Sessions',
        content:
          'Check Meetings or Meeting Calendar to view dates, times, and locations for review sessions. Tap any meeting to read the agenda or join via the online meeting link when available.',
      },
    ],
  },
  {
    id: 6,
    title: '6. Resource Library & Templates',
    sections: [
      {
        title: 'Downloading Guidelines & Formats',
        content:
          'Browse Resource Library, Document Library, Templates, and Tutorial Videos to preview or download official university report formats, manuals, and reference material.',
      },
    ],
  },
  {
    id: 7,
    title: '7. Notifications & Profile Settings',
    sections: [
      {
        title: 'Staying Informed & Managing Your Account',
        content:
          'Open Notification Center to catch up on meeting invites and project updates. Use My Profile, Settings, and Change Password to customize your display theme and keep your account secure.',
      },
    ],
  },
  {
    id: 8,
    title: '8. Getting Help',
    sections: [
      {
        title: 'Reaching Support',
        content:
          'If you face issues signing in, viewing your assigned project, or downloading resources, reach out to your faculty guide or use the Contact Support form from Help Center.',
      },
    ],
  },
];

export const FACULTY_EXTRA_CHAPTERS = [
  {
    id: 101,
    title: '9. Reviewing Projects & Evaluations',
    sections: [
      {
        title: 'Tracking Student Deliverables',
        content:
          'Review progress updates, submitted links, and milestone status for each project assigned to you. Record structured feedback and evaluation comments directly from Project Details.',
      },
    ],
  },
  {
    id: 102,
    title: '10. Reports & Student Directory',
    sections: [
      {
        title: 'Monitoring Assigned Teams',
        content:
          'Use the Students directory and Reports module to keep track of your assigned student groups, review schedules, and completion summaries.',
      },
    ],
  },
];

export const ADMIN_EXTRA_CHAPTERS = [
  {
    id: 201,
    title: '11. User, Role & Permission Management',
    sections: [
      {
        title: 'Managing Accounts & Access Control',
        content:
          'Administrators can enroll, update, activate, or deactivate student and faculty accounts via User Management, and configure module-level role permissions via Permissions Manager.',
      },
    ],
  },
  {
    id: 202,
    title: '12. Project Types & Guide Allocation',
    sections: [
      {
        title: 'Governance & Workload Balancing',
        content:
          'Configure project classifications and team limits under Project Types, submit or edit project specifications, and assign faculty mentors evenly using the Guide Allocation dashboard.',
      },
    ],
  },
  {
    id: 203,
    title: '13. System Settings, Audit Logs & Backups',
    sections: [
      {
        title: 'Institutional Administration & Recovery',
        content:
          'Manage academic year and global system parameters in System Config, track operational and security events in Audit Log, execute bulk actions in Batch Ops, and maintain snapshots in Backups.',
      },
    ],
  },
];

export const getRoleFaqs = (apiFaqs = [], audience = 'student') => {
  if (audience === 'admin') {
    const merged = [...ADMIN_FAQS];
    const seen = new Set(merged.map((f) => f.question.toLowerCase()));
    (Array.isArray(apiFaqs) ? apiFaqs : []).forEach((item) => {
      const q = String(item?.question || item?.q || '').trim();
      if (q && !seen.has(q.toLowerCase())) {
        merged.push(item);
        seen.add(q.toLowerCase());
      }
    });
    return merged;
  }

  if (audience === 'faculty') {
    const safeApi = (Array.isArray(apiFaqs) ? apiFaqs : []).filter((item) => {
      const blob = `${item?.category || ''} ${item?.question || item?.q || ''} ${item?.answer || item?.a || ''}`;
      return !ADMIN_ONLY_CONTENT_PATTERN.test(blob);
    });
    const merged = [...FACULTY_FAQS, ...STUDENT_FAQS.slice(0, 2)];
    const seen = new Set(merged.map((f) => f.question.toLowerCase()));
    safeApi.forEach((item) => {
      const q = String(item?.question || item?.q || '').trim();
      if (q && !seen.has(q.toLowerCase())) {
        merged.push(item);
        seen.add(q.toLowerCase());
      }
    });
    return merged;
  }

  // Strictly student-only help & FAQs (never leak admin/DB/faculty-only controls)
  const safeStudentApi = (Array.isArray(apiFaqs) ? apiFaqs : []).filter(
    (item) => {
      const blob = `${item?.category || ''} ${item?.question || item?.q || ''} ${item?.answer || item?.a || ''}`;
      return (
        !ADMIN_ONLY_CONTENT_PATTERN.test(blob) &&
        !FACULTY_ONLY_CONTENT_PATTERN.test(blob)
      );
    }
  );
  const merged = [...STUDENT_FAQS];
  const seen = new Set(merged.map((f) => f.question.toLowerCase()));
  safeStudentApi.forEach((item) => {
    const q = String(item?.question || item?.q || '').trim();
    if (
      q &&
      !seen.has(q.toLowerCase()) &&
      !/guide allocation|roles & permissions|reports & analytics/i.test(
        item?.category || ''
      )
    ) {
      merged.push(item);
      seen.add(q.toLowerCase());
    }
  });
  return merged;
};

export const getRoleChapters = (apiChapters = [], audience = 'student') => {
  if (audience === 'admin') {
    const base =
      Array.isArray(apiChapters) && apiChapters.length > 0
        ? apiChapters
        : STUDENT_CHAPTERS;
    return [...base, ...ADMIN_EXTRA_CHAPTERS];
  }

  if (audience === 'faculty') {
    const safeApi = (Array.isArray(apiChapters) ? apiChapters : []).filter(
      (ch) => {
        const text = `${ch?.title || ''} ${(ch?.sections || [])
          .map((s) => `${s?.title || ''} ${s?.content || ''}`)
          .join(' ')}`;
        return !ADMIN_ONLY_CONTENT_PATTERN.test(text);
      }
    );
    const base =
      safeApi.length >= 4
        ? safeApi
        : STUDENT_CHAPTERS.slice(0, 8);
    return [...base, ...FACULTY_EXTRA_CHAPTERS];
  }

  // Students strictly receive student-scoped chapters
  return STUDENT_CHAPTERS;
};

export const getAudienceMeta = (audience = 'student') => {
  if (audience === 'admin') {
    return {
      label: 'Admin Support',
      badge: 'Admin & System Guide',
      subtitle:
        'Administrative guides, system governance references, FAQs, and institutional support channels.',
      guideSubtitle:
        'Complete user manual covering student, faculty, and administrative operations.',
      faqSubtitle:
        'Answers covering project workflows, user governance, and system administration.',
      supportCopy:
        'Administrative support and platform escalation channels for system administrators.',
    };
  }
  if (audience === 'faculty') {
    return {
      label: 'Faculty Support',
      badge: 'Faculty Guide',
      subtitle:
        'Guidance for mentoring student groups, reviewing milestones, scheduling meetings, and accessing reports.',
      guideSubtitle:
        'Step-by-step manual for faculty guides overseeing student projects.',
      faqSubtitle:
        'Quick answers for faculty mentoring, review sessions, and project evaluations.',
      supportCopy:
        'Need assistance with your guided teams or review schedules? Reach out to institutional support.',
    };
  }
  return {
    label: 'Student Support',
    badge: 'Student Help',
    subtitle:
      'Browse student guides, FAQs, and support options for your academic projects.',
    guideSubtitle:
      'Simple step-by-step guide to using your student workspace, milestones, meetings, and resources.',
    faqSubtitle:
      'Quick answers to common student questions about login, projects, deadlines, and meetings.',
    supportCopy:
      'Need help with your account, project team, or deadlines? Contact your faculty guide or student support.',
  };
};
