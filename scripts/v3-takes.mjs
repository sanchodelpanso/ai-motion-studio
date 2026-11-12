#!/usr/bin/env node
// Every Programming Language Explained v3: one take per chapter, written by hand from the desk (scripts/v3-desk.mjs).
// Each chapter is a shot with no cuts through its scenes (span); its clips land on the words of the voice (word refs,
// found in the narration and placed with the voice's word alignment); its overlay is the magazine layer, numbered panels
// in the frame's empty space, also on words. Chapters cut to each other on the stack.
//
//   node scripts/v3-takes.mjs write <chapter…|all>        write the chapter's take into the motion graph and play it
//   node scripts/v3-takes.mjs frames <chapter> [t…]        draw the take at moments (seconds on its clock; default: its cues)
//   node scripts/v3-takes.mjs words <scene>                the scene's words and when each is spoken (on the video's clock)
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { CHAPTERS } from './v3-chapters.mjs';
import { BOARD, ROOT, CODE, call, TYPES } from './v3-desk.mjs';

const OUT = path.join(ROOT, 'renders/v3-desk/frames');
const doc = () => JSON.parse(readFileSync(path.join(ROOT, 'storyboards', `${BOARD}.json`), 'utf8'));
const motionPath = path.join(ROOT, 'storyboards/motion', `${BOARD}.json`);

