// Scene 2, flexcoin (ref sheet 2, panel 2; the shutter from sheet 7): the ledger row BALANCE on a tray of glass with its
// coins; the dated slip; a wall of requests reaches it in one instant; every one reads the same balance; coins pour out
// to a counter, 896 BTC, while the row still stands, and only then is it empty; the shutter comes down. Only these.
import { kit, fit } from './stage.mjs';

export function build(X) {
  const K = kit(X), { T, key, L } = X, V = { yaw: 28, pitch: 34 };
  const row = fit('macro', [[-290, 0, 90], [-290, 0, -90], [290, 70, -90], [290, 0, 90]], { ...V, pad: .17 });
  const open = fit('macro', [[-290, 0, 90], [-290, 0, -90], [290, 70, -90], [300, 0, 130], [620, 0, 250], [470, 0, 380]], { ...V, pad: .09 });
  const req = fit('macro', [[-340, 0, 100], [-330, 210, -330], [330, 210, -330], [640, 50, -20], [300, 0, 375], [640, 0, 335]], { ...V, pad: .03 });   // the wall, the row, the counter, the slip
  const all = fit('macro', [[-340, 0, 100], [-330, 250, -490], [330, 250, -490], [640, 50, -20], [300, 0, 375], [640, 0, 335], [0, 385, -122]], { ...V, pad: .045 });
  K.camera(row, 'Rig 02, the macro (85 mm), at the reference panel\'s angle.');
  K.studio({ blur: .3 });

  // ── the ledger row and its coins ──
  K.put('tray', 'slate', { x: 0, z: 0 }, { src: X.src('tray'), w: 170, d: 60, y: 20.3, dx: -185, dz: 44, text: 'BALANCE', px: 19, font: 'strong', lamp: 'tealGlow', lampK: .3 }, 'The ledger row: BALANCE, on a tray of glass.');
  for (const ch of ['mark', 'lit']) key('tray', ch, 0, 0);
  K.put('coins', 'coins', { x: 75, z: -8 }, { src: X.src('coin'), stacks: '3|4|5|6', gap: 108, y: 20, n: 90, dx: 292, dz: 44, len: 420 }, 'The coins on the row, and the same coins leaving.');
  for (const [ch, v] of [['stacks', 1], ['rate', 0], ['pour', 0]]) key('coins', ch, 0, v);
  // the dated slip
  K.put('slip', 'slate', { x: 440, z: 240, rot: -.2 }, { src: X.src('paper'), w: 304, d: 216, y: 1.9, text: 'FLEXCOIN · 2 MARCH 2014', px: 12.6, kind: 'chart', valign: 'top', align: 'left', pad: 17, seed: 5, skin: '{"screen":"paper"}' }, 'A plain slip: the bank and the day.');
  K.land('slip', T('second') - .15, { lift: 60 }); K.cam(T('on') - .5, row); K.go(T('on') - .5, T('second') + .3, open);

  // ── thousands of requests, in one instant ──
  K.put('wall', 'crowd', { x: -130, z: -205 }, { src: X.src('card'), n: 56, mode: 'wall', cols: 7, w: 910, gap: 88, sc: 1.9, print: 'request', seed: 4 }, 'A wall of identical requests.');
  key('wall', 'in', 0, 0); key('wall', 'in', T('thousands') - .1, 0); key('wall', 'in', T('reached') + .2, 1, 'linear');
  K.cam(T('thousands') - .5, open); K.go(T('thousands') - .5, T('thousands') + .9, req);
  // every one reads the same balance: it is ruled under, and it has not changed
  key('tray', 'mark', T('checked') - .05, 0); key('tray', 'mark', T('checked'), 1); key('tray', 'mark', T('left') + .2, 1); key('tray', 'mark', T('left') + .25, 0);
  K.ramp('tray', 'lit', T('checked') - .05, .3, 0, 1, 'eout'); key('tray', 'lit', T('left') + .1, 1); key('tray', 'lit', T('left') + .6, 0, 'eio');

  // ── the coins leave while the row still stands: 896 BTC; only then is it empty ──
  K.put('btc', 'slate', { x: 485, z: 30, sc: .66 }, { src: X.src('barrier'), w: 372, d: 142, y: 80.3, text: '# BTC', px: 52, col: '#FFE9E4', emit: 1.25 }, 'What left: 896 BTC.');
  K.land('btc', T('eight') - .3, { lift: 120, dur: .4 }); key('btc', 'value', 0, 0); key('btc', 'value', T('eight'), 0); key('btc', 'value', T('left') + .35, 896, 'linear');
  const p0 = T('eight') - .15, p1 = T('gap') + .5;
  key('coins', 'rate', p0, 0); key('coins', 'rate', p0 + .5, 1, 'linear'); key('coins', 'rate', T('left') + .2, 1); key('coins', 'rate', T('gap') + .3, 0, 'linear');
  key('coins', 'pour', p0, 0); key('coins', 'pour', p1, (p1 - p0) * 430, 'linear');
  key('coins', 'stacks', T('left') + .15, 1); key('coins', 'stacks', T('left') + .65, 0, 'linear');

  // ── the bank closes ──
  K.put('shutter', 'shutter', { x: 0, z: -122 }, { src: X.src('shutter') }, 'The shutter that closes the bank.');
  K.go(T('flexcoin', 1) - .7, T('flexcoin', 1) + .3, all);
  K.land('shutter', T('flexcoin', 1) - .2, { lift: 160, dur: .4 }); key('shutter', 'down', 0, 0); key('shutter', 'down', T('closed', 1) - .1, 0); key('shutter', 'down', T('closed', 1) + .4, 1, 'expo');
  K.leave('wall', T('closed', 1) + .3, .2);
  return 'Scene 2 as the creator\'s reference (sheet 2 panel 2, sheet 7 panel 1): the row, the wall of requests, 896 BTC, the shutter.';
}
