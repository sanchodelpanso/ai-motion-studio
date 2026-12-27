// The flip clock (cut 3): MONTH YEAR on a dark card board raised on a stand, the card dipping as each month turns over
// (it flickers when the run goes fast), and a small mode plate under it (params.modes, channel mode picks one:
// e.g. ['', '▶ PLAY', '◀◀ REWIND', '▶▶ 4×', '❚❚ PAUSE']). Channel ym: year + month / 12; or params.start + channel m.
const __MON = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];
function build(p) {
  const o = new THREE.Group(), W = p.w ?? 420, Hh = p.h ?? 120, lift = p.lift ?? 0;
  const post = new THREE.Mesh(boxUV(box(18, lift + Hh / 2, 18, 0, (lift + Hh / 2) / 2, -12)), card(P.wall, 1)); post.castShadow = true; o.add(post);
  const foot = new THREE.Mesh(boxUV(box(W * .5, 8, 70, 0, 4, -12)), card(P.wall, 1)); foot.castShadow = foot.receiveShadow = true; o.add(foot);
  const hinge = named(new THREE.Group(), 'flap'); hinge.position.set(0, lift + Hh, 0); o.add(hinge);
  const date = plate(W, Hh, [''], { depth: 6, name: 'date', bg: 'rgba(44,36,30,0.94)', ink: '#f4e6cf' }); date.position.y = -Hh / 2; hinge.add(date);
  const mode = plate(W * .5, Hh * .38, [''], { depth: 3, name: 'mode', bg: 'rgba(238,225,204,0.9)', ink: P.ink });
  // params.side: the mode plate stands right of the date (a scoreboard over the rope), else under it
  if (p.side) mode.position.set(W * .75 + 14, lift + Hh * .5, 4); else mode.position.set(0, lift - Hh * .26, 4); o.add(mode);
  o.userData = { hinge, date, mode };
  return o;
}
function update(o, p, ch) {
  const U = o.userData;
  let ym = ch.ym;   // a calendar track (year + month / 12) wins; otherwise params.start + m
  if (!(ym > 1900)) { const [y0, m0] = (p.start || '2006-03').split('-').map(Number); ym = y0 + (m0 - 1 + (ch.m ?? 0)) / 12; }
  const y = Math.floor(ym + 1e-6), mi = Math.min(11, Math.floor((ym - y) * 12 + 1e-6)), frac = (ym - y) * 12 - mi;
  U.date.userData.text(p.place ? [`${__MON[mi]} ${y}`, p.place] : [`${__MON[mi]} ${y}`]);
  U.hinge.rotation.x = (p.flip ?? 1) * -Math.sin(Math.PI * Math.min(1, Math.max(0, frac) / .22)) * .5 * (frac < .22 ? 1 : 0);
  const M = p.modes || [''], k = Math.max(0, Math.min(M.length - 1, Math.round(ch.mode ?? 0)));
  U.mode.userData.text([M[k]]); U.mode.visible = !!M[k];
}
