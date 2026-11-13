function draw(c, s, d) {
  const AMB = '#ffa630', DARK = '#2a2c31', INK = '#e9ecef';
  // the chip doing the job: a flat amber line round it, its name on a short flat label above
  c.save(); c.strokeStyle = AMB; c.lineWidth = 4; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(1112, 712); c.lineTo(1250, 700); c.lineTo(1268, 828); c.lineTo(1118, 842); c.closePath(); c.stroke();
  c.font = '700 30px "JetBrains Mono", Menlo, monospace'; c.textBaseline = 'middle'; c.textAlign = 'center';
  const lw = c.measureText('ASSEMBLER').width + 28; c.fillStyle = 'rgba(16,17,20,.92)'; c.fillRect(1190 - lw / 2, 640, lw, 44); c.fillStyle = INK; c.fillText('ASSEMBLER', 1190, 663);
  // words in, queued on the left
  const tags = [['JMP', 820], ['ADD', 925], ['MOV', 1030]];
  c.font = '700 30px "JetBrains Mono", Menlo, monospace';
  for (const [t, x] of tags) { const w = 86, h = 46; c.fillStyle = 'rgba(16,17,20,.92)'; c.fillRect(x - w / 2, 772 - h / 2, w, h); c.strokeStyle = 'rgba(233,236,239,.55)'; c.lineWidth = 1.5; c.strokeRect(x - w / 2 + .5, 772 - h / 2 + .5, w - 1, h - 1); c.fillStyle = INK; c.fillText(t, x, 773); }
  c.strokeStyle = 'rgba(233,236,239,.6)'; c.lineWidth = 3; c.beginPath(); c.moveTo(1076, 772); c.lineTo(1104, 772); c.stroke();
  c.fillStyle = 'rgba(233,236,239,.6)'; c.beginPath(); c.moveTo(1110, 772); c.lineTo(1098, 764); c.lineTo(1098, 780); c.fill();
  // bits out, on the right, rising toward the processor: a row of eight cells each, lit for 1, dark for 0
  const rows = [[1300, 742, '10111000'], [1336, 640, '00000001'], [1372, 538, '11101001']];
  rows.forEach(([x, y, b], k) => { const cw = 22, gap = 4, a = 1 - k * .18; c.globalAlpha = a; c.fillStyle = 'rgba(16,17,20,.9)'; c.fillRect(x - 6, y - 17, 8 * (cw + gap) + 8, 34); for (let i = 0; i < 8; i++) { c.fillStyle = b[i] === '1' ? AMB : DARK; c.fillRect(x + i * (cw + gap), y - 11, cw, 22); } });
  c.globalAlpha = 1; c.restore();
}