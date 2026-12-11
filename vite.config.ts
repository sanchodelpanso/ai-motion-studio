import { readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import type { AtRule as PostcssAtRule, Node as PostcssNode, Plugin as PostcssPlugin } from 'postcss';
import { apiProcess, storyboardChanges } from './tools/vite-api.ts';
import { dataFiles, studioApi } from './tools/vite-studio.ts';
import { shareGate } from './tools/share-gate.ts';

/** Ollama's own OLLAMA_HOST convention allows "host:port" without a scheme, and 0.0.0.0 for "all interfaces". */
function ollamaTarget(host = process.env.OLLAMA_HOST ?? '127.0.0.1:11434') {
  const url = /^https?:\/\//.test(host) ? host : `http://${host}`;
  return url.replace('//0.0.0.0', '//127.0.0.1').replace(/\/$/, '');
}

/**
 * Whether Ollama is up, asked of this server: a page asks here before it sends Ollama anything, since every request the
 * proxy cannot pass on is a 502 in the console. Not under /ollama, which the proxy would take.
 */
const ollamaUp: Plugin = {
  name: 'ollama-up',
  configureServer(server) {
    server.middlewares.use('/__ollama', (_req, res) => {
      const url = ollamaTarget();
      void fetch(`${url}/api/version`, { signal: AbortSignal.timeout(1500) })
        .then(r => r.ok ? r.json() as Promise<{ version?: string }> : undefined, () => undefined)
        .then(v => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify({ url, ...(v?.version && { version: v.version }) })); });
    });
  },
};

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

/**
 * Hover styles only where a pointer can hover: every rule with :hover is moved into @media (hover: hover), so a tap
 * on a touch screen (a board opened from a share link on a phone) leaves no tooltip or hover look stuck on. The other
 * selectors of the same rule (the :focus-visible beside a :hover) stay where they were.
 */
const hoverOnly: PostcssPlugin = {
  postcssPlugin: 'hover-only',
  Rule(rule, { AtRule }) {
    if (!rule.selector.includes(':hover')) return;
    for (let p = rule.parent as PostcssNode | undefined; p; p = p.parent as PostcssNode | undefined)
      if (p.type === 'atrule' && /hover:\s*hover/.test((p as PostcssAtRule).params)) return;
    const hover = rule.selectors.filter(s => s.includes(':hover')), rest = rule.selectors.filter(s => !s.includes(':hover'));
    rule.after(new AtRule({ name: 'media', params: '(hover: hover)' }).append(rule.clone({ selectors: hover })));
    if (rest.length) rule.selectors = rest; else rule.remove();
  },
};

export default defineConfig(({ command }) => ({
  ...(command === 'serve' && { cacheDir: serverCacheDir() }),
  // The share gate goes first: a request from elsewhere (a tunnel, another machine) gets in only with the owner's key
  // or an invite (tools/share-gate.ts). The API that runs agents and Blender lives in a process of its own
  // (tools/api-server.ts), so its runs outlive this server; the dev server's own API (tools/vite-studio.ts) answers
  // every other /api/ path itself.
  plugins: [shareGate(), react(), apiProcess(), storyboardChanges(), dataFiles(), studioApi(), ollamaUp],
  css: { postcss: { plugins: [hoverOnly] } },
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
      input: { dev: 'dev.html', index: 'index.html', storyboard: 'storyboard.html', review: 'review.html', newStoryboard: 'new-storyboard.html', looks: 'looks.html', lookLab: 'look-lab.html', array2d: 'array-2d.html', scene2dStudio: 'scene2d-studio.html', sgRender: 'sg-render.html', mgRender: 'mg-render.html', lessonCheck: 'lesson-check.html', lessonRecord: 'lesson-record.html', jobs: 'jobs.html', characters: 'characters.html' },
    },
  },
}));
