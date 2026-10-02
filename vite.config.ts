import { readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { blenderApi } from './tools/vite-blender.ts';
import { blenderShotsApi } from './tools/vite-blender-shots.ts';
import { claudeApi } from './tools/vite-claude.ts';
import { codexApi } from './tools/vite-codex.ts';
import { generatorReviewApi } from './tools/vite-generator-review.ts';
import { meshesApi } from './tools/vite-meshes.ts';
import { scenesApi } from './tools/vite-scenes.ts';
import { looksApi } from './tools/vite-looks.ts';
import { storyboardApi } from './tools/vite-storyboard.ts';
import { videoApi } from './tools/vite-video.ts';
import { voiceApi } from './tools/vite-voice.ts';

/** Ollama's own OLLAMA_HOST convention allows "host:port" without a scheme, and 0.0.0.0 for "all interfaces". */
function ollamaTarget(host = process.env.OLLAMA_HOST ?? '127.0.0.1:11434') {
  const url = /^https?:\/\//.test(host) ? host : `http://${host}`;
  return url.replace('//0.0.0.0', '//127.0.0.1').replace(/\/$/, '');
}

const running = (pid: number) => {
  try { process.kill(pid, 0); return true; } catch (e) { return (e as NodeJS.ErrnoException).code === 'EPERM'; }
};

/**
 * Several dev servers often run at once here (your terminal, Playwright, the MCP renderer). Sharing
 * Vite's dependency cache lets one server's re-bundling invalidate the others, which then answer
 * "504 Outdated Optimize Dep" and pages go blank. Each server process gets its own cache instead,
 * removed when it exits; caches left by servers that were killed are pruned on the next start.
 */
function serverCacheDir() {
  const base = path.resolve('node_modules/.vite/servers');
  try {
    for (const entry of readdirSync(base)) if (/^\d+$/.test(entry) && !running(Number(entry))) rmSync(path.join(base, entry), { recursive: true, force: true });
  } catch { /* no caches yet */ }
  const dir = path.join(base, String(process.pid));
  process.once('exit', () => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

export default defineConfig(({ command }) => ({
  ...(command === 'serve' && { cacheDir: serverCacheDir() }),
  // CLI and mesh APIs go first: the scenes API answers every other /api/ path itself.
  plugins: [react(), blenderApi(), blenderShotsApi(), claudeApi(), codexApi(), generatorReviewApi(), meshesApi(), storyboardApi(), looksApi(), voiceApi(), videoApi(), scenesApi()],
  server: {
    // Blender shots save their .blend and simulation caches as they are built: nothing the page imports.
    watch: { ignored: ['**/renders/**', '**/blender/shots/**'] },
    // The generator talks to a local Ollama through the dev server, so the browser needs no CORS setup.
    proxy: { '/ollama': { target: ollamaTarget(), changeOrigin: true, rewrite: path => path.replace(/^\/ollama/, '') } },
  },
  build: {
    // three.js alone is ~620 kB minified; the studio is a desktop authoring tool.
    chunkSizeWarningLimit: 800,
    rolldownOptions: {
      input: { studio: 'index.html', generate: 'generate.html', storyboard: 'storyboard.html', looks: 'looks.html', render: 'render.html', array2d: 'array-2d.html' },
    },
  },
}));
