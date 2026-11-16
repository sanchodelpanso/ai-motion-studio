// The AI racks at the right end of the table: a wall of charcoal server racks (each 120 mm wide, 440 tall, 200 deep: a
// 72-chip rack at about a fifth of life size), every rack holding eighteen compute trays and nine switch trays behind
// fine grilles, tiny status lamps blinking. params.count racks side by side, params.gap between them. Channels: n how
// many stand (they rise into place one after another, 0 → count), lit (the lamps, 0 → 1), blink (how busy they look),
// eat (wafers taken in: the slot in the first rack glows as one goes in, from the clock).
const RW = 120, RH = 440, RD = 200;
function __grille() {
  return DS.shared('rackGrille', () => {
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 512; const x = cv.getContext('2d');
    x.fillStyle = '#1b1d21'; x.fillRect(0, 0, 128, 512);
    for (let i = 0; i < 27; i++) {
      const y = 14 + i * 18.4, sw = i >= 9 && i < 18 && i % 3 === 1;
      x.fillStyle = sw ? '#26292e' : '#202328'; x.fillRect(6, y, 116, 15);
      x.fillStyle = 'rgba(0,0,0,.55)'; for (let j = 0; j < 26; j++) x.fillRect(10 + j * 4.2, y + 3, 2, 9);
    }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  });
}
function build(p) {
  const count = Math.max(1, Number(p.count) || 8), gap = Number(p.gap) || 12, o = new THREE.Group(), racks = [];
  const W = count * RW + (count - 1) * gap;
  const front = new THREE.MeshStandardMaterial({ map: __grille(), roughness: .55, metalness: .3 });
  const lampGeo = DS.shared('rackLamp', () => new THREE.BoxGeometry(2.4, 2.4, 1));
  for (let i = 0; i < count; i++) {
    const r = DS.named(new THREE.Group(), `rack-${i + 1}`); r.position.x = -W / 2 + RW / 2 + i * (RW + gap); o.add(r);
    const cab = DS.rbox(RW, RH, RD, 'oven', { r: 4, bevel: 1.5 }); r.add(cab);
    const fp = new THREE.Mesh(new THREE.PlaneGeometry(RW - 12, RH - 24), front); fp.position.set(0, RH / 2, RD / 2 + .6); r.add(fp);
    // the lamps: one or two at the left of each tray
    const lamps = new THREE.InstancedMesh(lampGeo, new THREE.MeshStandardMaterial({ color: '#fff3d6', emissive: '#ffe2a8', emissiveIntensity: 1 }), 27);
    const m = new THREE.Matrix4();
    for (let j = 0; j < 27; j++) lamps.setMatrixAt(j, m.makeTranslation(-RW / 2 + 12, 12 + (RH - 24) - (14 + j * 18.4 + 7.5) * (RH - 24) / 512, RD / 2 + 1.2));
    lamps.castShadow = false; r.add(DS.named(lamps, `rack-lamps-${i + 1}`));
    racks.push({ r, lamps, seed: i * 7.3 });
  }
  o.userData.k = { racks, count };
  return o;
}
function update(o, p, ch, x) {
  const k = o.userData.k, n = ch.n ?? k.count, lit = DS.clamp01(ch.lit ?? 1), busy = DS.clamp01(ch.blink ?? .5), t = x?.t ?? 0;
  k.racks.forEach((q, i) => {
    const f = DS.clamp01(n - i), e = DS.ease.out(f);
    q.r.visible = f > .001; q.r.position.y = -(1 - e) * 60; q.r.scale.y = Math.max(.001, .4 + .6 * e);
    const on = lit * (.55 + .45 * Math.sin(t * (2 + busy * 9) + q.seed * 3.1) * busy);
    q.lamps.material.emissiveIntensity = .2 + 1.6 * Math.max(0, on);
  });
}
