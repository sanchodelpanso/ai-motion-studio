#!/usr/bin/env node
// studio: the chat's command on its shell, in the folder of the board it works on (tools/chat/project.ts). A thin
// client of the app's API on this computer; dependency-free, so it runs wherever the app's node does.
//
//   studio frames <take> <seconds…> [--width 960]   the take drawn as the players draw it, JPEGs into .scratch/frames/
//                                                  (open them with Read); a part whose code does not build is drawn
//                                                  with its last good code, and said so
//   studio frames <take> <seconds…> --focus         the same moments in the Focus view: the picture greyed, what the
//                                                  voice is on filled in (a colour a subject), what it has left
//                                                  behind and still shows hatched amber; with each measured in words
//                                                  (the subject's middle against the centre zone, the leftovers)
//   studio frames <take> <seconds…> --overlap       the same moments in the Overlap view: the frame inside a margin of
//                                                  the world, pink where a thing hides part of another, orange where
//                                                  the frame's edge cuts a thing (nothing coming in, going out or
//                                                  travelling is marked); with each measured in words
//   studio shots <step…> [--state knob=stop,…]…     a lesson's steps as the learner sees them, JPEGs into .scratch/shots/
//                [--area x,y,w,h] [--name n]        (plain and in the Overlap view, open them with Read), with what the
//                [--words]                          view measured in words: each step's own states, or each --state
//                                                  given (from the step as it opens, other knobs left so); --area (percent
//                                                  of the card) adds an enlarged close-up; --name keeps a set apart
//                                                  (shot-… by default, overwritten); --words for the measures alone
//   studio check [part|take …]                      what would not build or play: every part's code and every take's
//                                                  graph, or those named; cheap, nothing drawn
//   studio map                                     the board's map, written again into .studio/MAP.md
//   studio where <text…>                            every place it is in the board's files, each named (a part and
//                                                  where it plays, a clip and when on the voice)
//   studio at <scene|take> <seconds>                what happens then: the clips playing and starting, every node's
//                                                  channels (a scene's seconds are into it; a take's on its clock)
//   studio play <scene> <take>                      the take a scene plays
//   studio promote <take> <part…>                   a take's own parts made the board's (every scene then draws them)
//   studio deps                                     what the board depends on: copies and what changed in their
//                                                  originals since, live links (carry, extends), jumps at cuts
//   studio deps diff|apply|ack|drop <id>            a copy: its original's change since / merged into it / taken as
//                                                  seen / no longer followed
//   studio deps add <original> <copy> [note…]       record a copy made by hand (paths from the board's folder)
//   studio deps touched <file>                      what depends on a file just changed
//   studio deps hook                                the same for an edit hook (PostToolUse JSON on stdin; the board
//                                                  from the file's path when STUDIO_BOARD is not set); silent if none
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
  // (a checking view of the player's in place of the picture: --focus, --overlap)
  let view;
  for (const v of ['focus', 'overlap']) { const at = rest.indexOf(`--${v}`); if (at >= 0) { rest.splice(at, 1); view = v; } }
  const width = Number(flag('width', '960')), [take, ...times] = rest;
  if (!take || !times.length) { console.error('studio frames <take> <seconds…> [--width 960] [--focus | --overlap]'); process.exit(1); }
  const out = path.join('.scratch', 'frames');
  mkdirSync(out, { recursive: true });
  for (let i = 0; i < times.length; i += 12) {
    const r = await call('POST', `${board}/motion/${encodeURIComponent(take)}/frames`, { times: times.slice(i, i + 12).map(Number), width, ...(view && { view }) });
    for (const f of r.frames) {
      const file = path.join(out, `${take}-${f.t.toFixed(2)}${view ? `-${view}` : ''}.jpg`);
      if (f.jpeg) writeFileSync(file, Buffer.from(f.jpeg.replace(/^data:image\/\w+;base64,/, ''), 'base64'));
      console.log(`${file}${f.error ? `  error: ${f.error}` : ''}`);
      if (f.viewText) console.log(f.viewText.split('\n').map(l => `  ${l}`).join('\n'));
    }
    for (const w of r.warnings ?? []) console.log(`warning: ${w}`);
  }
} else if (cmd === 'shots') {
  needBoard();
  const states = [];
  for (let s = flag('state'); s !== undefined; s = flag('state')) states.push(Object.fromEntries(s.split(',').map(kv => { const i = kv.indexOf('='); return [kv.slice(0, i).trim(), kv.slice(i + 1).trim()]; })));
  const a = flag('area'), name = flag('name', 'shot'), w = rest.indexOf('--words'), words = w >= 0;
  if (words) rest.splice(w, 1);
  const [x, y, wd, h] = a ? a.split(',').map(Number) : [];
  if (!rest.length || states.some(s => Object.entries(s).some(([k, v]) => !k || !v)) || (a && ![x, y, wd, h].every(Number.isFinite))) {
    console.error('studio shots <step…> [--state knob=stop,knob=stop]… [--area x,y,w,h] [--name n] [--words]'); process.exit(1);
  }
  const r = await call('POST', `${board}/lesson/shots`, { steps: rest, ...(states.length && { states }), ...(a && { area: { x, y, w: wd, h } }), ...(words && { pictures: false }) });
  const out = path.join('.scratch', 'shots');
  mkdirSync(out, { recursive: true });
  for (const s of r.steps) s.states.forEach((st, i) => {
    const base = path.join(out, `${name}-${s.step}-${i}`), files = [];
    const put = (suffix, b64) => { if (!b64) return; const f = `${base}-${suffix}.jpg`; writeFileSync(f, Buffer.from(b64, 'base64')); files.push(f); };
    put('plain', st.plain); put('marked', st.marked); put('zoom', st.zoom?.plain); put('zoom-marked', st.zoom?.marked);
    console.log(`${s.step} "${s.title}", ${Object.entries(st.knobs).map(([k, v]) => `${k} ${v}`).join(', ') || 'as it opens'}:${files.map(f => `\n  ${f}`).join('')}`);
    if (st.measured) console.log(st.measured.split('\n').map(l => `  ${l}`).join('\n'));
  });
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
} else if (cmd === 'deps') {
  const [sub, ...args] = rest;
  if (sub === 'hook') {
    // never in the way of an edit: no board, no API, nothing depending on it: say nothing
    try {
      let input = ''; for await (const c of process.stdin) input += c;
      const j = JSON.parse(input || '{}'), file = j.tool_input?.file_path ?? j.tool_input?.notebook_path;
      const m = file && /(?:^|[\\/])storyboards[\\/]motion[\\/]([^\\/]+)[\\/]/.exec(file), b = BOARD || m?.[1];
      if (!file || !b) process.exit(0);
      const r = await fetch(`${API}/api/storyboards/${encodeURIComponent(b)}/motion/deps`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'touched', file }), signal: AbortSignal.timeout(4000) });
      const lines = r.ok ? (await r.json()).lines ?? [] : [];
      if (lines.length) console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: `This file has dependents on board ${b}; check each before you finish:\n- ${lines.join('\n- ')}` } }));
    } catch { /* silent */ }
    process.exit(0);
  }
  needBoard();
  const route = `${board}/motion/deps`;
  if (!sub) { const r = await call('GET', route); console.log(r.lines.join('\n')); process.exit(r.links.some(l => ['behind', 'diverged'].includes(l.state)) || r.jumps.length ? 2 : 0); }
  if (['diff', 'apply', 'ack', 'drop'].includes(sub)) {
    if (!args[0]) { console.error(`studio deps ${sub} <id>`); process.exit(1); }
    const r = await call('POST', route, { action: sub, id: args[0] });
    if (sub === 'diff') console.log(r.text);
    else if (sub === 'apply') { console.log(r.wrote ? `${r.link}: brought over (${r.state}).` : r.conflicts ? `${r.link}: ${r.conflicts} conflicts, nothing written. The merge with its markers:\n${r.merged}\nSettle them in the copy by hand, then studio deps ack ${r.link}.` : `${r.link}: nothing to bring over (${r.state}).`); process.exit(r.conflicts ? 2 : 0); }
    else console.log(JSON.stringify(r));
  } else if (sub === 'add') {
    const [source, copy, ...note] = args;
    if (!source || !copy) { console.error('studio deps add <original> <copy> [note…]'); process.exit(1); }
    console.log(JSON.stringify(await call('POST', route, { action: 'add', source, copy, ...(note.length && { note: note.join(' ') }) })));
  } else if (sub === 'touched') {
    const r = await call('POST', route, { action: 'touched', file: args[0] });
    console.log(r.lines.length ? r.lines.join('\n') : 'Nothing depends on it.');
  } else { console.error('studio deps [diff|apply|ack|drop <id> | add <original> <copy> | touched <file>]'); process.exit(1); }
} else if (cmd === 'api') {
  const [method, route, json] = rest;
  if (!method || !route) { console.error('studio api <GET|POST|PUT|PATCH> <path> [json]'); process.exit(1); }
  const r = await call(method.toUpperCase(), route, json === undefined ? undefined : JSON.parse(json));
  console.log(typeof r === 'string' ? r : JSON.stringify(r, null, 1));
} else {
  console.log('studio frames <take> <seconds…> [--width 960] [--focus | --overlap] · studio check [part|take …] · studio map · studio where <text…> · studio at <scene|take> <seconds> · studio play <scene> <take> · studio promote <take> <part…> · studio deps [diff|apply|ack|drop <id> | add <original> <copy> | touched <file>] · studio api <METHOD> <path> [json]');
  process.exit(cmd ? 1 : 0);
}
