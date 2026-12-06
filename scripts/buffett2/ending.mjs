// The video's end, after "Wednesday" (SC 21, autopilot), shared by its take and the music and effects scripts: the
// line runs on and holds; in memory, his photo on a dark sheet, WARREN BUFFETT, 1930 – 2026 (he died on 1 December
// 2026, at 96: docs/buffett/plan.md); down the same dark sheet to like and subscribe, no words, three paper buttons
// pressed in turn; black. (Reviewers, 2026-12-06: the tribute held too briefly, a bright sheet after it jarred.)
// The creator, 2026-12-06: "make video 5 seconds longer with like subscribe (without words) … make video ending a bit
// mention it with music". W is "Wednesday"'s time and L the scene's length, both in scene seconds.
export function ending(W, L) {
  const mem = W + .85, card = L - 3.3, tap = (i) => card + 1.05 + .5 * i;
  return {
    lineEnd: W + .7,                      // the line reaches its end ("Wednesday" ends ~0.5 s after it starts)
    mem, photo: mem + .45, name: mem + .85, years: mem + 1.15,   // the dark sheet slides in; the print lands; the name; the years
    card, taps: [tap(0), tap(1), tap(2)], // down the same sheet to the buttons (1 s); like, subscribe, the bell (0.8 s each)
    flip: .8 * .28,                       // how far into a tap its button flips on (the click)
    black0: L - .5, black1: L - .05,      // the fade to black
  };
}
