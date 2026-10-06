// Runs every look-lab case headless and writes the evidence: per case and time, the reference, the WebGL frame, an
// amplified difference and a heat map, plus exact statistics and orbit contact sheets for Gates 1 and 2.
// Run: node --import tsx experiments/webgl-looks/lab.ts [case-id …]
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { chromiumPath, openLab, root, savePng } from './harness.ts';

const only = new Set(process.argv.slice(2));
const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\..+/, '').replace('T', '-');
const out = path.join(root, 'renders/look-lab', stamp);
mkdirSync(out, { recursive: true });

interface Stats {
  pixels: number; differing: number; over2: number; over8: number; over32: number; maxDiff: number; mae: number[]; ssim: number;
  interior: { pixels: number; maxDiff: number; over1: number }; edges: { reference: number; candidate: number; p95: number; max: number; over1: number; componentP95: number };
}
interface Result { case: string; time: number; status: string; whole: Stats; object?: Stats; regions: Record<string, Stats>; images?: Record<string, string> }
interface CaseInfo { id: string; title: string; gate: number; kind: string; times: number[]; note?: string }

const lab = await openLab();
const errors = lab.errors;
try {
  const environment = { ...await lab.call<object>('environment'), browser: lab.browser, executable: chromiumPath };
  const cases = (await lab.call<CaseInfo[]>('cases')).filter(c => !only.size || only.has(c.id)).sort((a, b) => a.gate - b.gate || a.id.localeCompare(b.id));

  const results: (Result & { title: string; gate: number; note?: string })[] = [];
  for (const c of cases) {
    const dir = path.join(out, c.id);
    mkdirSync(dir, { recursive: true });
    for (const time of c.times) {
      const r = await lab.call<Result>('run', c.id, { time, images: true });
      const t = `t${time.toFixed(2).replace('.', '_')}`;
      for (const [name, data] of Object.entries(r.images ?? {})) savePng(path.join(dir, `${t}-${name}.png`), data);
      delete r.images;
      results.push({ ...r, title: c.title, gate: c.gate, note: c.note });
      console.log(`${c.id.padEnd(20)} ${time.toFixed(2).padStart(5)} s  ${r.status.padEnd(15)} differing ${String(r.whole.differing).padStart(7)}  >8 ${String(r.whole.over8).padStart(6)}  max ${String(r.whole.maxDiff).padStart(3)}  interior max ${r.whole.interior.maxDiff}  edge p95 ${r.whole.edges.p95.toFixed(2)}  SSIM ${r.whole.ssim.toFixed(5)}`);
    }
  }

  const sheets: Record<string, string> = {};
  /** The stack and its shadows, with room for the orbit to move them. */
  const STACK = [500, 130, 760, 428];
  if (!only.size || only.has('db-cylinder')) {
    const envelope: [number, number][] = [[-15, 10], [0, 10], [15, 10], [-15, 0], [0, 0], [15, 0], [-15, -10], [0, -10], [15, -10]];
    for (const follow of ['view', 'reference']) {
      const file = `orbit-envelope-follow-${follow}.png`;
      savePng(path.join(out, file), await lab.call<string>('orbitSheet', 'db-cylinder', { time: 0, offsets: envelope, follow, rect: STACK }));
      sheets[`Approved envelope (±15° yaw, ±10° elevation), gradients follow ${follow}`] = file;
    }
    const wide: [number, number][] = [[-90, 0], [-45, 0], [45, 0], [90, 0], [180, 0], [0, 45]];
    for (const follow of ['view', 'reference']) {
      const file = `orbit-wide-follow-${follow}.png`;
      savePng(path.join(out, file), await lab.call<string>('orbitSheet', 'db-cylinder', { time: 0, offsets: wide, follow, rect: STACK }));
      sheets[`Wide inspection (outside the approved envelope), gradients follow ${follow}`] = file;
    }
  }
  if (!only.size || only.has('mixed-projection')) {
    const mixed = [300, 250, 1000, 430];
    const envelope: [number, number][] = [[-15, 10], [0, 10], [15, 10], [-15, 0], [0, 0], [15, 0], [-15, -10], [0, -10], [15, -10]];
    const envelopeFile = 'mixed-projection-orbit-envelope.png';
    savePng(path.join(out, envelopeFile), await lab.call<string>('orbitSheet', 'mixed-projection', { time: 0, offsets: envelope, follow: 'view', rect: mixed }));
    sheets['Gate 2 mixed forms, approved envelope (±15° yaw, ±10° elevation)'] = envelopeFile;
    const wide: [number, number][] = [[-90, 0], [-45, 0], [0, 0], [45, 0], [90, 0], [180, 0]];
    const wideFile = 'mixed-projection-orbit-wide.png';
    savePng(path.join(out, wideFile), await lab.call<string>('orbitSheet', 'mixed-projection', { time: 0, offsets: wide, follow: 'view', rect: mixed }));
    sheets['Gate 2 mixed forms, wide inspection'] = wideFile;
  }

  writeFileSync(path.join(out, 'report.json'), JSON.stringify({ stamp, environment, results, sheets, pageErrors: errors }, null, 1));
  const fmt = (s: Stats) => `${s.differing} | ${s.over2} | ${s.over8} | ${s.over32} | ${s.maxDiff} | ${s.interior.maxDiff} (${s.interior.over1} >1) | ${s.edges.p95.toFixed(2)} / ${s.edges.max.toFixed(2)} / ${s.edges.componentP95.toFixed(2)} | ${s.mae.map(v => v.toFixed(3)).join(' / ')} | ${s.ssim.toFixed(5)}`;
  const md = [
    `# Look lab report ${stamp}`, '',
    `Environment: ${environment.browser}; WebGL ${String((environment as Record<string, unknown>).webgl)}; three r${String((environment as Record<string, unknown>).three)}; MSAA samples ${String((environment as Record<string, unknown>).samples)}. Frames are 1600 × 900.`, '',
    'Status is "exact" only when no byte differs. "within-targets" requires the whole frame, drawn pixels and every named region to meet the provisional targets: all differences within 1 level, or interiors within 1 level and overall/per-connected-component edge p95 within 1 px. The first rule tolerates edge-detector threshold changes from one-level dither. Empty required regions fail. Human review is still required; "outside-targets" means at least one check failed.', '',
    ...results.flatMap(r => [
      `## Gate ${r.gate} · ${r.title} (${r.case}, ${r.time.toFixed(2)} s): ${r.status}`, ...(r.note ? ['', r.note] : []), '',
      '| region | pixels | differing | >2 | >8 | >32 | max | interior max | edge p95 / max / component p95 (px) | MAE r/g/b | SSIM |', '|---|---|---|---|---|---|---|---|---|---|---|',
      `| whole frame | ${r.whole.pixels} | ${fmt(r.whole)} |`,
      ...(r.object ? [`| drawn pixels | ${r.object.pixels} | ${fmt(r.object)} |`] : []),
      ...Object.entries(r.regions).map(([name, s]) => `| ${name} | ${s.pixels} | ${fmt(s)} |`),
      '', `Images: \`${r.case}/t${r.time.toFixed(2).replace('.', '_')}-{reference,candidate,diff,heat}.png\``, '',
    ]),
    ...(Object.keys(sheets).length ? ['## Orbit contact sheets (0 s)', '', ...Object.entries(sheets).map(([label, file]) => `- ${label}: \`${file}\``), ''] : []),
    ...(errors.length ? ['## Page errors', '', ...errors.map(e => `- ${e}`), ''] : []),
  ].join('\n');
  writeFileSync(path.join(out, 'report.md'), md);
  console.log(`\nreport: ${path.relative(root, out)}/report.md`);
  if (errors.length) console.log(`page errors:\n${errors.join('\n')}`);
} finally {
  await lab.close();
}
