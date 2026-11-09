function draw(c, p, ch, x) {
  p = p || {};
  ch = ch || {};
  const vin = typeof ch.in === 'number' ? ch.in : 1;
  if (vin <= 0) return;

  const pose = p.pose || 'sit';
  const restArms = p.arms || 'down';
  const restFace = p.face || 'smile';

  const kLaugh = clamp(typeof ch.laugh === 'number' ? ch.laugh : 0, 0, 1);
  const kThumbs = clamp(typeof ch.thumbs === 'number' ? ch.thumbs : 0, 0, 1);

  const o = {
    pose: pose,
    arms: restArms,
    face: restFace,
    t: (x && typeof x.t === 'number') ? x.t : 0,
    in: clamp(vin, 0, 1),
    a: 1
  };

  // The stronger of the two arm channels takes the arms; the other rests.
  if (kThumbs > 0 && kThumbs >= kLaugh) {
    o.arms = 'thumbs';
    o.from = restArms;
    o.k = eio(kThumbs);
    o.face = restFace;
  } else if (kLaugh > 0) {
    o.arms = 'laugh';
    o.from = restArms;
    o.k = eio(kLaugh);
    // The face crossfades as the hands reach her cheeks.
    o.face = kLaugh >= 0.5 ? 'laugh' : restFace;
  }

  c.save();
  c.lineJoin = 'round';
  c.lineCap = 'round';
  const r = maya(c, 0, 0, 1, o);
  c.restore();
  return r;
}
