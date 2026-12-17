// The date of the run on a strip of smoked glass at the table's front edge: every character in its own cell, so it never shifts.
function build(p) { const o = new THREE.Group(), g = readout(p.w ?? 620, p.h ?? 130, '', { lean: p.lean ?? .75 }); o.add(g); o.userData.g = g; return o; }
const __MN = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
function update(o, p, ch) {
  const up = ch.up ?? 1; o.visible = up > .01; o.userData.g.userData.mat.opacity = up;
  const d = new Date(Date.UTC(1941, 5, 22) + Math.floor((ch.wk ?? 0) * 7) * 864e5); o.userData.g.userData.text([`${String(d.getUTCDate()).padStart(2, '\u2007')} ${__MN[d.getUTCMonth()]} ${d.getUTCFullYear()}`]);
}
