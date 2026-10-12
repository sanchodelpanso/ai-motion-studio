import { ASPECTS, CAMERA_PROPS, COMMON_PROPS, EASES, IMAGE_SRC, PALETTE, PRIMITIVES, STAGE_DEFAULTS, STAGE_LIMITS, STEP_COMMON, TRANSFORM_PROPS, VERBS, type ParamSpec, type PropSpec } from './registry.ts';
import { MAX_FACE_INDICES } from './math.ts';

const fmt = (v: unknown) => v === '' ? '""' : JSON.stringify(v);
/** Geometry kinds are named after their shape in the file, so the table shows how to write one. */
const KIND_LABELS: Partial<Record<PropSpec['kind'], string>> = {
  path2: '[[x, y], …]', paths2: '[[[x, y], …], …]', path3: '[[x, y, z], …]', faces: '[[a, b, c], …]', ids: '["id", …]',
};
const kindLabel = (s: PropSpec) => s.kind === 'enum' ? s.options!.map(o => `"${o}"`).join(' \\| ') : KIND_LABELS[s.kind] ?? s.kind;
const propRow = (name: string, s: PropSpec) => `| \`${name}\` | ${kindLabel(s)} | ${fmt(s.default)} | ${s.doc}${s.interp === 'step' ? ' *(switches instantly)*' : ''} |`;
const paramRow = (name: string, s: ParamSpec) => `| \`${name}\` | ${s.kind === 'enum' ? s.options!.map(o => `"${o}"`).join(' \\| ') : s.kind} | ${s.required ? 'required' : s.default !== undefined ? fmt(s.default) : ''} | ${s.doc} |`;

