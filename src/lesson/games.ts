// A step's games, in its panel (src/lesson/types.ts Step.rounds, Step.build), built when it shows and dropped with it.
// Rounds: a line is heard (one of several at random for a listening round, its answer with it), the learner taps the
// right chip (a word's stressed syllable, a silent letter, the number heard); right, the chip lights and the next
// round comes; wrong, it shakes and says to listen again. Building: the blunt way of asking is shown struck through,
// and the polite one is built from word tiles (a few that do not belong among them); right, its line is heard and
// lights word by word on the tiles.
import { setTimeout, clearTimeout } from './clock.ts';
import { esc, h } from './tools.ts';
import type { Lesson, State, Step } from './types.ts';
import type { Voice } from './voice.ts';

export const GAMES_CSS = `
.game { display: grid; gap: 12px; }
.game .gtop { display: flex; align-items: center; justify-content: space-between; height: 22px; }
.game .gcount { font: 700 12px/16px var(--font); letter-spacing: .06em; text-transform: uppercase; color: var(--ink2); }
.game .dots { display: flex; gap: 5px; }
.game .dots i { width: 9px; height: 9px; border-radius: 50%; background: rgba(22, 33, 62, .14); transition: background 250ms, transform 250ms; }
.game .dots i.ok { background: var(--mint); }
.game .dots i.now { background: var(--teal); transform: scale(1.25); }
.game .gq { margin: 0; font: 700 19px/26px var(--font); color: var(--ink); }
.game .hear { justify-self: start; height: 40px; padding: 0 16px 0 12px; border-radius: 12px; border: 0; display: inline-flex; align-items: center; gap: 8px; background: linear-gradient(180deg, #6573F2, #3A48C2); color: #fff; font: 700 14px/1 var(--font); cursor: pointer; box-shadow: 0 8px 20px rgba(74, 91, 212, .35); }
.game .hear svg { width: 18px; height: 18px; }
.game .hear.playing { animation: hear-pulse 900ms ease-in-out infinite; }
@keyframes hear-pulse { 50% { box-shadow: 0 0 0 7px rgba(98, 112, 240, .22), 0 8px 20px rgba(74, 91, 212, .35); } }
.chips { display: flex; flex-wrap: wrap; gap: 10px; }
.chips.word { gap: 0; padding: 6px; border-radius: 16px; background: rgba(255, 255, 255, .5); box-shadow: inset 0 0 0 1px rgba(22, 33, 62, .1); justify-self: start; }
.chip2 { min-width: 64px; height: 56px; padding: 0 16px; border-radius: 14px; border: 0; background: #fff; color: var(--ink); font: 800 22px/1 var(--font); cursor: pointer; box-shadow: 0 2px 0 rgba(22, 33, 62, .12), 0 6px 16px rgba(22, 33, 62, .08), inset 0 0 0 1px rgba(22, 33, 62, .1); transition: transform 150ms cubic-bezier(.2, .8, .2, 1), box-shadow 150ms, background 200ms, color 200ms; }
.chips.word .chip2 { min-width: 0; padding: 0 14px; border-radius: 10px; box-shadow: none; background: transparent; font-size: 26px; letter-spacing: .02em; }
.chips.word .chip2 + .chip2 { border-left: 2px dotted rgba(22, 33, 62, .18); border-radius: 0 10px 10px 0; }
.chip2:hover:not(:disabled) { transform: translateY(-3px); box-shadow: 0 4px 0 rgba(22, 33, 62, .12), 0 12px 22px rgba(22, 33, 62, .14), inset 0 0 0 1px var(--teal); }
.chips.word .chip2:hover:not(:disabled) { transform: translateY(-2px); background: var(--teal-soft); box-shadow: none; }
.chip2.right { background: linear-gradient(180deg, #43D19A, #23A774) !important; color: #fff !important; box-shadow: 0 0 0 4px rgba(67, 209, 154, .25), 0 10px 24px rgba(35, 167, 116, .4) !important; transform: translateY(-2px) scale(1.06); }
.chip2.wrong { background: #FDE8E4 !important; color: #C4473A !important; animation: shake2 300ms ease-in-out; }
.chip2:disabled { cursor: default; }
@keyframes shake2 { 20%, 60% { translate: -6px 0; } 40%, 80% { translate: 6px 0; } }
.game .gsay { margin: 0; min-height: 40px; font: 500 14px/20px var(--font); color: var(--ink2); }
.game .gsay b { color: var(--ink); }
.game .gsay.ok b { color: #1E8A5E; }
.game .gsay.no b { color: #C4473A; }
.blunt { margin: 0; font: 600 15px/21px var(--font); color: var(--ink2); }
.blunt .tag { display: inline-block; margin-right: 6px; padding: 2px 8px; border-radius: 6px; background: #FDE3DD; color: #B3382B; font: 800 11px/16px var(--font); letter-spacing: .05em; text-transform: uppercase; vertical-align: 1px; }
.chip2:focus-visible, .tile:focus-visible, .game .hear:focus-visible { outline: none; }
.line2 { min-height: 64px; display: flex; flex-wrap: wrap; align-content: flex-start; gap: 6px; padding: 9px; border-radius: 14px; background: rgba(255, 255, 255, .55); box-shadow: inset 0 0 0 1.5px rgba(22, 33, 62, .14); transition: box-shadow 200ms, background 200ms; }
.line2.empty::before { content: attr(data-empty); align-self: center; padding-left: 6px; font: 500 14px/20px var(--font); color: var(--ink2); }
.line2.right { background: #E4F7EE; box-shadow: inset 0 0 0 2px #43D19A; }
.line2.wrong { animation: shake2 300ms ease-in-out; box-shadow: inset 0 0 0 2px var(--coral); }
.pool { display: flex; flex-wrap: wrap; gap: 6px; min-height: 40px; }
.tile { height: 38px; padding: 0 12px; border-radius: 10px; border: 0; background: #fff; color: var(--ink); font: 700 16px/1 var(--font); cursor: pointer; box-shadow: 0 2px 0 rgba(22, 33, 62, .14), inset 0 0 0 1px rgba(22, 33, 62, .1); transition: transform 140ms cubic-bezier(.2, .8, .2, 1), opacity 200ms, background 200ms, color 200ms; }
.tile:hover:not(:disabled) { transform: translateY(-2px); }
.tile.lit { background: var(--teal-strong); color: #fff; }
.line2.right .tile { background: #fff; }
.line2.right .tile.lit { background: #23A774; color: #fff; }
.tile:disabled { cursor: default; }
.bigword { position: absolute; z-index: 4; top: 112px; right: 34px; left: 420px; min-height: 240px; padding: 28px 24px 22px; border-radius: 24px; display: grid; justify-items: center; align-content: center; gap: 14px; background: rgba(255, 255, 255, .7); -webkit-backdrop-filter: blur(24px) saturate(1.6); backdrop-filter: blur(24px) saturate(1.6); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .85), 0 24px 60px rgba(8, 12, 40, .3); pointer-events: none; }
.bigword .bw-k { font: 800 12px/16px var(--font); letter-spacing: .14em; text-transform: uppercase; color: var(--ink2); }
.bigword .bw { display: flex; align-items: baseline; justify-content: center; flex-wrap: wrap; gap: 0 4px; font: 800 76px/1.05 var(--font); color: var(--ink); letter-spacing: -.01em; }
.bigword .bw.pair { gap: 0 26px; font-size: 64px; }
.bigword .bw .sep { color: rgba(22, 33, 62, .22); font-weight: 600; }
.bigword .bw .or { align-self: center; font: 700 22px/1 var(--font); color: var(--ink2); text-transform: uppercase; letter-spacing: .1em; }
.bigword .bw span.part { display: inline-block; transition: color 250ms, transform 300ms cubic-bezier(.34, 1.56, .64, 1); }
.bigword .bw span.part.hit { color: #23A774; transform: translateY(-6px) scale(1.22); animation: bounce 900ms cubic-bezier(.34, 1.56, .64, 1) 1; }
.bigword .bw span.part.hit.silent { color: #C4473A; text-decoration: line-through; text-decoration-thickness: 6px; }
.bigword .bw.dim span.part:not(.hit) { color: rgba(22, 33, 62, .3); }
.bigword .wave3 { display: flex; align-items: center; gap: 5px; height: 34px; }
.bigword .wave3 i { width: 6px; height: 8px; border-radius: 3px; background: var(--teal); opacity: .35; }
.bigword.listening .wave3 i { opacity: 1; animation: eq 700ms ease-in-out infinite; }
.bigword .wave3 i:nth-child(2n) { animation-delay: .12s; } .bigword .wave3 i:nth-child(3n) { animation-delay: .25s; } .bigword .wave3 i:nth-child(5n) { animation-delay: .4s; }
@keyframes eq { 0%, 100% { height: 8px; } 50% { height: 32px; } }
@keyframes bounce { 0% { transform: none; } 40% { transform: translateY(-16px) scale(1.3); } 70% { transform: translateY(-3px) scale(1.18); } 100% { transform: translateY(-6px) scale(1.22); } }
@media (prefers-reduced-motion: reduce) { .chip2.wrong, .line2.wrong { animation: none; } .game .hear.playing { animation: none; } .bigword .bw span.part.hit, .bigword.listening .wave3 i { animation: none; } }
`;

