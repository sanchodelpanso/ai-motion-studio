// What look_at says of a motion graph's frames besides the pictures (mcp/chat-server.ts): where each node shows, so a
// comment or a change can name the thing it means.

/**
 * Where each node of a take shows in frames drawn of it (rects in frame px, 1600 × 900), in percent of the frame: one
 * line a node, its place once where it stays put (within 2 points) and at each moment where it moves; what covers the
 * whole frame in one line, and slivers at the frame's edge left out.
 */
export function whereNodes(frames: { t: number; nodes?: { id: string; type: string; rect: number[] }[] }[]): string {
  type Box = [number, number, number, number];
  const box = (r: number[]): Box => [Math.round(r[0] / 16), Math.round((r[0] + r[2]) / 16), Math.round(r[1] / 9), Math.round((r[1] + r[3]) / 9)];
  const whole = (b: Box) => b[0] <= 2 && b[1] >= 98 && b[2] <= 2 && b[3] >= 98;
  const seen = new Map<string, { name: string; at: { t: number; b: Box }[] }>();
  for (const f of frames) for (const n of f.nodes ?? []) {
    const b = box(n.rect);
    if (b[1] - b[0] < 1 || b[3] - b[2] < 1) continue;
    const s = seen.get(n.id) ?? seen.set(n.id, { name: n.id === n.type ? n.id : `${n.id} (${n.type})`, at: [] }).get(n.id)!;
    s.at.push({ t: f.t, b });
  }
  const shown = frames.filter(f => f.nodes?.length).length, back: string[] = [], lines: string[] = [];
  const place = (b: Box) => (whole(b) ? 'the whole frame' : `x ${b[0]}–${b[1]}%, y ${b[2]}–${b[3]}%`);
  for (const { name, at } of seen.values()) {
    if (at.every(a => whole(a.b))) { back.push(name); continue; }
    // moments it stays put at merge into one stretch, its place their union
    const runs: { from: number; to: number; b: Box }[] = [];
    for (const a of at) {
      const r = runs.at(-1), close = r && whole(r.b) === whole(a.b) && a.b.every((v, i) => Math.abs(v - r.b[i]) <= 2);
      if (close) { r.to = a.t; r.b = [Math.min(r.b[0], a.b[0]), Math.max(r.b[1], a.b[1]), Math.min(r.b[2], a.b[2]), Math.max(r.b[3], a.b[3])]; }
      else runs.push({ from: a.t, to: a.t, b: a.b });
    }
    const still = runs.length === 1 && at.length === shown;
    lines.push(`${name}: ${still ? place(runs[0].b) : runs.map(r => `${r.from === r.to ? r.from : `${r.from}–${r.to}`} s ${place(r.b)}`).join('; ')}`);
  }
  return [...(back.length ? [`Over the whole frame: ${back.join(', ')}.`] : []), ...lines].join('\n');
}
