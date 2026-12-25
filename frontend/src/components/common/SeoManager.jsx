import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { SITE_NAME, resolveSeoForPath } from '../../config/seo';

function upsertMeta(selector, attrs) {
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement('meta');
    document.head.appendChild(el);
  }
  Object.entries(attrs).forEach(([key, value]) => {
    el.setAttribute(key, value);
  });
}

function upsertCanonical(href) {
  let el = document.head.querySelector('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

/**
 * SeoManager
 * Updates document title, meta description, robots directives, canonical URL,
 * Open Graph tags, and Twitter Card tags in place on every route change.
 * Ensures zero duplicate tags and keeps private/authenticated routes `noindex`.
 */
const SeoManager = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    const seo = resolveSeoForPath(pathname);

    document.title = seo.title;
    upsertMeta('meta[name="description"]', {
      name: 'description',
      content: seo.description,
    });
    upsertMeta('meta[name="robots"]', {
      name: 'robots',
      content: seo.robots,
    });
    upsertCanonical(seo.canonicalUrl);

    upsertMeta('meta[property="og:type"]', {
      property: 'og:type',
      content: seo.ogType,
    });
    upsertMeta('meta[property="og:site_name"]', {
      property: 'og:site_name',
      content: SITE_NAME,
    });
    upsertMeta('meta[property="og:title"]', {
      property: 'og:title',
      content: seo.title,
    });
    upsertMeta('meta[property="og:description"]', {
      property: 'og:description',
      content: seo.description,
    });
    upsertMeta('meta[property="og:url"]', {
      property: 'og:url',
      content: seo.canonicalUrl,
    });
    upsertMeta('meta[property="og:image"]', {
      property: 'og:image',
      content: seo.ogImage,
    });
    upsertMeta('meta[property="og:image:width"]', {
      property: 'og:image:width',
      content: '1200',
    });
    upsertMeta('meta[property="og:image:height"]', {
      property: 'og:image:height',
      content: '630',
    });

    upsertMeta('meta[name="twitter:card"]', {
      name: 'twitter:card',
      content: 'summary_large_image',
    });
    upsertMeta('meta[name="twitter:title"]', {
      name: 'twitter:title',
      content: seo.title,
    });
    upsertMeta('meta[name="twitter:description"]', {
      name: 'twitter:description',
      content: seo.description,
    });
    upsertMeta('meta[name="twitter:image"]', {
      name: 'twitter:image',
      content: seo.ogImage,
    });
  }, [pathname]);

  return null;
};

export default SeoManager;
