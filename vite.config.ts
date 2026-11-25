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
