// about: S19 in the Sim look: a sea of songs pours into Suno's model; beside it, the real line from Suno's August 2024 answer in court, marked.
function build(p) {
  const g = new THREE.Group(), sh = simSheet(1600, 900, __draw, { at: [0, 0], order: 20, state: null });
  simLoad(sh.userData.sheet, { suno: '/scenes/assets/ai-music/suno-logo.png' });
  g.add(sh); g.userData.sh = sh;
  return g;
}
function update(o) { const sh = o.userData.sh; simRedraw(sh, { n: simLoaded(sh.userData.sheet) }); }
function __draw(c, s, sh) {
  // the sea of songs
  simText(c, 'TENS OF MILLIONS', 340, 190, { size: 34, weight: 800, align: 'center' });
  simCrowd(c, { rect: [100, 240, 480, 560], n: 540, gap: 19, seed: 51, s: .82 });
  // pouring into the model
  for (let k = 0; k < 5; k++) simStream(c, [[560, 300 + k * 80], [640, 420 + k * 20], [700, 470]], { n: 6, spread: 8, seed: 60 + k, s: .82, to: .9 });
  simTile(c, 700, 380, 180, 180, { r: 32, img: simImg(sh, 'suno'), cover: true, pad: 14 });
  simText(c, 'THE MODEL', 790, 600, { size: 20, weight: 700, col: P.mute, align: 'center', track: .6 });
  simDash(c, 960, 150, 960, 790);
  // the answer in court
  simDoc(c, 1010, 250, 480, 430, {
    caption: 'UMG v. SUNO · ANSWER · AUG 1, 2024', title: ['DEFENDANT SUNO, INC.’S', 'ANSWER'], titleSize: 22,
    quote: ['“…tens of millions of', 'recordings… essentially all', 'music files of reasonable', 'quality that are accessible', 'on the open Internet…”'], quoteSize: 22, lines: 3,
  });
  simLead(c, [[1000, 420], [930, 440], [892, 460]], { upto: 0 });
}
