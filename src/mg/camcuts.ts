// The camera's cuts inside a take (2026-11-15, memory note 28): two keys of a camera's channel under two frames apart
// whose values differ, so the camera is in one place on one frame and another on the next. Read from the graph alone,
// with no frame drawn: the players and look_at play each through the take's `cuts` (Sequence.cuts), and a reviewer is
// told of every cut and how it plays.
import { transitionLength, type SceneTransition } from '../storyboard/animatic.ts';
import type { Timing } from './time.ts';
import type { Sequence } from './types.ts';

const F = 1 / 24;

export interface CameraCut {
  /** Seconds on the take's clock of the first frame in the new place, and of the last in the old. */
  t: number; from: number;
  /** The camera's clip and channel it is in. */
  clip: string; channel: string;
  /** How it plays (the take's `cuts`), or none: hard. */
  play?: NonNullable<Sequence['cuts']>[number];
}

/** Every camera cut of a take, in order, each with how the take plays it. */
export function cameraCuts(seq: Sequence, timing: Pick<Timing, 'solved'>): CameraCut[] {
  const cams = new Set(seq.instances.filter(n => n.type === 'camera').map(n => n.id));
  if (!cams.size) cams.add('camera');
  const out: CameraCut[] = [];
  for (const c of seq.clips) {
    if (c.verb !== 'keys' || !cams.has(c.target) || !Array.isArray(c.keys)) continue;
    const w = timing.solved.get(c.id);
    if (!w) continue;
    const [a, b] = w, keys = c.keys as [number, unknown, ...unknown[]][];
    for (let i = 1; i < keys.length; i++) {
      const k0 = keys[i - 1], k1 = keys[i];
      if (k0[1] == null || k1[1] == null) continue;
      const t0 = a + (b - a) * k0[0], t1 = a + (b - a) * k1[0];
      if (t1 - t0 < 2 * F && JSON.stringify(k0[1]) !== JSON.stringify(k1[1])) out.push({ t: t1, from: t0, clip: c.id, channel: c.channel ?? '' });
    }
  }
  out.sort((x, y) => x.t - y.t);
  const styles = seq.cuts ?? [];
  return out.map((c, i) => (styles.length ? { ...c, play: styles[Math.min(i, styles.length - 1)] } : c));
}

/**
 * The cut whose transition is playing at `t` seconds on the take's clock, if any: from just after the last frame in the
 * old place (a frame between the two keys would show the camera halfway across the world) to the transition's end.
 */
export function cutPlaying(cuts: CameraCut[], t: number): CameraCut | undefined {
  for (let i = cuts.length - 1; i >= 0; i--) {
    const c = cuts[i];
    if (t > c.from + 1e-4 && c.play && c.play.kind !== 'cut' && c.play.length > 0 && t < c.t + c.play.length) return c;
  }
  return undefined;
}

/**
 * A camera cut played, `s` seconds after it (below 0: between its keys, the old view held whole), over `prev`, the last
 * frame in the old place: a zoom pushes on into the old frame about `at` (the middle when left out) as it fades off the
 * new view, whole beneath it from the first frame; every other kind as a take's opening plays it (opening).
 */
export function throughCut(c: CanvasRenderingContext2D, cut: CameraCut, s: number, prev: CanvasImageSource, paint: (c: CanvasRenderingContext2D) => void, ground: string, [W, H]: [number, number]) {
  const play = cut.play!;
  if (play.kind !== 'zoom') { opening(c, play, Math.max(0, s), prev, paint, ground, [W, H]); return; }
  const u = clamp01(s / play.length), e = eio(u), [px, py] = play.at ?? [W / 2, H / 2], k = Math.pow(play.scale ?? 6, e);
  paint(c);
  c.save(); c.globalAlpha = 1 - clamp01((u - .15) / .7); c.translate(px, py); c.scale(k, k); c.translate(-px, -py); c.drawImage(prev, 0, 0, W, H); c.restore();
}

const eio = (p: number) => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/**
 * A 3D scene's opening, given the scene before's last frame (prev): a cut; a fade from black; a zoom diving into a
 * point of the scene before (it grows about that point and fades as this scene grows out of it to fill the frame);
 * and every other kind as a dissolve from the scene before (from black without one).
 */
export function opening(c: CanvasRenderingContext2D, t: SceneTransition | undefined, s: number, prev: CanvasImageSource | null, paint: (c: CanvasRenderingContext2D) => void, ground = '#000', [W, H]: [number, number] = [1600, 900]) {
  const kind = !t ? 'cut' : typeof t === 'object' ? t.kind : t, len = t ? transitionLength(t) : 0, u = len > 0 ? clamp01(s / len) : 1;
  if (kind === 'cut' || u >= 1) { paint(c); return; }
  const e = eio(u);
  if (kind === 'zoom') {
    const [px, py] = (typeof t === 'object' && t.at) || [W / 2, H / 2], z = (typeof t === 'object' && t.scale) || 6;
    const cx = px + (W / 2 - px) * e, cy = py + (H / 2 - py) * e;
    c.save(); c.fillStyle = ground; c.fillRect(0, 0, W, H); c.restore();
    c.save(); const k = Math.pow(z, e - 1); c.translate(cx, cy); c.scale(k, k); c.translate(-W / 2, -H / 2); paint(c); c.restore();
    if (prev) { c.save(); c.globalAlpha = 1 - clamp01((e - .3) / .55); const k = Math.pow(z, e); c.translate(cx, cy); c.scale(k, k); c.translate(-px, -py); c.drawImage(prev, 0, 0, W, H); c.restore(); }
    return;
  }
  paint(c);
  c.save();
  if (prev && kind !== 'fade') { c.globalAlpha = 1 - e; c.drawImage(prev, 0, 0, W, H); }
  else { c.globalAlpha = 1 - u; c.fillStyle = '#000'; c.fillRect(0, 0, W, H); }
  c.restore();
}
