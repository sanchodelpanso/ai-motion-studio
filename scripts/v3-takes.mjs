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
// line from the panel's edge to that frame point, ending in a dot), leadOn (a cue: the leader draws from then)}.
const OVERLAY_LIB = String.raw`
// The magazine layer, flat to the screen (creator, 2026-11-12: "2D drawings are always flat to the screen", "fonts are
// bad"): notes set as the Switch page sets them (a navy number disc, a condensed bold heading, a few words of copy in a
// light sans, one thin leader that leaves the block on the side of its target and ends in a small ring), and the
// stack as a flat drawing. Dark ink on the cream (creator, 2026-11-13: the anatomy page): its floors filled in that page's
// muted colours, outlined in ink; the accent only where something is happening.
const INK = '#26282c', SOFT = 'rgba(38,40,44,.74)', DISC = '#26282c', CREAM = '#f7f2e2', ACC = '#ff6a3d';
const HEAD = '"Roboto Condensed", "Archivo Variable", sans-serif', BODY = '"DM Sans Variable", "DM Sans", sans-serif';
function wrap(c, text, w) { const out = []; let cur = ''; for (const word of String(text).split(' ')) { const t = cur ? cur + ' ' + word : word; if (c.measureText(t).width > w && cur) { out.push(cur); cur = word; } else cur = t; } if (cur) out.push(cur); return out; }
function k01(s, a, b) { return Math.min(1, Math.max(0, (s - a) / .45)) * Math.min(1, Math.max(0, (b - s) / .35)); }
function ease(k) { return 1 - Math.pow(1 - Math.max(0, Math.min(1, k)), 3); }
function disc(c, x, y, r, n) { c.fillStyle = DISC; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); c.font = '700 ' + Math.round(r * 1.25) + 'px ' + HEAD; c.fillStyle = CREAM; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(n), x, y + r * .06); c.textAlign = 'left'; }
function note(c, p, k, s, x) {
  const w = p.w || 520, R = 24, x0 = p.x + (p.n ? 2 * R + 16 : 0), tw = w - (x0 - p.x), ts = p.titleSize || 48, bs = p.size || 32;
  // laid out first, so the cream card (the anatomy page's text block) fits behind it: readable on any ground
  c.save();
  c.font = '700 ' + ts + 'px ' + HEAD; try { c.letterSpacing = (ts * .02) + 'px'; } catch (e) {}
  const heads = wrap(c, String(p.title || '').toUpperCase(), tw); let right = x0;
  for (const l of heads) right = Math.max(right, x0 + c.measureText(l).width);
  try { c.letterSpacing = '0px'; } catch (e) {}
  c.font = '400 ' + bs + 'px ' + BODY; const body = [];
  for (const line of p.lines || []) for (const l of wrap(c, line, tw)) { body.push(l); right = Math.max(right, x0 + c.measureText(l).width); }
  const yEnd = p.y + R + ts * .36 + heads.length * ts * 1.08 + bs * .25 + body.length * bs * 1.36 - bs * 1.0;
  c.restore();
  c.save(); c.globalAlpha = k; c.translate(0, (1 - ease(k)) * 8);
  const PX = 22, PY = 18;
  c.fillStyle = 'rgba(250,246,234,.96)'; c.beginPath(); c.roundRect(p.x - PX, p.y - PY, right - p.x + 2 * PX, yEnd - p.y + 2 * PY, 8); c.fill();
  c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
  if (p.n) disc(c, p.x + R, p.y + R, R, p.n);
  c.font = '700 ' + ts + 'px ' + HEAD; c.fillStyle = INK; c.textBaseline = 'alphabetic';
  try { c.letterSpacing = (ts * .02) + 'px'; } catch (e) {}
  let y = p.y + R + ts * .36;
  for (const l of heads) { c.fillText(l, x0, y); y += ts * 1.08; }
  try { c.letterSpacing = '0px'; } catch (e) {}
  c.font = '400 ' + bs + 'px ' + BODY; c.fillStyle = SOFT; y += bs * .25;
  for (const l of body) { c.fillText(l, x0, y); y += bs * 1.36; }
  // the leader waits for its moment (p.leadOn: the camera there), then leaves the card on its target's side
  const lk = p.leadOn ? Math.min(1, Math.max(0, (s - cueT(x, p.leadOn, 1e9)) / .4)) : (k - .5) / .4;
  if (p.lead && lk > 0) {
    const [tx, ty] = p.lead, f = Math.min(1, lk);
    let sx, sy;
    if (tx > right + PX) { sx = right + PX; sy = p.y + R; } else if (tx < p.x - PX) { sx = p.x - PX; sy = p.y + R; } else { sx = p.n ? p.x + R : x0; sy = yEnd + PY; }
    const ex = sx + (tx - sx) * f, ey = sy + (ty - sy) * f;
    // a thin cream halo under the ink line and its dot, so it reads on the dark die as on the paper
    c.lineCap = 'round'; c.strokeStyle = CREAM; c.lineWidth = 5; c.beginPath(); c.moveTo(sx, sy); c.lineTo(ex, ey); c.stroke();
    c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(sx, sy); c.lineTo(ex, ey); c.stroke();
    if (f >= 1) { c.fillStyle = CREAM; c.beginPath(); c.arc(tx, ty, 7.5, 0, Math.PI * 2); c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(tx, ty, 5, 0, Math.PI * 2); c.fill(); }
  }
  c.restore();
}
// the stack, flat to the screen (creator, 2026-11-13: "boring", "remove this text"): no heading. The chip at its foot,
// eight floors stacked on it like the anatomy page's blocks (filled in its muted colours, inked), a spine through their
// middles; each floor drops in with a small bounce (p.drawOn over p.drawDur), then shows its languages (p.nameOn): a
// single language as its logo and name, a family as its logos in a row. On p.sweepOn your like climbs the spine from the
// chip, each floor lighting as it passes; the GPU's tall card beside them.
const FLOORS = [[['MACHINE CODE', '']], [['ASSEMBLY', '']], [['C', 'c-logo-2']], [['C++', 'c-logo'], ['RUST', 'rust-logo']], [['JAVA', 'java-logo'], ['C#', 'net-logo'], ['KOTLIN', 'kotlin-logo'], ['GO', 'go-logo'], ['SWIFT', 'swift-logo']], [['JAVASCRIPT', 'javascript-logo'], ['TYPESCRIPT', 'typescript-logo']], [['PYTHON', 'python-logo']], [['SQL', 'sql-logo']]];
// the anatomy page's floor colours, darkest at the chip, lightest furthest from it; the GPU's card a cool grey
const FILLS = ['#4f5254', '#5c6268', '#7088a0', '#a76557', '#98a088', '#b4b48e', '#d1c6a6', '#e7dfc8'], GPU_FILL = '#8e979e';
function onFill(hex) { const n = parseInt(hex.slice(1), 16), l = (.2126 * (n >> 16) + .7152 * ((n >> 8) & 255) + .0722 * (n & 255)) / 255; return l > .45 ? INK : CREAM; }
function backOut(k) { const e = Math.max(0, Math.min(1, k)), c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(e - 1, 3) + c1 * Math.pow(e - 1, 2); }
function badge(c, id, x, y, h) { if (!id || typeof logo !== 'function') return 0; const w = h * (id === 'go-logo' ? 1.6 : 1); try { logo(c, id, x, y, w, h); } catch (e) { return 0; } return w; }
function stack(c, p, k, s, x) {
  const t = (cue, fb) => cueT(x, cue, fb), dr = Math.max(0, Math.min(10, (s - t(p.drawOn, 0)) / (p.drawDur || 3) * 10)), nm = Math.max(0, Math.min(10, (s - t(p.nameOn, 1e9)) / (p.nameDur || 1.4) * 10));
  const W = p.w || 420, H = p.h || 560, gw = W * .12, cw = W - gw - 18, GAP = 12, fh = (H - 7 * GAP) / 8, X0 = p.x + 40, Y1 = p.y + H, mid = X0 + cw / 2;
  const sw = p.sweepOn ? (s - t(p.sweepOn, 1e9)) / (p.sweepDur || 2) : -1;
  c.save(); c.globalAlpha = k; c.lineJoin = 'round';
  // the chip at the foot: a dark package with its pins, the spine leaving its top
  const chA = Math.min(1, dr * 2), cy = Y1 + 40;
  if (chA > 0) {
    c.globalAlpha = k * chA;
    c.fillStyle = '#c9ccc9'; c.strokeStyle = INK; c.lineWidth = 1.5;
    for (let i = 0; i < 12; i++) { c.beginPath(); c.roundRect(mid - 99 + i * 17, cy - 30, 8, 60, 2); c.fill(); c.stroke(); }
    c.fillStyle = '#3a4044'; c.beginPath(); c.roundRect(mid - 112, cy - 22, 224, 44, 6); c.fill(); c.lineWidth = 2.5; c.stroke();
    c.fillStyle = '#566065'; c.beginPath(); c.roundRect(mid - 44, cy - 12, 88, 24, 4); c.fill();
    c.fillStyle = '#2a2f32'; c.beginPath(); c.arc(mid - 96, cy - 10, 4, 0, Math.PI * 2); c.fill();
  }
  // the spine: one ink line up the middle, drawn as the floors arrive
  const top = Y1 - Math.min(8, dr) / 8 * H;
  c.globalAlpha = k; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(mid, cy - 14); c.lineTo(mid, top); c.stroke();
  // your like climbing it (a bright run with a glow), lighting each floor it passes
  const yLike = Y1 - Math.max(0, Math.min(1, sw)) * (H + 20) + 20;
  if (sw > 0 && sw < 1.15) { c.save(); c.shadowColor = ACC; c.shadowBlur = 18; c.strokeStyle = ACC; c.lineWidth = 6; c.beginPath(); c.moveTo(mid, Math.min(cy - 14, yLike + 70)); c.lineTo(mid, yLike); c.stroke(); c.fillStyle = '#fff1ea'; c.beginPath(); c.arc(mid, yLike, 6, 0, Math.PI * 2); c.fill(); c.restore(); }
  FLOORS.forEach((langs, i) => {
    const a = Math.max(0, Math.min(1, dr - i)); if (a <= 0) return;
    const by = Y1 - (i + 1) * fh - i * GAP - (1 - backOut(a)) * 46, fill = FILLS[i];
    const hot = sw > 0 && yLike <= by + fh && sw < 1.15 + i * 0;
    c.globalAlpha = k * Math.min(1, a * 2);
    c.fillStyle = fill; c.beginPath(); c.roundRect(X0, by, cw, fh, 5); c.fill();
    c.strokeStyle = hot ? ACC : INK; c.lineWidth = hot ? 4 : 2; c.stroke();
    if (nm > i) {
      c.globalAlpha = k * Math.min(1, nm - i);
      const ink2 = onFill(fill), lh = fh * .5, ty = by + fh / 2;
      c.font = '700 ' + Math.round(fh * .4) + 'px ' + HEAD; c.textBaseline = 'middle'; c.fillStyle = ink2;
      try { c.letterSpacing = '1px'; } catch (e) {}
      if (langs.length === 1) {
        const [name, id] = langs[0], tw = c.measureText(name).width, lw = id ? lh * (id === 'go-logo' ? 1.6 : 1) + 12 : 0, x0 = mid - (tw + lw) / 2;
        if (id) badge(c, id, x0, ty - lh / 2, lh);
        c.fillText(name, x0 + lw, ty + 1);
      } else {
        // a family: its logos in a row, each over a small name
        const n = langs.length, slot = cw / n, sh = fh * .44;
        langs.forEach(([name, id], j) => {
          const cx = X0 + slot * (j + .5), lw = sh * (id === 'go-logo' ? 1.6 : 1);
          badge(c, id, cx - lw / 2, by + fh * .1, sh);
          c.font = '700 ' + Math.round(fh * .24) + 'px ' + HEAD; c.textAlign = 'center'; c.fillText(name, cx, by + fh * .78); c.textAlign = 'left';
        });
      }
      try { c.letterSpacing = '0px'; } catch (e) {}
    }
  });
  // the GPU's tall card beside the column, in once the floors are in
  const ga = Math.max(0, Math.min(1, dr - 8)); 
  if (ga > 0) {
    const bx = X0 + cw + 18, byT = Y1 - H; c.globalAlpha = k * ga;
    c.fillStyle = GPU_FILL; c.beginPath(); c.roundRect(bx, byT, gw, H, 5); c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
    c.save(); c.translate(bx + gw / 2, byT + H / 2); c.rotate(-Math.PI / 2); c.font = '700 30px ' + HEAD; c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; try { c.letterSpacing = '3px'; } catch (e) {} c.fillText('GPU', 0, 1); c.restore();
  }
  // the scale: an arrow up the left side, the higher the further from the chip
  if (dr >= 10) {
    const xa = p.x + 8; c.globalAlpha = k;
    c.strokeStyle = SOFT; c.lineWidth = 2; c.beginPath(); c.moveTo(xa, Y1); c.lineTo(xa, Y1 - H + 12); c.stroke();
    c.fillStyle = SOFT; c.beginPath(); c.moveTo(xa, Y1 - H); c.lineTo(xa - 6, Y1 - H + 13); c.lineTo(xa + 6, Y1 - H + 13); c.closePath(); c.fill();
    c.save(); c.translate(xa - 12, Y1 - H / 2); c.rotate(-Math.PI / 2); c.font = '500 22px ' + BODY; c.fillStyle = SOFT; c.textAlign = 'center'; c.fillText('further from the chip', 0, 0); c.restore();
  }
  c.restore();
}
// the ALU as a blueprint sheet on the cream page (creator, 2026-11-13: "once we land on the ALU schematic, pure flat
// view with cream background", their blueprint-card reference): the camera has turned square-on to Core 1, and the
// frame becomes the page, the die's view drawing in to a blue sheet with a fine grid, white drawing, a title block.
// The schematic plays p.tracks (path 0 → 3: switches → A and B → the operation → RESULT; a, b, res; op 0 add, 1
// subtract; pat 0 → 1 two switches flipping), the open path in the accent with a glow.
function track(list, s, step) {
  let prev = list[0];
  for (const q of list) { if (q[0] > s) { if (step || !prev) return prev ? prev[1] : q[1]; const f = (s - prev[0]) / Math.max(1e-6, q[0] - prev[0]); return prev[1] + (q[1] - prev[1]) * Math.max(0, Math.min(1, f)); } prev = q; }
  return prev ? prev[1] : 0;
}
function polyLen(pts) { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; }
function polyPart(c, pts, f) {
  const L = polyLen(pts) * Math.max(0, Math.min(1, f)); let acc = 0; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (acc + l >= L) { const g = (L - acc) / Math.max(1e-6, l); c.lineTo(pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * g, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * g); break; } c.lineTo(pts[i][0], pts[i][1]); acc += l; }
  c.stroke();
}
const BP = '#4a6e98', BPW = '#eef3f9', P0 = [1, 0, 1, 1, 0, 0, 1, 0], P1 = [1, 0, 0, 1, 1, 0, 1, 0];
function alu(c, p, k, s) {
  const T = p.tracks || {}, path = track(T.path || [[0, 0]], s, false), op = Math.round(track(T.op || [[0, 0]], s, true)), pat = track(T.pat || [[0, 0]], s, false);
  const va = track(T.a || [[0, -1]], s, true), vb = track(T.b || [[0, -1]], s, true), vr = track(T.res || [[0, -1]], s, true);
  const e = ease(k), F = { x: 0, y: 0, w: 1600, h: 900 }, G = { x: 250, y: 64, w: 1100, h: 772 };
  const R = { x: F.x + (G.x - F.x) * e, y: F.y + (G.y - F.y) * e, w: F.w + (G.w - F.w) * e, h: F.h + (G.h - F.h) * e };
  c.save();
  // the page round the sheet
  c.globalAlpha = Math.min(1, k * 1.4); c.fillStyle = '#efe8d4'; c.fillRect(0, 0, 1600, 900);
  // the sheet: blueprint blue, a fine grid, a double border
  c.fillStyle = BP; c.fillRect(R.x, R.y, R.w, R.h);
  c.save(); c.beginPath(); c.rect(R.x, R.y, R.w, R.h); c.clip();
  for (let gx = R.x; gx < R.x + R.w; gx += 22) { c.fillStyle = Math.round((gx - R.x) / 22) % 5 === 0 ? 'rgba(255,255,255,.13)' : 'rgba(255,255,255,.06)'; c.fillRect(gx, R.y, 1, R.h); }
  for (let gy = R.y; gy < R.y + R.h; gy += 22) { c.fillStyle = Math.round((gy - R.y) / 22) % 5 === 0 ? 'rgba(255,255,255,.13)' : 'rgba(255,255,255,.06)'; c.fillRect(R.x, gy, R.w, 1); }
  c.restore();
  c.globalAlpha = Math.max(0, (k - .45) / .55);
  c.strokeStyle = BPW; c.lineWidth = 2; c.strokeRect(R.x + 16, R.y + 16, R.w - 32, R.h - 32); c.lineWidth = 1; c.strokeRect(R.x + 22, R.y + 22, R.w - 44, R.h - 44);
  // the title block, bottom right
  const tbx = R.x + R.w - 22 - 300, tby = R.y + R.h - 22 - 62;
  c.lineWidth = 1.5; c.strokeRect(tbx, tby, 300, 62); c.beginPath(); c.moveTo(tbx, tby + 34); c.lineTo(tbx + 300, tby + 34); c.moveTo(tbx + 200, tby + 34); c.lineTo(tbx + 200, tby + 62); c.stroke();
  c.fillStyle = BPW; c.font = '700 20px ' + HEAD; c.textBaseline = 'middle'; try { c.letterSpacing = '2px'; } catch (e) {} c.fillText('CORE 1 · ARITHMETIC UNIT', tbx + 12, tby + 18);
  c.font = '500 15px ' + BODY; c.fillText('FIG. 1', tbx + 12, tby + 49); c.fillText('SHEET 1', tbx + 212, tby + 49); try { c.letterSpacing = '0px'; } catch (e) {}
  // the schematic, in the sheet's own coordinates (the sheet at rest: G)
  const ox = R.x + (R.w - G.w) / 2 - G.x, oy = R.y + (R.h - G.h) / 2 - G.y; c.translate(ox, oy);
  const box = (cx, cy, w, h, label, val, state) => {
    c.fillStyle = state === 'dim' ? 'rgba(238,243,249,.10)' : state === 'hot' ? 'rgba(255,106,61,.16)' : 'rgba(238,243,249,.06)';
    c.beginPath(); c.roundRect(cx - w / 2, cy - h / 2, w, h, 8); c.fill();
    c.save(); if (state === 'hot') { c.shadowColor = ACC; c.shadowBlur = 14; } c.strokeStyle = state === 'hot' ? ACC : state === 'dim' ? 'rgba(238,243,249,.45)' : BPW; c.lineWidth = state === 'hot' ? 4 : 2.2; c.stroke(); c.restore();
    c.fillStyle = state === 'dim' ? 'rgba(238,243,249,.5)' : state === 'hot' ? '#ffd6c4' : BPW; c.textBaseline = 'middle';
    try { c.letterSpacing = '2px'; } catch (e) {}
    if (val == null) { c.font = '700 34px ' + HEAD; c.textAlign = 'center'; c.fillText(label, cx, cy + 1); c.textAlign = 'left'; }
    else { c.font = '700 22px ' + HEAD; c.fillText(label, cx - w / 2 + 14, cy - h / 2 + 22); if (val >= 0) { c.font = '500 62px "DM Mono", monospace'; c.textAlign = 'right'; c.fillStyle = BPW; c.fillText(String(val), cx + w / 2 - 18, cy + 10); c.textAlign = 'left'; } }
    try { c.letterSpacing = '0px'; } catch (e) {}
  };
  // wires: every route in thin white, the open ones over them in the accent as the path reaches them
  const A = [650, 500], B = [950, 500], ADD = [650, 330], SUB = [950, 330], RES = [800, 160];
  const busL = [[555, 652], [555, 628], [650, 628], [650, 555]], busL2 = [[765, 652], [765, 628], [650, 628]], busR = [[835, 652], [835, 628], [950, 628], [950, 555]], busR2 = [[1045, 652], [1045, 628], [950, 628]];
  const aAdd = [[650, 445], [650, 370]], aSub = [[650, 445], [650, 412], [900, 412], [900, 370]], bSub = [[950, 445], [950, 370]], bAdd = [[950, 445], [950, 426], [700, 426], [700, 370]];
  const addR = [[650, 290], [650, 250], [760, 250], [760, 210]], subR = [[950, 290], [950, 250], [840, 250], [840, 210]];
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.strokeStyle = 'rgba(238,243,249,.55)'; c.lineWidth = 2;
  for (const w of [busL, busL2, busR, busR2, aAdd, aSub, bSub, bAdd, addR, subR]) polyPart(c, w, 1);
  const hotW = (w, f) => { if (f <= 0) return; c.save(); c.shadowColor = ACC; c.shadowBlur = 16; c.strokeStyle = ACC; c.lineWidth = 6; polyPart(c, w, f); c.restore(); };
  const f1 = Math.min(1, path), f2 = Math.max(0, Math.min(1, path - 1)), f3 = Math.max(0, Math.min(1, path - 2));
  for (const w of [busL, busL2, busR, busR2]) hotW(w, f1);
  for (const w of op ? [aSub, bSub] : [aAdd, bAdd]) hotW(w, f2);
  hotW(op ? subR : addR, f3);
  box(A[0], A[1], 200, 110, 'A', va, f1 >= 1 ? 'hot' : ''); box(B[0], B[1], 200, 110, 'B', vb, f1 >= 1 ? 'hot' : '');
  box(ADD[0], ADD[1], 210, 80, 'ADD', null, f2 > 0 && !op ? 'hot' : op && f2 > 0 ? 'dim' : '');
  box(SUB[0], SUB[1], 210, 80, 'SUBTRACT', null, f2 > 0 && op ? 'hot' : !op && f2 > 0 ? 'dim' : '');
  box(RES[0], RES[1], 300, 100, 'RESULT', vr, f3 >= 1 ? 'hot' : '');
  // the eight switches: a slot each, its knob up (on, in the accent) or down
  for (let i = 0; i < 8; i++) {
    const cx = 555 + i * 70, v = P0[i] + (P1[i] - P0[i]) * pat, top = 652, h = 74;
    c.fillStyle = 'rgba(10,24,44,.35)'; c.beginPath(); c.roundRect(cx - 21, top, 42, h, 7); c.fill(); c.strokeStyle = BPW; c.lineWidth = 2; c.stroke();
    const ky = top + 6 + (1 - v) * (h - 40);
    c.save(); if (v > .5) { c.shadowColor = ACC; c.shadowBlur = 12; } c.fillStyle = v > .5 ? ACC : '#cfd9e6'; c.beginPath(); c.roundRect(cx - 15, ky, 30, 28, 5); c.fill(); c.restore();
  }
  // the flip, drawn as the flat illustrations draw a move (their reference): a curved coral arrow over each switch
  // that flips, from p.flipAt for a moment
  const fa = p.flipAt == null ? 0 : Math.min(1, Math.max(0, (s - p.flipAt) / .35)) * Math.min(1, Math.max(0, (p.flipAt + 1.8 - s) / .4));
  if (fa > 0) for (const i of [2, 4]) {
    const cx = 555 + i * 70, up = P1[i] > P0[i], y0 = up ? 712 : 664, y1 = up ? 664 : 712, bx = cx + 44;
    c.save(); c.globalAlpha *= fa; c.strokeStyle = ACC; c.fillStyle = ACC; c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(cx + 20, y0); c.quadraticCurveTo(bx, (y0 + y1) / 2, cx + 20, y1); c.stroke();
    const ang = Math.atan2(y1 - (y0 + y1) / 2, (cx + 20) - bx); c.beginPath(); c.moveTo(cx + 20, y1); c.lineTo(cx + 20 - 13 * Math.cos(ang - .45), y1 - 13 * Math.sin(ang - .45)); c.lineTo(cx + 20 - 13 * Math.cos(ang + .45), y1 - 13 * Math.sin(ang + .45)); c.closePath(); c.fill();
    c.restore();
  }
  c.fillStyle = BPW; c.font = '700 22px ' + HEAD; c.textAlign = 'center'; c.textBaseline = 'middle'; try { c.letterSpacing = '4px'; } catch (e) {} c.fillText('INPUT', 800, 752); try { c.letterSpacing = '0px'; } catch (e) {} c.textAlign = 'left';
  c.restore();
}
function cueT(x, cue, fallback) { if (cue === null || cue === undefined) return fallback; if (typeof cue === 'number') return cue; const t = x.word(cue[0], cue[1], cue[2] || 0); return (isFinite(t) ? t : fallback) + (cue[3] || 0); }
function draw(c, s, d, x) {
  for (const p of PANELS) {
    const a = cueT(x, p.on, 0), b = cueT(x, p.off, d + 1), k = k01(s, a, b);
    if (k <= 0) continue;
    if (p.kind === 'stack') stack(c, p, k, s, x); else if (p.kind === 'alu') alu(c, p, k, s); else note(c, p, k, s, x);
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
  const api = (route, body) => fetch(`${process.env.API ?? 'http://127.0.0.1:5845'}/api/chat/${BOARD}${route}`, { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json' }, ...(body && { body: JSON.stringify(body) }) }).then(async r => { const t = await r.text(); if (!r.ok) throw new Error(`${route}: ${r.status} ${t.slice(0, 400)}`); return JSON.parse(t); });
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
