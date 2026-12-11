// Shot player: plays a bean shot with play/pause, scrubbing, speed and loop.
// Dev: /scripts/bean/player.html?shot=array (studio vite). One-file build:
// node scripts/bean/build-player.mjs array → renders/bean/player/array.html
import './bean.js'; // sets up the stage and the shot; waits for its data first

const B = window.bean;
const $ = id => document.getElementById(id);
const track = $('track'), fill = $('fill'), head = $('head'), time = $('time');
const playBtn = $('play'), playIcon = $('playIcon'), speedBtn = $('speed'), loopBtn = $('loop');
const PAUSE = 'M4 3h3v10H4zM9 3h3v10H9z', PLAY = 'M4.5 2.5v11l9-5.5z';
const SPEEDS = [1, 0.5, 0.25];

let t = 0, playing = true, speed = 1, loop = true, dirty = true, last = performance.now();

document.title = `Bean — ${B.name}`;
const nameEl = document.createElement('b');
nameEl.textContent = B.name;
$('about').append(nameEl, ` — ${B.about}`);

// timeline: one span per prompt, a hold span to the end, gold ticks at the beats (a box lights, a prop is picked up or set down)
const pct = s => `${(100 * s) / B.duration}%`;
const spans = [...B.segments, { text: 'hold', from: B.segments.at(-1)?.to ?? 0, to: B.duration }]
  .filter(g => g.to > g.from)
  .map(g => {
    const el = document.createElement('div');
    el.className = 'seg';
    el.textContent = g.text.replace(/^A person /, '');
    el.title = `${g.text}  (${g.from.toFixed(1)}–${g.to.toFixed(1)} s)`;
    el.style.left = pct(g.from);
    el.style.width = `calc(${pct(g.to - g.from)} - 0px)`;
    track.insertBefore(el, track.firstChild);
    return { g, el };
  });
for (const k of B.marks) {
  const el = document.createElement('div');
  el.className = 'tick';
  el.title = `${k.text} at ${k.at.toFixed(2)} s`;
  el.style.left = pct(k.at);
  track.appendChild(el);
}

function setPlaying(on) {
  playing = on;
  playIcon.setAttribute('d', on ? PAUSE : PLAY);
  playBtn.setAttribute('aria-label', on ? 'Pause' : 'Play');
  if (on && t >= B.duration - 1e-3) t = 0;
  last = performance.now();
}
function seek(s) {
  t = Math.min(Math.max(0, s), B.duration - 1e-3);
  dirty = true;
}
function step(n) { setPlaying(false); seek(Math.round(t * B.fps) / B.fps + n / B.fps); }

playBtn.onclick = () => setPlaying(!playing);
document.querySelector('.stage canvas').onclick = () => setPlaying(!playing);
speedBtn.onclick = () => {
  speed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
  speedBtn.textContent = `${speed}×`;
};
loopBtn.onclick = () => { loop = !loop; loopBtn.setAttribute('aria-pressed', String(loop)); };

// scrub: press on the timeline and drag; it pauses while held, resumes after
let resume = false;
const at = e => { const r = track.getBoundingClientRect(); return ((e.clientX - r.left) / r.width) * B.duration; };
track.addEventListener('pointerdown', e => {
  track.setPointerCapture(e.pointerId);
  resume = playing;
  playing = false;
  seek(at(e));
});
track.addEventListener('pointermove', e => { if (track.hasPointerCapture(e.pointerId)) seek(at(e)); });
track.addEventListener('pointerup', () => { if (resume) setPlaying(true); });

addEventListener('keydown', e => {
  if (e.key === ' ') { e.preventDefault(); setPlaying(!playing); }
  else if (e.key === 'ArrowRight') step(e.shiftKey ? 10 : 1);
  else if (e.key === 'ArrowLeft') step(e.shiftKey ? -10 : -1);
  else if (e.key === 'Home') seek(0);
  else if (e.key === 'l') loopBtn.click();
});
addEventListener('resize', () => { B.resize(); dirty = true; });
new ResizeObserver(() => { B.resize(); dirty = true; }).observe(document.querySelector('.stage'));

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (playing) {
    t += dt * speed;
    if (t >= B.duration) {
      if (loop) t %= B.duration;
      else { t = B.duration - 1e-3; setPlaying(false); }
    }
    dirty = true;
  }
  if (dirty) {
    B.renderAt(t);
    const p = pct(t);
    fill.style.width = p;
    head.style.left = p;
    time.textContent = `${t.toFixed(2)} / ${B.duration.toFixed(2)} s`;
    for (const { g, el } of spans) el.classList.toggle('on', t >= g.from && t < g.to);
    dirty = false;
  }
  requestAnimationFrame(frame);
}
B.resize();
requestAnimationFrame(frame);
