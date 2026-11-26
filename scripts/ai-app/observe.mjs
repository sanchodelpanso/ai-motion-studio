// observe@desk: scenes 43–45 (all-green, three-pillars, the-trace), the observability chapter, on the desk as
// cicd@desk left it. Plan: docs/ai-app-million-users/plans/43-45-observe.md (reviews in renders/ai-app/reviews/observe/).
//
//  · Scene 43: one million users, every piece ticked green, and complaints all the same; a request lost somewhere;
//    three suspects ringed in pencil; the note with nothing to read.
//  · Scene 44: observability into the last roadmap square, the row cleared; METRICS rises (a line under a red 1% line,
//    then over it: an alert to the laptops); LOGS rises (rows typed, one red: gpu-12).
//  · Scene 45: TRACES rises; one banded request followed hop by hop, a pin left on each piece and a bar drawn for each;
//    the slow hop red; the cause; a fix through the line; the error line back to zero; a mug.
import { RZ } from './row.mjs';
import { clayParams } from './desk.mjs';
import { carryFrom, holdNote, kit2 } from './stage.mjs';
import { GATE } from './pirates.mjs';
import { E, VDB } from './vector.mjs';
import { SRV, LB, PHONE2 } from './scale.mjs';
import { LAP, LAPZ, CAGE } from './docker.mjs';
import { TRAY, K8S } from './k8s.mjs';
import { RAIL, STN, GIT } from './cicd.mjs';
import { view, box, DESK as D } from './frame-fit.mjs';

const TEAL = '#5fa3b8', RED = '#c7432e', BAND = '#efe7d6', PENCIL = 'rgba(58,53,48,.8)', PAPER = '#fbfaf6';
/** the three glass panels at the back (x, z, the turn toward the middle) */
export const PANEL = { w: 400, h: 250, metrics: [-345, -400, .2, 400, 250], logs: [62, -440, 0, 330, 215], traces: [736, -400, -.2, 400, 250] };

