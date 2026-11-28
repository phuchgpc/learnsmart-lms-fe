import {fileURLToPath, URL} from 'node:url';
import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [tailwindcss(), react()],
  resolve: {
    alias: {'@': fileURLToPath(new URL('./src', import.meta.url))},
  },
  server: {port: 5173},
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
});
