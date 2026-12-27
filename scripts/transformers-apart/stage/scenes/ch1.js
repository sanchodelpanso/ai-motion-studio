// S01 one-part-out, the hook: the whole machine answers Paris; one switch goes off and it answers "the. The to the. The to";
// then its parts are named in turn, one is pulled out, and a chat question makes the same trip. Every time is a spoken word's.
import { G, VIEW, WORDS, SW, RED, frame, machine, chips, scoreboard, toggle, lead, hotTag, tag, text, ring, camMix, colX, caseW, clamp, win, io, out, back, lerp } from '../parts.js';
import { alpha, bubble, panel, logoTile, typed, wire } from '../bits.js';

const BROKEN = ['the.', 'The', 'to', 'the.', 'The', 'to']; // the real output with attention off
const PARTS = [['tokens', 960, 1006], ['32 layers', 960, 116], ['scores', 1960, 116]];   // each tag on the thing it names
/** The camera the hook ends on (S02 starts from it). */
export const HOOK_END = { ...VIEW.set, z: VIEW.set.z * 1.022 };
/** The chat beside the machine: q, r = 0..1 typed. */
export function chat(a, q, r) {
  alpha(a, () => {
    panel(G.sbX, G.sbY, G.sbW, 746, { r: 22 }); logoTile('openai', G.sbX + 64, G.sbY + 62, 76, 76, 50); text('ChatGPT', G.sbX + 122, G.sbY + 78, { size: 46, weight: 800, color: '#E8EEFB' });
    if (q > .01) bubble(G.sbX + 96, G.sbY + 170, 420, 148, [typed('Where is the', q * 2), typed('Eiffel Tower?', q * 2 - 1)], { who: 'you', size: 42 });
    if (r > .01) bubble(G.sbX + 44, G.sbY + 410, 430, 148, [typed('It is in Paris,', r * 1.5), typed('France.', r * 3 - 2)], { who: 'ai', size: 42 });
  });
}

