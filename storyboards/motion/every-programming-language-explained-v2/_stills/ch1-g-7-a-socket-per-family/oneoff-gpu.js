// The GPU: a dark package covered in a grid of thousands of tiny identical cores
function build(p) {
  const g = new THREE.Group(), s = 100;
  g.add(rbox(s, 3, s, P.part, { r: 3, side: P.partSide }));
  const core = __shared('gpucore', () => new THREE.BoxGeometry(1.6, 1, 1.6).translate(0, .5, 0)), n = 40, im = new THREE.InstancedMesh(core, mat(P.blackTop), n * n), m4 = new THREE.Matrix4();
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) im.setMatrixAt(i * n + j, m4.makeTranslation(-s * .42 + i * s * .84 / (n - 1), 3, -s * .42 + j * s * .84 / (n - 1)));
  g.add(im);
  return g;
}
function update() {}