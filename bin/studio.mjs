#!/usr/bin/env node
// studio: the chat's command on its shell, in the folder of the board it works on (tools/chat/project.ts). A thin
// client of the app's API on this computer; dependency-free, so it runs wherever the app's node does.
//
//   studio frames <take> <seconds…> [--width 960]   the take drawn as the players draw it, JPEGs into .scratch/frames/
//                                                  (open them with Read); a part whose code does not build is drawn
//                                                  with its last good code, and said so
//   studio check [part|take …]                      what would not build or play: every part's code and every take's
//                                                  graph, or those named; cheap, nothing drawn
//   studio map                                     the board's map, written again into .studio/MAP.md
//   studio where <text…>                            every place it is in the board's files, each named (a part and
//                                                  where it plays, a clip and when on the voice)
//   studio at <scene|take> <seconds>                what happens then: the clips playing and starting, every node's
//                                                  channels (a scene's seconds are into it; a take's on its clock)
//   studio play <scene> <take>                      the take a scene plays
//   studio promote <take> <part…>                   a take's own parts made the board's (every scene then draws them)
//   studio api <GET|POST|PUT|PATCH> <path> [json]   any route (studio api GET /api/routes lists them)
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const API = process.env.STUDIO_API || 'http://127.0.0.1:5845';
const BOARD = process.env.STUDIO_BOARD;
const [cmd, ...rest] = process.argv.slice(2);
const flag = (name, d) => { const i = rest.indexOf(`--${name}`); if (i < 0) return d; const v = rest[i + 1]; rest.splice(i, 2); return v; };
const board = `/api/storyboards/${encodeURIComponent(BOARD ?? '')}`;

async function call(method, route, body) {
  const r = await fetch(`${API}${route}`, { method, headers: body === undefined ? {} : { 'content-type': 'application/json' }, ...(body !== undefined && { body: JSON.stringify(body) }) });
  const text = await r.text();
  let json; try { json = JSON.parse(text); } catch { json = null; }
  if (!r.ok) { console.error(`${method} ${route}: ${r.status} ${json?.error ?? text.slice(0, 800)}`); process.exit(1); }
  return json ?? text;
}
const needBoard = () => { if (!BOARD) { console.error('No board: STUDIO_BOARD is not set.'); process.exit(1); } };

if (cmd === 'frames') {
  needBoard();
  const width = Number(flag('width', '960')), [take, ...times] = rest;
  if (!take || !times.length) { console.error('studio frames <take> <seconds…> [--width 960]'); process.exit(1); }
  const out = path.join('.scratch', 'frames');
  mkdirSync(out, { recursive: true });
  for (let i = 0; i < times.length; i += 12) {
    const r = await call('POST', `${board}/motion/${encodeURIComponent(take)}/frames`, { times: times.slice(i, i + 12).map(Number), width });
    for (const f of r.frames) {
      const file = path.join(out, `${take}-${f.t.toFixed(2)}.jpg`);
      if (f.jpeg) writeFileSync(file, Buffer.from(f.jpeg.replace(/^data:image\/\w+;base64,/, ''), 'base64'));
      console.log(`${file}${f.error ? `  error: ${f.error}` : ''}`);
    }
    for (const w of r.warnings ?? []) console.log(`warning: ${w}`);
  }
} else if (cmd === 'check') {
  needBoard();
  const r = await call('POST', `${board}/motion/check`, { names: rest });
  for (const line of r.lines) console.log(line);
  process.exit(r.ok ? 0 : 2);
} else if (cmd === 'map') {
  needBoard();
  const r = await call('GET', `${board}/motion/map`);
  mkdirSync('.studio', { recursive: true });
  writeFileSync(path.join('.studio', 'MAP.md'), `${r.full}\n`);
  console.log(`${r.short}\n\n(the whole map: .studio/MAP.md)`);
} else if (cmd === 'where') {
  needBoard();
  if (!rest.length) { console.error('studio where <text…>'); process.exit(1); }
  const r = await call('POST', `${board}/motion/where`, { text: rest.join(' ') });
  console.log(r.lines.length ? r.lines.join('\n') : 'Nowhere.');
} else if (cmd === 'at') {
  needBoard();
  const [what, t] = rest;
  if (!what || t === undefined) { console.error('studio at <scene|take> <seconds>'); process.exit(1); }
  const r = await call('POST', `${board}/motion/at`, { ...(what.includes('@') ? { take: what } : { scene: what }), t: Number(t) });
  console.log(r.lines.join('\n'));
} else if (cmd === 'play') {
  needBoard();
  const [scene, key] = rest;
  console.log(JSON.stringify(await call('POST', `${board}/motion/play`, { scene, key })));
} else if (cmd === 'promote') {
  needBoard();
  const [key, ...types] = rest;
  console.log(JSON.stringify(await call('POST', `${board}/motion/share`, { key, types })));
} else if (cmd === 'api') {
  const [method, route, json] = rest;
  if (!method || !route) { console.error('studio api <GET|POST|PUT|PATCH> <path> [json]'); process.exit(1); }
  const r = await call(method.toUpperCase(), route, json === undefined ? undefined : JSON.parse(json));
  console.log(typeof r === 'string' ? r : JSON.stringify(r, null, 1));
} else {
  console.log('studio frames <take> <seconds…> [--width 960] · studio check [part|take …] · studio map · studio where <text…> · studio at <scene|take> <seconds> · studio play <scene> <take> · studio promote <take> <part…> · studio api <METHOD> <path> [json]');
  process.exit(cmd ? 1 : 0);
}
