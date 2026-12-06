import {fileURLToPath, URL} from 'node:url';
import {defineConfig, loadEnv} from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import {codeInspectorPlugin} from 'code-inspector-plugin';

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  // SCORM packages need the LMS origin (the SCO looks for the API on window.parent), so the
  // dev server forwards /scorm/ to the backend like the production reverse proxy does.
  const backend = env.VITE_DEV_BACKEND_URL || 'http://localhost:8000';

  return {
    plugins: [
      // Dev server only (the plugin skips builds; Vitest leaves it out): hold Option+Shift
      // (Alt+Shift on Windows) and click an element to open its JSX in the editor.
      !process.env.VITEST && codeInspectorPlugin({bundler: 'vite'}),
      tailwindcss(),
      react(),
    ],
    resolve: {
      alias: {'@': fileURLToPath(new URL('./src', import.meta.url))},
    },
    server: {
      port: 5173,
      // The SPA calls its own origin (VITE_API_URL=http://localhost:5174): no CORS in dev. The Host
      // header stays `localhost` (Django ALLOWED_HOSTS rejects host.docker.internal).
      proxy: Object.fromEntries(
        ['/api/', '^/o/', '/scorm/'].map(path => [path, {target: backend}]),
      ),
    },
    // Loaded on demand (video lessons): pre-bundle it so the dev server never re-optimizes
    // mid-session (which breaks open tabs with "504 Outdated Optimize Dep").
    optimizeDeps: {include: ['hls.js/light']},
    build: {
      rolldownOptions: {
        output: {
          // Long-lived vendor chunk for libraries every page needs; everything else
          // (Astryx components, forms…) stays split per lazy route.
          codeSplitting: {
            groups: [
              {
                name: 'vendor-core',
                test: /node_modules[\\/](react|react-dom|scheduler|react-router|@tanstack)[\\/]/,
              },
            ],
          },
        },
      },
    },
  };
});