export function build(X) {
  const { T, node, key, S0 } = X, t43 = (w, n = 0) => T('all-green', w, n), t44 = (w, n = 0) => T('three-pillars', w, n), t45 = (w, n = 0) => T('the-trace', w, n);
  carryFrom(X, 'cicd@desk', { drop: ['hud'] });
  const K = kit2(X), { cam, out, ink, note, hop, show, hide, card, L, clay, thud, say, unsay, ring, hud, status, note0, has } = K;
  const END = X.L, e0 = X.end0.hud ?? {}, s44 = S0('three-pillars'), s45 = S0('the-trace'), BASE = TRAY.h, KT = 250, LOAD = 60;
  note0([['ERRORS', '', '%', 1, 1], ['ERRORS', '', '', null, 0, '— —']], [['HEALTHY', null, 1], ['NO DATA', '#b9b6ae', '#8e8b84'], ['ALERT', '#e0775f', '#a8503c'], ['TRACING', '#e0775f', '#a8503c'], ['HEALTHY', null, 1]], { users: e0.users ?? 800000, m1: e0.m1 ?? .1, m1k: 0, state: 0 });
  const M = { k: 0, v: e0.m1 ?? .1 };
  const metric = (t, k, v) => { key('hud', 'm1k', t - .02, M.k); key('hud', 'm1k', t, k); key('hud', 'm1', t - .02, M.v); key('hud', 'm1', t, v); M.k = k; M.v = v; };
  const mto = (t, v, dur = .7) => { key('hud', 'm1', t, M.v); key('hud', 'm1', t + dur, v, 'eio'); M.v = v; };
  const gone = (id, t) => { key(id, 'at.sc', t, 1); key(id, 'at.sc', t + .22, .01, 'ein'); hide(id, t + .23); };
  const P = new Map(), put = (id, x, y, z) => P.set(id, [x, y, z]);
  const arc = (id, t, x, y, z, dur = .5, h = 110) => { const [x0, y0, z0] = P.get(id); key(id, 'at.x', t, x0); key(id, 'at.x', t + dur, x, 'eio'); key(id, 'at.z', t, z0); key(id, 'at.z', t + dur, z, 'eio'); key(id, 'at.y', t, y0); key(id, 'at.y', t + dur / 2, Math.max(y0, y) + h, 'eout'); key(id, 'at.y', t + dur, y, 'ein'); put(id, x, y, z); return t + dur; };
  const slideX = (id, t, x, dur) => { const [x0, y0, z0] = P.get(id); key(id, 'at.x', t, x0); key(id, 'at.x', t + dur, x, 'eio'); put(id, x, y0, z0); return t + dur; };
  const tick = (id, x, y, z, t, size = 50) => { node({ id, type: 'mark', about: 'A sage disc with a white tick: green.', at: { x, y, z }, params: { kind: 'tick', size } }); key(id, 'k', 0, 0); key(id, 'k', t, 0); key(id, 'k', t + .3, 1, 'eout'); };
  const tagC = (id, about, lines, x, z, t, w, d, o = {}) => card(id, about, { w, d, color: PAPER, ...(o.logo && { logo: o.logo, logoAt: o.logoAt ?? [.5, .38, .54] }), lines }, x, z, t - .15, { rot: o.rot ?? 0 });
  const logoCard = (id, logo, label, x, z, t, o = {}) => tagC(id, `${label}'s card: its logo and name.`, [L(label, o.px ?? 20, .83, { face: 'strong' })], x, z, t, o.w ?? 176, o.d ?? 124, { logo, rot: o.rot ?? 0 });
  const bump = (id, t, base = 0, h = 9) => hop(id, t, h, base);
  const kb = (id, t, x, y, z, col = '#f6f3ec') => { node({ id, type: 'bead', about: 'A bead sent by the system itself.', at: { x: K8S.x, y: KT, z: K8S.z, a: 0, sc: .001 }, params: { r: 15, color: col } });
    key(id, 'at.a', t - .01, 0); key(id, 'at.a', t, 1); key(id, 'at.sc', t, .001); key(id, 'at.sc', t + .08, 1, 'eout'); key(id, 'at.x', t, K8S.x); key(id, 'at.x', t + .5, x, 'eio'); key(id, 'at.z', t, K8S.z); key(id, 'at.z', t + .5, z, 'eio'); key(id, 'at.y', t, KT); key(id, 'at.y', t + .25, Math.max(KT, y) + 90, 'eout'); key(id, 'at.y', t + .5, y, 'ein'); key(id, 'at.sc', t + .5, 1); key(id, 'at.sc', t + .6, .001, 'ein'); key(id, 'at.a', t + .6, 1); key(id, 'at.a', t + .61, 0); bump('k8s', t - .25, 0, 9); return t + .5; };

  // ── the camera, measured: the whole desk with the three panels' tops ──
  const FRONT = [...D.redis, ...D.pg, ...D.s3, ...D.cdn, ...box(E.x, E.z, 65, 75, 112), ...box(VDB.x, VDB.z, 84, 84, 134), ...D.names, [1100, 0, 620], [1480, 0, 620], [900, 0, 856], [980, 0, 856], [200, 0, 760], [1500, 0, 760]];
  const ROW = [...D.who, ...D.allowed, ...D.dial, ...box(442, 55, 150, 40, 110), ...D.belt, ...D.w1, ...D.w2, [1250, 0, -476], [1410, 0, -476]];
  const TEAM = [...box(-250, LAPZ, 305, 64, 126), [-575, 0, 600], [-575, 0, 948], [285, 0, 948]];
  const pane = ([x, z, , w, h]) => [[x - w / 2, 0, z + 30], [x + w / 2, 0, z + 30], [x - w / 2, h, z - 80], [x + w / 2, h, z - 80]];
  const V = { w: view([...box(PHONE2, 0, 90, 180, 9), [PHONE2 - 70, 0, 226], ...box(LB.x, LB.z, 75, 59, 114), ...ROW, ...FRONT, ...TEAM, ...box(CAGE.x, CAGE.z, 125, 215, 205), ...box(K8S.x, K8S.z, 88, 88, 345), [-540, 0, -580], ...pane(PANEL.metrics), ...pane(PANEL.logs), ...pane(PANEL.traces)], [], { pitch: 40 }) };
  for (const [k, v] of Object.entries(V)) console.log(`  view ${k}: ${JSON.stringify(v.o)} margin ${Math.round(v.m * 960)} px${v.m < 0 ? '  ← CUTS SOMETHING' : ''}`);
  const drift = (o, k = .99) => [o[0] + 2, o[1], o[2], o[3], o[4], Math.round(o[5] * k), o[6]];
  cam(.4, X.valueAt('camera', 'orbit', 0)); cam(2.6, V.w.o, 'eio'); cam(END, drift(V.w.o, .988));

  // ── the stream: each bead hops from the gate into a server, all take long ──
  const beadN = (id, about, o = {}) => node({ id, type: 'bead', about, at: { x: -160, y: 0, z: RZ, a: 0, sc: .001 }, params: { r: o.r ?? 13, color: o.col ?? TEAL, ...(o.band !== 0 && { band: o.bandCol ?? BAND }), ...(o.to && { to: o.to }) } });
  const HEAD = [[PHONE2 + 100, RZ], [LB.x, RZ], [GATE.who, RZ], [GATE.allowed, RZ], [262, RZ]];
  const lap = (id, t, i, dur, lost) => { const run = dur * .8; key(id, 'at.a', t - .01, 0); key(id, 'at.a', t, 1); key(id, 'at.sc', t, .001); key(id, 'at.sc', t + .08, 1, 'eout'); key(id, 'at.y', t, 0);
    const len = HEAD.slice(1).map((q, k) => Math.hypot(q[0] - HEAD[k][0], q[1] - HEAD[k][1])), tot = len.reduce((a, b) => a + b, 0); let acc = 0; key(id, 'at.x', t, HEAD[0][0]); key(id, 'at.z', t, HEAD[0][1]);
    HEAD.slice(1).forEach((q, k) => { acc += len[k]; key(id, 'at.x', t + run * acc / tot, q[0]); key(id, 'at.z', t + run * acc / tot, q[1]); });
    const a = t + run, b = t + dur; key(id, 'at.y', a, 0); key(id, 'at.y', (a + b) / 2, lost ? 190 : 150, 'eout'); if (!lost) key(id, 'at.y', b, 112, 'ein'); key(id, 'at.x', b, SRV[i], 'eio'); key(id, 'at.z', b, RZ);
    if (lost) { key(id, 'at.sc', (a + b) / 2, 1); key(id, 'at.sc', b, .001, 'ein'); } key(id, 'at.a', b, 1); key(id, 'at.a', b + .01, 0); };
  { const NB = 16; let n = 0; for (let i = 0; i < NB; i++) { const id = `rq-${i}`; beadN(id, 'A request through the load balancer into one of the servers.'); key(id, 'at.a', 0, 0); key(id, 'at.sc', 0, .001); }
    for (let t = .3; t < END - 2.5; t += .34) { lap(`rq-${n % NB}`, +t.toFixed(3), n % 4, 2.3); n++; } }

  // ═════════ scene 43 · all green, and complaints ═════════
  const tMillion = t43('million'), tGreen = t43('server'), tTw = t43('twitter'), tQuote = t43('uploaded'), tBlank = t43('blank'), tCont = t43('containers'), tQ = t43('queue'), tVec = t43('vector'), tGpu = t43('gpu'), tNo = t43('no'), tDid = [t43('did'), t43('did', 1), t43('did', 2)], tFly = t43('flying'), tFog = t43('fog');
  if (has('friday2')) gone('friday2', .25); for (const id of ['nm-ci', 'nm-cd']) if (has(id)) out(id, 'typed', .2, .6);
  hud('users', [[tMillion - .4, 1000000, 1.3]]); bump('phone', tMillion + .5, 0, 12);
  // every piece shows green
  const GREEN = [...SRV.map((x, i) => [`g-s${i + 1}`, x, 107.6 + .2, RZ - 2, 44]), ['g-w1', 1330, 161, 40, 70], ['g-w2', 1345, 161, 215, 70], ['g-lb', LB.x, 113.5, LB.z, 64]];
  GREEN.forEach(([id, x, y, z, size], i) => { tick(id, x, y, z, tGreen + i * .14, size); out(id, 'k', tFly + i * .06, tFly + .4 + i * .06); });
  // and yet: complaints
  const BK = { x: -250, z: -290 };
  [['blank screen', -456, -.03], ['no selfie', -232, .02], ['10 min wait', -8, -.02]].forEach(([text, x, rot], i) => tagC(`tw-${i}`, `A complaint posted on X: ${text}.`, [L(text, 27, .56, { x: .6 })], x, -276, tTw + .1 + i * .35, 216, 76, { logo: 'logo-x', logoAt: [.13, .5, .46], rot }));
  tagC('quote', 'A larger card below the laptops with one user\'s words in pen, in quotes.', [L('“I uploaded my selfie', 31, .22, { font: 'pen' }), L('ten minutes ago and', 31, .5, { font: 'pen' }), L('got a blank screen.”', 31, .78, { font: 'pen' })], -352, 730, tQuote, 420, 176, { rot: -.012 });
  const BLANK = 7; key('phone', 'ov', tBlank, X.valueAt('phone', 'ov', 0) ?? 0); key('phone', 'ov', tBlank + .01, BLANK - .99); key('phone', 'ov', tBlank + .4, BLANK);
  // distributed: the places it could be
  SRV.forEach((x, i) => bump(`crate-${i + 1}`, tCont - .1 + i * .12, BASE, 16)); bump('belt', tQ, 0, 16); if (has('hex')) bump('hex', tVec + .2, 0, 18); for (const [id, d] of [['ai', 0], ['w2', .14]]) if (has(id)) bump(id, tGpu + d, 0, 16);
  // a request lost somewhere
  beadN('lost', 'A request that never comes back: a teal bead like the rest, a little larger, gone in the air.', { r: 23 }); key('lost', 'at.a', 0, 0); lap('lost', tNo - .5, 1, 2.2, 1);
  // three suspects, ringed in pencil
  const RING = [['r-lb', LB.x, LB.z + 20, 124, 112], ['r-gpu', CAGE.x, CAGE.z, 152, 246], ['r-emb', E.x, E.z, 98, 108]];
  RING.forEach(([id, cx, cz, rx, rz], i) => { ring(id, 'A graphite ring round a suspect.', cx, cz, rx, rz, tDid[i] + .25, { col: 'rgba(46,42,38,.95)', w: 6.5, dur: .5 }); out(id, 'draw', s44 + .1 + i * .08, s44 + .5 + i * .08); });
  // no instruments
  metric(tFog - .3, 1, 0); status(tFog - .2, 1);

  // ═════════ scene 44 · three pillars ═════════
  const tObs = t44('observability'), tBuilt = t44('built'), tThree = t44('three'), tProm = t44('prometheus'), tGraf = t44('grafana'), tOtel = t44('opentelemetry'), tMet = t44('metrics'), tReq = t44('requests'), tErr = t44('error'), tGq = t44('gpu'), tMem = t44('memory'), tAlerts = t44('alerts'), tBuzz = t44('buzzes'), tCross = t44('cross'), tLong = t44('long'), tLogs = t44('logs'), tStamp = t44('timestamped'), tWrong = t44('wrong'), tSpec = t44('specific');
  ['tw-0', 'tw-1', 'tw-2', 'quote'].forEach((id, i) => gone(id, s44 + .1 + i * .08));
  // the last roadmap square, and the row is done
  card('rm-obs', 'The observability card in the last roadmap square: Grafana\'s logo.', { w: 134, d: 134, color: PAPER, logo: 'logo-grafana', logoAt: [.5, .42, .56], lines: [L('Observability', 16, .84, { face: 'strong' })] }, 170, -462, tObs - .1, { rot: -.02 });
  ['rm-docker', 'rm-k8s', 'rm-cicd', 'rm-obs'].forEach((id, i) => { if (!has(id)) return; bump(id, tObs + .5 + i * .1, 0, 10); gone(id, tBuilt - .25 + i * .07); }); [1, 2, 3, 4].forEach(i => { if (has(`next-${i}`)) out(`next-${i}`, 'draw', tBuilt - .2 + i * .06, tBuilt + .2 + i * .06); });
  // three pillars: their places drawn
  const foot = (id, [x, z, , w], t) => { const hw = w / 2; ink(id, 'A pencil outline at the back: a panel\'s place.', [[x - hw, z - 16], [x + hw, z - 16], [x + hw, z + 16], [x - hw, z + 16], [x - hw, z - 16]].flatMap((c, i, a) => i ? [[(a[i - 1][0] * .08 + c[0] * .92), (a[i - 1][1] * .08 + c[1] * .92)], c] : [c]), t, .3, { w: 2.4, head: 0, col: PENCIL, plain: 1 }); };
  foot('ft-m', PANEL.metrics, tThree - .1); foot('ft-l', PANEL.logs, tThree + .15); foot('ft-t', PANEL.traces, tThree + .4);
  logoCard('ob-prom', 'logo-prometheus', 'Prometheus', -424, -290, tProm, { rot: -.02, w: 196, d: 132, px: 22 }); logoCard('ob-graf', 'logo-grafana', 'Grafana', -218, -290, tGraf, { w: 196, d: 132, px: 22 }); logoCard('ob-otel', 'logo-opentelemetry', 'OpenTelemetry', -12, -290, tOtel, { w: 196, d: 132, px: 20, rot: .02 }); ['ob-prom', 'ob-graf', 'ob-otel'].forEach((id, i) => gone(id, tMet - .5 + i * .08));
  // the panels
  const LOGROWS = ['03:14:07 nginx   GET /feed 200', '03:14:07 api-4   POST /generate 202', '03:14:08 queue   job 88213 queued', '03:14:09 gpu-12  job 88213 start', '03:14:11 gpu-12  resize: bad input', '03:14:11 gpu-12  ERROR bad HEIC', '03:14:11 api-4   job 88213 failed', '03:14:12 nginx   GET /result 200'];
  const panel = (id, kind, about, [x, z, rot, w, h], t, extra = {}) => { node({ id, type: 'panel', about, at: { x, y: 0, z, rot, a: 0 }, params: { w, h, kind, title: kind.toUpperCase(), ...extra } }); show(id, t); key(id, 'rise', 0, 0); key(id, 'rise', t, 0); key(id, 'rise', t + .6, 1, 'eout'); key(id, 'draw', 0, 0); key(id, 'hot', 0, 0); };
  panel('p-met', 'metrics', 'METRICS: a frosted glass panel at the back left, a line chart with a red 1% line.', PANEL.metrics, tMet - .2); out('ft-m', 'draw', tMet + .3, tMet + .6);
  key('p-met', 'draw', tMet + .5, 0); key('p-met', 'draw', tMem + .8, .6, 'linear');
  metric(tErr + .1, 0, .3); status(tErr + .2, 4);
  [['req / s', tReq], ['error %', tErr], ['queue depth', tGq + .2], ['memory', tMem]].forEach(([text, t], i) => { tagC(`mc-${i}`, `A paper chip before the panel: ${text}, one of its gauges.`, [L(text, 28, .56, { face: 'strong' })], -520 + i * 180, -262, t, 172, 62, { rot: (i - 1.5) * .012 }); gone(`mc-${i}`, tAlerts - 1.0 + i * .07); });
  // the alert: the line crosses 1%, the laptops are told at once
  key('p-met', 'draw', tAlerts, .6); key('p-met', 'draw', tCross + .2, .726, 'linear'); key('p-met', 'draw', tLong, .86, 'linear');
  mto(tCross - .4, 1.4, 1.0); status(tCross + .3, 2);
  node({ id: 'pager', type: 'block', about: 'The engineer\'s phone lying below the laptops: a small charcoal clay slab that buzzes when the alert arrives.', at: { x: -200, y: 0, z: 806, rot: .12, a: 0 }, params: { w: 70, h: 10, d: 128, color: '#3b3b3f' } }); put('pager', -200, 0, 806);
  { const t = tAlerts - .2; show('pager', t); key('pager', 'at.y', 0, 160); key('pager', 'at.y', t, 160); key('pager', 'at.y', t + .28, 0, 'ein'); }
  node({ id: 'pager-s', type: 'card', about: 'The phone\'s screen lit by the alert: a pale card on it with a red mark.', at: { x: -200, y: 10.6, z: 806, rot: .12, a: 0 }, params: { w: 58, d: 112, color: '#f3f1ea', lines: [L('!', 60, .5, { face: 'strong', col: RED })] } });
  beadN('alert', 'The alert: a red bead from the METRICS panel to the phone.', { col: RED, band: 0, r: 17 }); put('alert', PANEL.metrics[0] + 70, 170, PANEL.metrics[1]);
  { const t = tCross + .15; key('alert', 'at.a', 0, 0); key('alert', 'at.a', t - .01, 0); key('alert', 'at.a', t, 1); key('alert', 'at.sc', t, .001); key('alert', 'at.sc', t + .1, 1, 'eout'); key('alert', 'at.x', 0, PANEL.metrics[0] + 70); key('alert', 'at.z', 0, PANEL.metrics[1]); key('alert', 'at.y', 0, 170); const a = arc('alert', t + .1, -200, 14, 806, .6, 240); key('alert', 'at.sc', a, 1); key('alert', 'at.sc', a + .12, .001, 'ein'); key('alert', 'at.a', a + .12, 1); key('alert', 'at.a', a + .13, 0);
    for (let k = 0; k <= 12; k++) { const dx = k === 12 ? 0 : (k % 2 ? 7 : -7); key('pager', 'at.x', a + k * .05, -200 + dx); key('pager-s', 'at.x', a + k * .05, -200 + dx); } show('pager-s', a); key('pager-s', 'at.sc', 0, .3); key('pager-s', 'at.sc', a, .3); key('pager-s', 'at.sc', a + .15, 1, 'eout');
    tagC('alert-tag', 'A paper tag below the laptops: ALERT, errors over 1%.', [L('ALERT · errors over 1%', 28, .56, { face: 'strong', col: RED })], -366, 668, a + .5, 404, 84, { rot: -.012 }); LAP.forEach((x, i) => bump(`lap-${i + 1}`, a + .75 + i * .06, 0, 6)); gone('alert-tag', tLogs - .2); }
  // logs
  panel('p-log', 'logs', 'LOGS: a frosted glass panel at the back, rows of typed records with their times.', PANEL.logs, tLogs - .2, { rows: LOGROWS, hotRow: 5 }); out('ft-l', 'draw', tLogs + .3, tLogs + .6);
  key('p-log', 'draw', tLogs + .5, 0); key('p-log', 'draw', tWrong, 1, 'linear'); key('p-log', 'hot', tWrong - .1, 0); key('p-log', 'hot', tWrong + .3, 1, 'eio');
  node({ id: 'tag-gpu12', type: 'card', about: 'A paper tag on the front worker\'s top: gpu-12.', at: { x: 1345, y: 172, z: 268, rot: .02, a: 0 }, params: { w: 128, d: 46, color: PAPER, lines: [L('gpu-12', 29, .56, { face: 'strong' })] } }); show('tag-gpu12', tWrong + .4); key('tag-gpu12', 'at.sc', 0, .3); key('tag-gpu12', 'at.sc', tWrong + .4, .3); key('tag-gpu12', 'at.sc', tWrong + .6, 1, 'eout');
  ring('r-gpu2', 'A red marker ring round the workers\' frame: the container the record names.', CAGE.x, CAGE.z, 142, 236, tSpec, { w: 4.4, dur: .5 });

  // ═════════ scene 45 · the trace ═════════
  const tTraces = t45('traces'), tUser = t45('user'), tNginx = t45('engine-x'), tFour = t45('four'), tQueue = t45('queue'), tTwelve = t45('twelve'), tDb = t45('database'), tSlow = t45('slowed'), tWithin = t45('within'), tRed = t45('red'), tResize = t45('resize'), tHeic = t45('h-e-i-c'), tPush = t45('push'), tPipe = t45('pipeline'), tDrop = t45('drop'), tZero = t45('zero'), tPour = t45('pour');
  panel('p-trc', 'traces', 'TRACES: a frosted glass panel at the back right, a waterfall of bars, one for each hop of a request.', PANEL.traces, tTraces - .3, { rows: ['nginx', 'api-4', 'queue', 'gpu-12', 'vector-db'], hotRow: 3, hotText: '2,340 ms' }); out('ft-t', 'draw', tTraces + .2, tTraces + .5);
  // one request, followed: a pin left on each piece it visits, a bar drawn for each
  beadN('tr', 'The traced request: a white bead with a teal band, larger than the rest.', { col: '#f6f3ec', bandCol: TEAL, r: 24 }); put('tr', PHONE2 + 100, 0, RZ);
  { key('tr', 'at.a', 0, 0); key('tr', 'at.a', tUser - .01, 0); key('tr', 'at.a', tUser, 1); key('tr', 'at.sc', 0, .001); key('tr', 'at.sc', tUser, .001); key('tr', 'at.sc', tUser + .15, 1, 'eout'); key('tr', 'at.x', 0, PHONE2 + 100); key('tr', 'at.z', 0, RZ); key('tr', 'at.y', 0, 0);
    const pin = (i, x, y, z, t) => { const id = `pin-${i}`; node({ id, type: 'bead', about: 'A pin left where the traced request passed.', at: { x, y, z, a: 0, sc: .001 }, params: { r: 17, color: TEAL, ...(i === 3 && { to: RED }) } }); key(id, 'at.a', 0, 0); key(id, 'at.a', t, 1); key(id, 'at.sc', t, .001); key(id, 'at.sc', t + .2, 1, 'eout'); key('p-trc', 'draw', t - .05, i / 5); key('p-trc', 'draw', t + .5, (i + 1) / 5, 'eout'); };
    key('p-trc', 'draw', tUser, 0);
    slideX('tr', tNginx - .9, LB.x - 90, .8); bump('lb', tNginx, 0, 10); pin(0, LB.x, 114, LB.z, tNginx + .05);
    key('tr', 'at.x', tNginx + .3, LB.x - 90); key('tr', 'at.x', tFour - .55, 262); put('tr', 262, 0, RZ); arc('tr', tFour - .5, SRV[3], 112 + BASE, RZ, .45, 60); bump('crate-4', tFour, BASE, 9); pin(1, SRV[3], 108 + BASE, RZ, tFour + .05);
    arc('tr', tQueue - .55, 760, 52, RZ, .5, 90); bump('belt', tQueue, 0, 8); pin(2, 760, 52, RZ + 20, tQueue + .05); slideX('tr', tQueue + .1, 1010, .5);
    arc('tr', tTwelve - .5, 1330, 162, 40, .5, 110); for (const [id, d] of [['ai', 0], ['w2', .1]]) if (has(id)) bump(id, tTwelve + d, 0, 9); pin(3, 1330, 162, 44, tTwelve + .05);
    arc('tr', tDb - .55, VDB.x, 136, VDB.z, .55, 120); if (has('hex')) bump('hex', tDb, 0, 10); pin(4, VDB.x, 136, VDB.z + 30, tDb + .05);
    key('tr', 'at.sc', tDb + .6, 1); key('tr', 'at.sc', tDb + .9, .001, 'ein'); key('tr', 'at.a', tDb + .9, 1); key('tr', 'at.a', tDb + .91, 0); }
  // the slow hop: named in plain ink on "which hop slowed down"; red on "lights up in red"
  const tLights = t45('lights');
  tagC('slow', 'A paper tag below the laptops: the slow hop and its time.', [L('gpu-12', 30, .32, { face: 'strong' }), L('2,340 ms', 36, .72, { face: 'strong' })], -352, 668, tSlow - .2, 300, 122, { rot: -.012 }); for (const [d, sc] of [[0, 1], [.15, 1.7], [.45, 1.3]]) key('pin-3', 'at.sc', tSlow + d, sc);
  key('p-trc', 'hot', tLights - .3, 0); key('p-trc', 'hot', tLights + .1, 1, 'eio'); key('pin-3', 'to', 0, 0); key('pin-3', 'to', tLights - .3, 0); key('pin-3', 'to', tLights + .1, 1); status(tLights + .3, 3);
  gone('slow', tResize - .5);
  tagC('cause', 'A paper card below the laptops: the cause, in two lines, the second in red.', [L('image resize library', 28, .32, { face: 'strong' }), L('fails on iPhone .HEIC', 28, .72, { face: 'strong', col: RED })], -366, 668, tResize - .2, 404, 128, { rot: .012 });
  // a fix through the line
  const TK = (i) => `ok-${i}`, car = 'car'; put(car, RAIL.x1, RAIL.y, RAIL.z);
  { const t0 = tPush - .9; key(car, 'at.x', t0, RAIL.x1); key(car, 'at.x', t0 + .6, RAIL.x0, 'eio'); put(car, RAIL.x0, RAIL.y, RAIL.z);
    node({ id: 'fix', type: 'card', about: 'The fix: a white paper chip pushed from laptop 2.', at: { x: LAP[1], y: 3, z: 552, rot: 0, a: 0, sc: .01 }, params: { w: 96, d: 54, color: PAPER, lines: [L('fix', 32, .56, { face: 'strong' })] } }); put('fix', LAP[1], 3, 552);
    key('fix', 'at.a', 0, 0); key('fix', 'at.a', tPush - .31, 0); key('fix', 'at.a', tPush - .3, 1); key('fix', 'at.sc', tPush - .3, .01); key('fix', 'at.sc', tPush - .15, 1, 'eout'); arc('fix', tPush - .1, GIT.x, 4, GIT.z + 4, .5, 60);
    let t = arc('fix', tPush + .5, RAIL.x0, RAIL.y + LOAD, RAIL.z, .55, 300); bump(car, t, RAIL.y, 6);
    [0, 1, 2].forEach(i => { slideX(car, t + .05, STN[i].x, .26); t = slideX('fix', t + .05, STN[i].x, .26); if (has(TK(i))) { key(TK(i), 'k', t - .12, 1); key(TK(i), 'k', t - .02, 0); key(TK(i), 'k', t + .2, 1, 'eout'); } });
    slideX(car, t + .05, RAIL.x1, .3); t = slideX('fix', t + .05, RAIL.x1, .3); arc('fix', t, K8S.x, KT - 30, K8S.z, .3, 80); key('fix', 'at.sc', t + .3, 1); key('fix', 'at.sc', t + .4, .05, 'ein'); hide('fix', t + .41);
    const a = kb('kfix', t + .45, CAGE.x, 170, CAGE.z); out('r-gpu2', 'draw', a, a + .4); key('pin-3', 'to', a, 1); key('pin-3', 'to', a + .3, 0); for (const [id, d] of [['ai', 0], ['w2', .1]]) if (has(id)) bump(id, a + d, 0, 9); console.log(`  the fix reaches the workers at ${a.toFixed(2)} ("drop" at ${tDrop.toFixed(2)})`); }
  // the error line back to zero
  key('p-met', 'draw', tDrop - .3, .86); key('p-met', 'draw', tZero + .2, 1, 'linear'); mto(tDrop - .2, 0, .8); status(tZero + .1, 4);
  key('phone', 'ov', tZero, BLANK); key('phone', 'ov', tZero + .2, BLANK - .99); key('phone', 'ov', tZero + .21, 0); gone('cause', tZero + .3); gone('pager', tZero + .5); gone('pager-s', tZero + .5); for (const id of ['p-log', 'p-trc']) { key(id, 'hot', tZero, 1); key(id, 'hot', tZero + .5, 0, 'eio'); }
  // a coffee
  clay('mug', 'A clay mug of coffee beside the laptops.', clayParams('ai-mug', 84), 138, 524, { a: 0 }); thud('mug', tPour + .3, { h: 200, hop: 6 });

  holdNote(X, 'hud', 0, END);
  return 'observe@desk (scripts/ai-app/observe.mjs): scenes 43–45: USERS 1,000,000, a green tick on every server, worker and the load balancer; complaints on X and one user\'s words, the phone blank; a request lost in the air; pencil rings round the load balancer, the workers and the embedding model; ERRORS — —, NO DATA; observability into the last roadmap square and the row cleared; Prometheus, Grafana, OpenTelemetry; METRICS rising, its line under the red 1% line, four gauges named, the line crossing: an alert to the laptops, ERRORS 1.4%, ALERT; LOGS rising, its rows typed, gpu-12 ERROR unsupported HEIC in red, a red ring round the workers; TRACES rising, one banded request followed from the load balancer to server 4, the queue, the workers and the vector database, a pin on each and a bar for each; the slow hop red, 2,340 ms, TRACING; the cause; a fix through the line; the error line back to zero, HEALTHY; a mug.';
}
