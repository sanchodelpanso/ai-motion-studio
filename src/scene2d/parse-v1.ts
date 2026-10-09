// The shape of a v1 document, checked at runtime before anything reads it: model output is unknown JSON, and the
// semantic checks (validate-v1.ts) assume the shapes the types promise. Never throws; returns the document only when
// every field it relies on has the right shape.
import type { SceneDocV1 } from './schema-v1.ts';

type Shape = 'string' | 'number' | 'boolean' | 'stringArray' | 'vec' | 'vecOrString' | 'object' | 'array';

/** Each verb's own arguments: required (true) or optional (false), with their shape. */
const VERB_ARGS: Record<string, Record<string, [Shape, boolean]>> = {
  appear: { stagger: ['number', false] },
  vanish: {},
  fade: { to: ['number', true] },
  dim: { except: ['stringArray', true], to: ['number', false] },
  move: { to: ['vecOrString', true] },
  scale: { to: ['number', true] },
  set: { to: ['string', true] },
  highlight: {}, unhighlight: {},
  focus: { hold: ['number', false] },
  flow: { count: ['number', false], gap: ['number', false] },
  trace: { through: ['stringArray', true], hop: ['boolean', false], hold: ['number', false] },
  swap: { with: ['string', true], hop: ['boolean', false] },
  shift: { slots: ['stringArray', true], by: ['number', true] },
  value: { param: ['string', true], to: ['number', true] },
  write: {},
  explode: { spread: ['number', true] },
  follow: { until: ['number', false] },
  camera: { to: ['vec', false], zoom: ['number', false] },
};
export const STAGED_VERBS = Object.keys(VERB_ARGS);

/** Each semantic change's own fields, as the Change union declares them. */
const OPS: Record<string, Record<string, [Shape, boolean]>> = {
  introduce: { what: ['stringArray', true], order: ['string', false] },
  remove: { what: ['stringArray', true] },
  state: { what: ['string', true], to: ['string', true] },
  value: { what: ['string', true], param: ['string', true], to: ['number', true] },
  move: { what: ['string', true], into: ['string', false], onto: ['string', false], to: ['string', false] },
  compare: { a: ['string', true], b: ['string', true], result: ['string', true] },
  swap: { a: ['string', true], b: ['string', true] },
  shift: { what: ['stringArray', true], by: ['number', true] },
  travel: { what: ['string', true], along: ['stringArray', true] },
  emphasize: { what: ['string', true], how: ['string', false] },
  quiet: { except: ['stringArray', true] },
  reveal: { what: ['string', true], inside: ['boolean', false] },
  transform: { from: ['string', true], to: ['string', true] },
  say: { text: ['string', true], purpose: ['string', true], about: ['string', false] },
};
/** Closed sets the types declare, checked as such. */
const ENUMS: Record<string, string[]> = {
  order: ['together', 'one-by-one', 'by-structure'], result: ['greater', 'less', 'equal', 'match', 'no-match'], how: ['focus', 'highlight'],
  purpose: ['heading', 'label', 'caption', 'callout'], relation: ['contains', 'partOf', 'connects', 'flowsTo', 'pointsTo', 'precedes', 'compares', 'becomes', 'labels'],
  role: ['subject', 'supporting', 'context'], projection: ['flat', 'isometric', 'top-down', 'perspective'], density: ['sparse', 'balanced', 'dense'],
  motion: ['draw', 'pop', 'fade'], kind: ['object', 'text', 'group', 'link', 'custom'], textRole: ['title', 'label', 'note'],
  layout: ['free', 'row', 'column', 'tree', 'grid', 'radial', 'stack', 'path', 'exploded'], used: ['stand-in', 'custom', 'omitted'],
  presentation: ['framing', 'transition', 'hold', 'decoration'],
};
const COMMON = new Set(['at', 'verb', 'target', 'dur', 'ease', 'realizes', 'presentation']);

const is = (v: unknown, s: Shape): boolean =>
  s === 'string' ? typeof v === 'string' : s === 'number' ? typeof v === 'number' && Number.isFinite(v) : s === 'boolean' ? typeof v === 'boolean'
  : s === 'stringArray' ? Array.isArray(v) && v.every(x => typeof x === 'string') : s === 'vec' ? Array.isArray(v) && v.length === 2 && v.every(x => typeof x === 'number' && Number.isFinite(x))
  : s === 'vecOrString' ? is(v, 'vec') || typeof v === 'string' : s === 'array' ? Array.isArray(v) : !!v && typeof v === 'object' && !Array.isArray(v);
