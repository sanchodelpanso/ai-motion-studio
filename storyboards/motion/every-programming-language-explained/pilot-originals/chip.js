// A language's processor chip seated in its socket (board level, 1 unit = 1 mm): a green circuit board 40 across on
// silver gull-wing pins, darker traces and tiny black parts, a raised black die printed in white with the language's
// real logo. small: an edge chip at 0.55 scale. in drops it from 60 above into its socket, landing without a bounce;
// on frames its socket in hot orange; lit frames it in green, replacing the orange as on falls; open lifts the die
// 30 straight up with a soft orange glow beneath; pulse flickers three tiny moves (load, add, store) beside the logo.
function __logoIds(lang) {
  const L = String(lang ?? 'C'), l = L.toLowerCase();
  const slug = l.replace(/\+\+/g, 'pp').replace(/#/g, 'sharp').replace(/[^a-z0-9]+/g, '');
  const ids = [L, l, slug, `logo-${slug}`, `${slug}-logo`, `logo_${slug}`, `${slug}_logo`, `logo:${slug}`];
  if (l === 'c++') ids.push('cplusplus', 'c-plus-plus', 'logo-cplusplus');
  if (l === 'javascript') ids.push('js', 'logo-js');
  if (l === 'typescript') ids.push('ts', 'logo-ts');
  if (l === 'python') ids.push('py', 'logo-py');
  if (l === 'go') ids.push('golang', 'logo-golang');
  return Array.from(new Set(ids));
}
function __pickLogo(ids) {
  for (const id of ids) if (__asset(id)) return id;
  return null;
}
function __num(v, d) { const n = Number(v); return Number.isFinite(n) ? n : d; }

function build(p) {
  const lang = String(p.language ?? 'C'), small = String(p.small ?? 'no') === 'yes';
  const s = 40, seed = 7 + Array.from(lang).reduce((a, ch) => a + ch.charCodeAt(0), 0) % 97;
  const ids = __logoIds(lang), logo = __pickLogo(ids) || ids[0];
  const g = new THREE.Group(), root = new THREE.Group();
  root.scale.setScalar(small ? .55 : 1);
  g.add(root);

  // the chip itself, in a body that drops into the socket
  const body = new THREE.Group();
  const c = chip(s, { label: lang, logo, tint: 'white', pins: 12, seed, die: .52 });
  body.add(c.group);
  root.add(body);
  const u = c.group.userData.chip, ds = u.ds, dieBase = u.lift + u.t;

  // soft orange glow under the die when it lifts: on its underside and on the package beneath it
  const gUnder = new THREE.Mesh(new THREE.PlaneGeometry(ds * .96, ds * .96).rotateX(Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(P.signal), transparent: true, opacity: 0, depthWrite: false, fog: false, side: THREE.DoubleSide }));
  gUnder.material.userData.owner = gUnder.uuid; gUnder.position.y = -.05; gUnder.userData.flat = true; gUnder.visible = false;
  c.die.add(gUnder);
  const gPad = new THREE.Mesh(new THREE.PlaneGeometry(ds * 1.12, ds * 1.12).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(P.signalHot), transparent: true, opacity: 0, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  gPad.material.userData.owner = gPad.uuid; gPad.position.y = dieBase + .06; gPad.userData.flat = true; gPad.visible = false;
  body.add(gPad);

  // the three tiny moves: a thin line beside the logo with three short ticks on it, riding on the die
  const ty = u.dh + .06, lz = ds * .38;
  const line = at(box(ds * .7, .06, ds * .02, P.greyDark), 0, ty, lz);
  c.die.add(line);
  const ticks = [];
  for (let i = 0; i < 3; i++) {
    const t = new THREE.Mesh(__shared('chipTick', () => { const b = new THREE.BoxGeometry(1, 1, 1); b.translate(0, .5, 0); return b; }),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(P.signal), transparent: true, opacity: 0, depthWrite: false, fog: false }));
    t.material.userData.owner = t.uuid;
    t.scale.set(ds * .19, .2, ds * .075);
    t.position.set((i - 1) * ds * .24, ty + .02, lz);
    t.userData.flat = true; t.visible = false;
    c.die.add(t); ticks.push(t);
  }

  // the socket's frames: orange while visited, green once done
  const on = outline(s * 1.24, s * 1.24, s * .055, { col: P.signal, y: .15, opacity: .95 });
  const done = outline(s * 1.2, s * 1.2, s * .045, { col: P.right, y: .12, opacity: .92 });
  on.visible = done.visible = false;
  root.add(on, done);

  g.userData = { c, body, root, on, done, gUnder, gPad, ticks, ids, dieBase, s };
  return g;
}

function update(g, p, ch) {
  const u = g.userData, pr = u.c.print.userData.print, C = ch || {};
  // the logo picture may arrive later, under one of its likely names
  if (!__asset(pr.opt.logo)) { const id = __pickLogo(u.ids); if (id) pr.opt.logo = id; }
  reprint(u.c.print);

  const kin = __num(C.in, 1), kon = __num(C.on, 0), klit = __num(C.lit, 0), kopen = __num(C.open, 0), kp = __num(C.pulse, 0);

  // entrance: drop from 60 above, eased out, no bounce
  settle(u.body, kin, 60, 0);

  // frames: orange grows in and fades in; green replaces it as on falls
  const eo = ease(kon);
  u.on.visible = kon > .001 && kin > .001;
  u.on.material.opacity = .95 * eo;
  u.on.scale.set(1.18 - .18 * eo, 1, 1.18 - .18 * eo);
  const el = ease(klit) * (1 - eo);
  u.done.visible = el > .001 && kin > .001;
  u.done.material.opacity = .92 * el;
  const gs = 1.12 - .12 * ease(klit);
  u.done.scale.set(gs, 1, gs);

  // open: the die lifts 30 straight up, eased both ways, glowing soft orange beneath
  lift(u.c.die, kopen, 30, u.dieBase);
  const eg = eio(kopen);
  u.gUnder.visible = eg > .01; u.gUnder.material.opacity = .7 * eg;
  u.gPad.visible = eg > .01; u.gPad.material.opacity = .45 * eg;

  // pulse: one pass per whole step; load, add, store tick in turn, then fade — never bright or fast
  const f = kp > 0 ? kp - Math.floor(kp) : 0;
  for (let i = 0; i < 3; i++) {
    const a = (f - i * .24) / .4;
    const b = a > 0 && a < 1 ? Math.sin(Math.PI * a) : 0;
    const t = u.ticks[i];
    t.visible = b > .01;
    t.material.opacity = .85 * b;
  }
}
