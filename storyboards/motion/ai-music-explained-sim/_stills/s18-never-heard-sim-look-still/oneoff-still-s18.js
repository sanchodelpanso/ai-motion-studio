// about: S18 in the Sim look: a map of styles learned from millions of songs; SEA SHANTY and 80S SYNTHPOP are far-apart clusters with nothing between them; the next chip sits between them, pulled both ways at once, the chips before it in a line.
function build(p) {
  const g = new THREE.Group(), sh = simSheet(1600, 900, __draw, { at: [0, 0], order: 20, state: null });
  g.add(sh); g.userData.sh = sh;
  return g;
}
function update(o) { simRedraw(o.userData.sh, { v: 1 }); }
function __draw(c, s) {
  // the styles: clusters of songs (each dot a song)
  const clusters = [
    { name: 'SEA SHANTY', at: [330, 520], r: [180, 150], col: 'green', n: 120, main: true },
    { name: '80S SYNTHPOP', at: [1280, 440], r: [190, 160], col: 'blue', n: 130, main: true },
    { name: 'JAZZ', at: [780, 170], r: [140, 70], col: 'amber', n: 50 },
    { name: 'METAL', at: [1180, 790], r: [150, 60], col: 'grey', n: 46 },
    { name: 'CLASSICAL', at: [330, 180], r: [130, 60], col: 'amber', n: 40 },
    { name: 'HIP-HOP', at: [680, 800], r: [130, 55], col: 'grey', n: 40 },
  ];
  clusters.forEach((k, i) => {
    simCrowd(c, { ellipse: [...k.at, ...k.r], n: k.n, gap: 21, seed: 40 + i, cols: { [k.col]: 1 }, dots: .55, alpha: k.main ? 1 : .45, s: k.main ? 1 : .85 });
    simTag(c, k.name, k.at[0], k.at[1] + (k.main ? -k.r[1] - 34 : 0), { size: k.main ? 24 : 20, weight: 800, kind: k.main ? 'neutral' : 'neutral', a: k.main ? 1 : .75 });
  });
  // our song's chips so far, and the next one pulled both ways
  const path = [[560, 640], [620, 560], [680, 520], [745, 488]];
  path.forEach(([x, y], i) => simChip(c, x, y, SIM_ROWS[i % 4], { w: 26, a: .5 + i * .12 }));
  const cx = 810, cy = 470;
  simChip(c, cx, cy, 'amber', { w: 40 });
  simReticle(c, cx, cy, 40, { lw: 2.6 });
  simArrow(c, [[cx - 54, cy + 10], [610, 470], [520, 500]], { col: P.greenD, lw: 3.4, head: 12 });
  simArrow(c, [[cx + 54, cy - 6], [960, 440], [1070, 440]], { col: P.blueD, lw: 3.4, head: 12 });
  simLabel(c, ['SWAYING BEAT', 'FOLK TUNE'], 330, 706, { size: 20, align: 'center', col: P.greenD });
  simLabel(c, ['BRIGHT SYNTHS', 'BIG DRUMS'], 1280, 636, { size: 20, align: 'center', col: P.blueD });
}
