// close@desk: scenes 46–47 (whole-picture, back-to-one), the close, on the desk as observe@desk left it.
// Plan: docs/ai-app-million-users/plans/46-47-close.md (reviews in renders/ai-app/reviews/close/).
//
//  · Scene 46: a slow pull back from the finished map; each piece hops as the list names it, in the order it came.
//  · Scene 47: a roadmap sheet on the bare paper in front of the desk, struck through; two questions written large in
//    its place; everything that came after launch day goes pale, USERS back to 1.
import { RZ } from './row.mjs';
import { carryFrom, holdNote, kit2 } from './stage.mjs';
import { GATE } from './pirates.mjs';
import { E, VDB } from './vector.mjs';
import { SRV, LB, PHONE2 } from './scale.mjs';
import { LAPZ, CAGE } from './docker.mjs';
import { TRAY, K8S } from './k8s.mjs';
import { RAIL } from './cicd.mjs';
import { PANEL } from './observe.mjs';
import { view, box, DESK as D } from './frame-fit.mjs';

const TEAL = '#5fa3b8', RED = '#c7432e', BAND = '#efe7d6', PENCIL = 'rgba(58,53,48,.8)', PAPER = '#fbfaf6', GHOST = '#e6dfd0';
/** the bare strip in front of the desk: where the sheet lies and the two questions are written */
export const STRIP = { x: 390, z1: 1052, z2: 1182 };