/** Markdown reference for the scene format. Served by the MCP server and copied into the Claude skill. */
export function sceneReference(): string {
  const out: string[] = [];
  out.push('# Scene format reference', '', '_Generated from `src/engine/registry.ts`; do not edit by hand._', '');
  out.push('## Document', '', '```json', JSON.stringify({
    $schema: './scene.schema.json', version: 1, title: 'Array insertion', description: 'optional',
    stage: { background: STAGE_DEFAULTS.background, floor: true, floorY: STAGE_DEFAULTS.floorY, lighting: 'studio', aspect: '16:9' },
    camera: { position: CAMERA_PROPS.position.default, lookAt: CAMERA_PROPS.lookAt.default, fov: CAMERA_PROPS.fov.default },
    objects: ['…'], timeline: ['…'], meta: { reference: 'refs/example.png' },
  }, null, 2), '```', '');
  out.push(`- \`duration\` (optional): total seconds. Default = end of the last step + 1s hold.`,
    `- \`stage.lighting\`: "studio" (soft key light + reflections), "soft" (flat, low contrast), "dramatic" (hard key, deep shadows).`,
    `- \`stage.aspect\`: ${Object.entries(ASPECTS).map(([k, [w, h]]) => `"${k}" (${w}×${h})`).join(', ')}.`,
    `- \`stage.floor\`: shadow-catching floor at \`floorY\`. Put objects' bottoms at or above it (a unit block at y=0 has its bottom at -0.5).`,
    `- \`stage.ambient\`, \`keyLight\`, \`shadowStrength\`, \`exposure\`: multipliers on the lighting preset; 1 leaves it as it is.`,
    `- The finish, effects on the rendered frame, each 0-1 and 0 (off) by default: \`stage.ao\` ambient occlusion, a soft darkening where surfaces meet and contact shadows under things that rest on others (0.6-1 for tactile, physical-looking objects); \`stage.shadowSoftness\` blurs cast shadows into soft ones (0.3-0.7 for a large, soft key light; point lights cast no shadow while it is on); \`stage.vignette\` darkens the frame edges (0.2-0.5); \`stage.grain\` adds film grain (0.1-0.4). Together with the camera's \`aperture\` (depth of field) they turn a clean diagram into a photographic shot.`,
    `- \`meta.reference\`: optional image path (relative to scenes/) shown as an overlay in the studio for matching a reference.`, '');

  out.push('## Objects', '', 'Every object: `id` (unique, letters/digits/_/-), `type`, optional `parent` (id of a group or any object; transforms become relative).', '');
  out.push('Transform properties (all types except `arrow`):', '', '| prop | kind | default | notes |', '|---|---|---|---|');
  for (const [k, s] of Object.entries(TRANSFORM_PROPS)) out.push(propRow(k, s));
  out.push('', 'Properties on every type:', '', '| prop | kind | default | notes |', '|---|---|---|---|');
  for (const [k, s] of Object.entries(COMMON_PROPS)) out.push(propRow(k, s));
  for (const [type, spec] of Object.entries(PRIMITIVES)) {
    out.push('', `### \`${type}\``, '', spec.doc, '');
    if (!Object.keys(spec.props).length) { out.push('No extra properties.'); continue; }
    out.push('| prop | kind | default | notes |', '|---|---|---|---|');
    for (const [k, s] of Object.entries(spec.props)) out.push(propRow(k, s));
  }
  out.push('', '### The camera', '', `The camera is not an object. Its settings (\`camera\` in the document) are below; the \`camera\` step animates any of them, and \`to\`/\`by\`/\`set\` steps can target \`"camera"\` with the same props. Depth of field: \`aperture\` sets how shallow it is and \`focus\` what stays sharp; give \`focus\` an object id to keep a moving object sharp, and animate it for a focus pull.`, '',
    '| prop | kind | default | notes |', '|---|---|---|---|');
  for (const [k, s] of Object.entries(CAMERA_PROPS)) out.push(propRow(k, s));
  out.push('');

  out.push('## Timeline', '', 'The timeline is an ordered list of steps: `{ "do": "<verb>", "target": "id" | ["id", …], …params }`.', '');
  out.push('Parameters on every step:', '', '| param | kind | default | notes |', '|---|---|---|---|');
  for (const [k, s] of Object.entries(STEP_COMMON)) out.push(paramRow(k, s));
  out.push('', '### Timing', '',
    '- Steps run **one after another** by default: a step with no `at` starts when the previous step ends.',
    '- `"at": "<"` runs a step **together with** the previous one; `"<+0.1"` starts 0.1s after it started.',
    '- `"at": ">+0.4"` leaves a 0.4s pause after the previous step. `"+=0.5"` = 0.5s after everything so far.',
    '- `"at": 3.2` is an absolute time; `"at": "shift+0.5"` is relative to a `label` step named "shift".',
    '- `caption` and `label` are markers that take no time: the next step starts with the marker (or when the previous step ends, if that is later). Give a caption a delay (`"at": ">+0.5"`) and the following steps start with it.',
    '- A newer caption at the same screen position replaces the older one, so captions can be written back to back.',
    '- `stagger` spreads one step over several targets; a step\'s total length is `duration × repeat + stagger × (targets − 1)`.',
    '- `repeat` runs a step again right after itself (a `by` rotation keeps spinning); add `"yoyo": true` to alternate back and forth.',
    '- A new animation on a property interrupts an older one still running; every step starts from the value the property has at that moment.',
    '- `set` and text changes are instant. Colors, numbers and vectors interpolate.', '');
  out.push('### Verbs', '');
  for (const [verb, spec] of Object.entries(VERBS)) {
    const target = spec.target === 'required' ? 'target: required' : spec.target === 'two' ? 'target: exactly two ids' : 'no target';
    out.push(`#### \`${verb}\` — ${spec.doc}`, '', `Default duration ${spec.duration}s, ease ${spec.ease}, ${target}.`);
    if (Object.keys(spec.params).length) {
      out.push('', '| param | kind | default | notes |', '|---|---|---|---|');
      for (const [k, s] of Object.entries(spec.params)) out.push(paramRow(k, s));
    }
    out.push('');
  }
  out.push('## Eases', '', EASES.map(e => `\`${e}\``).join(', '), '',
    'The `spring…` eases are a physical spring fitted to the step\'s duration, settling exactly as it ends: `springSmooth` never overshoots, `springSnappy` overshoots a little, `springBouncy` bounces.', '');
  out.push('## Default palette', '', '| role | hex |', '|---|---|', ...Object.entries(PALETTE).map(([k, v]) => `| ${k} | \`${v}\` |`), '');
  return out.join('\n');
}

const vec = (n: number) => ({ type: 'array', items: { type: 'number' }, minItems: n, maxItems: n });
const path = (n: number, minItems: number, maxItems: number) => ({ type: 'array', items: vec(n), minItems, maxItems });

function propSchema(s: PropSpec): Record<string, unknown> {
  const description = `${s.doc} Default: ${fmt(s.default)}.`;
  switch (s.kind) {
    case 'vec3': return { ...vec(3), description };
    case 'vec2': return { ...vec(2), description };
    case 'scale': return { oneOf: [{ type: 'number' }, vec(3)], description };
    case 'number': return { type: s.integer ? 'integer' : 'number', ...(s.min !== undefined && { minimum: s.min }), ...(s.max !== undefined && { maximum: s.max }), description };
    case 'color': return { type: 'string', pattern: '^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$', description };
    case 'string': return { type: ['string', 'number'], description };
    case 'boolean': return { type: 'boolean', description };
    case 'enum': return { enum: s.options, description };
    case 'anchor': return { oneOf: [vec(3), { type: 'string' }, { type: 'object', required: ['id'], properties: { id: { type: 'string' }, offset: vec(3) }, additionalProperties: false }], description };
    case 'path2': return { ...path(2, 2, 128), description };
    case 'paths2': return { type: 'array', items: path(2, 3, 128), maxItems: 16, description };
    case 'path3': return { ...path(3, 2, 512), description };
    case 'faces': return { type: 'array', items: { type: 'array', items: { type: 'integer', minimum: 0 }, minItems: 3, maxItems: MAX_FACE_INDICES }, minItems: 1, maxItems: 1024, description };
    case 'ids': return { type: 'array', items: { type: 'string', pattern: '^[A-Za-z_][\\w-]*$' }, maxItems: 64, description };
    case 'image': return { type: 'string', pattern: `^$|${IMAGE_SRC.source}`, description };
    case 'cells': return { type: 'array', items: { type: 'array', items: { type: 'integer', minimum: 0 }, minItems: 2, maxItems: 2 }, maxItems: 4096, description };
  }
}

