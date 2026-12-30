import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig, type Plugin } from 'vite';

const rootDir = path.dirname(fileURLToPath(import.meta.url));

/**
 * Inlines the compact minified production CSS (~11 KB Brotli) directly into dist/index.html
 * so first paint and LCP never stall behind a render-blocking stylesheet round-trip on slow mobile 4G.
 */
function inlineProductionCssPlugin(): Plugin {
  return {
    name: 'atlas-inline-production-css',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const htmlAsset = bundle['index.html'];
      if (!htmlAsset || htmlAsset.type !== 'asset' || typeof htmlAsset.source !== 'string') {
        return;
      }

      let html = htmlAsset.source;
      const cssKeysToDelete: string[] = [];

      for (const [fileName, chunk] of Object.entries(bundle)) {
        if (!fileName.endsWith('.css') || chunk.type !== 'asset') continue;
        const cssContent = typeof chunk.source === 'string' ? chunk.source : Buffer.from(chunk.source).toString('utf8');
        const escapedFile = fileName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const linkRegex = new RegExp(
          `<link[^>]+rel=["']stylesheet["'][^>]+href=["']/?${escapedFile}["'][^>]*>`,
          'i'
        );
        if (linkRegex.test(html)) {
          html = html.replace(linkRegex, `<style id="atlas-critical-css">${cssContent}</style>`);
          cssKeysToDelete.push(fileName);
        }
      }

      for (const key of cssKeysToDelete) {
        delete bundle[key];
      }
      htmlAsset.source = html;
    },
  };
}

export default defineConfig(({ command }) => {
  const isBuild = command === 'build';
  return {
    define: isBuild
      ? {
          'process.env.NODE_ENV': JSON.stringify('production'),
        }
      : undefined,
    plugins: [
      react(),
      tailwindcss(),
      inlineProductionCssPlugin(),
    ],
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(rootDir, '.'),
      },
    },
    build: {
      target: 'es2022',
      minify: true,
      cssMinify: true,
      sourcemap: false,
      modulePreload: {
        polyfill: false,
      },
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/react') || id.includes('node_modules/react-dom') || id.includes('node_modules/scheduler')) {
              return 'vendor-react';
            }
            if (id.includes('node_modules/lucide-react')) {
              return 'vendor-icons';
            }
            if (id.includes('node_modules/firebase') || id.includes('node_modules/@firebase')) {
              return 'vendor-firebase';
            }
            return undefined;
          },
        },
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