export function build(X) {
  const { T, node, key, S0 } = X, t46 = (w, n = 0) => T('whole-picture', w, n), t47 = (w, n = 0) => T('back-to-one', w, n);
  carryFrom(X, 'observe@desk', { drop: ['hud'] });
  const K = kit2(X), { cam, out, ink, note, hop, show, hide, card, L, hud, status, note0, has, leave } = K;
  const END = X.L, e0 = X.end0.hud ?? {}, BASE = TRAY.h;
  note0([['ERRORS', '', '%', 1, 1]], [['HEALTHY', null, 1]], { users: e0.users ?? 1000000, m1: 0, m1k: 0, state: 0 });
  const gone = (id, t) => { key(id, 'at.sc', t, 1); key(id, 'at.sc', t + .22, .01, 'ein'); hide(id, t + .23); };
  const bump = (id, t, base = 0, h = 26) => { if (has(id)) hop(id, t, h, base); };

  // ── the camera, measured: the whole desk as the last take held it, then a slow pull back until the bare paper in
  // front of the desk is in the frame ──
  const FRONT = [...D.redis, ...D.pg, ...D.s3, ...D.cdn, ...box(E.x, E.z, 65, 75, 112), ...box(VDB.x, VDB.z, 84, 84, 134), ...D.names, [1100, 0, 620], [1480, 0, 620], [900, 0, 856], [980, 0, 856], [200, 0, 760], [1500, 0, 760]];
  const ROW = [...D.who, ...D.allowed, ...D.dial, ...box(442, 55, 150, 40, 110), ...D.belt, ...D.w1, ...D.w2, [1250, 0, -476], [1410, 0, -476]];
  const TEAM = [...box(-250, LAPZ, 305, 64, 126), [-575, 0, 600], [-575, 0, 948], [285, 0, 948]];
  const pane = ([x, z, , w, h]) => [[x - w / 2, 0, z + 30], [x + w / 2, 0, z + 30], [x - w / 2, h, z - 80], [x + w / 2, h, z - 80]];
  const DESK = [...box(PHONE2, 0, 90, 180, 9), [PHONE2 - 70, 0, 226], ...box(LB.x, LB.z, 75, 59, 114), ...ROW, ...FRONT, ...TEAM, ...box(CAGE.x, CAGE.z, 125, 215, 205), ...box(K8S.x, K8S.z, 88, 88, 345), [-540, 0, -580], ...pane(PANEL.metrics), ...pane(PANEL.logs), ...pane(PANEL.traces)];
  const V = { f: view([...DESK, [-460, 0, STRIP.z2 + 150], [1240, 0, STRIP.z2 + 150]], [], { pitch: 40 }) };
  for (const [k, v] of Object.entries(V)) console.log(`  view ${k}: ${JSON.stringify(v.o)} margin ${Math.round(v.m * 960)} px${v.m < 0 ? '  ← CUTS SOMETHING' : ''}`);
  const drift = (o, k = .99) => [o[0] + 2, o[1], o[2], o[3], o[4], Math.round(o[5] * k), o[6]];
  cam(.3, X.valueAt('camera', 'orbit', 0)); cam(6.4, V.f.o, 'eout'); cam(END, drift(V.f.o, .988));

  // ── the stream runs to the end ──
  const HEAD = [[PHONE2 + 100, RZ], [LB.x, RZ], [GATE.who, RZ], [GATE.allowed, RZ], [262, RZ]];
  const lap = (id, t, i, dur) => { const run = dur * .8; key(id, 'at.a', t - .01, 0); key(id, 'at.a', t, 1); key(id, 'at.sc', t, .001); key(id, 'at.sc', t + .08, 1, 'eout'); key(id, 'at.y', t, 0);
    const len = HEAD.slice(1).map((q, k) => Math.hypot(q[0] - HEAD[k][0], q[1] - HEAD[k][1])), tot = len.reduce((a, b) => a + b, 0); let acc = 0; key(id, 'at.x', t, HEAD[0][0]); key(id, 'at.z', t, HEAD[0][1]);
    HEAD.slice(1).forEach((q, k) => { acc += len[k]; key(id, 'at.x', t + run * acc / tot, q[0]); key(id, 'at.z', t + run * acc / tot, q[1]); });
    const a = t + run, b = t + dur; key(id, 'at.y', a, 0); key(id, 'at.y', (a + b) / 2, 150, 'eout'); key(id, 'at.y', b, 112, 'ein'); key(id, 'at.x', b, SRV[i], 'eio'); key(id, 'at.z', b, RZ); key(id, 'at.a', b, 1); key(id, 'at.a', b + .01, 0); };
  { const NB = 16; let n = 0; for (let i = 0; i < NB; i++) { const id = `rq-${i}`; node({ id, type: 'bead', about: 'A request through the load balancer into one of the servers.', at: { x: -160, y: 0, z: RZ, a: 0, sc: .001 }, params: { r: 14, color: TEAL, band: BAND } }); key(id, 'at.a', 0, 0); key(id, 'at.sc', 0, .001); }
    for (let t = .3; t < END - 2.35; t += .34) { lap(`rq-${n % NB}`, +t.toFixed(3), n % 4, 2.3); n++; } }

  // ═════════ scene 46 · the whole picture ═════════
  [0, 1, 2, 3, 4].forEach(i => { if (has(`pin-${i}`)) gone(`pin-${i}`, .3 + i * .1); }); if (has('tag-gpu12')) gone('tag-gpu12', .5);
  // each piece answers to its name, in the order it came
  const panelPulse = (id, t) => { if (!has(id)) return; key(id, 'rise', t, 1); key(id, 'rise', t + .16, 1.1, 'eout'); key(id, 'rise', t + .4, 1, 'eio'); };
  { const t = t46('frameworks'); SRV.forEach((x, i) => { bump(`srv-${i + 1}`, t + i * .1, BASE); bump(`crate-${i + 1}`, t + i * .1, BASE); bump(`srv-n-${i + 1}`, t + i * .1, 84 + BASE); }); }
  bump('pg', t46('relational')); bump('s3', t46('object')); bump('who', t46('auth')); bump('allowed', t46('auth') + .12); bump('belt', t46('message'), 0, 12); bump('redis', t46('redis')); bump('cdn', t46('cdns'));
  bump('prism', t46('embeddings')); bump('hex', t46('vector')); bump('lb', t46('reverse'));
  { const t = t46('docker'); SRV.forEach((x, i) => { bump(`crate-${i + 1}`, t + i * .08, BASE, 20); bump(`srv-${i + 1}`, t + i * .08, BASE, 20); bump(`srv-n-${i + 1}`, t + i * .08, 84 + BASE, 20); }); bump('image', t + .1); if (has('image-lbl')) bump('image-lbl', t + .1, X.valueAt('image-lbl', 'at.y', 0) ?? 91.8); }
  bump('k8s', t46('kubernetes')); bump('tray', t46('cloud'), 0, 10); bump('car', t46('c-i'), RAIL.y, 26); bump('rail', t46('c-i') + .1, 0, 10);
  ['p-met', 'p-log', 'p-trc'].forEach((id, i) => panelPulse(id, t46('observability') + i * .14));

  // ═════════ scene 47 · back to one ═════════
  const tNext = t47('next'), tRoad = t47('roadmap'), tStop = t47('stop'), tFifty = t47('fifty'), tStart = t47('start'), tWhat = t47('what'), tDo = t47('do', 1), tYet = t47('yet');
  // a backend roadmap: a sheet of names on the bare paper
  card('sheet', 'A paper sheet on the bare paper in front of the desk: BACKEND ROADMAP, fifty tools, rows of their names.', { w: 700, d: 268, color: PAPER, lines: [L('BACKEND ROADMAP', 40, .15, { face: 'strong' }), L('50 tools · 12 categories', 26, .32), L('Docker · Kubernetes · Redis · Kafka · NGINX · Postgres', 21, .5), L('Terraform · Jenkins · GraphQL · gRPC · Elasticsearch', 21, .63), L('RabbitMQ · MongoDB · Istio · Helm · Ansible · Envoy', 21, .76), L('Prometheus · Grafana · Sentry · Vault · Consul · …', 21, .89)] }, STRIP.x, 1116, tRoad - .7, { rot: -.012 });
  // the wrong question
  ink('strike', 'A red marker stroke across the sheet.', [[STRIP.x - 320, 1016], [STRIP.x - 100, 1080], [STRIP.x + 110, 1150], [STRIP.x + 320, 1214]], tStop + .1, .6, { col: RED, w: 12, head: 0, plain: 1, y: 3 });
  { const t = tFifty + .2; leave('sheet', t, { dz: 520, dur: .6 }); out('strike', 'draw', t - .05, t + .25); }
  // two better questions, on two pencil rules
  ink('rule-1', 'A pencil rule across the bare paper: the first question\'s line.', [[STRIP.x - 760, STRIP.z1 + 58], [STRIP.x, STRIP.z1 + 61], [STRIP.x + 760, STRIP.z1 + 57]], tStart + .2, .6, { w: 3, head: 0, col: PENCIL, plain: 1 });
  ink('rule-2', 'The second question\'s line.', [[STRIP.x - 760, STRIP.z2 + 58], [STRIP.x, STRIP.z2 + 61], [STRIP.x + 760, STRIP.z2 + 57]], t47('two') + .1, .6, { w: 3, head: 0, col: PENCIL, plain: 1 });
  note('q1', 'The first question, written large in pen.', 'What problem breaks without this tool?', STRIP.x, STRIP.z1, tWhat - .1, { px: 86, w: 2000, dur: 1.4 });
  note('q2', 'The second question, written large in pen.', 'Do I actually have that problem yet?', STRIP.x, STRIP.z2, tDo - .1, { px: 86, w: 2000, dur: 1.4 });
  // back to one: everything that came after launch day goes pale
  const KEEP = new Set(['srv-1', 'crate-1', 'pg', 's3']);
  { const clays = X.I.filter(n => n.type === 'clay' && !KEEP.has(n.id)).sort((a, b) => (a.at?.z ?? 0) - (b.at?.z ?? 0)); clays.forEach((n, i) => { n.params = { ...n.params, dimCol: GHOST }; const t = tDo + .1 + i / clays.length * .85; key(n.id, 'dim', 0, 0); key(n.id, 'dim', t, 0); key(n.id, 'dim', t + .35, 1, 'eio'); }); }
  if (has('tile')) { const n = X.I.find(q => q.id === 'tile'); n.params = { ...n.params }; key('tile', 'dim', 0, 0); key('tile', 'dim', tDo + .6, 0); key('tile', 'dim', tDo + 1.0, 1, 'eio'); }
  hud('users', [[tDo, 1, 1.3]]);
  for (const id of ['srv-1', 'pg', 's3']) { bump(id, tDo + 1.25, id === 'srv-1' ? BASE : 0, 14); } bump('phone', tDo + 1.25, 0, 8);

  holdNote(X, 'hud', 0, END);
  return 'close@desk (scripts/ai-app/close.mjs): scenes 46–47: a slow pull back from the finished map, each piece hopping as the list names it (servers, Postgres, storage, the gate, the belt, Redis, the CDN, the prism and the hexagon, the load balancer, the crates and the image, Kubernetes, the tray, the carriage, the three panels); a roadmap sheet on the bare paper in front of the desk, struck through and gone; two questions written large: What breaks without this tool? Do I have that problem yet?; every piece that came after launch day pale, USERS back to 1.';
}