function paramSchema(s: ParamSpec): Record<string, unknown> {
  const description = s.doc;
  switch (s.kind) {
    case 'props': return { type: 'object', description };
    case 'number': return { type: 'number', description };
    case 'string': return { type: ['string', 'number'], description };
    case 'color': return { type: 'string', pattern: '^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$', description };
    case 'vec3': return { ...vec(3), description };
    case 'vec3|id': return { oneOf: [vec(3), { type: 'string' }], description };
    case 'number|vec3': return { oneOf: [{ type: 'number' }, vec(3)], description };
    case 'enum': return { enum: s.options, description };
    case 'boolean': return { type: 'boolean', description };
  }
}

/** JSON Schema (draft-07) for scene files, for editor validation and autocompletion. */
export function sceneJsonSchema(): Record<string, unknown> {
  const definitions: Record<string, unknown> = {};
  const objectBranches = Object.entries(PRIMITIVES).map(([type, spec]) => {
    const props = { ...(spec.transform ? TRANSFORM_PROPS : {}), ...COMMON_PROPS, ...spec.props };
    definitions[`object_${type}`] = {
      description: spec.doc,
      properties: {
        id: { type: 'string', pattern: '^[A-Za-z_][\\w-]*$' }, type: { const: type }, parent: { type: 'string' },
        ...Object.fromEntries(Object.entries(props).map(([k, s]) => [k, propSchema(s)])),
      },
      additionalProperties: false,
    };
    return { if: { properties: { type: { const: type } } }, then: { $ref: `#/definitions/object_${type}` } };
  });
  const stepBranches = Object.entries(VERBS).map(([verb, spec]) => {
    definitions[`step_${verb}`] = {
      description: spec.doc,
      properties: {
        do: { const: verb },
        id: { type: 'string', pattern: '^[A-Za-z_][\\w-]*$', description: STEP_COMMON.id.doc },
        at: { type: ['number', 'string'], description: STEP_COMMON.at.doc },
        duration: { type: 'number', minimum: 0, description: STEP_COMMON.duration.doc },
        ease: { enum: EASES },
        target: { oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }] },
        stagger: { type: 'number', minimum: 0, description: STEP_COMMON.stagger.doc },
        staggerFrom: { enum: STEP_COMMON.staggerFrom.options },
        repeat: { type: 'integer', minimum: 1, maximum: 1000, description: STEP_COMMON.repeat.doc },
        yoyo: { type: 'boolean', description: STEP_COMMON.yoyo.doc },
        note: { type: 'string' },
        ...Object.fromEntries(Object.entries(spec.params).map(([k, s]) => [k, paramSchema(s)])),
      },
      required: ['do', ...Object.entries(spec.params).filter(([, s]) => s.required).map(([k]) => k)],
      additionalProperties: false,
    };
    return { if: { properties: { do: { const: verb } } }, then: { $ref: `#/definitions/step_${verb}` } };
  });
  return {
    $schema: 'http://json-schema.org/draft-07/schema#',
    title: 'CS Motion scene',
    type: 'object',
    required: ['version', 'title', 'objects', 'timeline'],
    additionalProperties: false,
    properties: {
      $schema: { type: 'string' },
      version: { const: 1 },
      title: { type: 'string', minLength: 1 },
      description: { type: 'string' },
      duration: { type: 'number', exclusiveMinimum: 0 },
      stage: {
        type: 'object', additionalProperties: false, properties: {
          background: { type: 'string', pattern: '^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$' },
          floor: { type: 'boolean' }, floorY: { type: 'number' },
          lighting: { enum: ['studio', 'soft', 'dramatic'] }, aspect: { enum: Object.keys(ASPECTS) },
          ...Object.fromEntries(Object.entries(STAGE_LIMITS).map(([k, max]) => [k, { type: 'number', minimum: 0, maximum: max }])),
        },
      },
      camera: { type: 'object', additionalProperties: false, properties: Object.fromEntries(Object.entries(CAMERA_PROPS).map(([k, s]) => [k, propSchema(s)])) },
      objects: { type: 'array', items: { type: 'object', required: ['id', 'type'], properties: { type: { enum: Object.keys(PRIMITIVES) } }, allOf: objectBranches } },
      timeline: { type: 'array', items: { type: 'object', required: ['do'], properties: { do: { enum: Object.keys(VERBS) } }, allOf: stepBranches } },
      meta: { type: 'object' },
    },
    definitions,
  };
}
