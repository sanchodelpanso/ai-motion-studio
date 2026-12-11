// The bean look-test page (bean.html) and the one-file player (player.js): the
// rig (rig.js) on the page's canvas, playing a shot, a loose clip or, with
// neither, its procedural stand-in.
//
// URL: ?shot=<name>[&take=<id>] plays a shot (library/characters/bean/shots/; a shot of
// several actors plays each actor's take, or &take=<actor>:<id>,…)
// with its take (renders/characters/bean/<shot>/<take>.json); ?motion=<name> a
// loose clip (renders/bean/kimodo/); ?t=3.5 freezes one moment; ?speed=0.25
// slows it down; ?zoom=3&cx=-1.5&cy=0.5 frames a close-up, ?cx=follow follows
// the bean; ?yaw=0 turns a clip to face the camera; ?solo hides the reference.
import { createBean } from './rig.js';

const q = new URLSearchParams(location.search);
const num = k => (q.has(k) && q.get(k) !== 'follow' ? Number(q.get(k)) : undefined);
const canvas = document.querySelector('canvas');
const B = createBean(canvas, { zoom: num('zoom'), cx: num('cx'), cy: num('cy'), yaw: num('yaw'), follow: q.get('cx') === 'follow' });
addEventListener('resize', B.resize);
B.resize();

// a built player page carries its data in window.BEAN_DATA (build-player.mjs)
const DATA = window.BEAN_DATA;
const json = async url => {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return r.json();
};
const cap = document.getElementById('cap');
const shotName = q.get('shot') ?? DATA?.shot;
let name = 'procedural';
if (shotName) {
  const shot = DATA?.shots?.[shotName] ?? await json(`/library/characters/bean/shots/${shotName}.json`);
  const take = q.get('take') ?? shot.take;
  // a shot of several actors: each its own take (&take=maya:t1a,granibot:t2 picks others)
  const picked = Object.fromEntries((q.get('take') ?? '').split(',').filter(v => v.includes(':')).map(v => v.split(':')));
  const clip = DATA?.clips?.[shotName] ?? (shot.actors
    ? Object.fromEntries(await Promise.all(shot.actors.map(async a => {
      const id = picked[a.id] ?? a.take;
      return [a.id, id ? await json(`/renders/characters/bean/${shotName}/${a.id}/${id}.json`) : null];
    })))
    : take ? await json(`/renders/characters/bean/${shotName}/${take}.json`) : null);
  B.loadShot(shot, clip);
  name = shotName;
  if (cap) cap.textContent = `3D bean rig, unlit flat render — shot "${shotName}": ${shot.about ?? ''}`;
  // the reference plays just its own version of the beat, on a loop
  const vid = document.querySelector('video'), r = shot.reference;
  if (vid && r) {
    vid.currentTime = r.from;
    vid.addEventListener('timeupdate', () => { if (vid.currentTime > r.to || vid.currentTime < r.from - 0.3) vid.currentTime = r.from; });
  }
} else if (q.get('motion')) {
  const clip = await json(`/renders/bean/kimodo/${q.get('motion')}.json`);
  B.loadClip(clip);
  name = q.get('motion');
  if (cap) cap.textContent = `3D bean rig, unlit flat render — Kimodo clip "${name}" (${clip.text || 'blank prompt, path only'})`;
}

// for checks in the console
window.poseOf = B.poseOf;
window.renderAt = B.renderAt;
window.stage = B;
// a player page (player.js) runs the clock itself; this is what it gets
window.bean = {
  name, about: B.about, duration: B.duration, fps: B.fps,
  segments: B.segments, lights: B.lights, marks: B.marks,
  renderAt: B.renderAt, resize: B.resize,
};
if (window.BEAN_PLAYER) {
  // the player drives renderAt
} else if (q.has('t')) {
  B.renderAt(Number(q.get('t')));
} else {
  const speed = Number(q.get('speed') ?? 1), t0 = performance.now();
  const loop = () => { B.renderAt((performance.now() - t0) / 1000 * speed); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
