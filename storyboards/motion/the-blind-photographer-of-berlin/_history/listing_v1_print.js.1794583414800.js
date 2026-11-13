// The print: a sepia-toned archival photo on a scalloped cream deckle border, dropped onto the desk.
function _printStrHash(s) {
  let h = 7;
  s = String(s || '');
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 100003;
  return h;
}

function _printBox(p, x) {
  const b = (p && p.box) || (x && x.box);
  if (Array.isArray(b) && b.length >= 4) return { w: b[2], h: b[3] };
  if (p && p.w && p.h) return { w: p.w, h: p.h };
  if (x && x.w && x.h) return { w: x.w, h: x.h };
  return { w: 400, h: 300 };
}

function draw(c, p, ch, x) {
  const inP = clamp(ch && ch.in != null ? ch.in : 1);
  if (inP <= 0) return;

  const photo = p && p.photo;
  const { w, h } = _printBox(p, x);
  const seed = _printStrHash(photo);

  // A slight, steady tilt per photo. The Reichstag portico leans clockwise.
  let tilt = (hash(seed, 3) - .5) * 4;
  if (String(photo).indexOf('reichstag') === 0) tilt = 1.6 + hash(seed, 4) * .8;
  if (Math.abs(tilt) < .6) tilt = tilt < 0 ? -.8 : .8;

  // Dropped on the desk: a fast fade-on, a tiny settle from 1.045 to 1, the shadow shrinking as it lands.
  const k = clamp(inP / .75);
  const e = eout(k);
  const a = clamp(inP * 2.4);
  const sc = 1 + .045 * (1 - e);
  const lift = 2 + 2.5 * (1 - e);
  const border = Math.max(10, w * .04);

  // Paper clips named by the nodes: the street print's on its left border, the contact print's on its top edge.
  const isStreet = String(photo).indexOf('ruined-berlin-street') === 0;
  const isContact = String(photo).indexOf('surrender-announced') === 0 && w >= 440;
  const clipA = clamp((inP - .7) / .3);

  c.save();
  c.rotate(tilt * Math.PI / 180);
  c.scale(sc, sc);
  c.globalAlpha *= a;

  sepiaPrint(c, photo, 0, 0, w, h, {
    lift, border, seed: (seed % 97) + 2, fit: 'cover', at: 0, tone: true,
  });

  if (clipA > 0 && (isStreet || isContact)) {
    const settle = (1 - eout(clipA)) * 6;
    if (isStreet) {
      paperClip(c, -w / 2 + border * .6 - settle, -h * .26, 1.15, { kind: 'silver', rot: -8, a: clipA, lift: 4 });
    } else {
      paperClip(c, w * .22, -h / 2 + border * .6 - settle, 1.1, { kind: 'silver', rot: 4, a: clipA, lift: 4 });
    }
  }

  c.restore();
}
