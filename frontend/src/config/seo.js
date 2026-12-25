/**
 * Centralized SEO Configuration
 * Public routes are explicitly listed for indexing with unique metadata.
 * Every other route (auth, dashboards, admin panels, directories, settings)
 * automatically receives `noindex, nofollow`.
 */

const DEFAULT_SITE_URL = 'https://student-project-system-beta.vercel.app';

export const SITE_URL = (import.meta.env.VITE_SITE_URL || DEFAULT_SITE_URL)
  .trim()
  .replace(/\/+$/, '');

export const SITE_NAME = 'Student Project Management System';
export const DEFAULT_OG_IMAGE = `${SITE_URL}/og-image.png`;

export const PUBLIC_SEO_ROUTES = {
  '/': {
    title: 'Student Project Management System (SPS)',
    description:
      'Student Project Management System (SPS) helps academic departments coordinate student projects, faculty guides, meetings, milestones, and shared resources across Web and Android.',
    robots: 'index, follow',
    ogType: 'website',
  },
  '/about': {
    title: 'About Us | Student Project Management System (SPS)',
    description:
      'Learn how Student Project Management System (SPS) streamlines academic project coordination, guide allocation, milestone tracking, and collaboration for colleges and departments.',
    robots: 'index, follow',
    ogType: 'website',
  },
  '/docs': {
    title: 'Documentation | Student Project Management System (SPS)',
    description:
      'Public documentation covering Student Project Management System (SPS) modules, role workflows, project lifecycles, and academic workspace features.',
    robots: 'index, follow',
    ogType: 'article',
  },
  '/contact': {
    title: 'Contact Us | Student Project Management System (SPS)',
    description:
      'Reach out for support, inquiries, or department onboarding assistance for the Student Project Management System (SPS).',
    robots: 'index, follow',
    ogType: 'website',
  },
  '/status': {
    title: 'System Status | Student Project Management System (SPS)',
    description:
      'Check live availability and service health status for the Student Project Management System (SPS) web platform and backend services.',
    robots: 'index, follow',
    ogType: 'website',
  },
  '/feedback': {
    title: 'Feedback | Student Project Management System (SPS)',
    description:
      'Share suggestions, feature ideas, or issue reports to help improve the Student Project Management System (SPS).',
    robots: 'index, follow',
    ogType: 'website',
  },
  '/privacy': {
    title: 'Privacy Policy | Student Project Management System (SPS)',
    description:
      'Read how Student Project Management System (SPS) collects, protects, uses, and retains user account and academic project data.',
    robots: 'index, follow',
    ogType: 'article',
  },
  '/terms': {
    title: 'Terms & Conditions | Student Project Management System (SPS)',
    description:
      'Review the terms and conditions governing access and usage of the Student Project Management System (SPS) platform.',
    robots: 'index, follow',
    ogType: 'article',
  },
  '/delete-account': {
    title: 'Account Deletion | Student Project Management System (SPS)',
    description:
      'Learn how permanent account deletion works in Student Project Management System (SPS), including processing timelines, data retention rules, and request submission.',
    robots: 'index, follow',
    ogType: 'article',
  },
};

export function resolveSeoForPath(pathname) {
  const normalized =
    pathname && pathname !== '/'
      ? pathname.replace(/\/+$/, '').toLowerCase() || '/'
      : '/';

  const publicEntry = PUBLIC_SEO_ROUTES[normalized];
  if (publicEntry) {
    const canonicalUrl =
      normalized === '/' ? `${SITE_URL}/` : `${SITE_URL}${normalized}`;
    return {
      ...publicEntry,
      canonicalUrl,
      ogImage: DEFAULT_OG_IMAGE,
      isPublic: true,
    };
  }

  return {
    title: 'Workspace | Student Project Management System (SPS)',
    description:
      'Private Student Project Management System (SPS) workspace for authorized users.',
    robots: 'noindex, nofollow',
    ogType: 'website',
    canonicalUrl: `${SITE_URL}${normalized}`,
    ogImage: DEFAULT_OG_IMAGE,
    isPublic: false,
  };
}
