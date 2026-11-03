// A node whose type has no code yet, drawn where it is: a labelled box at its size, its id and type, the start of what
// it is, and its channels as bars (MG-13's placeholders). The players draw a draft (draft.ts) this way, and a take
// before its components are written; the render page draws the sequence agent's frames of a take this way too.
import type { LayerState } from './types.ts';
import { typeColour } from './wireframe.ts';

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export function paintPlaceholder(c: CanvasRenderingContext2D, l: LayerState) {
  const shown = l.ch.in ?? 1;
  if (!(shown > 0)) return;
  const [x, y, w, h] = l.box;
  if (w < 4 || h < 4) return;
  const col = typeColour(l.type);
  c.save();
  c.globalAlpha *= clamp01(shown);
  c.fillStyle = 'rgba(255,255,255,0.05)'; c.fillRect(x, y, w, h);
  c.setLineDash([9, 6]); c.lineWidth = 2; c.strokeStyle = col; c.strokeRect(x, y, w, h); c.setLineDash([]);
  const pad = Math.max(8, Math.min(16, w / 14)), size = Math.max(12, Math.min(22, h / 7));
  c.textBaseline = 'top'; c.textAlign = 'left';
  c.fillStyle = col; c.font = `600 ${size}px "DM Mono", ui-monospace, monospace`;
  c.fillText(l.id, x + pad, y + pad, w - pad * 2);
  c.fillStyle = 'rgba(230,232,235,0.6)'; c.font = `500 ${size * .72}px "DM Mono", ui-monospace, monospace`;
  c.fillText(l.type, x + pad, y + pad + size * 1.25, w - pad * 2);
  // what it is, in as many lines as fit above its bars
  const bars = Object.entries(l.ch).filter(([k]) => k !== 'in');
  const room = h - pad * 2 - size * 2.3 - bars.length * (size * .9);
  c.fillStyle = 'rgba(230,232,235,0.85)'; c.font = `400 ${size * .8}px Inter, system-ui, sans-serif`;
  const lh = size * 1.05, maxLines = Math.max(0, Math.floor(room / lh));
  let line = '', lines = 0, ty = y + pad + size * 2.3;
  for (const word of l.about.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (c.measureText(next).width > w - pad * 2 && line) {
      if (lines + 1 >= maxLines) { c.fillText(`${line}…`, x + pad, ty, w - pad * 2); lines = maxLines; break; }
      c.fillText(line, x + pad, ty, w - pad * 2); ty += lh; lines++; line = word;
    } else line = next;
  }
  if (lines < maxLines && line) c.fillText(line, x + pad, ty, w - pad * 2);
  // channels: a bar each along the bottom, filled to where it is now
  bars.forEach(([name, v], k) => {
    const by = y + h - pad - (bars.length - k) * size * .9, bw = w - pad * 2 - size * 4;
    c.fillStyle = 'rgba(230,232,235,0.7)'; c.font = `500 ${size * .6}px "DM Mono", ui-monospace, monospace`;
    c.fillText(name, x + pad, by, size * 3.6);
    c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(x + pad + size * 4, by + size * .12, bw, size * .4);
    c.fillStyle = col; c.fillRect(x + pad + size * 4, by + size * .12, bw * clamp01(v > 1 ? v / Math.ceil(v) : v), size * .4);
  });
  c.restore();
}
