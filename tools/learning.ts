// The planner's guidance on disk (library/learning, see its README): the evidence cards, the planning procedure,
// the audience profiles and the example briefs. Read fresh for every plan, so an edit there changes the next plan
// and never one already made: each plan is stamped with a hash of exactly the instructions it was given.
import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { PLANNING_VERSION, planningSystem, slug, type PlanningGuidance } from '../src/storyboard/generate.ts';
import { GRAPH_PLANNING_VERSION, graphPlanningSystem } from '../src/storyboard/graph-plan.ts';
import { readApproach } from './approaches.ts';
import { MAX_BRIEF_CHARS, briefErrors, type AudienceProfile, type ExplanationBrief } from '../src/storyboard/types.ts';
import { DATA_ROOT } from './paths.ts';
import { readStoryboard } from './storyboard-store.ts';
import { fail } from './http.ts';

export const LEARNING_DIR = path.join(DATA_ROOT, 'library', 'learning');
const PRINCIPLES_DIR = path.join(LEARNING_DIR, 'principles');
/** The planning procedure a plan written as a graph reads unless another is asked for (a folder of library/learning/skills). */
export const PLANNING_SKILL = 'explanation-planning-book';
/** The procedure plans in prose were written with (planning v7, before MG-20): what revising one of them reads. */
export const LEGACY_PLANNING_SKILL = 'explanation-planning-v7';
const AUDIENCES_DIR = path.join(LEARNING_DIR, 'audiences');
const BRIEFS_DIR = path.join(LEARNING_DIR, 'briefs');
export const PROFILE_ID = /^[a-z0-9][a-z0-9-]{0,47}$/;

interface Card { id: string; version: number; title: string; status: 'active' | 'deferred'; rule: string; boundary: string }

/** What a plan is written with: the guidance, the instructions made from it, and what identifies them. */
export interface LoadedGuidance {
  prompt: number;
  guidance: PlanningGuidance;
  system: string;
  /** A short hash of the instructions, the cards and skill in them included. */
  hash: string;
  /** The active cards, as id@version. */
  cards: string[];
}

/** The active evidence cards, in file order. */
async function activeCards(): Promise<Card[]> {
  const files = (await readdir(PRINCIPLES_DIR)).filter(f => f.endsWith('.json')).sort();
  const cards: Card[] = [];
  for (const f of files) {
    const c = JSON.parse(await readFile(path.join(PRINCIPLES_DIR, f), 'utf8')) as Partial<Card>;
    if (typeof c.id !== 'string' || !Number.isInteger(c.version) || typeof c.title !== 'string' || typeof c.rule !== 'string' || typeof c.boundary !== 'string') {
      throw new Error(`library/learning/principles/${f} is not an evidence card: it needs id, version, title, rule and boundary.`);
    }
    if (c.status === 'active') cards.push(c as Card);
  }
  return cards;
}

const readSkill = async (file: string) => (await readFile(file, 'utf8')).replace(/^---[\s\S]*?---\s*/, '');

/** The instructions made from `guidance`, hashed and kept once under snapshots/<hash>.json. */
async function snapshot(prompt: number, guidance: PlanningGuidance, system: string): Promise<LoadedGuidance> {
  const loaded = { prompt, guidance, system, hash: guidanceHash(prompt, system), cards: guidance.cards.map(c => `${c.id}@${c.version}`) };
  const dir = path.join(LEARNING_DIR, 'snapshots');
  await mkdir(dir, { recursive: true });
  const previous = await readGuidanceSnapshot(loaded.hash);
  if (previous) {
    if (previous.system !== system) throw new Error('Guidance hash collision; the saved snapshot was not replaced.');
  } else {
    const tmp = path.join(dir, `${loaded.hash}.${process.pid}.${randomUUID()}.tmp`);
    await writeFile(tmp, `${JSON.stringify(loaded, null, 2)}\n`);
    await rename(tmp, path.join(dir, `${loaded.hash}.json`));
  }
  return loaded;
}

const cardRules = (cards: Card[]) => cards.map(({ id, version, title, rule, boundary }) => ({ id, version, title, rule, boundary }));

async function guidanceOf(planningSkill: string): Promise<PlanningGuidance> {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(planningSkill)) throw new Error(`Invalid planning skill "${planningSkill}".`);
  const cards = await activeCards(), skill = await readSkill(path.join(LEARNING_DIR, 'skills', planningSkill, 'SKILL.md'));
  if (!cards.length || !skill.trim()) throw new Error('Planning needs active evidence cards and a non-empty planning skill.');
  return { cards: cardRules(cards), skill };
}

/** The guidance of a plan in prose (planning v7): what a board planned before MG-20 is revised with. */
export async function loadGuidance(planningSkill = LEGACY_PLANNING_SKILL): Promise<LoadedGuidance> {
  const guidance = await guidanceOf(planningSkill);
  return snapshot(PLANNING_VERSION, guidance, planningSystem(guidance));
}

/**
 * The guidance of a plan written as a graph (MG-20): the graph planner's form, the cards, the planning skill and the
 * approach the video is shown in, all in the hash.
 */