const SPEAKER = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8v4h3l4 3.5v-11L6 8H3z"/><path d="M13 7.5a3.5 3.5 0 0 1 0 5M15.2 5.3a6.6 6.6 0 0 1 0 9.4"/></svg>';
const rich = (s: string) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');

export interface GameHandlers {
  /** Points won at an element (they rise from it), a right answer counted in the run. */
  award(points: number, at?: HTMLElement | null): void;
  /** A wrong answer: the run of right answers ends. */
  miss(): void;
  /** Every round or sentence done. */
  gamesDone(): void;
}

/** The games of one step. */
export class StepGames {
  private root: HTMLElement | null = null;
  private at = 0;
  private pick = 0;
  private timer = 0;
  private disposed = false;
  private began = false;

  /** The round's word (or its two choices) large over the picture, its right part lit once answered. */
  private big: HTMLElement | null = null;

  constructor(private readonly lesson: Lesson, readonly step: Step, private readonly on: GameHandlers, private readonly voice: Voice | null, private readonly passed: boolean, private readonly state: State, private readonly view?: HTMLElement) {
    if (step.rounds?.length && view && lesson.chrome === 'immersive') { this.big = h('div', { class: 'bigword', 'aria-hidden': 'true' }); view.append(this.big); }
  }
  /** The big card for the round shown: the word's parts joined (dots between), or its choices with an "or". */
  private showBig() {
    const big = this.big, rounds = this.step.rounds!;
    if (!big) return;
    if (this.passed || this.at >= rounds.length) { big.innerHTML = `<span class="bw-k">Sound check</span><div class="bw dim"><span class="part hit">✓</span></div>`; return; }
    const r = rounds[this.at], word = !!r.word;
    const parts = r.chips.map((c, i) => `<span class="part" data-i="${i}">${esc(c)}</span>`).join(word ? '<span class="sep">·</span>' : '<span class="or">or</span>');
    big.innerHTML = `<span class="bw-k">${word ? 'Listen to the word' : 'Which did you hear?'}</span><div class="bw${word ? '' : ' pair'}">${parts}</div><div class="wave3">${'<i></i>'.repeat(11)}</div>`;
  }

