import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * Injects optional Google Search Console and Bing Webmaster Tools HTML
 * verification meta tags only when real values are provided via env vars.
 * Avoids emitting broken placeholder strings into production HTML.
 */
function injectSeoVerificationTags(mode) {
  return {
    name: 'inject-seo-verification-tags',
    transformIndexHtml(html) {
      const env = loadEnv(mode, process.cwd(), 'VITE_');
      const tags = [];
      const googleToken = (env.VITE_GOOGLE_SITE_VERIFICATION || '').trim();
      const bingToken = (env.VITE_BING_SITE_VERIFICATION || '').trim();

      if (googleToken) {
        tags.push({
          tag: 'meta',
          attrs: { name: 'google-site-verification', content: googleToken },
          injectTo: 'head',
        });
      }
      if (bingToken) {
        tags.push({
          tag: 'meta',
          attrs: { name: 'msvalidate.01', content: bingToken },
          injectTo: 'head',
        });
      }

      return { html, tags };
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), injectSeoVerificationTags(mode)],

  server: {
    port: 5173,
    strictPort: true,
    open: false,
    host: '0.0.0.0',
    allowedHosts: 'all',
  },

  preview: {
    port: 5000,
    strictPort: true,
    host: '0.0.0.0',
  },

  build: {
    target: 'esnext',
    sourcemap: false,
    minify: 'esbuild',
    cssCodeSplit: true,
    reportCompressedSize: true,
    chunkSizeWarningLimit: 900,
  },

  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      'react-router-dom',
      'react-hot-toast',
      'axios',
    ],
  },
}));
