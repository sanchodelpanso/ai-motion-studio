// Docker (scenes 33–35, 662.5–740.5 s), take docker@paper: no picture of its own; drawn in the flows' grammar from
// object sheet 03 (laptops, the container): machine (33), shipping (34), image (35). Plan v2.
import { station, P, iso, fit, box, ends, kit, P_ , ENTRY_O } from './stage.mjs';

export function build(X) {
  const { T } = X, key = X.key, K = kit(X), { camera, hold, go, put, show, ramp, to, run, drop, grow, gone, label, unlabel, send, bead, logo, status, settle } = K;
  const t33 = (w, n) => T('my-machine', w, n), t34 = (w, n) => T('containers', w, n), t35 = (w, n) => T('one-image', w, n);
  const END = X.L, PX = 22;
  const at = (name) => { const st = station(name), W = (u, v) => P(st, u * .78, v * .78); return { st, W }; };
  const coin = (id, kind, at, t, o = {}) => { put(id, 'status', o.about ?? `A ${kind} marker.`, at, { kind }, { y: o.y ?? 0 }); key(id, 'in', 0, 0); ramp(id, 'in', t, .3, 0, 1, 'eout'); return id; };
  const sink = (id, ch, t) => { key(id, ch, t, X.valueAt(id, ch, t) ?? 1); key(id, ch, t + .35, 0, 'ein'); };

  // ═════════ scene 33 · it works on my machine (station machine) ═════════
  const A = at('machine'), LAP = [['mac', -470, -40], ['win', -320, 40], ['linux', -170, 120]].map(([os, u, v]) => [os, A.W(u, v)]), SRV = A.W(250, -40), GPU = A.W(430, -200);
  const VA = fit(A.st, [...LAP.flatMap(([, w]) => box(w, 80, 60, 110)), ...box(SRV, 120, 75, 92), ...box(GPU, 40, 80, 170), ...ends('"works on my machine"', A.W(-300, -280), 26, 'stand', 0), ...ends('Ubuntu', A.W(250, 100), PX), ...ends('Python 3.12', A.W(-520, 100), PX), ...ends('CUDA 12.4', A.W(460, -60), PX), A.W(-170, 260)], { pad: .05 }).orbit;
  const VL = fit(A.st, [...LAP.flatMap(([, w]) => box(w, 80, 60, 110)), ...ends('"works on my machine"', A.W(-300, -280), 26, 'stand', 0), ...ends('Python 3.12', A.W(-520, 100), PX), ...box(A.W(-320, 60), 85, 45, 300, 1), A.W(-170, 260)], { pad: .08 }).orbit;
  camera(iso(A.st, 0, 0, ENTRY_O)); go(.05, .9, VL); hold(.9, t33('your') - .3, VL, .95); go(t33('your') - .3, t33('your') + .8, VA); hold(t33('your') + .8, t34('you'), VA, .96);
  // "VibeLens is making real money now"
  put('ph0', 'phone', 'The VibeLens phone: the app making money.', A.W(-320, 60), { screen: 'selfie', stand: true }, { a: 0, rot: 1.0 }); grow('ph0', .15); gone('ph0', t33('hire'));
  label('l-money', '$$$', A.W(-320, -170), t33('real'), { px: 54, face: 'strong', along: 'stand', y: 40, color: P_.tealDeep }); unlabel('l-money', t33('hire'), .4);
  // "you hire three more engineers": three laptops open, a person behind each
  LAP.forEach(([os, w], k) => {
    put(`lap-${os}`, 'laptop', `A ${os} laptop, its lid open.`, w, { os }, { a: 0, rot: Math.PI / 4 }); key(`lap-${os}`, 'open', 0, 0); grow(`lap-${os}`, t33('hire') + k * .2); ramp(`lap-${os}`, 'open', t33('three') + k * .2, .5, 0, 1, 'eout');
    put(`dev-${os}`, 'crowd', 'An engineer: a little ink figure beside the laptop.', [w[0] - 62, w[1] + 62], { kind: 'people', n: 1, rx: 5, rz: 5, seed: 100 + k, scale: 2.8 }); key(`dev-${os}`, 'count', 0, 0); ramp(`dev-${os}`, 'count', t33('engineers') + k * .15, .3, 0, 1);
  });
  // "Weird... it works on my machine"
  label('l-works', '"works on my machine"', A.W(-300, -280), t33('weird'), { px: 26, along: 'stand', y: 0 });
  // "macOS with Python three point twelve"; "Another runs Windows"
  label('l-mac', 'Python 3.12', A.W(-520, 100), t33('python'), { px: PX }); ramp('lap-mac', 'ok', t33('macos'), .3, 0, 1);
  label('l-win', 'Windows', A.W(-330, 170), t33('windows'), { px: PX }); ramp('lap-win', 'ok', t33('windows'), .3, 0, 1);
  // "Your production API servers run Ubuntu Linux": the server at the right, Ubuntu
  put('srv', 'server', 'A production API server.', SRV, {}, { a: 0 }); grow('srv', t33('production'));
  label('l-ubu', 'Ubuntu', A.W(250, 100), t33('ubuntu'), { px: PX }); logo('lg-ubu', 'logo-ubuntu', 'Ubuntu', 'srv', t33('ubuntu') - .05, t33('every'), { size: 56 });
  // "your AI workers need a razor-specific version of image-processing libraries and GPU drivers"
  put('gpu', 'gpu', 'An AI worker: a tall porcelain slab with a chip.', GPU, { n: 1 }); key('gpu', 'count', 0, 0); ramp('gpu', 'count', t33('ai'), .5, 0, 1, 'eout');
  label('l-cuda', 'CUDA 12.4', GPU, t33('drivers'), { px: PX, along: 'stand', y: 220 });
  // "three hours configuring dependencies by hand turns into a minefield": crosses pop in turn
  label('l-3h', '3 hours a server', A.W(60, 150), t33('three', 2), { px: PX, color: P_.coralDeep });
  [['lap-mac', LAP[0][1]], ['lap-win', LAP[1][1]], ['srv', SRV], ['gpu', GPU]].forEach(([id, w], k) => { coin(`x${k}`, 'fail', id.startsWith('lap') ? [w[0] + 70, w[1] + 70] : w, t33('configuring') + k * .35, { y: id === 'srv' ? 95 : id === 'gpu' ? 180 : 0 }); if (!id.startsWith('lap')) K.rel(`x${k}`, { role: 'mark', of: id, on: id }); if (id.startsWith('lap')) { to(id, 'ok', t33('configuring') + k * .35, 0, .2); ramp(id, 'bad', t33('configuring') + k * .35, .3, 0, 1); } });
  ramp('lap-linux', 'bad', t33('minefield') - .3, .3, 0, 1);
  status('hud-mine', 'STATUS · MINEFIELD', t33('minefield'), t34('you') + .7);

  // ═════════ scene 34 · every box fits every ship (station shipping) ═════════
  const B = at('shipping'), DECK = B.W(-60, 40), TRUCK = B.W(400, 170);
  const VB = fit(B.st, [...box(DECK, 270, 100, 60), ...box(TRUCK, 130, 70, 160), B.W(-60, -330), ...ends('SHIP', B.W(-60, 230), 26), ...ends('TRUCK', B.W(420, 300), 26), ...ends('1950s', B.W(-380, -200), 30, 'stand', 0)], { pad: .05 }).orbit;
  go(t34('you'), t34('you') + 1.0, VB); hold(t34('you') + 1.0, t35('docker') - .1, VB, .96);
  // "You just unlocked Containers, specifically Docker": a container lands, the Docker logo
  put('hero', 'container', 'A shipping container in porcelain, the Docker whale on its side.', B.W(-40, -60), { L: 200 }, { a: 0, rot: Math.PI / 2 }); drop('hero', t34('containers') - .1, { h: 200 });
  logo('lg-docker', 'logo-docker', 'Docker', B.W(-260, -170), t34('docker') - .05, t34('before') + .8, { size: 62 });
  // "Before the shipping container arrived in the nineteen-fifties": it goes; 1950s
  gone('hero', t34('arrived'));
  label('l-1950', '1950s', B.W(-380, -200), t34('before'), { px: 30, face: 'strong', along: 'stand', y: 0 });
  // "loading a cargo ship meant hand-packing loose crates, barrels, and sacks of different shapes": the deck, a jumble
  put('deck', 'block', 'A cargo ship: a long porcelain deck, SHIP on its side.', DECK, { w: 540, h: 26, d: 200, front: 'SHIP', face: 'strong' }, { a: 0 }); grow('deck', t34('loading') - .1);
  label('l-ship', 'SHIP', B.W(-60, 230), t34('ship'), { px: 26, face: 'strong' });
  const JUNK = [['crates', 'block', { w: 60, h: 50, d: 60 }, [-200, 20]], ['crates', 'block', { w: 48, h: 70, d: 40 }, [-120, -10]], ['barrels', 'postgres', { r: 26, h: 20, small: false }, [-30, 30]], ['barrels', 'postgres', { r: 22, h: 18, small: false }, [40, -20]], ['sacks', 'token', { kind: 'bead', color: '#d9d1c0', size: 22 }, [110, 40]], ['sacks', 'token', { kind: 'bead', color: '#d9d1c0', size: 18 }, [170, 0]], ['shapes', 'block', { w: 80, h: 30, d: 50 }, [-260, -40]], ['shapes', 'glasscube', { size: 50 }, [200, 70]]];
  JUNK.forEach(([w, type, params, [u, v]], k) => { const id = `junk${k}`; put(id, type, `Loose cargo of a different shape (${w}).`, B.W(u, v), params, { a: 0, y: 26, rot: k * .4 }); drop(id, t34(w) + (k % 2) * .2, { y: 26, h: 120 }); if (type === 'postgres') key(id, 'rise', 0, 1); });
  // "Containers changed global trade": the jumble sinks; containers drop onto the deck in a row
  JUNK.forEach((_, k) => gone(`junk${k}`, t34('containers', 1) - .3 + k * .03));
  const SLOT = [-200, -60, 80].map(u => B.W(u, 40));
  SLOT.forEach((w, k) => { put(`box${k}`, 'container', 'A shipping container, the same size as every other.', w, { L: 130 }, { a: 0, y: 26, rot: Math.PI / 2, sc: .9 }); drop(`box${k}`, t34('changed') + k * .3, { y: 26, h: 200 }); });
  // "cranes didn't care what was inside": one lifts off; "every box fit every ship and every truck": onto the truck
  put('truck', 'block', 'A truck: a porcelain block, TRUCK on its side.', TRUCK, { w: 250, h: 34, d: 130, front: 'TRUCK', face: 'strong' }, { a: 0 }); grow('truck', t34('cranes') - .2);
  K.rel('box2', { on: 'truck' });
  label('l-truck', 'TRUCK', B.W(420, 300), t34('truck'), { px: 26, face: 'strong' });
  const [bx, bz] = SLOT[2], [tx, tz] = TRUCK;
  key('box2', 'at.y', t34('cranes'), 26); key('box2', 'at.y', t34('cranes') + .9, 230, 'eio');
  key('box2', 'at.x', t34('care'), bx); key('box2', 'at.z', t34('care'), bz); key('box2', 'at.x', t34('every') + .2, tx, 'eio'); key('box2', 'at.z', t34('every') + .2, tz, 'eio');
  key('box2', 'at.y', t34('every') + .2, 230); key('box2', 'at.y', t34('fit') + .3, 34, 'ein');
  status('hud-fit', 'EVERY BOX · EVERY SHIP', t34('fit'), t35('docker') + .6, { color: P_.teal, ink: '#f7f3ea' });

  // ═════════ scene 35 · one sealed image (station image) ═════════
  const C = at('image'), BOX = C.W(-60, -30), FILE = C.W(-440, -60), LAPC = C.W(-430, 230), S1 = C.W(170, 220), S4 = C.W(330, 120), GPC = C.W(470, -40);
  const VC = fit(C.st, [...box(BOX, 90, 120, 120), ...box(FILE, 90, 110, 10), ...box(LAPC, 80, 60, 110), ...box(S1, 60, 60, 110), ...box(S4, 60, 60, 110), ...box(GPC, 40, 80, 170), ...ends('Dockerfile', C.W(-440, -230), 26, 'stand', 0), ...ends('image', C.W(-60, 130), 26), ...ends('laptop · Warsaw', C.W(-430, 350), PX), C.W(470, -330)], { pad: .05 }).orbit;
  const VC1 = fit(C.st, [...box(BOX, 90, 120, 120), ...box(FILE, 130, 130, 10), ...ends('Dockerfile', C.W(-440, -250), 28, 'stand', 0), ...ends('image', C.W(-60, 130), 26)], { pad: .08 }).orbit;
  go(t35('docker') - .1, t35('docker') + .9, VC1); hold(t35('docker') + .9, t35('if') - .2, VC1, .95); go(t35('if') - .2, t35('if') + 1.0, VC); hold(t35('if') + 1.0, END - .9, VC, .97);
  // "Docker does the exact same thing for your backend": the container, doors open
  put('img', 'container', 'The container that will hold the backend.', BOX, { L: 220 }, { a: 0 }); drop('img', t35('docker'), { h: 200 }); key('img', 'open', 0, 0); ramp('img', 'open', t35('bundles') - .3, .6, 0, 1);
  // "a short recipe called a Dockerfile": a paper card with its lines
  put('file', 'block', 'A Dockerfile: a paper card with three short lines.', FILE, { w: 240, h: 6, d: 260, top: 'FROM python:3.12 / COPY . /app / RUN pip install', face: 'code', px: 14 }, { a: 0, rot: -.1 }); grow('file', t35('docker') + .5);
  label('l-file', 'Dockerfile', C.W(-440, -250), t35('recipe'), { px: 28, face: 'strong', along: 'stand', y: 0 });
  // "bundles your code, the exact language runtime, and every picky system library": three tiles slide in
  [['code', 'code'], ['runtime', 'runtime'], ['libs', 'library']].forEach(([s, w], k) => { put(`in${k}`, 'token', `A tile "${s}" packed into the container.`, FILE, { kind: 'request', text: s, w: 74, d: 40 }, { a: 0, y: 8, rot: Math.PI / 4 }); send(`in${k}`, [C.W(-400, -40 + k * 30), C.W(-200, -20), C.W(-60, 60)], t35(w), 1.0); });
  // "into one sealed, immutable package called an image": the doors close; image
  key('img', 'open', t35('sealed') - .1, 1); key('img', 'open', t35('sealed') + .4, 0, 'ein'); ramp('img', 'glow', t35('package'), .4, 0, .6);
  label('l-img', 'image', C.W(-60, 130), t35('image'), { px: 26, face: 'strong', color: P_.tealDeep });
  // "runs on your laptop in Warsaw … server one, server four, and every GPU worker in the cloud": copies land, ticks
  put('lapC', 'laptop', 'A laptop in Warsaw.', LAPC, { os: 'mac' }, { a: 0, rot: Math.PI / 4 }); grow('lapC', t35('laptop') - .3);
  label('l-war', 'laptop · Warsaw', C.W(-430, 350), t35('warsaw'), { px: PX });
  const RUN = [['cp0', [+(LAPC[0] + 95).toFixed(1), +(LAPC[1] - 35).toFixed(1)], t35('laptop'), 0], ['cp1', S1, t35('one', 1), 115], ['cp2', S4, t35('four'), 115], ['cp3', GPC, t35('worker'), 0]];
  put('s1', 'block', 'Server one: a porcelain cube, 1 on its faces.', S1, { w: 110, h: 110, d: 110, front: '1', right: '1', face: 'strong' }, { a: 0 }); grow('s1', t35('server'));
  put('s4', 'block', 'Server four: a porcelain cube, 4 on its faces.', S4, { w: 110, h: 110, d: 110, front: '4', right: '4', face: 'strong' }, { a: 0 }); grow('s4', t35('server', 1));
  put('gpc', 'gpu', 'A GPU worker in the cloud.', GPC, { n: 1 }); key('gpc', 'count', 0, 0); ramp('gpc', 'count', t35('gpu') - .2, .5, 0, 1, 'eout');
  RUN.forEach(([id, w, t, y], k) => { put(id, 'container', 'A running copy of the same image: a container.', w, { L: 120 }, { a: 0, sc: .55, y, rot: Math.PI / 2 }); drop(id, t + .1, { y: k === 3 ? 175 : y, h: 160 }); K.healthy([id], t + .5, { t1: END - .4 }); });
  K.name('l-cont', 'container', 'cp0', t35('runs') + .2, { px: 20, side: '+x', gap: -10, color: P_.tealDeep });
  status('hud-same', 'SAME IMAGE · EVERYWHERE', t35('cloud') - .4, END - .3, { color: P_.teal, ink: '#f7f3ea' });
  go(END - .9, END, iso(station('spike'), 0, 0, ENTRY_O));
  settle();
  return 'Docker: works on my machine, every box fits every ship, one sealed image (sheet 03, plan v2).';
}