const obj = (v: unknown): v is Record<string, unknown> => is(v, 'object');

export function parseSceneV1(input: unknown): { doc?: SceneDocV1; problems: string[] } {
  const p: string[] = [];
  if (!obj(input)) return { problems: ['The document is not a JSON object.'] };
  const need = (o: Record<string, unknown>, key: string, s: Shape, where: string) => { if (!is(o[key], s)) p.push(`${where}.${key} must be ${s === 'stringArray' ? 'an array of strings' : s === 'vec' ? '[x, y]' : `a${s === 'object' || s === 'array' ? 'n' : ''} ${s}`}.`); };
  need(input, 'id', 'string', 'document'); need(input, 'title', 'string', 'document'); need(input, 'duration', 'number', 'document');
  if (input.version !== 1) p.push('document.version must be 1.');
  need(input, 'plan', 'object', 'document'); need(input, 'semantic', 'object', 'document'); need(input, 'staging', 'object', 'document');
  if (p.length) return { problems: p };

  const plan = input.plan as Record<string, unknown>, sem = input.semantic as Record<string, unknown>, st = input.staging as Record<string, unknown>;
  need(plan, 'hash', 'string', 'plan'); need(plan, 'snapshot', 'object', 'plan');
  for (const k of ['entities', 'relations', 'beats']) need(sem, k, 'array', 'semantic');
  for (const k of ['nodes', 'timeline']) need(st, k, 'array', 'staging');
  need(st, 'profile', 'object', 'staging');
  if (p.length) return { problems: p };

  (sem.entities as unknown[]).forEach((e, i) => { if (!obj(e)) p.push(`semantic.entities[${i}] is not an object.`); else { need(e, 'id', 'string', `entities[${i}]`); need(e, 'is', 'string', `entities[${i}]`); if (e.params !== undefined && !obj(e.params)) p.push(`entities[${i}].params must be an object.`); } });
  const oneOf = (v: unknown, set: string, where: string) => { if (v !== undefined && !ENUMS[set].includes(String(v))) p.push(`${where} must be one of ${ENUMS[set].join(', ')} (got ${JSON.stringify(v)}).`); };
  (sem.entities as unknown[]).forEach((e, i) => { if (obj(e)) { oneOf(e.role, 'role', `entities[${i}].role`); if (e.standIn !== undefined && typeof e.standIn !== 'string') p.push(`entities[${i}].standIn must be a missing request id.`); } });
  (sem.relations as unknown[]).forEach((r, i) => { if (!obj(r)) p.push(`semantic.relations[${i}] is not an object.`); else { for (const k of ['id', 'kind', 'from', 'to']) need(r, k, 'string', `relations[${i}]`); oneOf(r.kind, 'relation', `relations[${i}].kind`); } });
  (sem.beats as unknown[]).forEach((b, i) => {
    if (!obj(b)) { p.push(`semantic.beats[${i}] is not an object.`); return; }
    need(b, 'id', 'string', `beats[${i}]`); need(b, 'at', 'number', `beats[${i}]`); need(b, 'changes', 'array', `beats[${i}]`);
    if (Array.isArray(b.changes)) b.changes.forEach((c, k) => {
      const w = `beats[${i}].changes[${k}]`;
      if (!obj(c) || typeof c.op !== 'string') { p.push(`${w} needs an op.`); return; }
      const fields = OPS[c.op];
      if (!fields) { p.push(`${w}: unknown op "${c.op}" (ops: ${Object.keys(OPS).join(', ')}).`); return; }
      for (const [f, [shape, required]] of Object.entries(fields)) if (required ? !is(c[f], shape) : c[f] !== undefined && !is(c[f], shape)) p.push(`${w} (${c.op}): ${f} must be ${shape === 'stringArray' ? 'an array of refs' : `a ${shape}`}${required ? '' : ' when given'}.`);
      for (const f of Object.keys(c)) if (f !== 'op' && !(f in fields)) p.push(`${w} (${c.op}): "${f}" is not a field of ${c.op}.`);
      if (c.op === 'move' && ['into', 'onto', 'to'].filter(f => c[f] !== undefined).length !== 1) p.push(`${w} (move): give exactly one of into, onto, to.`);
      oneOf(c.order, 'order', `${w}.order`); oneOf(c.result, 'result', `${w}.result`); oneOf(c.how, 'how', `${w}.how`);
      if (c.op === 'say') oneOf(c.purpose, 'purpose', `${w}.purpose`);
    });
  });
  const walk = (list: unknown, where: string) => {
    if (!Array.isArray(list)) { p.push(`${where} must be an array.`); return; }
    list.forEach((n, i) => {
      const w = `${where}[${i}]`;
      if (!obj(n)) { p.push(`${w} is not an object.`); return; }
      need(n, 'id', 'string', w); need(n, 'kind', 'string', w);
      oneOf(n.kind, 'kind', `${w}.kind`);
      if (n.kind === 'text') { need(n, 'role', 'string', w); oneOf(n.role, 'textRole', `${w}.role`); }
      if (n.layout !== undefined) { if (!obj(n.layout)) p.push(`${w}.layout must be an object.`); else oneOf(n.layout.type, 'layout', `${w}.layout.type`); }
      if (['object', 'text', 'link'].includes(String(n.kind))) need(n, 'of', 'string', w);
      if (n.kind === 'link') { need(n, 'from', 'string', w); need(n, 'to', 'string', w); if (n.as !== undefined && typeof n.as !== 'string') p.push(`${w}.as must be a connector entity id.`); }
      if (n.kind === 'custom') { need(n, 'code', 'string', w); need(n, 'missing', 'string', w); }
      if (n.at !== undefined && !is(n.at, 'vec')) p.push(`${w}.at must be [x, y].`);
      if (n.shows !== undefined && !is(n.shows, 'stringArray')) p.push(`${w}.shows must be an array of relation ids.`);
      if (n.children !== undefined) walk(n.children, `${w}.children`);
    });
  };
  const profile = st.profile as Record<string, unknown>;
  need(profile, 'id', 'string', 'staging.profile'); need(profile, 'typeScale', 'number', 'staging.profile');
  for (const k of ['projection', 'density', 'motion'] as const) { need(profile, k, 'string', 'staging.profile'); oneOf(profile[k], k, `staging.profile.${k}`); }
  if (input.missing !== undefined) {
    if (!Array.isArray(input.missing)) p.push('missing must be an array.');
    else input.missing.forEach((m, i) => { if (!obj(m)) { p.push(`missing[${i}] is not an object.`); return; } for (const k of ['id', 'need', 'used', 'why']) need(m, k, 'string', `missing[${i}]`); oneOf(m.used, 'used', `missing[${i}].used`); });
  }
  walk(st.nodes, 'staging.nodes');
  (st.timeline as unknown[]).forEach((c, i) => {
    const w = `timeline[${i}]`;
    if (!obj(c)) { p.push(`${w} is not an object.`); return; }
    need(c, 'at', 'number', w); need(c, 'verb', 'string', w); need(c, 'target', 'string', w);
    const args = VERB_ARGS[String(c.verb)];
    if (!args) { p.push(`${w}: unknown verb "${String(c.verb)}" (verbs: ${STAGED_VERBS.join(', ')}).`); return; }
    for (const [k, [s, required]] of Object.entries(args)) if (required ? !is(c[k], s) : c[k] !== undefined && !is(c[k], s)) p.push(`${w} (${c.verb}): ${k} must be ${s === 'stringArray' ? 'an array of strings' : s === 'vecOrString' ? '[x, y] or "node.anchor"' : s === 'vec' ? '[x, y]' : `a ${s}`}${required ? '' : ' when given'}.`);
    for (const k of Object.keys(c)) if (!COMMON.has(k) && !(k in args)) p.push(`${w} (${c.verb}): "${k}" is not an argument of ${c.verb}.`);
    if (c.dur !== undefined && !is(c.dur, 'number')) p.push(`${w}: dur must be a number.`);
    if (c.realizes !== undefined && !(is(c.realizes, 'stringArray') && (c.realizes as string[]).length > 0)) p.push(`${w}: realizes must be a non-empty array of change refs.`);
    if (c.presentation !== undefined && !(obj(c.presentation) && typeof c.presentation.kind === 'string' && typeof c.presentation.why === 'string')) p.push(`${w}: presentation must be {kind, why}.`);
    else if (obj(c.presentation)) oneOf(c.presentation.kind, 'presentation', `${w}.presentation.kind`);
  });
  return p.length ? { problems: p } : { doc: input as unknown as SceneDocV1, problems: [] };
}
