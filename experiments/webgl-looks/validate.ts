// Validates a look and a scene the way the renderer will read them. Run:
// node --import tsx experiments/webgl-looks/validate.ts <look.json> <scene.json>
// Exit code 0 only when both pass; every finding is printed with its JSON path and whether it is unsupported or invalid.
import { readFileSync } from 'node:fs';
import { validateLook, validateScene } from '../../src/look-renderer/validate.ts';

const [lookPath, scenePath] = process.argv.slice(2);
if (!lookPath || !scenePath) throw new Error('usage: validate.ts <look.json> <scene.json>');
const read = (p: string) => JSON.parse(readFileSync(p, 'utf8')) as unknown;

const look = validateLook(read(lookPath));
const scene = validateScene(read(scenePath), look.value);
const findings = [...look.findings.map(f => ({ ...f, path: `look${f.path.slice(1)}` })), ...scene.findings.map(f => ({ ...f, path: `scene${f.path.slice(1)}` }))];
if (findings.length === 0) console.log(`ok: ${lookPath} and ${scenePath} are valid`);
for (const f of findings) console.log(`${f.kind === 'unsupported' ? 'unsupported' : 'invalid    '}  ${f.path}  ${f.message}`);
process.exit(look.ok && scene.ok ? 0 : 1);