// ── The voice: every word of every scene, when it is spoken on the video's clock ──
const norm = (w) => String(w).toLowerCase().replace(/[^a-z0-9%×]+/g, '');
export function voiceWords() {
  const d = doc(), dir = path.join(ROOT, 'renders/voice', BOARD), man = JSON.parse(readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
  const clips = new Map(man.clips.map(c => [c.id, c]));
  const out = {};
  for (const s of d.scenes) {
    const list = out[s.id] = [];
    for (const p of s.narration) {
      if (!p.say) continue;
      const c = clips.get(`${s.id}__${p.id}`), words = p.say.split(/\s+/).filter(Boolean);
      let starts = null;
      const af = c && path.join(dir, `clip-${c.id}.align.json`);
      if (af && existsSync(af)) {
        const a = JSON.parse(readFileSync(af, 'utf8'));
        starts = []; let inWord = false;
        a.characters.forEach((ch, i) => { if (/\s/.test(ch)) inWord = false; else if (!inWord) { inWord = true; starts.push(a.starts[i]); } });
      }
      words.forEach((w, i) => {
        const t0 = c ? c.start : s.start, t = starts && starts[i] !== undefined ? t0 + starts[i] : t0 + (c ? c.seconds : 2) * i / words.length;
        list.push({ part: p.id, word: i, said: w, t });
      });
    }
  }
  return out;
}

// ── A chapter's take: its scenes, its clock, and the helpers its builder writes with ──
export function takeKit(chapter) {
  const d = doc(), scenes = d.scenes.filter(s => s.chapter === chapter), W = voiceWords();
  if (!scenes.length) throw new Error(`No chapter "${chapter}".`);
  const t0 = scenes[0].start, end = scenes.at(-1).end;
  const instances = [], clips = [], panels = [];
  let n = 0;
  /** A word of a scene's narration, by its text (its nth occurrence): where it is spoken, as a word ref. */
  const word = (scene, text, nth = 0) => {
    const want = text.split(/\s+/).map(norm), list = W[scene];
    if (!list) throw new Error(`No scene "${scene}" in ${chapter}.`);
    // a cue's capitals count first ("The" is not "the"), then any case
    const exact = text.split(/\s+/).map(w => w.replace(/[^A-Za-z0-9%×]+/g, ''));
    const find = (same) => { let seen = 0; for (let i = 0; i < list.length; i++) if (want.every((w, k) => list[i + k] && (same ? list[i + k].said.replace(/[^A-Za-z0-9%×]+/g, '') === exact[k] : norm(list[i + k].said) === w) && list[i + k].part === list[i].part)) { if (seen++ === nth) return i; } return -1; };
    let hit = find(true); if (hit < 0) hit = find(false);
    if (hit < 0) throw new Error(`"${text}" is not spoken in ${scene} (${list.map(x => x.said).join(' ')}).`);
    return list[hit];
  };
  const sceneAt = (id) => { const s = d.scenes.find(x => x.id === id); return [s.start - t0, s.end - t0]; };
  /** When a cue lands, on the take's clock: a word ([scene, text, nth?] or "scene: text"), a scene's start ({scene}), or seconds. */
  const at = (cue) => {
    if (typeof cue === 'number') return { start: { at: cue }, t: cue, moment: `at-${cue}` };
    if (cue.scene && !cue.text) { const t = sceneAt(cue.scene)[0] + (cue.plus ?? 0); return { start: { at: t }, t, moment: `at-${t.toFixed(2)}` }; }
    const [scene, text, nth] = Array.isArray(cue) ? cue : [cue.scene, cue.text, cue.nth];
    // a delay after the word: cue.plus, or an array cue's fourth element (it was read only by overlays before)
    const plus = Array.isArray(cue) ? (cue[3] ?? 0) : (cue.plus ?? 0);
    const w = word(scene, text, nth ?? 0), t = w.t - t0 + plus;
    return { start: { part: w.part, scene, word: w.word, said: w.said, lead: -plus, by: 'hand', at: +t.toFixed(3) }, t, moment: `${scene}/${w.part}/${w.word}` };
  };
  const add = (node) => { instances.push({ y: 0, ...node, at: { y: 0, z: 0, ...node.at }, about: node.about ?? node.id }); return node.id; };
  const clipOf = (target, channel, cue, length, rest) => {
    const a = at(cue), id = `${target}-${channel.replace(/\W/g, '')}-${++n}`;
    clips.push({ id, target, channel, start: a.start, length: Math.max(.01, length), by: 'hand', ...(a.moment && { moment: a.moment }), ...rest });
    return a.t;
  };
  /** A channel driven from → to over length seconds from the cue (eased in and out unless said). */
  const drive = (target, channel, cue, from, to, length = .6, ease = 'eio') => clipOf(target, channel, cue, length, { verb: 'drive', from, to, ease });
  /** A channel set at once at the cue. */
  const set = (target, channel, cue, v) => clipOf(target, channel, cue, .02, { verb: 'drive', from: v, to: v, ease: 'linear' });
  /** Keys on a property ("orbit", "at.x", "at.sc", "at.a"): [[fraction, value, ease?], …]; a first null key starts from where it is. */
  const keys = (target, channel, cue, length, ks) => { let last = 0; const ok = ks.map(([f, v, e]) => { const g = Math.max(last, Math.min(1, +f.toFixed(5))); last = g; return e ? [g, v, e] : [g, v]; }); return clipOf(target, channel, cue, length, { verb: 'keys', keys: ok }); };
  /** The camera moving to an orbit [target x, y, z, yaw, pitch, distance, lens] over length from the cue. */
  const camTo = (cue, orbit, length = 1.6, ease = 'eio') => keys('camera', 'orbit', cue, length, [[0, null], [1, orbit, ease]]);
  /** A panel of the magazine layer, in frame px, from one cue to another. */
  const panel = (p) => panels.push(p);
  /** Where a desk point [x, y, z] lands in the 1600 × 900 frame under an orbit camera (as the players set it). */
  const proj = (o, P) => {
    const [tx, ty, tz, yaw, pitch, dist, lens] = o, y = yaw * Math.PI / 180, p = pitch * Math.PI / 180;
    const d = [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)], E = [tx + d[0] * dist, ty + d[1] * dist, tz + d[2] * dist];
    const u = [-Math.sin(y) * Math.sin(p), Math.cos(p), -Math.cos(y) * Math.sin(p)], f = d.map(v => -v);
    const r = [f[1] * u[2] - f[2] * u[1], f[2] * u[0] - f[0] * u[2], f[0] * u[1] - f[1] * u[0]];
    const v = [P[0] - E[0], P[1] - E[1], P[2] - E[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const z = dot(v, f), th = Math.tan(lens * Math.PI / 360);
    return [Math.round((dot(v, r) / (z * th * 16 / 9) + 1) * 800), Math.round((1 - dot(v, u) / (z * th)) * 450)];
  };
  return { chapter, scenes, t0, length: end - t0, word, at, sceneAt, add, drive, set, keys, camTo, panel, proj, instances, clips, panels, W };
}

// ── The magazine layer: numbered panels in the frame's empty space, as the teardown references set their notes ──
// A panel: {on: [scene, text, nth?], off: [scene, text, nth?] | null (to the shot's end), x, y, w, n ('' none), title,
// lines: [text…], big (a large numeral above the title), tone ('' ink | signal | wrong | right), lead: [x, y] (a leader
// line from the panel's edge to that frame point, ending in a dot)}.
const OVERLAY_LIB = String.raw`
// blueprint (2026-11-12): pale ink on the blue paper, navy discs with white numerals, no plate unless asked
const INK = '#f2f6fc', SOFT = '#c4d4eb', DISC = '#0f1c30', TONES = { signal: '#ff8a1f', wrong: '#ff5a5a', right: '#3fd68b', blue: '#6fd0ff' };
const COND = '"Archivo Variable", Archivo, "Arial Narrow", sans-serif', SANS = '"DM Sans Variable", "DM Sans", Archivo, sans-serif', SERIF = '"Source Serif 4 Variable", Georgia, serif';
function font(c, w, size, fam, cond) { c.font = w + ' ' + size + 'px ' + fam; try { c.fontStretch = cond ? 'condensed' : 'normal'; } catch (e) {} }
function wrap(c, text, w) { const out = []; let cur = ''; for (const word of String(text).split(' ')) { const t = cur ? cur + ' ' + word : word; if (c.measureText(t).width > w && cur) { out.push(cur); cur = word; } else cur = t; } if (cur) out.push(cur); return out; }
function panel(c, p, k, dry) {
  const col = TONES[p.tone] || INK, w = p.w || 400;
  if (!dry && p.plate === true) { const h = panel(c, p, k, true); c.save(); c.globalAlpha = k * .85; c.fillStyle = 'rgba(16,38,78,.72)'; const r = 10; c.beginPath(); c.roundRect(p.x - 16, p.y + (1 - k) * 10 - 14, w + 32, h + 22, r); c.fill(); c.restore(); }
  if (dry) { c.save(); c.globalAlpha = 0; } else { c.save(); c.globalAlpha = k; } c.translate(p.x, p.y + (1 - k) * 10);
  let y = 0;
  if (p.big) { font(c, 300, p.bigSize || 96, SERIF); c.fillStyle = col; c.textBaseline = 'alphabetic'; c.fillText(p.big, -4, (p.bigSize || 96) * .8); y += (p.bigSize || 96) * .92; }
  const x0 = p.n ? 62 : 0;
  if (p.n) { c.fillStyle = DISC; c.beginPath(); c.arc(22, y + 22, 22, 0, Math.PI * 2); c.fill(); c.strokeStyle = INK; c.lineWidth = 1.6; c.stroke(); font(c, 800, 26, COND, true); c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(p.n), 22, y + 23); c.textAlign = 'left'; }
  if (p.title) { font(c, 800, p.titleSize || 42, COND, true); c.fillStyle = p.big ? INK : col; c.textBaseline = 'top'; for (const l of wrap(c, String(p.title).toUpperCase(), w - x0)) { c.fillText(l, x0, y + 1); y += (p.titleSize || 42) * 1.04; } y += 6; c.fillStyle = col; c.fillRect(x0, y, 56, 5); y += 18; }
  font(c, 600, p.size || 31, SANS); c.fillStyle = SOFT; c.textBaseline = 'top';
  for (const line of p.lines || []) { for (const l of wrap(c, line, w - x0)) { c.fillText(l, x0, y); y += (p.size || 31) * 1.25; } y += 4; }
  if (p.lead && !dry) { c.strokeStyle = INK; c.lineWidth = 1.6; c.beginPath(); const sx = p.lead[0] < p.x ? 0 : p.lead[0] > p.x + w ? w : x0, sy = p.n ? 17 : 12; c.moveTo(sx, sy); c.lineTo(p.lead[0] - p.x, p.lead[1] - p.y); c.stroke(); c.fillStyle = INK; c.beginPath(); c.arc(p.lead[0] - p.x, p.lead[1] - p.y, 4.5, 0, Math.PI * 2); c.fill(); }
  c.restore();
  return y;
}
function cueT(x, cue, fallback) { if (!cue) return fallback; if (typeof cue === 'number') return cue; const t = x.word(cue[0], cue[1], cue[2] || 0); return (isFinite(t) ? t : fallback) + (cue[3] || 0); }
function draw(c, s, d, x) {
  for (const p of PANELS) {
    const a = cueT(x, p.on, 0), b = cueT(x, p.off, d + 1);
    const k = Math.min(1, Math.max(0, (s - a) / .45)) * Math.min(1, Math.max(0, (b - s) / .4));
    if (k > 0) panel(c, p, k);
  }
}`;

function writeTake(kit, extra = {}) {
  const key = `${kit.scenes[0].id}@ch`, span = kit.scenes.map(s => s.id);
  const motion = JSON.parse(readFileSync(motionPath, 'utf8'));
  // the graph's types kept in step with the desk's table: new parts added (made by hand), channels and params as written
  for (const [type, t] of Object.entries(TYPES)) {
    if (!existsSync(path.join(CODE, `${type}.js`))) continue;
    const was = motion.components[type];
    motion.components[type] = { ...(was ?? { code: { file: `${type}.js` }, made: { by: 'hand', at: Date.now() } }), about: t.about, size: t.size, params: t.params, channels: t.channels };
  }
  // the camera first, then the nodes in their drawing order
  const camera = kit.instances.find(i => i.id === 'camera');
  if (!camera) throw new Error(`${kit.chapter}: no camera.`);
  const seq = {
    scene: span[0], span, length: +kit.length.toFixed(3), dim: '3d', transition: { kind: 'cut', length: 0 },
    instances: [camera, ...kit.instances.filter(i => i !== camera)], clips: kit.clips,
    made: { by: 'hand', at: Date.now(), notes: `Chapter ${kit.chapter} as one shot with no cuts, written from scripts/v3-takes.mjs (the desk in scripts/v3-desk.mjs).` },
    ...extra,
  };
  if (kit.panels.length) {
    const file = `${key}/overlay.js`; mkdirSync(path.join(CODE, key), { recursive: true });
    writeFileSync(path.join(CODE, file), `// ${kit.chapter}: the magazine layer, numbered panels in the frame's empty space on the voice's words (written by scripts/v3-takes.mjs)\nconst PANELS = ${JSON.stringify(kit.panels, null, 1)};\n${OVERLAY_LIB}\n`);
    seq.overlay = { file };
  }
  // every channel a clip drives later starts the shot at its rest value (a drive's first value would hold back to 0)
  const typeOf = Object.fromEntries(seq.instances.map(i => [i.id, i.type])), first = new Map();
  for (const c of seq.clips) if (c.verb === 'drive') { const k2 = `${c.target}|${c.channel}`, t = c.start.at ?? 0; if (!first.has(k2) || first.get(k2).t > t) first.set(k2, { t, c }); }
  for (const [k2, { t, c }] of first) {
    if (t <= .001) continue;
    const def = TYPES[typeOf[c.target]]?.channels?.[c.channel]?.default;
    if (def === undefined || def === c.from) continue;
    seq.clips.unshift({ id: `${c.target}-${c.channel}-rest`, target: c.target, verb: 'drive', channel: c.channel, from: def, to: def, start: { at: 0 }, length: .02, ease: 'linear', by: 'hand', moment: 'at-0' });
  }
  motion.sequences[key] = seq;
  motion.play = { ...motion.play, ...Object.fromEntries(span.map(id => [id, key])) };
  writeFileSync(motionPath, JSON.stringify(motion, null, 1));
  return key;
}

async function frames(chapter, times) {
  const d = doc(), scenes = d.scenes.filter(s => s.chapter === chapter), key = `${scenes[0].id}@ch`;
  const r = await call(`/motion/${encodeURIComponent(key)}/frames`, { times, width: 1600 });
  mkdirSync(OUT, { recursive: true });
  for (const f of r.frames) {
    const file = path.join(OUT, `${chapter}-${String(f.t.toFixed(1)).padStart(5, '0')}.jpg`);
    if (f.jpeg) writeFileSync(file, Buffer.from(f.jpeg.replace(/^data:image\/\w+;base64,/, ''), 'base64'));
    console.log(`${f.t.toFixed(2)} ${f.error ? 'ERROR ' + f.error : file}`);
  }
}

// ── One pass of the review flow on a chapter: the reviewer (Fable) looks and comments; stopped before its fixer starts,
// so the comments come back to be fixed here by hand ──
const AIM = 'Every Programming Language Explained v3, a magazine teardown on graph paper (the creator\'s Switch teardown reference): one like on this video followed through a phone taken apart, its chip, and every family of languages. Judge: an event on the word that names it (never a camera gliding over a still picture); mechanisms, not labelled boxes; the phone test (frame 400 px wide, every label and numeral reads); the empty space used for flat magazine panels where they help, never clutter; continuity of the desk (one model per thing, nothing swapped); colour meaning (orange the like and now, red wrong, green right).';
async function review(chapter) {
  const api = (route, body) => fetch(`${process.env.API ?? 'http://localhost:5173'}/api/chat/${BOARD}${route}`, { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json' }, ...(body && { body: JSON.stringify(body) }) }).then(async r => { const t = await r.text(); if (!r.ok) throw new Error(`${route}: ${r.status} ${t.slice(0, 400)}`); return JSON.parse(t); });
  const started = Date.now();
  const r = await api('/review-loop', { scope: 'chapter', chapter, rounds: 1, brief: AIM, reviewer: { engine: 'claude', model: 'claude-fable-5-2', effort: 'high' } });
  const chat = r.chat?.id ?? r.chat ?? r.id;
  console.log(`review of ${chapter}: chat ${chat}`);
  for (;;) {
    await new Promise(ok => setTimeout(ok, 15000));
    const c = await api(`/${chat}`), loop = c.chat?.loop;
    if (!loop) { console.log('no loop on the chat'); break; }
    if (loop.step !== 'review' || loop.status !== 'running') {
      if (loop.status === 'running') await api(`/${chat}/stop`, {}).catch(e => console.log('stop:', e.message));
      console.log(`reviewer done (${loop.status}, step ${loop.step})${loop.error ? ' ' + loop.error : ''}`);
      const last = [...(c.chat.messages ?? [])].reverse().find(m => m.role !== 'user');
      if (last?.text) console.log(`\n— reviewer —\n${last.text.slice(0, 6000)}`);
      break;
    }
  }
  printNotes(chapter, started);
}
function printNotes(chapter, since) {
  const d = doc(), scenes = d.scenes.filter(s => s.chapter === chapter);
  const notes = (d.sequence?.notes ?? []).filter(n => n.by === 'Reviewer' && n.at >= since && scenes.some(s => n.start >= s.start - .01 && n.start < s.end));
  console.log(`\n${notes.length} comments on ${chapter}:`);
  for (const n of notes) { const sc = scenes.find(s => n.start >= s.start - .01 && n.start < s.end); console.log(`#${n.n} [${sc.id} ${(n.start - scenes[0].start).toFixed(1)}–${(n.end - scenes[0].start).toFixed(1)} s] ${n.text}`); }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [cmd, ...args] = process.argv.slice(2);
  if (cmd === 'write') {
    for (const ch of args.includes('all') ? Object.keys(CHAPTERS) : args) {
      const kit = takeKit(ch), extra = CHAPTERS[ch](kit) || {}, key = writeTake(kit, extra);
      const sum = await call(`/motion/${encodeURIComponent(key)}/summary`).catch(e => ({ error: e.message }));
      const probs = JSON.stringify(sum).match(/"problems":\[[^\]]*\]/g) || [];
      console.log(`${ch}: ${key} · ${kit.instances.length} nodes · ${kit.clips.length} clips · ${kit.panels.length} panels · ${kit.length.toFixed(1)} s ${probs.filter(p => p !== '"problems":[]').join(' ').slice(0, 1500)}`);
    }
  } else if (cmd === 'frames') {
    const [ch, ...ts] = args, kit = takeKit(ch);
    const times = ts.length ? ts.map(Number) : (CHAPTERS[ch].moments?.(kit) ?? kit.scenes.map(s => (s.start + s.end) / 2 - kit.t0));
    await frames(ch, times);
  } else if (cmd === 'review') {
    await review(args[0]);
  } else if (cmd === 'notes') {
    printNotes(args[0], Number(args[1] || 0));
  } else if (cmd === 'words') {
    const w = voiceWords()[args[0]]; console.log(w.map(x => `${x.t.toFixed(2)} ${x.part}:${x.word} ${x.said}`).join('\n'));
  } else console.log('node scripts/v3-takes.mjs write <chapter…|all> · frames <chapter> [t…] · words <scene>');
}
