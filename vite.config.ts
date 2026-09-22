import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { scenesApi } from './tools/vite-scenes.ts';

export default defineConfig({
  plugins: [react(), scenesApi()],
  server: { watch: { ignored: ['**/renders/**'] } },
  build: {
    // three.js alone is ~620 kB minified; the studio is a desktop authoring tool.
    chunkSizeWarningLimit: 800,
    rolldownOptions: {
      input: { studio: 'index.html', render: 'render.html', array2d: 'array-2d.html' },
    },
  },
});
