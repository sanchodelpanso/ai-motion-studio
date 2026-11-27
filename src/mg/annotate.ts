// A frame with what the composition measures found drawn on it (docs/staging-checks/1-measures.md, A7): the attention
// map over the picture in one warm colour, the thirds, a cross at the weight's middle, the subject's boxes, what steals
// the eye, what is hidden, and a strip under it with the moment, the words said there and the finding. One picture for
// an agent that reads numbers poorly: where the eye goes, against where it should.

export interface AnnotateInput {
  /** the frame, a JPEG data URL */
  jpeg: string;
  /** the frame in frame px (what boxes and the centre are given in) */
  frame: [number, number];
  heat?: { cell: [number, number]; grid: number[] };
  boxes?: { rect: [number, number, number, number]; label: string; style: 'focus' | 'rival' | 'hidden' | 'word' }[];
  centre?: [number, number];
  caption?: string;
  /** the picture's width (960) */
  width?: number;
}

const loaded = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('The frame did not load.')); i.src = src; });

/** The frame with its measures drawn over it, a JPEG data URL. */
export async function annotate(a: AnnotateInput): Promise<string> {
  const img = await loaded(a.jpeg), W = a.width ?? 960, H = Math.round(W * a.frame[1] / a.frame[0]), STRIP = a.caption ? 46 : 0;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H + STRIP;
  const c = cv.getContext('2d')!, k = W / a.frame[0];
  c.drawImage(img, 0, 0, W, H);
  // the weight, warm, its alpha the cell's value
  if (a.heat) {
    const [cw, ch] = a.heat.cell, hv = document.createElement('canvas'); hv.width = cw; hv.height = ch;
    const hc = hv.getContext('2d')!, d = hc.createImageData(cw, ch);
    for (let i = 0; i < cw * ch; i++) { const v = Math.min(1, (a.heat.grid[i] ?? 0) / 160); d.data[i * 4] = 255; d.data[i * 4 + 1] = 96; d.data[i * 4 + 2] = 20; d.data[i * 4 + 3] = Math.round(v * 0.5 * 255); }
    hc.putImageData(d, 0, 0);
    c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(hv, 0, 0, W, H); c.restore();
  }
  // the thirds
  c.save(); c.strokeStyle = 'rgba(40,40,40,.35)'; c.lineWidth = 1; c.setLineDash([4, 6]);
  for (const x of [W / 3, 2 * W / 3]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
  for (const y of [H / 3, 2 * H / 3]) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  c.restore();
  const tag = (text: string, x: number, y: number, fg: string, bg: string) => {
    c.font = '600 13px system-ui, sans-serif'; const w = c.measureText(text).width + 10;
    const tx = Math.max(2, Math.min(W - w - 2, x)), ty = Math.max(2, Math.min(H - 20, y));
    c.fillStyle = bg; c.fillRect(tx, ty, w, 18); c.fillStyle = fg; c.textBaseline = 'middle'; c.fillText(text, tx + 5, ty + 9);
  };
  for (const b of a.boxes ?? []) {
    const [x, y, w, h] = b.rect.map(v => v * k);
    c.save();
    if (b.style === 'focus') { c.strokeStyle = 'rgba(20,20,20,.9)'; c.lineWidth = 5; c.strokeRect(x, y, w, h); c.strokeStyle = '#ffffff'; c.lineWidth = 2.5; c.strokeRect(x, y, w, h); tag(b.label, x, y - 20, '#111', 'rgba(255,255,255,.92)'); }
    else if (b.style === 'rival') { c.setLineDash([8, 5]); c.strokeStyle = 'rgba(190,40,180,.95)'; c.lineWidth = 2.5; c.strokeRect(x, y, w, h); tag(b.label, x, y + h + 2, '#fff', 'rgba(150,30,140,.9)'); }
    else if (b.style === 'hidden') { c.setLineDash([6, 4]); c.strokeStyle = 'rgba(230,70,40,.95)'; c.lineWidth = 2.5; c.strokeRect(x, y, w, h); tag(b.label, x, y + h + 2, '#fff', 'rgba(200,50,30,.9)'); }
    else { c.strokeStyle = 'rgba(30,110,200,.95)'; c.lineWidth = 2; c.strokeRect(x, y, w, h); tag(b.label, x, y - 20, '#fff', 'rgba(30,90,170,.9)'); }
    c.restore();
  }
  if (a.centre) {
    const [x, y] = a.centre.map(v => v * k);
    c.save(); c.strokeStyle = '#111'; c.lineWidth = 4; c.beginPath(); c.moveTo(x - 12, y); c.lineTo(x + 12, y); c.moveTo(x, y - 12); c.lineTo(x, y + 12); c.stroke();
    c.strokeStyle = '#ffd23a'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 11, y); c.lineTo(x + 11, y); c.moveTo(x, y - 11); c.lineTo(x, y + 11); c.stroke(); c.restore();
  }
  if (a.caption) {
    c.fillStyle = '#16181c'; c.fillRect(0, H, W, STRIP);
    c.fillStyle = '#e9eaec'; c.font = '500 13px system-ui, sans-serif'; c.textBaseline = 'top';
    const words = a.caption.split(' '), lines: string[] = [];
    let line = '';
    for (const w of words) { const t = line ? `${line} ${w}` : w; if (c.measureText(t).width > W - 16 && line) { lines.push(line); line = w; } else line = t; }
    if (line) lines.push(line);
    lines.slice(0, 2).forEach((l, i) => c.fillText(i === 1 && lines.length > 2 ? `${l} …` : l, 8, H + 6 + i * 18));
  }
  return cv.toDataURL('image/jpeg', 0.86);
}