function hook(s) {
  const { lt, T, TE, ctx: g } = s, N = G.N;
  const tW = [T('the', 1), T('Eiffel'), T('Tower'), T('is', 2), T('in'), T('the', 2), T('city'), T('of')];
  const tParis = T('Paris'), tSwitch = T('switch'), tSame = T('same'), tAns2 = T('answers', 2), tApart = T('apart'), tOn = tApart - .15, tPull = T('pull'), tBr = T('breaks'), tEnd = T('end'), tGpt = T('ChatGPT') - .35, tQ = T('question') - .1, tA = T('answer') - .15;
  const tB = BROKEN.map((_, i) => lerp(T('the', 4), TE('the', 6) - .25, i / 5));   // all six are out by the end of the spoken answer
  const p1 = -2 + (N + 4) * io(win(lt, tW[7] + .25, tParis - tW[7] - .3)), p2 = -2 + (N + 4) * io(win(lt, tSame + .35, tAns2 - tSame - .45));
  const again = Math.sin(Math.PI * win(lt, tSame - .1, .5)), off = io(win(lt, tSwitch + 1.55, .5)) * (1 - io(win(lt, tOn, .5)));
  // the parts, named bottom to top while the voice says "how each part works"
  const tP = [0, 1, 2].map(i => lerp(T('how') - .2, tPull - .9, i / 2)), leave = 1 - io(win(lt, tGpt - .4, .4)), tagLeave = 1 - io(win(lt, tPull - .1, .4));
  const hot = tP.map((t0, i) => lt >= t0 && lt < (tP[i + 1] ?? tPull - .15) ? 1 : 0), shown = tP.map(t0 => back(win(lt, t0, .3)) * tagLeave);
  // eight layers are pulled out: Paris is lost, and they go back in
  const pull = io(win(lt, tPull, .7)) * (1 - io(win(lt, tEnd, .7))), broke = win(lt, tBr - .1, .3) * (1 - win(lt, tEnd + .1, .3));
  const bar = back(win(lt, tParis + .1, 1.1));
  const br = BROKEN.map((w, i) => typed(w, win(lt, tB[i] - .04, .2))), gone = 1 - io(win(lt, tOn, .5));
  const sw = 1 - back(win(lt, tSwitch - .04, .3)) + back(win(lt, tOn - .1, .3)), swA = back(win(lt, 2.8, .4)) * (1 - io(win(lt, tGpt - .4, .4)));
  // the chat question goes in at the bottom, the answer comes out at the top
  const p3 = -2 + (N + 4) * io(win(lt, tQ + .75, tA - tQ - .5)), chatA = io(win(lt, tGpt, .5));
  // it stands alone in the middle while it powers up, then makes room for its scoreboard and its switch
  const c0 = camMix(VIEW.machine, VIEW.set, io(win(lt, 1.6, 1.3))), wide = io(win(lt, tPull - .3, .8)) * (1 - io(win(lt, tEnd, .8))), c1 = camMix(c0, { x: 1165, y: 520, z: .83 }, wide), cam = { ...c1, z: c1.z * (1 + .022 * clamp(lt / s.dur)) };
  const boot = -3 + 40 * win(lt, .1, 1.9), front = p => p < N + 1.5 && p > -1.5 ? i => Math.exp(-((p - i - .5) ** 2) / 3) : () => 0, f1 = front(p1), f2 = front(p2), f3 = front(p3);
  frame(g, cam, s.t, () => {
    machine({
      t: s.t, hotCase: hot[1], dx: i => i >= 16 && i < 24 ? -250 * pull : 0,
      lit: i => Math.max(.22 * clamp(boot - i), Math.exp(-((boot - i) ** 2) / 7), clamp(p1 - i) * (1 - off), clamp(p2 - i), io(win(lt, tOn + i * .012, .5))),
      front: i => Math.max(f1(i), f2(i), f3(i)),
      // one part switched off in every layer: its band goes dark, a ripple up the stack on "switch"; back on at "apart"
      attOff: i => out(win(lt, tSwitch + .08 + i * .014, .28)) * (1 - out(win(lt, tOn + i * .01, .35))),
    });
    // the sentence, a word at a time as it is said; it flashes when it is given a second time
    chips(WORDS.map(([w, k, span], i) => ({ k, span, text: w, a: win(lt, tW[i] - .05, .22) * (1 - chatA), flash: again })));
    ring(colX(0) - 8, G.chipY - 8, caseW(10) - 16, G.chipH + 16, hot[0], 14);
    // the answer stays, greyed, under the switch-off, so the broken one is read against it
    scoreboard({
      a: io(win(lt, 2.4, .6)) * (1 - chatA), field: win(lt, tParis - .3, .4), win: Math.max(.006, bar * (1 - broke)), bad: broke, ghost: off, name: 'Paris', nameA: clamp(bar * 3), pct: `${Math.round(97.9 * clamp(bar) * (1 - broke))}%`, hot: hot[2],
      lines: [0, 3].map(i => ({ text: br.slice(i, i + 3).filter(Boolean).join(' '), color: RED, a: gone })),
    });
    // the one switch, not yet named, and its lead into the machine
    lead(SW.attention[1], SW.attention[0] - 84, sw, swA);
    toggle(...SW.attention, sw, { a: swA });
    PARTS.forEach(([name, x, y], i) => { if (hot[i]) hotTag(name, x, y, 1); else if (shown[i] > .01) alpha(clamp(shown[i]), () => tag(name, x, y, { size: 34 })); });
    chat(chatA, win(lt, tQ, .5), win(lt, tA, .55));
    const x1 = G.caseX + caseW(10) / 2, up = [[G.sbX + 96, 408], [G.sbX - 22, 408], [G.sbX - 22, 926], [x1, 926], [x1, 838]], dn = [[x1, 160], [x1, 92], [G.sbX - 48, 92], [G.sbX - 48, 648], [G.sbX + 38, 648]];
    wire(up, { a: chatA, p: io(win(lt, tQ + .25, .7)), head: true, lw: 4 }); wire(dn, { a: chatA, p: io(win(lt, tA - .45, .5)), head: true, lw: 4 });
  });
}
export default { 'one-part-out': hook };
