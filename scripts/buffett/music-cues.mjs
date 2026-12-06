// The Buffett video's music (docs/buffett/plan.md, "Music"): one Stable Audio bed per chapter, crossfaded at the chapter
// borders, and a dip under each of his five clips: the same bed, time-aligned and lower, so going in and out of the
// dip is only a change of level. Cues are in seconds (his clips are too), so after any re-voice run
// scripts/buffett/place-clips.ts first, then this. Chapters and clip times are read from the board.
//   node scripts/buffett/music-cues.mjs           prints the cues
//   node scripts/buffett/music-cues.mjs --write   puts them, the music bus and the duck in the board's cut
const API = 'http://127.0.0.1:5845', BOARD = 'why-berkshire-didnt-crash';
// the bed of each chapter (generated 2026-12-04, two takes each, picked for a clean stretch and even level), where in
// it the chapter starts (seconds), and its gain to about −20 LUFS (fright 1 dB over)
const BEDS = {
  open: { file: 'music/mx8suh31zzi.wav', s0: 0, gain: 0 },
  mill: { file: 'music/mx8suofn4pl.wav', s0: 2, gain: 0.9 },
  pivot: { file: 'music/mx8sv2f8nbi.wav', s0: 3, gain: -0.3 },
  float: { file: 'music/mx8svc9n90t.wav', s0: 4, gain: -4.2 },
  time: { file: 'music/mx8svqbwyjn.wav', s0: 3, gain: -0.4 },
  fright: { file: 'music/mx8sw1nmr4x.wav', s0: 2, gain: -1.7 },
  handover: { file: 'music/mx8sw8k8pdx.wav', s0: 3, gain: 0.6 },
  // the end of this bed tapers by itself: it is set to reach 59.5 s of the file at the video's end
  close: { file: 'music/mx8swq72wnm.wav', s0: null, gain: -1.4 },
};
// the chapters' beds: the board's chapters, with "exit" split at the fright
const bedOf = (s) => s.chapter === 'exit' ? (s.id === 'the-fright' ? 'fright' : 'handover') : s.chapter;
// how far the music dips under each of his clips (measured: about 14 dB under his voice)
const DIPS = { 'the-prediction-0': -12, 'an-eighth-0': -8, 'the-tank-0': -10.5, 'omaha-0': -3, 'teacher-0': -10.5 };
const XF = 3, XIN = { fright: 1.6 }, DIP_XF = 1.2, MUSIC_BUS = -4, DUCK = -5;

const body = await (await fetch(`${API}/api/storyboards/${BOARD}`)).json(), doc = body.doc ?? body;
const sound = (await (await fetch(`${API}/api/sound/status?board=${BOARD}`, { headers: { origin: API } })).json()).manifest;
const DUR = doc.duration;
const CH = [];
for (const s of doc.scenes) { const id = bedOf(s), c = CH.at(-1); if (c && c[0] === id) c[2] = s.end; else CH.push([id, s.start, s.end]); }
// his voice: the effect's start + its offset in the cut, for the clip's length
const { execFileSync } = await import('node:child_process');
const soundDir = new URL(`../../renders/sound/${BOARD}/`, import.meta.url).pathname;
const CLIPS = sound.effects.filter(e => DIPS[e.id] !== undefined).map(e => {
  const len = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', soundDir + e.file]).toString());
  const at = e.at + (doc.edit?.effects?.[e.id]?.offset ?? 0);
  return [at, at + len, DIPS[e.id]];
});
const cues = [];
CH.forEach(([id, a, b], ci) => {
  const bed = BEDS[id]; if (!bed) throw new Error(`No bed for the chapter ${id}.`);
  const s0 = bed.s0 ?? 59.5 - (b - a);
  // the bed's position at time t is s0 + (t − a)
  const pieces = []; let t = a;
  for (const [c0, c1, dip] of CLIPS.filter(([c0]) => c0 > a && c0 < b)) {
    const d0 = +(c0 - .6).toFixed(3), d1 = +(c1 + .3).toFixed(3);
    pieces.push({ start: t, end: d0, dip: 0 }, { start: d0, end: d1, dip }); t = d1;
  }
  pieces.push({ start: t, end: b, dip: 0 });
  pieces.forEach((p, k) => {
    // a crossfade starts the cue half of it early (src/editor/program.ts): its srcIn is counted from there
    const into = k > 0 ? DIP_XF : ci > 0 ? (XIN[id] ?? XF) : 0, rs = Math.max(0, p.start - into / 2);
    cues.push({
      id: `m-${id}${pieces.length > 1 ? `-${k + 1}` : ''}`, asset: bed.file, start: p.start, end: Math.min(p.end, DUR),
      srcIn: +(s0 + rs - a).toFixed(4), gain: +(bed.gain + p.dip).toFixed(2),
      ...(into > 0 && { crossfade: into }), ...(p.dip && { duck: false }),
      ...(ci === 0 && k === 0 && { fadeIn: 1.2 }), ...(ci === CH.length - 1 && k === pieces.length - 1 && { fadeOut: 3 }),
    });
  });
});
if (!process.argv.includes('--write')) { console.log(JSON.stringify(cues, null, 1)); process.exit(0); }
const stale = (doc.edit?.music ?? []).filter(c => !cues.some(n => n.id === c.id)).map(c => ({ op: 'musicRemove', id: c.id }));
const ops = [...stale, { op: 'bus', bus: 'music', db: MUSIC_BUS }, { op: 'duck', duck: { amount: DUCK } }, ...cues.map(cue => ({ op: 'music', cue }))];
const r = await fetch(`${API}/api/edit/ops/${BOARD}`, { method: 'POST', headers: { 'content-type': 'application/json', origin: API }, body: JSON.stringify({ ops }) });
console.log(r.status, r.ok ? `${cues.length} cues written` : (await r.json()).error);