  /** The game's card for the panel (none when the step has no game). */
  panelWidgets(): HTMLElement[] {
    if (this.step.rounds?.length) { this.root = h('div', { class: 'game', role: 'group', 'aria-label': 'Game' }); this.showRound(); return [this.root]; }
    if (this.step.build?.length) { this.root = h('div', { class: 'game', role: 'group', 'aria-label': 'Build the sentence' }); this.showBuild(); return [this.root]; }
    return [];
  }
  /** The camera has arrived: the first round's line is heard. */
  begin() {
    if (this.began || this.disposed) return;
    this.began = true;
    if (this.step.rounds?.length && !this.passed) this.hear();
  }

  private dots(n: number) { return `<span class="dots">${Array.from({ length: n }, (_, i) => `<i class="${i < this.at ? 'ok' : i === this.at ? 'now' : ''}"></i>`).join('')}</span>`; }

  // ---- rounds ----
  private line() { const r = this.step.rounds![this.at], a = r.audio; return Array.isArray(a) ? a[this.pick] : a; }
  private answer() { const r = this.step.rounds![this.at], a = r.answer; return Array.isArray(a) ? a[this.pick] : a; }
  private showRound() {
    const rounds = this.step.rounds!, root = this.root!;
    if (this.passed || this.at >= rounds.length) { this.showBig(); root.innerHTML = `<div class="gtop"><span class="gcount">All ${rounds.length} rounds</span>${this.dotsDone(rounds.length)}</div><p class="gsay ok"><b>All ${rounds.length} done.</b> Listening for the stressed part, a silent letter and the right number is half of understanding announcements.</p>`; return; }
    const r = rounds[this.at];
    this.pick = Array.isArray(r.audio) ? Math.floor(Math.random() * r.audio.length) : 0;
    this.showBig();
    root.innerHTML = `<div class="gtop"><span class="gcount">Round ${this.at + 1} of ${rounds.length}</span>${this.dots(rounds.length)}</div><p class="gq">${rich(r.prompt)}</p>`;
    const hear = h('button', { class: 'hear', type: 'button' }, `${SPEAKER}<span>Listen</span>`);
    hear.onclick = () => this.hear();
    const chips = h('div', { class: `chips${r.word ? ' word' : ''}`, role: 'group', 'aria-label': 'Answers' });
    r.chips.forEach((c, i) => { const b = h('button', { class: 'chip2', type: 'button' }, esc(c)); b.onclick = () => this.tap(i, b, chips); chips.append(b); });
    const say = h('p', { class: 'gsay', 'aria-live': 'polite' });
    root.append(hear, chips, say);
  }
  private dotsDone(n: number) { return `<span class="dots">${'<i class="ok"></i>'.repeat(n)}</span>`; }
  private hear() {
    const btn = this.root?.querySelector<HTMLElement>('.hear');
    btn?.classList.add('playing'); this.big?.classList.add('listening');
    this.voice?.play(this.line(), { end: () => { btn?.classList.remove('playing'); this.big?.classList.remove('listening'); } });
  }
  private tap(i: number, b: HTMLButtonElement, chips: HTMLElement) {
    if (this.disposed) return;
    const r = this.step.rounds![this.at], say = this.root!.querySelector('.gsay')!;
    if (i === this.answer()) {
      b.classList.add('right'); chips.querySelectorAll('button').forEach(x => { (x as HTMLButtonElement).disabled = true; });
      say.className = 'gsay ok'; say.innerHTML = `<b>Right!</b> ${rich(r.explain ?? '')}`;
      const part = this.big?.querySelector<HTMLElement>(`.part[data-i="${i}"]`); this.big?.querySelector('.bw')?.classList.add('dim');
      part?.classList.add('hit'); if (/silent/i.test(r.prompt)) part?.classList.add('silent');
      this.on.award(10, b);
      this.voice?.play(this.line());
      this.timer = setTimeout(() => { this.at++; this.showRound(); if (this.at >= this.step.rounds!.length) this.on.gamesDone(); else this.hear(); }, 1700);
    } else {
      b.classList.remove('wrong'); void b.offsetWidth; b.classList.add('wrong');
      say.className = 'gsay no'; say.innerHTML = `<b>Not that one.</b> Listen again and try another.`;
      this.on.miss();
    }
  }