export async function loadGraphGuidance(approach?: string, planningSkill = PLANNING_SKILL): Promise<LoadedGuidance & { approach: Awaited<ReturnType<typeof readApproach>> }> {
  const guidance = await guidanceOf(planningSkill), a = await readApproach(approach);
  return { ...await snapshot(GRAPH_PLANNING_VERSION, guidance, graphPlanningSystem(guidance, a)), approach: a };
}

/** The guidance a board is revised with: a graph plan's (its approach), else the prose plan's. */
export const guidanceFor = (doc: { plan?: 'graph'; approach?: string }): Promise<LoadedGuidance & { approach?: Awaited<ReturnType<typeof readApproach>> }> => doc.plan === 'graph' ? loadGraphGuidance(doc.approach) : loadGuidance();

const guidanceHash = (prompt: number, system: string) => createHash('sha256').update(`${prompt}\n${system}`).digest('hex').slice(0, 12);

/** A missing historical snapshot cannot be reconstructed from its hash. Never substitute today's rules. */
export async function readGuidanceSnapshot(hash: string): Promise<LoadedGuidance | null> {
  if (!/^[a-f0-9]{12}$/.test(hash)) throw fail(400, 'Invalid guidance hash.');
  let raw: string;
  try { raw = await readFile(path.join(LEARNING_DIR, 'snapshots', `${hash}.json`), 'utf8'); }
  catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null; throw e; }
  const snapshot = JSON.parse(raw) as LoadedGuidance;
  if (!Number.isInteger(snapshot.prompt) || typeof snapshot.system !== 'string' || !Array.isArray(snapshot.cards)
    || snapshot.hash !== hash || guidanceHash(snapshot.prompt, snapshot.system) !== hash) throw new Error(`Guidance snapshot ${hash} is invalid.`);
  return snapshot;
}

/** The earlier videos a brief builds on, as the planner is told of them: what each was and what it explained. */
export async function earlierVideos(ids: string[] = []): Promise<{ title: string; objective: string }[]> {
  const boards = await Promise.all(ids.map(id => readStoryboard(id).catch(() => null)));
  return boards.flatMap(b => b ? [{ title: b.title, objective: b.brief?.objective ?? b.lede ?? '' }] : []);
}

const isProfile = (p: Partial<AudienceProfile>): p is AudienceProfile => !!p && typeof p.id === 'string' && PROFILE_ID.test(p.id)
  && typeof p.name === 'string' && !!p.name.trim() && Array.isArray(p.knows) && p.knows.every(k => typeof k === 'string')
  && Array.isArray(p.newTo) && p.newTo.every(k => typeof k === 'string') && (p.notes === undefined || typeof p.notes === 'string');

/** Every audience profile, the default (tech-viewers) first. */
export async function listProfiles(): Promise<AudienceProfile[]> {
  const files = (await readdir(AUDIENCES_DIR).catch(() => [] as string[])).filter(f => f.endsWith('.json'));
  const read = await Promise.all(files.map(f => readFile(path.join(AUDIENCES_DIR, f), 'utf8').then(t => JSON.parse(t) as Partial<AudienceProfile>).catch(() => null)));
  return read.filter((p): p is AudienceProfile => !!p && isProfile(p)).sort((a, b) => Number(b.id === 'tech-viewers') - Number(a.id === 'tech-viewers') || a.name.localeCompare(b.name));
}

/** Save an audience as a profile, by its name: saving one with the same name again updates it. */
export async function saveProfile(raw: Partial<Omit<AudienceProfile, 'id'>>): Promise<AudienceProfile> {
  const clean = (v: unknown) => Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && !!x.trim()).map(x => x.trim().slice(0, MAX_BRIEF_CHARS)).slice(0, 20) : [];
  const name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 120) : '';
  const id = slug(name, 48);
  if (!name || !PROFILE_ID.test(id)) throw fail(400, 'A profile needs a name with letters or digits in it.');
  const profile: AudienceProfile = { id, name, knows: clean(raw.knows), newTo: clean(raw.newTo), ...(typeof raw.notes === 'string' && raw.notes.trim() && { notes: raw.notes.trim().slice(0, MAX_BRIEF_CHARS) }) };
  const file = path.join(AUDIENCES_DIR, `${id}.json`), tmp = `${file}.${process.pid}.tmp`;
  await mkdir(AUDIENCES_DIR, { recursive: true });
  await writeFile(tmp, `${JSON.stringify(profile, null, 2)}\n`);
  await rename(tmp, file);
  return profile;
}

/** The example briefs the New storyboard form can start from, each by its file name. */
export async function listBriefs(): Promise<{ id: string; brief: ExplanationBrief }[]> {
  const files = (await readdir(BRIEFS_DIR).catch(() => [] as string[])).filter(f => f.endsWith('.json')).sort();
  const read = await Promise.all(files.map(async f => {
    const brief = await readFile(path.join(BRIEFS_DIR, f), 'utf8').then(t => JSON.parse(t) as ExplanationBrief).catch(() => null);
    return brief && !briefErrors(brief).length ? { id: f.replace(/\.json$/, ''), brief } : null;
  }));
  return read.filter((b): b is { id: string; brief: ExplanationBrief } => !!b);
}
