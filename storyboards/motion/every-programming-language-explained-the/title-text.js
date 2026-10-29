function draw(c, p, ch, x) {
  const v = clamp(ch.in ?? 0);
  if (v <= 0) return;
  const text = String(p.text ?? 'Why not one?');
  const size = p.size ?? 60;
  if (!text) return;

  c.save();

  // keep the line inside its 560 px box
  c.save();
  c.font = FM(size, 400);
  c.letterSpacing = (size * 0.04).toFixed(1) + 'px';
  const tw = c.measureText(text).width;
  c.restore();
  const sc = tw > 520 ? 520 / tw : 1;

  // the scan line sweeps across in the first 85 %; a white-hot flash peaks then settles to cyan at 1
  const rev = eio(clamp(v / 0.85));
  const k = clamp((v - 0.7) / 0.3);
  const flash = Math.pow(Math.sin(Math.PI * k), 2);
  const col = mixHex(P.live, P.hot, flash * 0.85);

  outlineText(c, 0, 0, sc, { text, size, col, p: rev, align: 'center', a: 1 });

  // bloom core during the flash
  if (flash > 0.001) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    outlineText(c, 0, 0, sc, { text, size, col: P.hot, p: rev, align: 'center', a: flash * 0.35 });
    c.restore();
  }

  c.restore();
}