  // ---- building sentences ----
  private showBuild() {
    const all = this.step.build!, root = this.root!;
    if (this.passed || this.at >= all.length) { root.innerHTML = `<div class="gtop"><span class="gcount">All ${all.length} built</span>${this.dotsDone(all.length)}</div><p class="gsay ok"><b>All polite.</b> “Could I…?”, “I’d like…” and “Can I…?” turn a blunt line into a polite request.</p>`; return; }
    const b = all[this.at];
    root.innerHTML = `<div class="gtop"><span class="gcount">Sentence ${this.at + 1} of ${all.length}</span>${this.dots(all.length)}</div><p class="blunt"><span class="tag">Too blunt</span> “${esc(b.from)}”</p>`;
    const line = h('div', { class: 'line2 empty', 'data-empty': 'Tap the words in order' }), pool = h('div', { class: 'pool' });
    const say = h('p', { class: 'gsay', 'aria-live': 'polite' });
    // the tiles shuffled, the same way each time for one sentence (a seeded shuffle), so a retry finds them where they were
    const tiles = [...b.tiles.map((t, k) => ({ t, k })), ...(b.extra ?? []).map(t => ({ t, k: -1 }))];
    let seed = this.at * 7919 + 17;
    for (let i = tiles.length - 1; i > 0; i--) { seed = (seed * 9301 + 49297) % 233280; const j = Math.floor(seed / 233280 * (i + 1)); [tiles[i], tiles[j]] = [tiles[j], tiles[i]]; }
    const placed: { t: string; k: number; el: HTMLButtonElement }[] = [];
    const check = () => {
      line.classList.toggle('empty', !placed.length);
      if (placed.length !== b.tiles.length) { say.className = 'gsay'; say.textContent = ''; return; }
      if (placed.every((p, i) => p.k === i)) this.built(line, placed.map(p => p.el), say);
      else {
        line.classList.remove('wrong'); void line.offsetWidth; line.classList.add('wrong');
        const first = placed.findIndex((p, i) => p.k !== i);
        say.className = 'gsay no'; say.innerHTML = first === 0 ? `<b>Not quite.</b> Start with “${esc(b.tiles[0])}”.` : `<b>Not quite.</b> After “${esc(b.tiles[first - 1])}” comes another word.`;
        this.on.miss();
      }
    };
    for (const tile of tiles) {
      const el = h('button', { class: 'tile', type: 'button' }, esc(tile.t));
      el.onclick = () => {
        if (line.classList.contains('right')) return;
        const i = placed.findIndex(p => p.el === el);
        if (i >= 0) { placed.splice(i, 1); pool.append(el); }
        else { placed.push({ ...tile, el }); line.append(el); }
        check();
      };
      pool.append(el);
    }
    root.append(line, pool, say);
  }
  /** A sentence built right: its tiles light as its line is heard, then the next. */
  private built(line: HTMLElement, tiles: HTMLButtonElement[], say: HTMLElement) {
    const b = this.step.build![this.at];
    line.classList.add('right'); tiles.forEach(t => { t.disabled = true; });
    this.root!.querySelectorAll<HTMLButtonElement>('.pool .tile').forEach(t => { t.disabled = true; t.style.opacity = '.35'; });
    say.className = 'gsay ok'; say.innerHTML = `<b>Polite!</b> ${rich(b.note ?? '')}`;
    this.on.award(20, line);
    const times = this.voice?.wordTimes(b.audio) ?? [];
    const go = () => { this.timer = setTimeout(() => { this.at++; this.showBuild(); if (this.at >= this.step.build!.length) this.on.gamesDone(); }, 900); };
    if (!this.voice) { go(); return; }
    this.voice.play(b.audio, { tick: t => tiles.forEach((el, i) => { const w = times[i]; el.classList.toggle('lit', !!w && t >= w[0] - .03 && t < w[1] + .1); }), end: () => { tiles.forEach(el => el.classList.remove('lit')); go(); } });
  }

  dispose() { this.disposed = true; clearTimeout(this.timer); this.big?.remove(); }
}
