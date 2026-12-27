// A storyboard planned by hand: each scene written as its sentences and what is seen on which word, timed from the
// words at the board's pace (152 words a minute unless the board says otherwise; the voice measures it again once
// generated) and imported through the API. Used by scripts/screens-board.mjs and scripts/ram-board.mjs.
// (scripts/memory-board.mjs keeps its own copy of this: it is in production.)
export const WPS = 152 / 60, GAP = .35, TAIL = .6;
const DEFAULT_WPS = WPS;
const words = s => s.trim().split(/\s+/).length;
const bare = w => w.replace(/^[^\w]+|[^\w]+$/g, '');
export const mm = s => { const t = Math.round(s); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };

/**
 * Scenes as written → scenes as the board keeps them. A scene: {id, title, short, chapter, hero?, camera: [shot, angle,
 * move, transition], say: [sentence | {pause, seconds}], see: [[part index, what happens, word in that part it lands
 * on?]], onScreen, composition, purpose, assumes, establishes, link, keep}. wpm: the board's narration pace.
 */
export function buildScenes(scenes, { wpm } = {}) {
  const WPS = wpm ? wpm / 60 : DEFAULT_WPS;
  let t = 0, total = 0;
  const built = scenes.map((s, i) => {
    const n = String(i + 1).padStart(2, '0'), parts = [], startOf = [], durOf = [];
    let at = 0;
    s.say.forEach((p, j) => {
      const id = `p${n}${String(j + 1).padStart(2, '0')}`;
      startOf.push(at);
      if (typeof p === 'string') { const d = words(p) / WPS; durOf.push(d); parts.push({ id, say: p }); total += words(p); at += d + GAP; }
      else { durOf.push(p.seconds); parts.push({ id, pause: p.pause, seconds: p.seconds }); at += p.seconds + GAP; }
    });
    const length = at - GAP + TAIL;
    const beats = s.see.map(([j, text, word]) => {
      const p = s.say[j];
      if (p === undefined) throw new Error(`${s.id}: no part ${j + 1}`);
      let when = startOf[j], on = typeof p === 'string' ? bare(p.trim().split(/\s+/)[0]) : null;
      if (word) {
        if (typeof p !== 'string') throw new Error(`${s.id}: part ${j + 1} is a pause, it has no word "${word}"`);
        // the word itself first ("no" is not "Now", "fix" not "fixes"), else the first word it is part of
        const ws = p.split(/\s+/), want = bare(word).toLowerCase(), whole = ws.findIndex(w => bare(w).toLowerCase() === want);
        const k = whole >= 0 ? whole : ws.findIndex(w => w.toLowerCase().includes(word.toLowerCase()));
        if (k < 0) throw new Error(`${s.id}: "${word}" is not in part ${j + 1}`);
        when += durOf[j] * k / ws.length; on = bare(ws[k]);
      }
      return [Math.round(when * 100) / 100, on ? `On "${on}": ${text}` : text, { part: parts[j].id }];
    }).sort((a, b) => a[0] - b[0]);
    const scene = {
      id: s.id, title: s.title, short: s.short, start: Math.round(t * 1000) / 1000, end: Math.round((t + length) * 1000) / 1000,
      category: s.chapter, chapter: s.chapter, ...(s.hero && { hero: true }),
      camera: { shot: s.camera[0], angle: s.camera[1], move: s.camera[2], transition: s.camera[3] },
      narration: parts, visuals: beats.map(b => `${b[0].toFixed(1)}s ${b[1]}`), beats, motion: [], onScreen: s.onScreen ?? [], composition: s.composition ?? '',
      purpose: s.purpose, assumes: s.assumes ?? [], establishes: s.establishes ?? [], link: s.link, keep: s.keep ?? [], thumb: .5,
    };
    t += length;
    return scene;
  });
  return { scenes: built, words: total, duration: Math.round(t * 1000) / 1000 };
}

/** Prints the timings by chapter, then (unless --dry) imports the board. chapters: [[id, name, colour], …]. */
export async function importBoard(doc, chapters, total, api = process.env.CS_MOTION_API ?? 'http://127.0.0.1:5845') {
  let chapter = '';
  for (const s of doc.scenes) {
    if (s.chapter !== chapter) { chapter = s.chapter; console.log(`\n${mm(s.start)}  ${chapters.find(c => c[0] === chapter)[1].toUpperCase()}`); }
    console.log(`   ${mm(s.start)}  ${(s.end - s.start).toFixed(0).padStart(3)} s  ${s.id}`);
  }
  console.log(`\n${doc.scenes.length} scenes · ${total} words · ${mm(doc.duration)}`);
  if (process.argv.includes('--dry')) return;
  const res = await fetch(`${api}/api/storyboards/${doc.id}`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(doc) });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) { console.error(`\nThe import failed (${res.status}): ${body.error ?? JSON.stringify(body).slice(0, 600)}`); process.exit(1); }
  console.log(`\nImported "${doc.id}": ${body.scenes?.length ?? doc.scenes.length} scenes, ${mm(body.duration ?? doc.duration)}.`);
}
