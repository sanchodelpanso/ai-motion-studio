// The date of the run on a porcelain plate at the front edge: digits each in their own cell, so it never shifts.
function build(p) { const o = new THREE.Group(), g = readout(p.w ?? 620, p.h ?? 130, '', { lean: p.lean ?? .75 }); o.add(g); o.userData.g = g; return o; }
const __MN = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];
function update(o, p, ch) {
  const up = ch.up ?? 1; o.visible = up > .01; o.userData.g.userData.mat.opacity = up;
  const d = new Date(Date.UTC(1941, 5, 22) + Math.floor((ch.wk ?? 0) * 7) * 864e5); o.userData.g.userData.text([`${String(d.getUTCDate()).padStart(2, ' ')} ${__MN[d.getUTCMonth()]} ${d.getUTCFullYear()}`]);
}
