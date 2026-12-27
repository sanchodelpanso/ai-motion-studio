// The stage's sound, built from timeline.json so it follows the voice: run again after any voice change.
//     node scripts/transformers-apart/stage/make-sound.mjs            writes the effects track and the board's levels
//     … --check [scene id]                                            lists what is keyed, writes nothing
// Effects only, no music: the comments under both reference videos complain about music under the explanation.
// The whooshes are not keyed by hand: every camera move (between scenes and between places of a scene) is read from the
// running stage, so the studio's dev server must be up on 127.0.0.1:5173.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { chromium } from '../../../node_modules/playwright/index.mjs';
import { foley, FAINT, SOFT, FULL, STRONG } from '../../lib/foley.mjs';

const TL = JSON.parse(readFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), 'timeline.json'), 'utf8'));
const F = foley({ board: 'transformers-apart', timeline: TL });   // the effects play as loud as in the AI music video
const { at, key, tap, click, thud, blip, pip, ripple, whoosh, shimmer } = F;
/** One scene's sounds: f(d, S), d('word', n, offset) = when the word is said. */
const scene = (id, f) => f((w, n = 1, k = 0) => at(id, w, n, k), F.scene(id));
const span = (a, b, n, f0, f1, k = SOFT) => { if (a != null && b != null && b > a) ripple(a, n, b - a, f0, f1, k); };   // a run from one moment to another
const each = (ts, f) => ts.forEach((t, i) => { if (t != null) f(t, i); });

// ── the camera's moves ──
{
  const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } }); await p.goto('http://127.0.0.1:5173/scripts/transformers-apart/stage/index.html');
  const moves = await p.evaluate(async () => { for (let i = 0; i < 100 && !window.__stage; i++) await new Promise(r => setTimeout(r, 100)); await window.__stage.ready; return window.__stage.scenes().map(S => { window.__shots = [0]; window.__stage.seek((S.start + S.end) / 2); return [S.id, S.start, S.enter, window.__shots]; }); });
  await b.close();
  for (const [, start, enter, shots] of moves) { if (enter && enter !== 'fade') whoosh(start - .05, 1.1, SOFT); for (const t of shots.slice(1)) whoosh(start + t - .05, 1.1, SOFT); }
}

