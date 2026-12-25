/**
 * Static HTML Prerenderer for Public SEO Routes
 *
 * Runs right after `vite build` to emit dedicated static HTML snapshots for all
 * 9 public routes listed in `sitemap.xml` so search engine crawlers (including
 * Bingbot and Googlebot) immediately detect a unique, visible `<h1>`, proper
 * H1 -> H2 -> H3 hierarchy, canonical URL, meta description, Open Graph tags,
 * and Twitter Card metadata in the initial HTTP HTML response.
 *
 * Also emits `dist/app.html` (`noindex, nofollow`, empty `#root`) as the SPA
 * fallback for private/authenticated routes so they never inherit `/` SEO tags.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, '..', 'dist');
const SITE_URL = (process.env.VITE_SITE_URL || 'https://student-project-system-beta.vercel.app')
  .trim()
  .replace(/\/+$/, '');
const OG_IMAGE = `${SITE_URL}/og-image.png`;

const PUBLIC_PAGES = [
  {
    route: '/',
    title: 'Student Project Management System (SPS)',
    description:
      'Student Project Management System (SPS) helps academic departments coordinate student projects, faculty guides, meetings, milestones, and shared resources across Web and Android.',
    ogType: 'website',
    h1: 'Manage Student Projects Without Operational Friction',
    intro:
      'A unified academic workspace for colleges and departments to manage team collaborations, allocate faculty guides, track project milestones, schedule meetings, and share resources.',
    sections: [
      {
        h2: 'Role-Based Academic Collaboration',
        body: 'Dedicated workspaces tailored for Administrators, Faculty Guides, and Students to coordinate every stage of the project lifecycle.',
      },
      {
        h2: 'Core Capabilities',
        items: [
          'Project proposals, group management, and guide allocation',
          'Automatic unique Enrollment Numbers and Faculty IDs',
          'Milestones, timelines, and meeting scheduling calendars',
          'Centralized document library and academic templates',
        ],
      },
    ],
  },
  {
    route: '/about',
    title: 'About Us | Student Project Management System (SPS)',
    description:
      'Learn how Student Project Management System (SPS) streamlines academic project coordination, guide allocation, milestone tracking, and collaboration for colleges and departments.',
    ogType: 'website',
    h1: 'About Student Project Management System',
    intro:
      'Unified academic workflow for proposals, team collaboration, guide allocation, meetings, and project tracking.',
    sections: [
      {
        h2: 'Purpose of SPS',
        body: 'Student Project Management System replaces scattered spreadsheets and email threads with a single organized platform connecting students, faculty guides, and administrators.',
      },
      {
        h2: 'Platform Highlights',
        items: [
          'Structured project lifecycles from proposal through completion',
          'Clear role-based permissions for Admin, Faculty, and Student accounts',
          'Synchronized Web and Android mobile applications',
        ],
      },
    ],
  },
  {
    route: '/docs',
    title: 'Documentation | Student Project Management System (SPS)',
    description:
      'Public documentation covering Student Project Management System (SPS) modules, role workflows, project lifecycles, and academic workspace features.',
    ogType: 'article',
    h1: 'System Documentation',
    intro:
      'Overview of Student Project Management System modules, academic role workflows, project timelines, meeting scheduling, and resource management.',
    sections: [
      {
        h2: 'Core System Modules',
        items: [
          'Projects & Groups: Proposals, team assignments, and progress tracking',
          'Meetings & Calendar: Scheduling, attendance, and consultation records',
          'Resources & Templates: Shared documents, guides, and submissions',
          'Administration: Student and faculty directories, analytics, and system settings',
        ],
      },
    ],
  },
  {
    route: '/contact',
    title: 'Contact Us | Student Project Management System (SPS)',
    description:
      'Reach out for support, inquiries, or department onboarding assistance for the Student Project Management System (SPS).',
    ogType: 'website',
    h1: 'Contact Us & Support',
    intro:
      'Have questions or need assistance? Get in touch with our institutional support team.',
    sections: [
      {
        h2: 'Institutional Support Info',
        body: 'Use the online inquiry form on this page to contact the SPS support team for technical help, account questions, or platform onboarding.',
      },
    ],
  },
  {
    route: '/status',
    title: 'System Status | Student Project Management System (SPS)',
    description:
      'Check live availability and service health status for the Student Project Management System (SPS) web platform and backend services.',
    ogType: 'website',
    h1: 'System Health & Status',
    intro:
      'Live API gateway reachability, measured response latency, and browser connectivity diagnostics.',
    sections: [
      {
        h2: 'Service Monitoring',
        body: 'View current operational status and connectivity diagnostics for the Student Project Management System web application and backend gateway.',
      },
    ],
  },
  {
    route: '/feedback',
    title: 'Feedback | Student Project Management System (SPS)',
    description:
      'Share suggestions, feature ideas, or issue reports to help improve the Student Project Management System (SPS).',
    ogType: 'website',
    h1: 'Platform Feedback',
    intro:
      'Your feedback helps us continuously refine the academic project management experience.',
    sections: [
      {
        h2: 'Submit Feedback',
        body: 'Share bug reports, usability notes, or enhancement ideas with the Student Project Management System development team.',
      },
    ],
  },
  {
    route: '/privacy',
    title: 'Privacy Policy | Student Project Management System (SPS)',
    description:
      'Read how Student Project Management System (SPS) collects, protects, uses, and retains user account and academic project data.',
    ogType: 'article',
    h1: 'Privacy Policy',
    intro:
      'How the Student Project Management System collects, stores, protects, and deletes account and academic data.',
    sections: [
      {
        h2: 'Data Protection & Retention',
        body: 'Learn what account and project information SPS collects, how role-based access protects academic records, and how permanent account deletion requests are processed.',
      },
    ],
  },
  {
    route: '/terms',
    title: 'Terms & Conditions | Student Project Management System (SPS)',
    description:
      'Review the terms and conditions governing access and usage of the Student Project Management System (SPS) platform.',
    ogType: 'article',
    h1: 'Terms & Conditions',
    intro:
      'Rules governing access, acceptable use, project submissions, and responsibilities in the Student Project Management System.',
    sections: [
      {
        h2: 'Platform Usage Guidelines',
        body: 'Review account responsibilities, acceptable academic use policies, and content guidelines for students, faculty, and administrators.',
      },
    ],
  },
  {
    route: '/delete-account',
    title: 'Account Deletion | Student Project Management System (SPS)',
    description:
      'Learn how permanent account deletion works in Student Project Management System (SPS), including processing timelines, data retention rules, and request submission.',
    ogType: 'article',
    h1: 'Delete Account',
    intro:
      'Submit or manage a permanent account deletion request without installing the app.',
    sections: [
      {
        h2: 'Deletion Process & Timelines',
        body: 'Verify your identity to request permanent removal of your account and associated personal data, review applicable retention rules, or cancel a pending request before final processing.',
      },
    ],
  },
];

const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/about', label: 'About' },
  { href: '/docs', label: 'Documentation' },
  { href: '/contact', label: 'Contact' },
  { href: '/status', label: 'System Status' },
  { href: '/feedback', label: 'Feedback' },
  { href: '/privacy', label: 'Privacy Policy' },
  { href: '/terms', label: 'Terms & Conditions' },
  { href: '/delete-account', label: 'Delete Account' },
];

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function replaceMetaByName(html, name, content) {
  const escaped = escapeHtml(content);
  const re = new RegExp(`<meta\\s+name="${name}"\\s+content="[\\s\\S]*?"\\s*/?>`, 'i');
  const tag = `<meta name="${name}" content="${escaped}" />`;
  return re.test(html) ? html.replace(re, tag) : html.replace('</head>', `    ${tag}\n  </head>`);
}

function replaceMetaByProp(html, property, content) {
  const escaped = escapeHtml(content);
  const re = new RegExp(`<meta\\s+property="${property}"\\s+content="[\\s\\S]*?"\\s*/?>`, 'i');
  const tag = `<meta property="${property}" content="${escaped}" />`;
  return re.test(html) ? html.replace(re, tag) : html.replace('</head>', `    ${tag}\n  </head>`);
}

function replaceCanonical(html, url) {
  const escaped = escapeHtml(url);
  const re = /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i;
  const tag = `<link rel="canonical" href="${escaped}" />`;
  return re.test(html) ? html.replace(re, tag) : html.replace('</head>', `    ${tag}\n  </head>`);
}

function buildVisibleSnapshot(page) {
  const sectionsHtml = page.sections
    .map((section) => {
      const itemsHtml = section.items
        ? `<ul>${section.items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`
        : `<p>${escapeHtml(section.body)}</p>`;
      return `<section><h2>${escapeHtml(section.h2)}</h2>${itemsHtml}</section>`;
    })
    .join('');

  const navHtml = NAV_LINKS.map(
    (link) => `<a href="${escapeHtml(link.href)}">${escapeHtml(link.label)}</a>`
  ).join(' · ');

  return [
    '<main style="max-width:960px;margin:0 auto;padding:40px 20px;font-family:Inter,system-ui,sans-serif;line-height:1.6;color:#0f172a">',
    `<header><h1>${escapeHtml(page.h1)}</h1><p>${escapeHtml(page.intro)}</p></header>`,
    sectionsHtml,
    `<nav aria-label="Public pages" style="margin-top:32px;padding-top:16px;border-top:1px solid #e2e8f0;font-size:14px">${navHtml}</nav>`,
    '</main>',
  ].join('');
}

const baseHtmlPath = path.join(DIST_DIR, 'index.html');
if (!fs.existsSync(baseHtmlPath)) {
  throw new Error(`Missing build output at ${baseHtmlPath}`);
}
const baseHtml = fs.readFileSync(baseHtmlPath, 'utf8');

// 1. Create clean `noindex` SPA shell for private/authenticated routes
let privateShellHtml = baseHtml;
privateShellHtml = privateShellHtml.replace(
  /<title>[\s\S]*?<\/title>/i,
  '<title>Workspace | Student Project Management System (SPS)</title>'
);
privateShellHtml = replaceMetaByName(privateShellHtml, 'robots', 'noindex, nofollow');
privateShellHtml = replaceMetaByName(
  privateShellHtml,
  'description',
  'Private Student Project Management System (SPS) workspace for authorized users.'
);
fs.writeFileSync(path.join(DIST_DIR, 'app.html'), privateShellHtml, 'utf8');

// 2. Emit dedicated prerendered static HTML for every public sitemap route
for (const page of PUBLIC_PAGES) {
  const canonicalUrl = page.route === '/' ? `${SITE_URL}/` : `${SITE_URL}${page.route}`;
  let html = baseHtml;

  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(page.title)}</title>`);
  html = replaceMetaByName(html, 'description', page.description);
  html = replaceMetaByName(html, 'robots', 'index, follow');
  html = replaceCanonical(html, canonicalUrl);

  html = replaceMetaByProp(html, 'og:type', page.ogType);
  html = replaceMetaByProp(html, 'og:title', page.title);
  html = replaceMetaByProp(html, 'og:description', page.description);
  html = replaceMetaByProp(html, 'og:url', canonicalUrl);
  html = replaceMetaByProp(html, 'og:image', OG_IMAGE);

  html = replaceMetaByName(html, 'twitter:title', page.title);
  html = replaceMetaByName(html, 'twitter:description', page.description);
  html = replaceMetaByName(html, 'twitter:image', OG_IMAGE);

  html = html.replace(
    '<div id="root"></div>',
    `<div id="root">${buildVisibleSnapshot(page)}</div>`
  );

  const outFile =
    page.route === '/'
      ? path.join(DIST_DIR, 'index.html')
      : path.join(DIST_DIR, page.route.slice(1), 'index.html');

  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, html, 'utf8');
}

console.log(`Prerendered ${PUBLIC_PAGES.length} public SEO pages + dist/app.html`);
