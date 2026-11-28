import {fileURLToPath, URL} from 'node:url';
import {defineConfig} from 'vite';

/**
 * Builds the standalone SCORM player (scorm-player/index.html → dist/scorm-player/) with
 * relative asset paths, so the backend can serve the folder from any path on its origin
 * (SAD 5.5). In development the main dev server serves it at /scorm-player/index.html.
 */
const projectRoot = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  root: fileURLToPath(new URL('./scorm-player', import.meta.url)),
  envDir: projectRoot,
  publicDir: false,
  base: './',
  resolve: {
    alias: {'@': fileURLToPath(new URL('./src', import.meta.url))},
  },
  build: {
    outDir: fileURLToPath(new URL('./dist/scorm-player', import.meta.url)),
    emptyOutDir: true,
  },
});
