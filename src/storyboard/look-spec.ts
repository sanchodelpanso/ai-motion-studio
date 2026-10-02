// An art direction's parts: the family it renders as, its palette, the traits that make it that look and what
// to avoid. A model writes them with the words (look-variants.ts), every Blender run reads them as part of its
// brief, and a look test's stills are reviewed against them (tools/look-review.ts).
import { FAMILY_LABEL, LOOK_FAMILIES, type LookFamily, type LookSpec, type StoryboardDoc } from './types.ts';

const HEX = /^#[0-9a-f]{6}$/i;
const PROJECTIONS = ['perspective', 'orthographic', 'isometric'] as const;
const str = (v: unknown, max = 400) => typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : undefined;
const strs = (v: unknown, n = 8) => Array.isArray(v) ? v.flatMap(x => str(x, 240) ?? []).slice(0, n) : [];
const hex = (v: unknown) => typeof v === 'string' && HEX.test(v.trim()) ? v.trim().toUpperCase() : undefined;

/** What the JSON reply asks the model for, beside the words. */
export const SPEC_SHAPE = `"spec": {
  "family": "realistic" | "toon" | "print" | "flat",
  "medium": "what the picture is, as a medium",
  "palette": {"paper": "#RRGGBB", "inks": [{"color": "#RRGGBB", "role": "what it is used for"}], "limit": <how many inks or key colours at most>},
  "texture": "grain, halftone, paper tooth or none, and its scale",
  "shading": "how light shows",
  "shadows": "how shadows are drawn: colour and edge",
  "line": "outlines and line work, or none",
  "camera": {"projection": "perspective" | "orthographic" | "isometric", "lens": <mm, perspective only>, "note": "height, framing"},
  "composition": "density, negative space, how things are arranged",
  "type": "the face and how it sits in the picture",
  "signatures": ["3 to 5 traits that make it this look, each checkable in a still"],
  "avoid": ["what would make it another look"],
  "meanings": [{"label": "a colour language label, verbatim", "treatment": "how this look shows that meaning"}]
}`;

/** A spec from a model's reply, cleaned up, or null when it has no usable family. */
export function normalizeSpec(raw: unknown): LookSpec | null {
  const r = raw as Record<string, unknown> | null;
  if (!r || typeof r !== 'object') return null;
  const family = LOOK_FAMILIES.find(f => f === String(r.family ?? '').toLowerCase().trim());
  if (!family) return null;
  const pal = r.palette as { paper?: unknown; inks?: unknown; limit?: unknown } | undefined;
  const inks = Array.isArray(pal?.inks) ? pal.inks.flatMap(i => {
    const color = hex((i as { color?: unknown })?.color);
    return color ? [{ color, role: str((i as { role?: unknown }).role, 120) ?? '' }] : [];
  }).slice(0, 8) : [];
  const paper = hex(pal?.paper);
  const cam = r.camera as { projection?: unknown; lens?: unknown; note?: unknown } | undefined;
  const projection = PROJECTIONS.find(p => p === String(cam?.projection ?? '').toLowerCase().trim());
  const meanings = Array.isArray(r.meanings) ? r.meanings.flatMap(m => {
    const label = str((m as { label?: unknown })?.label, 120), treatment = str((m as { treatment?: unknown })?.treatment, 240);
    return label && treatment ? [{ label, treatment }] : [];
  }).slice(0, 12) : [];
  const limit = Number(pal?.limit);
  const spec: LookSpec = {
    family,
    ...(str(r.medium) && { medium: str(r.medium) }),
    ...(paper && { palette: { paper, inks, ...(Number.isInteger(limit) && limit > 0 && limit <= 12 && { limit }) } }),
    ...(str(r.texture) && { texture: str(r.texture) }),
    ...(str(r.shading) && { shading: str(r.shading) }),
    ...(str(r.shadows) && { shadows: str(r.shadows) }),
    ...(str(r.line) && { line: str(r.line) }),
    ...(projection && { camera: { projection, ...(typeof cam?.lens === 'number' && cam.lens > 5 && cam.lens < 400 && { lens: Math.round(cam.lens) }), ...(str(cam?.note) && { note: str(cam?.note) }) } }),
    ...(str(r.composition) && { composition: str(r.composition) }),
    ...(str(r.type) && { type: str(r.type) }),
    signatures: strs(r.signatures, 6),
    avoid: strs(r.avoid, 8),
    ...(meanings.length && { meanings }),
  };
  return spec;
}

/** A family chosen by hand, with nothing else said yet. */
export const bareSpec = (family: LookFamily): LookSpec => ({ family, signatures: [], avoid: [] });

const CAMERA: Record<NonNullable<LookSpec['camera']>['projection'], string> = {
  perspective: 'perspective',
  orthographic: 'orthographic (no perspective)',
  isometric: 'isometric: orthographic, rotation (54.74°, 0°, 45°)',
};

/** The spec as brief lines: the parts a run must hold to, and how the colour language is shown in this look. */
export function specLines(spec: LookSpec, legend: StoryboardDoc['legend']): string[] {
  const p = spec.palette;
  const meant = new Map((spec.meanings ?? []).map(m => [m.label, m.treatment]));
  return [
    `- Renders as: ${FAMILY_LABEL[spec.family]}${spec.medium ? ` — ${spec.medium}` : ''}`,
    p && `- Palette: background ${p.paper}; ${p.inks.length ? p.inks.map(i => `${i.color}${i.role ? ` (${i.role})` : ''}`).join(', ') : 'no inks named'}${p.limit ? `. At most ${p.limit} ink${p.limit === 1 ? '' : 's'} or key colours besides the background: no other hues anywhere` : ''}`,
    spec.texture && `- Texture: ${spec.texture}`,
    spec.shading && `- Shading: ${spec.shading}`,
    spec.shadows && `- Shadows: ${spec.shadows}`,
    spec.line && `- Line: ${spec.line}`,
    spec.camera && `- Camera: ${CAMERA[spec.camera.projection]}${spec.camera.lens ? `, ${spec.camera.lens} mm` : ''}${spec.camera.note ? `; ${spec.camera.note}` : ''}. This holds for every shot, whatever angle the animatic was drawn from`,
    spec.composition && `- Composition: ${spec.composition}`,
    spec.type && `- Type: ${spec.type}`,
    spec.signatures.length && `- What makes it this look (every still and shot must show these):\n${spec.signatures.map(s => `  - ${s}`).join('\n')}`,
    spec.avoid.length && `- Avoid: ${spec.avoid.join('; ')}`,
    meant.size && legend.length && `- The colour language in this look (keep every meaning; show it this way, not in the legend's own colours):\n${legend.map(l => `  - ${l.label}: ${meant.get(l.label) ?? `in ${l.color}`}`).join('\n')}`,
  ].filter((l): l is string => !!l);
}

/** The colour language as a brief gives it: through the look's treatments when it has them, else the legend's colours. */
export function colourLanguage(doc: Pick<StoryboardDoc, 'legend' | 'look'>, sameEveryShot = false): string {
  if (!doc.legend.length) return '';
  const spec = doc.look?.spec;
  if (spec?.meanings?.length) return '';
  const own = spec?.palette?.limit ? ` These are meanings, not the palette: show each with the look's own colours (${spec.palette.inks.map(i => i.color).join(', ')}) and say how under Decided.` : '';
  return `\nColour language (colour means something, never decoration)${sameEveryShot ? ', the same in every shot' : ''}:\n${doc.legend.map(l => `- ${l.color} ${l.label}`).join('\n')}${own}`;
}
