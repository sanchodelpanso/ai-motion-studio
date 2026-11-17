// English subtitles for what is written in Russian in blind@collage (scripts/berlin/kit.mjs writes this file).
const SUBS = [["born","valery",0,"born","photo",0,"PERSONAL FILE · Valery Faminsky · born 1914, Moscow"],
  ["born","photo",0,"born","when",0,"photo lab of the Aviakhim plant"],
  ["born","volunteered",0,"rejected","glasses",0,"APPLICATION · \"I ask to be sent to the front as a photo correspondent.\""],
  ["rejected","spot",0,"rejected","official",0,"REFUSE"],
  ["rejected","blunt",0,"letters","two",0,"MILITARY COMMISSARIAT · \"A blind photographer is not needed at the front.\""],
  ["letters","joseph",0,"letters","nothing",0,"Moscow, the Kremlin · To Comrade Stalin"],
  ["letters","nothing",0,"stepfather","then",0,"RETURNED"],
  ["stepfather","assignment",0,"posting","no",0,"ORDER · Comrade Faminsky: you are sent to the front"],
  ["posting","enlisted",0,"posting","detail",0,"…as a photographer of the Military Medical Museum of the Red Army."],
  ["press-route","only",0,"cut-frames","so",0,"FRONT-LINE NEWSPAPER"],
  ["seven-fronts","kept",0,"seven-fronts","reason",0,"REFUSE"]];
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
