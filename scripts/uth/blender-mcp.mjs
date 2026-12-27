#!/usr/bin/env node
// Under the Hood: models built in Blender through the project's own Blender MCP server (mcp/blender-server.ts, a
// headless Blender), driven from a script. One run starts the server, runs the steps given in order and stops it.
//
//   node scripts/uth/blender-mcp.mjs reference                          the modelling guide, printed
//   node scripts/uth/blender-mcp.mjs build <name…> [--no-export] [--angles 35,0] [--width 960]
//       for each name: empty scene → blender/models/uth/kit.py loaded → make_<name>() → renders saved in
//       renders/uth/models/<name>-<angle>.png → exported into the mesh library; blender/models/uth/latest.json keeps
//       the file each name was exported to (the parts read it through scripts/uth.mjs)
//   node scripts/uth/blender-mcp.mjs run <file.py> [--angles …] [--out dir] [--export "label"]   any script
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const KIT = path.join(ROOT, 'blender/models/uth/kit.py'), LATEST = path.join(ROOT, 'blender/models/uth/latest.json'), OUT = path.join(ROOT, 'renders/uth/models');
const args = process.argv.slice(2), cmd = args[0];
const flag = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const names = args.slice(1).filter((a, i, all) => !a.startsWith('--') && !(all[i - 1] ?? '').match(/^--(angles|width|out|export|calls|name)$/));

function client() {
  const child = spawn('node', ['--import', 'tsx', 'mcp/blender-server.ts'], { cwd: ROOT, stdio: ['pipe', 'pipe', 'inherit'] });
  let buf = '', id = 0; const wait = new Map();
  child.stdout.on('data', d => { buf += d; for (let i; (i = buf.indexOf('\n')) >= 0;) { const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (!line) continue; let m; try { m = JSON.parse(line); } catch { continue; } if (m.id != null && wait.has(m.id)) { const [ok, no] = wait.get(m.id); wait.delete(m.id); m.error ? no(new Error(JSON.stringify(m.error))) : ok(m.result); } } });
  const send = (method, params) => new Promise((ok, no) => { const n = ++id; wait.set(n, [ok, no]); child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id: n, method, params })}\n`); });
  const note = (method, params) => child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', method, params })}\n`);
  const call = async (name, a = {}) => { const r = await send('tools/call', { name, arguments: a }); const txt = (r.content ?? []).filter(c => c.type === 'text').map(c => c.text).join('\n'); if (r.isError) throw new Error(`${name}: ${txt}`); return { text: txt, images: (r.content ?? []).filter(c => c.type === 'image').map(c => c.data) }; };
  return { start: async () => { await send('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'uth-blender', version: '1' } }); note('notifications/initialized', {}); }, call, stop: () => { child.stdin.end(); child.kill(); } };
}
const angles = () => String(flag('--angles', '35,0')).split(',').map(Number), width = () => Number(flag('--width', 960));
const save = (dir, stem, images, as) => { mkdirSync(dir, { recursive: true }); return images.map((b, i) => { const f = path.join(dir, `${stem}-${as[i]}.png`); writeFileSync(f, Buffer.from(b, 'base64')); return f; }); };

const c = client();
try {
  await c.start();
  if (cmd === 'reference') console.log((await c.call('blender_reference')).text);
  else if (cmd === 'build') {
    const kit = readFileSync(KIT, 'utf8'), latest = existsSync(LATEST) ? JSON.parse(readFileSync(LATEST, 'utf8')) : {};
    for (const name of names) {
      await c.call('blender_reset');
      const r = await c.call('blender_script', { code: `${kit}\nmake_${name.replace(/-/g, '_')}()\n` });
      if (r.text.trim() !== 'Ran.') console.log(`${name}: ${r.text.slice(0, 1200)}`);
      const v = await c.call('blender_render', { angles: angles(), width: width() });
      console.log(`${name}: ${save(OUT, name, v.images, angles()).join(' ')}`);
      if (!args.includes('--no-export')) {
        const e = await c.call('blender_export', { label: `uth ${name}`, animation: false });
        const src = /Exported (models\/[^\s]+\.glb)/.exec(e.text)?.[1];
        console.log(`${name}: ${e.text.split('\n').slice(0, 2).join(' ')}`);
        if (src) { latest[name] = src; writeFileSync(LATEST, `${JSON.stringify(latest, null, 1)}\n`); }
      }
    }
  } else if (cmd === 'run') {
    // a script of its own (a generated model's clean-up): --calls "a(); b()" runs each as its own call after the file
    // (the namespace persists), --name <n> files the export under that name in latest.json
    await c.call('blender_reset');
    const r = await c.call('blender_script', { code: readFileSync(names[0], 'utf8') }); console.log(r.text.slice(0, 2000));
    for (const call of String(flag('--calls', '')).split(';').map(x => x.trim()).filter(Boolean)) { const q = await c.call('blender_script', { code: call }); console.log(`${call}: ${q.text.slice(0, 2000)}`); }
    if (flag('--angles')) { const v = await c.call('blender_render', { angles: angles(), width: width() }); console.log(save(flag('--out', OUT), flag('--name', path.basename(names[0], '.py')), v.images, angles()).join(' ')); }
    if (flag('--export')) {
      const e = await c.call('blender_export', { label: flag('--export'), animation: false }); console.log(e.text.split('\n').slice(0, 2).join(' '));
      const src = /Exported (models\/[^\s]+\.glb)/.exec(e.text)?.[1];
      if (src && flag('--name')) { const latest = existsSync(LATEST) ? JSON.parse(readFileSync(LATEST, 'utf8')) : {}; latest[flag('--name')] = src; writeFileSync(LATEST, `${JSON.stringify(latest, null, 1)}\n`); }
    }
  } else console.log('reference · build <name…> · run <file.py>');
} finally { c.stop(); }