// ── the hook ──
scene('one-part-out', d => {
  each([d('the', 1), d('Eiffel'), d('Tower'), d('is', 2), d('in'), d('the', 2), d('city'), d('of')], t => tap(t, SOFT));
  blip(d('Paris'), 990, FULL, .18); click(d('switch')); thud(d('answers', 2, .1), SOFT);
  span(d('the', 4), d('end'), 14, 420, 260); each([d('how', 1, -.2), d('pull', 1, -1.4), d('pull', 1, -.8)], t => click(t, SOFT));
  click(d('ChatGPT', 1, -.35), SOFT); for (let i = 0; i < 6; i++) key(d('question', 1, -.1 + i * .08), SOFT); blip(d('answer', 1, -.1), 880, SOFT, .14);
});
// ── what it does ──
scene('next-piece', d => {
  tap(d('predicts', 1)); click(d('adds')); tap(d('predicts', 2)); span(d('it', -1) ?? d('adds'), d('ChatGPT', 1, -.2), 10, 700, 1100, FAINT);
  click(d('ChatGPT', 1, -.3), SOFT); blip(d('answer', 1, -.1), 880, SOFT, .14); thud(d('stop', 1, -.1), SOFT);
});
scene('eight-billion-numbers', d => {
  click(d('open', 1, -.1)); tap(d('Llama')); tap(d('April')); click(d('ChatGPT', 1, -.15), SOFT); click(d('Gemini', 1, -.15), SOFT); thud(d('secret'), SOFT);
  span(d('eight', 1, -.25), d('eight', 1, .7), 26, 500, 1300); click(d('eight', 1, .7)); span(d('dials', 1, -.4), d('dials', 1, 1.2), 18, 700, 1000, FAINT);
});
scene('ten-tokens', d => {
  span(d('cut', 1, -.05), d('cut', 1, .5), 7, 900, 1100); blip(d('hundred', 1, -.2), 990, SOFT, .14); click(d('three', 1, -.1)); each([d('E', 1, -.15), d('iff', 1, -.15), d('el', 1, -.15)], t => tap(t));
  click(d('ten', 1, -.4)); thud(d("can't"), SOFT); tap(d('entry')); thud(d('nothing'), SOFT);
});
scene('place-in-space', d => {
  click(d('swaps', 1, -.1), SOFT); span(d('four', 1, -.1), d('four', 1, 1.2), 24, 600, 1200); tap(d('north', 1, -.1)); tap(d('east', 1, -.1)); blip(d('Paris', 1, -.15), 880, SOFT, .14);
  tap(d('London', 1, -.15), SOFT); tap(d('Rome', 1, -.15), SOFT); tap(d('castle', 1, -.15), SOFT); tap(d('bridge', 1, -.15), SOFT); blip(d('Rome', -1, -.1), 990, FULL, .2);
});
scene('same-tower', d => {
  each([d('Paris', 1, -.4), d('Pisa', 1, -.5), d('computer', 1, -.3)], t => tap(t)); thud(d('blind', 1, -.1), SOFT); span(d('move', 1), d('move', 1, 1.2), 12, 700, 1000, FAINT); blip(d('means', 1), 880, SOFT, .16); click(d('layer', 1, -.1), SOFT); tap(d('attention', 1, -.1)); tap(d('MLP', 1, -.1));
});
scene('one-token-out', d => {
  blip(d('last', 2, -.1), 880, SOFT, .14); span(d('hundred', 1, -.3), d('fits', 1), 40, 500, 1300); click(d('Paris', 1, -.15)); blip(d('ninety-eight', 1, -.1), 990, FULL, .2);
  span(d('hundred', 3, -.2), d('hundred', 3, .4), 6, 600, 900, FAINT); each([...Array(10)].map((_, i) => d('picked', 1, .15 + i * .17)), t => pip(t, 820)); click(d('same', 1, .1), SOFT); click(d('two', 2, .1), SOFT); click(d('attention', 1, -.1), SOFT);
});
// ── attention ──
scene('asking-around', d => {
  each([0, 1, 2, 3].map(i => d('question', 1, -.3 + i * .1)), t => pip(t, 760)); click(d('asks', 1, -.2)); tap(d('query', 1, -.15)); each([0, 1, 2, 3].map(i => d('label', 1, -.35 + i * .12)), t => tap(t, SOFT)); tap(d('key', 1, -.15));
  blip(d('el', 1, -.15), 990, FULL, .18); span(d('checks', 1, -.2), d('checks', 1, 1.2), 8, 700, 900); span(d('numbers', 1, -.6), d('numbers', 1, .4), 8, 700, 900, FAINT); each([0, 1, 2, 3].map(i => d('Multiply', 1, .1 + i * .32)), t => tap(t, SOFT)); click(d('add', 1)); blip(d('big', 1), 880, SOFT, .16);
});
scene('taking-a-share', d => {
  blip(d('seventy-five', 1, -.1), 990, FULL, .18); tap(d('value', 1, -.15)); span(d('takes', 1), d('takes', 1, .9), 10, 700, 1000, FAINT); click(d('adds', 1, -.1)); blip(d('name', -1, -.1), 880, SOFT, .2); tap(d('busy', 1), SOFT); blip(d('ninety-eight', 1, -.1), 990, FULL, .18); click(d('next', 1, -.2), SOFT); blip(d('more', 1), 1100, SOFT, .18);
});
scene('only-back', d => {
  span(d('back', 1, -.1), d('back', 1, .8), 9, 900, 700); thud(d('ahead', 1, -.1), SOFT); tap(d('Ten', 1)); tap(d('forty-five', 1)); span(d('twice', 1, -.1), d('four', 1, .2), 24, 600, 1200); click(d('context', 1, -.15)); thud(d('forgets', 1, -.2), SOFT);
});
scene('thousand-heads', d => {
  each([d('verb', 1, -.3), d('it', 1, -.4)], t => tap(t)); click(d('head', 1, -.15)); span(d('Thirty-two', 2, -.2), d('make', 1, .4), 34, 500, 1300); click(d('make', 1, .5), SOFT); thud(d('switch', 1, -.1), SOFT); blip(d('still', 1), 880, SOFT, .14); thud(d('gone', 1, -.2));
});
scene('attention-off', d => { thud(d('switch', 1), FULL); tap(d('cup', 1, -.3)); span(d('the', 1), d('the', 3, .3), 9, 420, 260); click(d('capital', 1, -.4), SOFT); });
scene('hide-eiffel', d => { thud(d('hide', 1, -.1), SOFT); click(d('Tower', 1, -.15), SOFT); click(d('Girona', 1, -.3)); tap(d('Spain', 1, -.1)); blip(d('Girona', 1), 300, SOFT, .2); });
scene('order-off', d => {
  thud(d("can't", 1, -.1), SOFT); span(d('next', 1), d('next', 1, .8), 8, 500, 400); each([...Array(10)].map((_, i) => d('stamp', 1, -.2 + i * .08)), t => pip(t, 860)); span(d('angle', 1, -.4), d('angle', 1, .8), 10, 700, 1100, FAINT);
  thud(d('switch', 1, -.1)); span(d('writes', 1, .4), d('writes', 1, 2.0), 5, 420, 300);
});
// ── the MLP and the layers ──
scene('mlp-inside', d => {
  click(d('MLP', 1, -.15)); span(d('fourteen', 1, -.2), d('fourteen', 1, 1.3), 34, 600, 1300); each([d('landmark', 1, -.3), d('Europe', 1, -.4), d('Eiffel', 1, -.3)], (t, i) => blip(t, 760 + i * 110, SOFT, .16)); shimmer(d('push', 1, -.1), 1.4, SOFT);
});
scene('where-paris-lives', d => { thud(d('two', 1, -.15), SOFT); thud(d('first', 1, -.1)); thud(d('drops', 1, -.05), STRONG); click(d('back', 1, -.1)); thud(d('last', 1, -.1), SOFT); blip(d('stays', 1), 880, SOFT, .16); shimmer(d('found', 1, -.1), 1.4, SOFT); });
scene('stop-early', d => { span(d('Every', 1), d('lists', 1), 10, 380, 620, FAINT); span(d('ask', 1), d('sixteen', 1), 12, 420, 560); blip(d("isn't", 1), 240, SOFT, .2); tap(d('eighteen', 1, -.1)); tap(d('twenty', 1, -.1)); blip(d('seventy-one', 1), 990, FULL, .2); blip(d('ninety-eight', 1), 1100, SOFT, .2); });
scene('spare-parts', d => { thud(d('twelve', 1, -.2), SOFT); blip(d('still', 1), 880, SOFT, .14); thud(d('eight', 1, -.15), SOFT); span(d('nine', 1, -.1), d('nine', 1, 1.0), 8, 700, 1000); thud(d('two', 1, -.1)); thud(d('falls', 1, -.05), STRONG); });
// ── training ──
scene('guess-and-correct', d => {
  span(d('random', 1, -.3), d('random', 1, .6), 16, 900, 600); click(d('one', 1, -.1), SOFT); tap(d('covered', 1, -.3)); blip(d('guesses', 1, -.1), 260, SOFT, .2); click(d('off', 1, -.3), SOFT); tap(d('number', 1, -.5)); tap(d('loss', 1, -.1));
  tap(d('up', 1, -.1), SOFT); tap(d('down', 1, -.1), SOFT); span(d('all', 2, -.2), d('all', 2, .6), 16, 700, 1100); span(d('fifteen', 1, -.2), d('person', 1, -.2), 40, 600, 1400, FAINT); click(d('eighty-five', 1, -.1)); blip(d('Paris', -1, 0) ?? null, 880, SOFT, .16);
  span(d('settles', 1), d('settles', 1, 1.4), 12, 1100, 700); each([d('questions', 1, -.1), d('labels', 1, -.1), d('heads', 1, -.1), d('checks', 1, -.1)], t => click(t, SOFT));
});
scene('into-an-assistant', d => {
  span(d('only', 1, -1.0), d('OpenAI', 1, -.3), 20, 900, 1000, FAINT); click(d('OpenAI', 1, -.1), SOFT); for (let i = 0; i < 10; i++) key(d('ask', 1, i * .17), SOFT); for (let i = 0; i < 8; i++) key(d('writes', 1, .3 + i * .19), SOFT); each([d('page'), d('exercises')], t => tap(t, SOFT));
  tap(d('write', 1, -.2)); span(d('rank', 1, .1), d('rank', 1, 1.2), 4, 700, 900); each([0, 1, 2, 3].map(i => d('best', 1, i * .13)), t => tap(t, SOFT)); span(d('turns', 1), d('turns', 1, 1.2), 10, 700, 1100); blip(d('prefer', 1, .2), 990, FULL, .2);
});
scene('who-designed-it', d => {
  click(d('attention', 1, -.1), SOFT); click(d('MLP', 1, -.1), SOFT); span(d('reads', 1), d('end', 1, -.2), 8, 700, 480); thud(d('faded', 1, -.3), SOFT); click(d('Dmitry', 1, -.2), SOFT); span(d('look', 1, -.1), d('any', 1), 7, 800, 1100); click(d('attention', 2, -.1));
  span(d('eight', 1, -.2), d('eight', 1, .4), 8, 800, 1000); click(d('Google', 1, -.1), SOFT); blip(d('transformer', 1, -.1), 880, FULL, .2); blip(d('T', 1, -.1), 1100, SOFT, .16); span(d('all', 1, -.1), d('all', 1, .3), 16, 700, 1300); span(d('thousand', 3, -.4), d('thousand', 3, .9), 30, 400, 1200); thud(d('bigger', 1), SOFT);
});
// ── back together ──
scene('back-together', (d, S) => {
  ripple(S.start + .15, 32, 1.2, 400, 900); tap(d('Eight', 1)); span(d('ten', 1, -.2), d('ten', 1, .4), 3, 900, 1100); tap(d('position', 1, -.2)); blip(d('joins', 1), 880, SOFT, .18); blip(d('MLP', 1), 990, SOFT, .18); span(d('passes', 1), d('end', 1), 6, 700, 950);
  click(d('twenty', 1, -.2), SOFT); span(d('hundred', 1, -.3), d('better', 1), 34, 500, 1300, FAINT); shimmer(d('Paris', 1, -.1), 1.8); blip(d('ninety-eight', 1, -.1), 990, FULL, .3);
});
scene('the-close', (d, S) => {
  click(d('ChatGPT', 1, -.3), SOFT); for (let i = 0; i < 6; i++) key(d('question', 1, -.6 + i * .1), SOFT);
  const t0 = d('question', 1, .6), step = (S.end - .7 - t0) / 29; for (let i = 1; i <= 29; i++) pip(t0 + i * step, 760 + 12 * i, SOFT);   // one trip, one token
});

const only = process.argv[process.argv.indexOf('--check') + 1], warnings = F.check(process.argv.includes('--check') ? only : null);
if (!process.argv.includes('--check')) F.write();
