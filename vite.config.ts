import { readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { apiProcess, storyboardChanges } from './tools/vite-api.ts';
import { dataFiles, studioApi } from './tools/vite-studio.ts';
import { shareGate } from './tools/share-gate.ts';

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
  // The desktop app's code is read-only: it says where to keep the caches instead.
  const base = process.env.CS_MOTION_CACHE_DIR ? path.join(process.env.CS_MOTION_CACHE_DIR, 'servers') : path.resolve('node_modules/.vite/servers');
  try {
    for (const entry of readdirSync(base)) if (/^\d+$/.test(entry) && !running(Number(entry))) rmSync(path.join(base, entry), { recursive: true, force: true });
  } catch { /* no caches yet */ }
  const dir = path.join(base, String(process.pid));
  process.once('exit', () => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

export default defineConfig(({ command }) => ({
  ...(command === 'serve' && { cacheDir: serverCacheDir() }),
  // The share gate goes first: a request from elsewhere (a tunnel, another machine) gets in only with the owner's key
  // or an invite (tools/share-gate.ts). The API that runs agents and Blender lives in a process of its own
  // (tools/api-server.ts), so its runs outlive this server; the dev server's own API (tools/vite-studio.ts) answers
  // every other /api/ path itself.
  plugins: [shareGate(), react(), apiProcess(), storyboardChanges(), dataFiles(), studioApi()],
  server: {
    // Reached through a Cloudflare quick tunnel (and any host named in CS_MOTION_HOSTS): the share gate decides who gets in.
    allowedHosts: ['.trycloudflare.com', ...(process.env.CS_MOTION_HOSTS ?? '').split(',').map(h => h.trim()).filter(Boolean)],
    // Blender shots save their .blend and simulation caches as they are built: nothing the page imports.
    watch: { ignored: ['**/renders/**', '**/blender/shots/**'] },
    // Agents talk to a local Ollama through the dev server, so the browser needs no CORS setup.
    proxy: { '/ollama': { target: ollamaTarget(), changeOrigin: true, rewrite: path => path.replace(/^\/ollama/, '') },
      // Local models run directly with MLX (tools/mlx-server.ts).
      '/mlx': { target: process.env.MLX_URL ?? 'http://127.0.0.1:8090', changeOrigin: true, rewrite: path => path.replace(/^\/mlx/, '') } },
  },
  build: {
    // three.js alone is ~620 kB minified; the studio is a desktop authoring tool.
    chunkSizeWarningLimit: 800,
    rolldownOptions: {
      input: { dev: 'dev.html', index: 'index.html', storyboard: 'storyboard.html', review: 'review.html', newStoryboard: 'new-storyboard.html', looks: 'looks.html', lookLab: 'look-lab.html', array2d: 'array-2d.html', scene2dStudio: 'scene2d-studio.html', sgRender: 'sg-render.html' },
    },
  },
}));
