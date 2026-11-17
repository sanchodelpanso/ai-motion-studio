// English subtitles for what is written in Russian in silence@collage (scripts/berlin/kit.mjs writes this file).
const SUBS = [["home","published",0,"no-room","the",0,"NOT PUBLISHED"],
  ["no-room","post-war",0,"no-room","they",0,"NEWSPAPER · 9 May 1945 · VICTORY!"],
  ["retoucher","retoucher",0,"retoucher","book",0,"PERSONAL FILE · photo retoucher · died 1993, Moscow"],
  ["what-if","yes",0,"what-if","and",0,"ACCEPT"],
  ["silence-saved","newspaper",0,"silence-saved","they",0,"NEWSPAPER ARCHIVE"],
  ["silence-saved","destroyed",0,"silence-saved","so",0,"DESTROYED"],
  ["apartment","folded",0,"compared","when",0,"Berlin, May 1945 · Reichstag"],
  ["eyes","told",0,"eyes","more",0,"MILITARY COMMISSARIAT · \"A blind photographer is not needed at the front.\""]];
function draw(c, s, d, x) {
  for (const [s0, w0, n0, s1, w1, n1, text] of SUBS) {
    const t0 = x.word(s0, w0, n0) + .15, t1 = x.word(s1, w1, n1) - .2;
    if (!(s > t0 - .3 && s < t1 + .3)) continue;
    const a = Math.min(1, (s - t0 + .3) / .3, (t1 + .3 - s) / .3);
    if (a <= 0) continue;
    const px = 21, tw = DS.textWidth(text, px, { font: 'plexcyr', face: 'label' }), bw = tw + 48, bh = px * 2.3, bx = 800 - bw / 2, by = 900 - 92 - bh;
    c.save(); c.globalAlpha = a * .82; c.fillStyle = '#141414'; DS.rr(c, bx, by, bw, bh, 6); c.fill();
    c.globalAlpha = a; DS.text(c, text, 800, by + bh / 2, px, { font: 'plexcyr', face: 'label', col: '#f4f1ea', align: 'center', base: 'middle' });
    c.restore();
  }
}
