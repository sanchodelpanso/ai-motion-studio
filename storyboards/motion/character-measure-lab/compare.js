// The frame of a side by side: the video in the left half and its replay in the right (each 800 × 450, the frame's
// middle band), each titled above, what the comparison measured below, and which of the video's frames is showing.
// It is drawn over both, so whatever of the replay strays out of its half is covered. at is seconds into the video,
// as the media node's play channel has it.
function draw(c, p, ch, x) {
  const n = p.frames ?? 24, f = Math.max(0, Math.min(n - 1, Math.floor((ch.at ?? 0) * (p.fps ?? 24) + 1e-6)));
  c.save(); c.translate(-800, -450);
  c.fillStyle = '#17161c'; c.fillRect(-40, -40, 1680, 265); c.fillRect(-40, 675, 1680, 265); c.fillRect(797, 225, 6, 450);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = '#fff'; c.font = FD(38);
  c.fillText(p.left ?? '', 400, 140); c.fillText(p.right ?? '', 1200, 140);
  c.fillStyle = 'rgba(255,255,255,.62)'; c.font = FM(19, 500);
  c.fillText(p.leftSub ?? '', 400, 188); c.fillText(p.rightSub ?? '', 1200, 188);
  c.fillStyle = '#fff'; c.font = FM(26, 700);
  c.fillText(`frame ${String(f + 1).padStart(2, '0')} / ${n}`, 800, 728);
  c.fillStyle = 'rgba(255,255,255,.62)'; c.font = FM(19, 500);
  if (p.note) c.fillText(p.note, 800, 784);
  if (p.note2) c.fillText(p.note2, 800, 818);
  c.restore();
}
