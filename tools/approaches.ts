// Approaches (docs/motion-graph-plan.md, MG-20): how a video is shown, one skill each in library/approaches/<id>/SKILL.md,
// read by the planner, the sequence agent and the component agent. A new video picks one of three (BASE_APPROACHES):
// 2D, 2D with 3D, or 3D; its art style is its look and its viewport its frame, set beside the approach.
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Medium } from '../src/storyboard/graph-plan.ts';
import { slug } from '../src/storyboard/generate.ts';
import { engineClient } from './engine-client.ts';
import { explainFailure } from './limits.ts';
import { fail } from './http.ts';
import { DATA_ROOT, ROOT } from './paths.ts';

export interface Approach { id: string; name: string; description: string; medium: Medium; body: string; own?: boolean }
export type ApproachSummary = Omit<Approach, 'body'>;

export const DEFAULT_APPROACH = 'paper-2d';
const MEDIA: Medium[] = ['2d', 'mixed', '3d'];
const ID = /^[a-z0-9][a-z0-9-]{0,47}$/;
const MAX_BODY = 20_000;
/** The ones the app ships, and the creator's own beside the data (the same folder in a checkout). */
const shipped = path.join(ROOT, 'library', 'approaches'), own = path.join(DATA_ROOT, 'library', 'approaches');

function parse(id: string, raw: string, mine: boolean): Approach | null {
  const m = /^---\n([\s\S]*?)\n---\s*\n?([\s\S]*)$/.exec(raw);
  if (!m) return null;
  const meta = Object.fromEntries(m[1].split('\n').flatMap(l => { const k = /^(\w+):\s*(.*)$/.exec(l); return k ? [[k[1], k[2].trim()]] : []; }));
  const medium = MEDIA.find(x => x === meta.medium) ?? '2d';
  return { id, name: meta.name || id, description: meta.description ?? '', medium, body: m[2].trim(), ...(mine && { own: true }) };
}

async function readIn(dir: string, id: string, mine: boolean) {
  return readFile(path.join(dir, id, 'SKILL.md'), 'utf8').then(t => parse(id, t, mine), () => null);
}

/**
 * The approaches a new video can pick: the three media, nothing else. Paper, collage, editorial or a reel's frame
 * are a look or a frame, set apart from the approach; the older approaches stay readable for the boards made in them.
 */
export const BASE_APPROACHES = ['paper-2d', 'mixed', 'full-3d'] as const;

/** The three base approaches in order, the creator's edit of one in place of the shipped one. */
export async function listApproaches(): Promise<ApproachSummary[]> {
  const found = await Promise.all(BASE_APPROACHES.map(id => readApproach(id).catch(() => null)));
  return found.flatMap(a => a ? [(({ body: _, ...rest }) => rest)(a)] : []);
}

/** One approach whole; the default when none is named. */
export async function readApproach(id = DEFAULT_APPROACH): Promise<Approach> {
  if (!ID.test(id)) throw fail(400, `Invalid approach "${id}".`);
  const a = (own !== shipped && await readIn(own, id, true)) || await readIn(shipped, id, false);
  if (!a) throw fail(404, `No approach "${id}" in library/approaches.`);
  return a;
}

/** Save an approach (a new one, or the creator's edit of one); the file is written whole, frontmatter first. */
export async function saveApproach(raw: Partial<Approach>): Promise<Approach> {
  const name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 80) : '';
  const id = typeof raw.id === 'string' && ID.test(raw.id) ? raw.id : slug(name, 48);
  const medium = MEDIA.find(x => x === raw.medium);
  const body = typeof raw.body === 'string' ? raw.body.trim() : '';
  if (!name || !ID.test(id)) throw fail(400, 'An approach needs a name with letters or digits in it.');
  if (!medium) throw fail(400, `Say its medium: ${MEDIA.join(', ')}.`);
  if (body.length < 40 || body.length > MAX_BODY) throw fail(400, `Write the approach itself: between 40 and ${MAX_BODY} characters.`);
  const description = (typeof raw.description === 'string' ? raw.description : '').replace(/\s+/g, ' ').trim().slice(0, 300);
  const file = path.join(own, id, 'SKILL.md'), tmp = `${file}.${process.pid}.tmp`;
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(tmp, `---\nname: ${name}\ndescription: ${description}\nmedium: ${medium}\n---\n${body}\n`);
  await rename(tmp, file);
  return (await readApproach(id));
}

export interface ApproachDraftRequest { name: string; description: string; references?: string; medium?: Medium; engine?: string; model?: string; effort?: string }

const DRAFT_SYSTEM = `You write approaches for an explainer-video studio. An approach says how a kind of video is shown, so that a planner, a scene director and the programmers who draw each component can make any video that way. It is read by three agents: the planner (what to stage in each scene and the arc), the scene director (composition, camera, pacing) and the component programmer (fidelity).

Write it in Markdown, in this order, short lines, concrete numbers where they help:
# <its name>
## The medium
## What a scene stages
## Composition and pacing (for the sequence agent)
## Fidelity (for the component agent)

Learn the moves, never the words: no line, catchphrase or signature phrase of any channel or person, and never name a channel or a creator in the text. Describe what a viewer sees and hears: the medium, how many things on screen, how a scene is built and paced, how the camera moves, how words appear, what it never does. Reply with the Markdown only.`;

/** A model's draft of an approach, for the creator to edit before saving: from their description and references. */
export async function writeApproachDraft(r: ApproachDraftRequest): Promise<{ body: string; medium: Medium; cost?: number }> {
  const name = r.name?.trim(), description = r.description?.trim();
  if (!name || !description) throw fail(400, 'Say what to call the approach and describe how its videos look and move.');
  const engine = r.engine ?? 'claude', medium = MEDIA.find(x => x === r.medium) ?? '2d';
  const examples = (await Promise.all(['paper-2d', 'full-3d'].map(id => readApproach(id).catch(() => null)))).filter(Boolean) as Approach[];
  const client = engineClient(engine, { effort: r.effort, json: false });
  try {
    const reply = await client.chat({
      model: r.model ?? (engine === 'claude' ? 'claude-opus-5-5' : ''),
      messages: [
        { role: 'system', content: DRAFT_SYSTEM },
        { role: 'user', content: [
          `Write the approach "${name}". Its medium: ${medium === 'mixed' ? 'mostly 2D, with 3D worlds where space explains' : medium === '3d' ? 'every scene a 3D world' : 'flat 2D'}.`,
          `How the creator describes it:\n${description.slice(0, 4000)}`,
          r.references?.trim() ? `Reference videos and notes on them (read what you can of them; describe their moves, not their words):\n${r.references.trim().slice(0, 4000)}` : '',
          `Two approaches of the library, for the form:\n\n${examples.map(e => e.body).join('\n\n---\n\n')}`,
        ].filter(Boolean).join('\n\n') },
      ],
      research: engine === 'claude' && !!r.references?.trim(),
    });
    const body = reply.content.replace(/^```(?:markdown|md)?\s*/i, '').replace(/```\s*$/, '').trim();
    if (body.length < 40) throw new Error('The draft came back empty.');
    return { body, medium, ...(reply.cost && { cost: reply.cost }) };
  } catch (e) { throw fail(502, explainFailure((e as Error).message)); }
}
