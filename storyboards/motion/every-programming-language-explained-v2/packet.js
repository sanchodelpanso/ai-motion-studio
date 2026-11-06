// A byte (or a word) on the move: a small dark card lying flat, its bits printed in warm amber, a lit frame round it
const MONO = '"JetBrains Mono", Menlo, monospace';
function build(p) {
  const g = new THREE.Group(), text = String(p.text || '10111000'), W = Math.max(22, text.length * 4.4 + 8), H = 10;
  g.add(rbox(W, 1.4, H, P.part, { r: 1.4, side: P.partSide }));
  const t = printed(W - 3, H - 2, text, { color: P.signalHot, size: 6, weight: 700, font: MONO }); t.position.y = 1.45; g.add(t);
  g.add(outline(W + 1.6, H + 1.6, 1.4, { col: P.signal, y: .2 }));
  g.userData.solid = true;   // words stay readable under the x-ray
  return g;
}
function update() {}
