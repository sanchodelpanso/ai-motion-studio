// The type sheet: every baked font the system carries, one row each, in the four faces as the videos use them: a tag
// (label face), a value on a tape (numeral), big figures (numeral), a line of code, and a sentence in lowercase.
const ROW = 46, W = 470;
function build() {
  const fonts = DS.fonts(), ids = Object.keys(fonts), D = ids.length * ROW + 14;
  const sheet = DS.print(W, D, (c) => {
    ids.forEach((id, i) => {
      const y = 8 + i * ROW, f = { font: id };
      if (i) { c.fillStyle = 'rgba(40,38,34,.12)'; c.fillRect(4, y - 4, W - 8, .25); }
      DS.text(c, fonts[id].toUpperCase(), 6, y + 4, 2.6, { ...f, face: 'strong', col: 'inkSoft', track: .08 });
      // a tag with a second line
      const word = 'MEMORY CONTROLLER', sub = 'NON-VOLATILE · 0 V', T1 = 4.6, T2 = 2.8;
      const bw = Math.max(DS.textWidth(word, T1, f), DS.textWidth(sub, T2, f)) + 9, bh = 16;
      DS.tagDraw(c, 6, y + 10, bw, bh);
      DS.text(c, word, 10.5, y + 15.5, T1, { ...f, col: 'ink', base: 'middle' });
      DS.text(c, sub, 10.5, y + 22, T2, { ...f, col: 'inkSoft', base: 'middle' });
      // a value on a tape, in a pocket
      c.save(); c.translate(bw + 16, y + 10); DS.tape(c, 40, 16, { v: '0x0D' }); c.restore();
      c.save(); c.translate(bw + 16, y + 10); c.restore();
      // big figures
      DS.text(c, '6 MIN', bw + 66, y + 26, 15, { ...f, face: 'numeral', col: 'ink' });
      DS.text(c, '33,000,000×', bw + 66 + DS.textWidth('6 MIN', 15, { ...f, face: 'numeral' }) + 10, y + 26, 9, { ...f, face: 'numeral', col: 'on' });
      // code, and a sentence
      DS.text(c, 'count = count + 1;  // 41 → 42', 6, y + 38, 3.4, { ...f, face: 'code', col: 'ink' });
      DS.text(c, 'One like travels from your thumb to a server.', 150, y + 38, 3.6, { ...f, face: 'label', col: 'inkSoft' });
    });
  }, { ppu: 8 });
  const g = new THREE.Group(); g.add(sheet);
  return g;
}
