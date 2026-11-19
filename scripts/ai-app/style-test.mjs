// A style test (2026-11-19, the creator: "current design far from reference"): style-queue.png rebuilt with the
// board's parts, rendered beside it to tune the look and write docs/ai-app-million-users/style-rules.md. Never played.
import { W, ROT, AIM, stand, holdToFrame } from './desk.mjs';

const deg = d => d * Math.PI / 180;

export function build(X) {
  const { node, key, L } = X;
  const at = (u, v, y = 0) => ({ x: W(u, v)[0], y, z: W(u, v)[2] });
  const FACE = stand(ROT, deg(52));             // words stand up facing the camera (pitch 38)
  const word = (id, text, u, v, y, o = {}) => node({ id, type: 'note', about: text, at: { ...at(u, v, y), ...FACE }, params: { text, px: o.px ?? 30, w: o.w ?? 420, d: o.d ?? 56, ...(o.font ? { font: o.font } : { font: 'inter' }), ...(o.col && { col: o.col }), ...(o.align && { align: o.align }) } });
  node({ id: 'camera', type: 'camera', about: 'The desk view.', params: { orbit: AIM(-210, 40, 60, 2600, 38) } });
  key('camera', 'orbit', 0, AIM(-210, 40, 60, 2600, 38));
  node({ id: 'phone', type: 'phone', about: 'The phone.', at: { ...at(-720, -40, 181), ...stand(ROT, Math.PI / 2) }, params: { photo: 'vibelens-photo', w: 180, h: 360 } });
  for (const [ch, v] of [['app', 1], ['photo', 1], ['chips', 3], ['pick', 1], ['launch', 1]]) key('phone', ch, 0, v);
  node({ id: 'cube', type: 'block', about: 'API server.', at: { ...at(-420, -60), rot: ROT }, params: { w: 160, label: 'API Server', icon: 'server', model: '/scenes/models/ai-api-server-f51cf729.glb' } });
  node({ id: 'gpu1', type: 'chipblock', about: 'GPU worker.', at: { ...at(170, -150), rot: ROT }, params: { w: 160 } });
  node({ id: 'gpu2', type: 'chipblock', about: 'GPU worker.', at: { ...at(300, 10), rot: ROT }, params: { w: 160 } });
  node({ id: 'pg', type: 'cylinder', about: 'Postgres.', at: { ...at(-400, 220), rot: ROT }, params: { r: 55, h: 100, label: 'PostgreSQL', icon: 'db' } });
  node({ id: 'bucket', type: 'bucket', about: 'Object storage.', at: { ...at(-170, 260), rot: ROT }, params: { r: 62, h: 82 } });
  // names: clean sans caps, upright, beside their pieces
  word('l-s3', 'OBJECT STORAGE (S3)', -150, 360, 20, { px: 19, w: 520 });
  word('l-gpu', 'GPU WORKERS', 400, -150, 240, { px: 20 });
  // notes: the marker hand, upright
  word('n-taps', 'User taps "Filter"', -560, -170, 300, { font: 'pen', px: 27, w: 420 });
  word('n-30', 'Client gets 30ms', -720, 160, 40, { font: 'pen', px: 27, w: 420 });
  word('n-30b', 'response -> "Generating..."', -720, 205, 20, { font: 'pen', px: 27, w: 520 });
  word('n-spike', 'Absorbs traffic spike here!', -80, -280, 260, { font: 'pen', px: 27, w: 600 });
  for (const id of ['l-s3', 'l-gpu', 'n-taps', 'n-30', 'n-30b', 'n-spike']) key(id, 'typed', 0, 1);
  // arrows: thin black curves, small open heads; dashed between the phone and the server
  const arrow = (id, pts, o = {}) => { node({ id, type: 'ink', about: 'an arrow', at: { ...at(0, 0), rot: ROT }, params: { pts, w: 2.4, y: .3, ...(o.dash && { dash: o.dash }), ...(o.head === 0 && { head: 0 }) } }); key(id, 'draw', 0, 1); };
  arrow('a-phone', [[-640, -60], [-580, -110], [-520, -90]], { dash: [10, 7] });
  arrow('a-back', [[-520, -40], [-580, -20], [-640, -10]], { dash: [10, 7] });
  arrow('a-pg', [[-430, 30], [-425, 100], [-410, 160]], { dash: [3, 6] }); key('a-pg', 'draw', 0, 1);
  arrow('a-s3', [[-370, 20], [-270, 120], [-200, 190]], { dash: [4, 6] });
  arrow('a-gpu', [[-350, -110], [-120, -200], [80, -160]]);
  node({ id: 'hud', type: 'hud', about: 'USERS: 3,000', at: { a: 0 }, params: { lines: ['users'], w: 300, d: 80, px: 30 } });
  key('hud', 'rows', 0, 1); key('hud', 'users', 0, 3000);
  holdToFrame(X, 'hud', 0, L, { wf: .135, w: 332, aspect: 112 / 332, mx: .03, my: .045 });
  return 'style test: style-queue.png rebuilt with the board\'s parts';
}
