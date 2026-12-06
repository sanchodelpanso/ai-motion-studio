// The recut's take helpers (scripts/buffett2/takes): the B-roll reel cut shot by shot, and his clips' words.
// A reel is a list of shots, each [t0, t1) of scene time: the shot (REEL index in parts/reel.js), where in it to start, how
// fast it runs (−1 backwards), a push (z0 → z1), the storm grade, its tag. Between two shots that touch there is a cut;
// before the first and after a last one the reel is off.
export function reel(X, id = 'reel') {
  const segs = [];
  const R = {
    shot(t0, t1, shot, st0 = 0, o = {}) { segs.push({ t0, t1, shot, st0, rate: 1, z0: 0, z1: 0, grade: 0, tag: false, ...o }); return R; },
    done() {
      const k = (ch, t, v, e) => X.key(id, ch, t, v, e), E = .001;
      segs.sort((a, b) => a.t0 - b.t0);
      k('k', 0, segs.length && segs[0].t0 <= E ? 1 : 0); k('tag', 0, 0);
      segs.forEach((s, i) => {
        const prev = segs[i - 1], next = segs[i + 1], end = s.t1 - E;
        if (!(prev && Math.abs(prev.t1 - s.t0) < .01) && s.t0 > E) { k('k', s.t0 - E, 0); k('k', s.t0, 1); }
        if (!(next && Math.abs(next.t0 - s.t1) < .01) && s.t1 < X.L - E) { k('k', end, 1); k('k', s.t1, 0); }
        k('shot', s.t0, s.shot); k('shot', end, s.shot);
        k('st', s.t0, s.st0); k('st', end, s.st0 + s.rate * (end - s.t0), 'linear');
        k('z', s.t0, s.z0); k('z', end, s.z1, 'linear');
        k('grade', s.t0, s.grade); k('grade', end, s.grade);
        if (s.tag) { k('tag', s.t0, 0); k('tag', Math.min(end, s.t0 + .45), 1, 'linear'); k('tag', end, 1); }
        else { k('tag', s.t0, 0); k('tag', end, 0); }
      });
      return R;
    },
  };
  return R;
}
// his words inside each clip, seconds from where his voice starts (by Whisper, from scripts/buffett/takes), and where his
// line starts inside its footage shot (scripts/buffett/footage.py CLIP_AT)
export const SAID = {
  'ft-2017-died': [0, .18, .28, .44, .66, .8, .9, 1.02, 1.22, 1.4, 1.54, 1.8],
  'ft-2000-float': [.22, .38, .72, .88, 1.05, 1.67, 1.8, 2.42, 3.39, 3.95, 4.75, 4.9, 5.2, 5.4, 5.96, 7.23, 7.4, 7.88, 7.98, 8.08, 8.43, 8.52, 8.62, 8.99, 9.3, 9.42, 9.56, 9.72],
  'ft-2010-cnbc': [0, .44, .8, 1.12, 1.66, 1.8, 2.12, 3.52, 4.34, 4.58, 5.44, 5.7],
  // (scene 11's slip prints only his last line, "We get facts, not stimulation here")
  'ft-1985-omaha': [8.9, 9.05, 9.3, 9.42, 9.62, 9.7, 10.2, 10.33, 10.48, 10.85, 11.0, 11.35],
  'ft-2017-teach': [.07, .17, .45, .6, .95, 1.0, 1.1, 1.45, 1.68, 2.17, 2.3, 2.45, 2.55, 2.85, 3.05, 3.15, 3.63, 3.78, 3.92, 4.1, 4.24, 4.42],
};
export const CLIP_AT = { 'ft-2017-died': 9.58, 'ft-2017-teach': 7.04 - 0.96, 'ft-2010-cnbc': 2.42, 'ft-2000-float': 4.97, 'ft-1985-omaha': 6.64 };
/** his words printed as he says them: the words channel steps up through SAID from clip second C */
export function words(X, id, C, said, ch = 'words') { X.key(id, ch, 0, 0); said.forEach((s, i) => { X.key(id, ch, C + s, i); X.key(id, ch, C + s + .12, i + 1, 'linear'); }); }
/** the voice starts LEAD seconds into its pause (scripts/buffett/place-clips.ts) */
export const LEAD = .45;
/** where a pause part (his clip) starts in the scene, from the voice's timing */
export function pauseAt(X, id) { const p = (X.scene.voiceTiming?.parts ?? []).find(q => q.id === id); if (!p) throw new Error(`no part ${id} in ${X.scene.id}`); return p.start; }
