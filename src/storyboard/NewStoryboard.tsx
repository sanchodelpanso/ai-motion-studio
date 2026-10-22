// New storyboard, a page of its own: what the video explains, to whom, what the plan must get right, and the
// looks to try it in. The brief's lists are points that can be edited, removed, dragged from one section to
// another (or moved with their ⇄ menu) and added anywhere. A fast model can fill the audience, the objective and
// the facts in from the description: its points come in marked as suggestions beside the creator's own, never in
// their place. The planning runs in the API process, so it carries on if the page is closed or reloaded; the page
// follows it and opens the storyboard when it is saved. Its mock is sketched only when the creator asks, in the Sketch tab.
import { isMarkdownFile, parseMarkdown } from './markdown-source.ts';
import { show3d } from './features.ts';
import { ArrowLeftRight, Check, Presentation, Sparkles, X } from 'lucide-react';
import { SettingsMenu, TopBar } from './AppChrome.tsx';
import { useModalFocus } from './LookPicker.tsx';
import { andSpend } from '../agents/spend.ts';
import { tr } from '../i18n/index.ts';
import { useCallback, useEffect, useRef, useState, type ClipboardEvent, type DragEvent, type KeyboardEvent } from 'react';
import { libraryApi, type LibraryLookSummary } from '../looks/library.ts';
import DeckLook from '../looks/DeckLook.tsx';
import LookPreview from '../looks/LookPreview.tsx';
import { boardApi, newBoardApi, type BoardDone, type BoardJob, type BriefPoints, type BriefSuggestion, type HookSuggestion, type PresentationAttachment, type StoryboardSummary } from './api.ts';
import { ENGINE_LABEL, EngineNote, store, useEngine } from './engine.tsx';
import { BOARD_MINUTES } from './generate.ts';
import { took, usd } from './run-state.tsx';
import { MAX_HOOK_ALTERNATIVES, MAX_LOOK_PICKS, MAX_TOPIC_CHARS, pad2, pointsOf, type AudienceProfile, type ExplanationBrief, type HookMode, type ProductionTarget } from './types.ts';
import { fitSlidePictures, pictureCount } from './slide-pictures.ts';

const DRAFT = 'cs-motion.storyboard.new-brief';
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
const kilo = (n: number) => n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n);
const clock = (s: number) => `${Math.floor(s / 60)}:${pad2(Math.floor(s % 60))}`;

/** The storyboard being written in the dev server, followed until it ends; `onSaved` hears the new one's name. */
export function useBoardJob(onSaved: (name: string) => void) {
  const [job, setJob] = useState<BoardJob | null>(null);
  const [last, setLast] = useState<BoardDone | null>(null);
  const following = useRef(false);
  const saved = useRef(onSaved);
  saved.current = onSaved;

  const follow = useCallback(async () => {
    if (following.current) return;
    following.current = true;
    try {
      for (; ;) {
        const s = await newBoardApi.status();
        setJob(s.job);
        if (!s.job) {
          setLast(s.last);
          if (s.last?.ok && s.last.name) saved.current(s.last.name);
          return;
        }
        await sleep(1000);
      }
    } catch { /* the dev server went away; the next look picks it up */ }
    finally { following.current = false; }
  }, []);
  // A storyboard being written when the page loads is followed; one that ended before is old news.
  useEffect(() => { newBoardApi.status().then(s => { if (s.job) { setJob(s.job); follow(); } }).catch(() => undefined); }, [follow]);

  const start = async (request: Parameters<typeof newBoardApi.start>[0]) => {
    setLast(null);
    setJob(await newBoardApi.start(request));
    follow();
  };
  const cancel = () => newBoardApi.cancel().catch(() => undefined);
  return { job, last, start, cancel };
}

/** What the planner is doing, in words. */
export function jobLine(job: BoardJob) {
  const retry = job.attempt > 1 ? `Fixing what was wrong (try ${job.attempt}) · ` : '';
  if (job.phase === 'checking') return `${retry}Checking the timing and the references…`;
  if (job.phase === 'writing') return `${retry}Writing · ${kilo(job.chars)} characters · ${job.scenes} scene${job.scenes === 1 ? '' : 's'} so far`;
  return `${retry}Working out the explanation…`;
}

type Section = 'knows' | 'newTo' | 'about' | 'objective' | 'misconceptions' | 'facts' | 'leaveOut';
/** One point of a list. A fact has a source and is checked by the creator or taken as supplied; `ai` marks a suggestion. */
interface Point { id: string; text: string; source?: string; checked?: boolean; ai?: boolean }
type Points = Record<Section, Point[]>;

const SECTIONS: Record<Section, { label: string; hint: string; placeholder: string }> = {
  knows: { label: tr('They know'), hint: tr('Taken as known'), placeholder: tr('What they can be assumed to know') },
  newTo: { label: tr('New to them'), hint: tr('Introduced before it is relied on'), placeholder: tr('An idea or term the video introduces') },
  about: { label: tr('About them'), hint: tr('Who they are, why they watch'), placeholder: tr('Their context or what they want') },
  objective: { label: tr('Objective'), hint: tr('Empty: the plan chooses one'), placeholder: tr('What the viewer can explain afterwards') },
  misconceptions: { label: tr('Misconceptions to correct'), hint: tr('Each gets a review finding'), placeholder: tr('A mistaken idea the plan corrects') },
  facts: { label: tr('Facts the plan must agree with'), hint: tr('A source after “ | ” · ✓ checked'), placeholder: tr('A fact | where to check it') },
  leaveOut: { label: tr('Leave out'), hint: tr('Not covered'), placeholder: tr('A topic the plan must not cover') },
};
const WHO: Section[] = ['knows', 'newTo', 'about'];
const RIGHT: Section[] = ['objective', 'misconceptions', 'facts', 'leaveOut'];
const ALL: Section[] = [...WHO, ...RIGHT];
/** A brief list holds at most this many (MAX_BRIEF_ITEMS in types.ts). */
const MAX_POINTS = 20;

const newId = () => Math.random().toString(36).slice(2, 10);
const point = (text: string, more: Partial<Point> = {}): Point => ({ id: newId(), text, ...more });
const emptyPoints = (): Points => ({ knows: [], newTo: [], about: [], objective: [], misconceptions: [], facts: [], leaveOut: [] });

/** What was typed or pasted into a section: one point to a line, a fact's source after " | ". */
function typed(section: Section, value: string): Point[] {
  return pointsOf(value).map(line => {
    if (section !== 'facts') return point(line);
    const [statement, ...source] = line.split(' | ');
    return point(statement.trim(), { ...(source.length && { source: source.join(' | ').trim() }), checked: true });
  });
}

/** `id` taken out of its section and put in `to`, before `before` or last; a full section takes nothing. */
function movePoint(points: Points, id: string, to: Section, before?: string): Points {
  const from = ALL.find(s => points[s].some(p => p.id === id));
  if (!from || before === id || (from !== to && points[to].length >= MAX_POINTS)) return points;
  const moving = points[from].find(p => p.id === id)!;
  const next = { ...points, [from]: points[from].filter(p => p.id !== id) };
  const list = [...next[to]], at = before ? list.findIndex(p => p.id === before) : -1;
  list.splice(at < 0 ? list.length : at, 0, moving);
  return { ...next, [to]: list };
}

/** The page as typed. */
interface Draft {
  topic: string; minutes: number; language: string; target: '' | ProductionTarget;
  profile: string; audience: string; points: Points; buildsOn: string[];
  hook: HookMode; hookText: string; question: string; reasoning: string;
  /** Other openings to try too: written after the plan as versions of its opening. */
  hookAlternatives: string[];
  /** Check changeable facts on the web while planning and reviewing. */
  research: boolean;
  looks: { look: string; version: string }[];
  presentation?: PresentationAttachment;
}
const EMPTY: Draft = {
  topic: '', minutes: 3, language: 'English', target: '', profile: '', audience: '', points: emptyPoints(), buildsOn: [],
  hook: 'auto', hookText: '', question: '', reasoning: '', hookAlternatives: [], research: false, looks: [], presentation: undefined,
};

/** The draft kept in this browser; the dialog's topic carries over to a first one. */
function savedDraft(): Draft {
  const saved = store.get<Partial<Draft> | null>(DRAFT, null);
  if (saved) return { ...EMPTY, ...saved, points: { ...emptyPoints(), ...saved.points } };
  return { ...EMPTY, topic: store.get<{ topic?: string }>('cs-motion.storyboard.brief', {}).topic ?? '' };
}

const profilePoints = (p: AudienceProfile, points: Points): Points =>
  ({ ...points, knows: p.knows.map(t => point(t)), newTo: p.newTo.map(t => point(t)), about: pointsOf(p.notes).map(t => point(t)) });

/** A brief as the page shows it. */
function draftOf(b: ExplanationBrief, keep: Draft): Draft {
  const of = (items: string[] = []) => items.map(t => point(t));
  return {
    ...keep, topic: b.topic, minutes: (BOARD_MINUTES as readonly number[]).includes(b.minutes) ? b.minutes : keep.minutes, language: b.language ?? 'English',
    profile: b.audience.profile ?? '', audience: b.audience.name, buildsOn: b.buildsOn ?? [],
    points: {
      knows: of(b.audience.knows), newTo: of(b.audience.newTo), about: of(pointsOf(b.audience.notes)), objective: of(pointsOf(b.objective)),
      misconceptions: of(b.misconceptions), leaveOut: of(b.leaveOut),
      facts: (b.facts ?? []).map(f => point(f.statement, { ...(f.source && { source: f.source }), checked: f.status === 'checked' })),
    },
    hook: b.hook?.mode ?? 'auto', hookText: b.hook?.text ?? '', hookAlternatives: b.hook?.alternatives ?? [], research: !!b.research, question: b.check?.question ?? '', reasoning: b.check?.reasoning ?? '',
    presentation: b.presentation ?? keep.presentation,
  };
}

const textsOf = (d: Draft, s: Section) => d.points[s].map(p => p.text.trim()).filter(Boolean);

/** The page as a brief, leaving out what was left empty. Points join one to a line where the brief keeps text. */
function briefOf(d: Draft): ExplanationBrief {
  const t = (s: Section) => textsOf(d, s);
  const facts = d.points.facts.filter(p => p.text.trim()).map(p => ({ statement: p.text.trim(), ...(p.source?.trim() && { source: p.source.trim() }), status: p.checked ? 'checked' as const : 'supplied' as const }));
  return {
    topic: d.topic.trim(),
    audience: { ...(d.profile && { profile: d.profile }), name: d.audience.trim(), knows: t('knows'), newTo: t('newTo'), ...(t('about').length && { notes: t('about').join('\n') }) },
    ...(d.buildsOn.length && { buildsOn: d.buildsOn }),
    ...(t('objective').length && { objective: t('objective').join('\n') }),
    ...(t('misconceptions').length && { misconceptions: t('misconceptions') }),
    ...(facts.length && { facts }),
    ...(t('leaveOut').length && { leaveOut: t('leaveOut') }),
    hook: { mode: d.hook, ...(d.hook === 'supplied' && { text: d.hookText.trim() }), ...(alternativesOf(d).length && { alternatives: alternativesOf(d) }) },
    minutes: d.minutes,
    ...(d.research && { research: true }),
    ...(d.language.trim() && { language: d.language.trim() }),
    ...(d.presentation && { presentation: d.presentation }),
    ...(d.question.trim() && { check: { question: d.question.trim(), ...(d.reasoning.trim() && { reasoning: d.reasoning.trim() }) } }),
  };
}

const HOOKS: { id: HookMode; label: string }[] = [{ id: 'auto', label: tr('The planner writes one') }, { id: 'supplied', label: tr('This one') }, { id: 'none', label: tr('None') }];
/** The other openings to try, as the brief sends them: written, not the one it opens with, each once, at most two. */
const alternativesOf = (d: Draft) => [...new Set(d.hookAlternatives.map(h => h.trim()).filter(h => h && !(d.hook === 'supplied' && h === d.hookText.trim())))].slice(0, MAX_HOOK_ALTERNATIVES);
const HOOK_KIND_LABEL: Record<string, string> = { mystery: 'Mystery', event: 'Real event', puzzle: 'Puzzle', demonstration: 'Shown happening', stakes: 'Stakes', contrast: 'Contrast' };

interface ChipProps {
  p: Point;
  section: Section;
  disabled: boolean;
  /** A point is being dragged, and this one is where it would land (before it). */
  target: boolean;
  dragged: boolean;
  onDrag(id: string | null): void;
  onOver(id: string): void;
  onChange(change: Partial<Point>): void;
  onRemove(): void;
  onMove(to: Section): void;
}

/** A point: click its words to edit them, drag it or use ⇄ to move it, × to remove it. */
function Chip({ p, section, disabled, target, dragged, onDrag, onOver, onChange, onRemove, onMove }: ChipProps) {
  const [editing, setEditing] = useState<string | null>(null);
  const closed = useRef(false);
  const edit = () => { closed.current = false; setEditing(section === 'facts' && p.source ? `${p.text} | ${p.source}` : p.text); };
  const finish = (keep: boolean) => {
    if (closed.current || editing === null) return;
    closed.current = true;
    const [next] = keep ? typed(section, editing) : [];
    setEditing(null);
    if (!keep) return;
    if (!next) return onRemove();
    // Edited words are the creator's own: no longer a suggestion.
    if (next.text !== p.text || next.source !== p.source) onChange({ text: next.text, source: next.source, ai: false });
  };

  if (editing !== null) {
    return (
      <li className="chip editing">
        <input autoFocus value={editing} aria-label={`Edit the point in ${SECTIONS[section].label}`} onChange={e => setEditing(e.target.value)} onBlur={() => finish(true)}
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); finish(true); } if (e.key === 'Escape') { e.preventDefault(); finish(false); } }} />
      </li>
    );
  }
  return (
    <li className={`chip${p.ai ? ' ai' : ''}${dragged ? ' dragged' : ''}${target ? ' target' : ''}`} draggable={!disabled}
      title={p.ai ? tr('Suggested by AI: keep it, edit it, move it or remove it') : undefined}
      // Marked as dragged a frame later, once the browser has taken its picture of the point to drag.
      onDragStart={e => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', p.text); requestAnimationFrame(() => onDrag(p.id)); }}
      onDragEnd={() => onDrag(null)}
      onDragOver={() => onOver(p.id)}>
      {section === 'facts' && (
        <button type="button" className="chip-check" aria-pressed={!!p.checked} disabled={disabled} onClick={() => onChange({ checked: !p.checked })}
          title={p.checked ? tr('You checked this fact. Click if you have not.') : tr('Taken as supplied. Click once you have checked it.')}><Check className="glyph" /></button>
      )}
      {p.ai && <span className="chip-ai" aria-label={tr('Suggested')}><Sparkles className="glyph" /></span>}
      <button type="button" className="chip-text" disabled={disabled} onClick={edit} title={tr('Edit')}>
        {p.text}{section === 'facts' && p.source && <span className="chip-source"> · {p.source}</span>}
      </button>
      {/* Opens upward when the window has no room for it below the chip. */}
      <details className="dropdown chip-move" onToggle={e => {
        const d = e.currentTarget, menu = d.querySelector('.chip-menu');
        if (!d.open || !menu) return;
        const r = d.getBoundingClientRect(), h = menu.getBoundingClientRect().height + 12;
        d.classList.toggle('up', innerHeight - r.bottom < h && r.top > h);
      }}>
        <summary className="chip-icon" aria-label={tr('Move to another section')} title={tr('Move to another section')}><ArrowLeftRight className="glyph" /></summary>
        <div className="chip-menu" data-label={tr('Move to')}>
          {ALL.filter(s => s !== section).map(s => <button key={s} type="button" disabled={disabled} onClick={() => onMove(s)}>{SECTIONS[s].label}</button>)}
        </div>
      </details>
      <button type="button" className="chip-icon" disabled={disabled} onClick={onRemove} aria-label={tr('Remove')} title={tr('Remove')}><X className="glyph" /></button>
    </li>
  );
}

interface SectionProps {
  section: Section;
  points: Points;
  disabled: boolean;
  dragging: string | null;
  onDrag(id: string | null): void;
  setPoints(change: (points: Points) => Points): void;
}

/** A list of the brief as points, with a field to add more and room to drop a point dragged from another list. */
function PointSection({ section, points, disabled, dragging, onDrag, setPoints }: SectionProps) {
  const meta = SECTIONS[section], list = points[section], full = list.length >= MAX_POINTS;
  const [adding, setAdding] = useState('');
  // While a point is dragged over this list: the point it would land before, or '' for last.
  const [over, setOver] = useState<string | null>(null);
  useEffect(() => { if (!dragging) setOver(null); }, [dragging]);

  const add = (value: string) => {
    const fresh = typed(section, value);
    if (fresh.length) setPoints(all => ({ ...all, [section]: [...all[section], ...fresh].slice(0, MAX_POINTS) }));
    setAdding('');
  };
  const paste = (e: ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData.getData('text');
    if (!text.includes('\n')) return;
    e.preventDefault();
    add(`${adding}${text}`);
  };
  const dragOver = (e: DragEvent<HTMLDivElement>) => {
    if (!dragging) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (!(e.target as HTMLElement).closest('.chip')) setOver('');
  };
  const drop = (e: DragEvent<HTMLDivElement>) => {
    if (!dragging) return;
    e.preventDefault();
    setPoints(all => movePoint(all, dragging, section, over || undefined));
    onDrag(null);
  };
  const update = (id: string, change: Partial<Point>) => setPoints(all => ({ ...all, [section]: all[section].map(p => p.id === id ? { ...p, ...change } : p) }));
  const remove = (id: string) => setPoints(all => ({ ...all, [section]: all[section].filter(p => p.id !== id) }));

  return (
    <div className={`points${over !== null ? ' over' : ''}`} data-section={section} onDragOver={dragOver} onDrop={drop}
      onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(null); }}>
      <div className="field-label">{meta.label}<span>{meta.hint}</span></div>
      <ul className="chips" aria-label={meta.label}>
        {list.map(p => (
          <Chip key={p.id} p={p} section={section} disabled={disabled} dragged={dragging === p.id} target={over === p.id && dragging !== p.id}
            onDrag={onDrag} onOver={id => setOver(id)} onChange={change => update(p.id, change)} onRemove={() => remove(p.id)}
            onMove={to => setPoints(all => movePoint(all, p.id, to))} />
        ))}
        <li className={`chip-add${over === '' ? ' target' : ''}`}>
          <input value={adding} disabled={disabled || full} aria-label={`Add to ${meta.label}`} placeholder={full ? `${MAX_POINTS} points at most` : `+ ${meta.placeholder}`}
            onChange={e => setAdding(e.target.value)} onPaste={paste} onBlur={() => { if (adding.trim()) add(adding); }}
            onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => { if (e.key === 'Enter') { e.preventDefault(); add(adding); } }} />
        </li>
      </ul>
    </div>
  );
}

/**
 * The look library as a grid of previews; one look is picked to try the video in first. The list is read again when
 * the page is back in view, so a look mixed in the library meanwhile is there to pick, and when `fresh` changes:
 * a look was made from here.
 */
function LookPicks({ picked, disabled, fresh, onChange }: { picked: Draft['looks']; disabled: boolean; fresh: number; onChange(change: (picked: Draft['looks']) => Draft['looks']): void }) {
  const [looks, setLooks] = useState<LibraryLookSummary[] | null>(null);
  const [hovered, setHovered] = useState('');
  useEffect(() => {
    const load = () => libraryApi.list().then(list => {
      setLooks(list);
      // A look gone from the library since it was picked is let go; a draft from when several could be picked keeps its first.
      onChange(all => all.length <= MAX_LOOK_PICKS && all.every(p => list.some(l => l.id === p.look)) ? all : all.filter(p => list.some(l => l.id === p.look)).slice(0, MAX_LOOK_PICKS));
    }).catch(() => setLooks(l => l ?? []));
    load();
    const back = () => { if (document.visibilityState === 'visible') load(); };
    document.addEventListener('visibilitychange', back);
    return () => document.removeEventListener('visibilitychange', back);
  }, [fresh]);
  if (!looks) return <p className="hint">{tr('Loading the look library…')}</p>;
  if (!looks.length) return <p className="hint">{tr('No looks in the library yet.')} <a href="/looks.html">{tr('Make one')}</a>{tr(', or choose a look on the board later.')}</p>;
  return (
    <div className="look-picks" role="radiogroup" aria-label={tr('Look')}>
      {looks.map(l => {
        const on = picked.some(p => p.look === l.id);
        return (
          <button key={l.id} type="button" role="radio" className={`look-pick${on ? ' on' : ''}`} aria-checked={on} aria-disabled={disabled}
            title={`${on ? 'Unpick' : 'Pick'} "${l.name}"`}
            onClick={() => { if (!disabled) onChange(() => on ? [] : [{ look: l.id, version: l.version }]); }}
            onMouseEnter={() => setHovered(l.id)} onMouseLeave={() => setHovered('')} onFocus={() => setHovered(l.id)} onBlur={() => setHovered('')}>
            <span className="look-pick-frame">
              <LookPreview look={l} playing={hovered === l.id} />
              {on && <span className="look-pick-n"><Check className="glyph" /></span>}
            </span>
            <span className="look-pick-name">{l.name}</span>
            <span className="look-pick-meta">{l.version}{l.drawn ? ' · 2D' : ''}{l.stills.length && show3d() ? ' · 3D' : ''}</span>
          </button>
        );
      })}
    </div>
  );
}


export default function NewStoryboardPage() {
  const [draft, setDraft] = useState<Draft>(savedDraft);
  const [profiles, setProfiles] = useState<AudienceProfile[]>([]);
  const [examples, setExamples] = useState<{ id: string; brief: ExplanationBrief }[]>([]);
  const [boards, setBoards] = useState<StoryboardSummary[]>([]);
  const [error, setError] = useState('');
  const [said, setSaid] = useState('');
  const [dragging, setDragging] = useState<string | null>(null);
  const [suggesting, setSuggesting] = useState<number | null>(null);
  const [suggested, setSuggested] = useState<BriefSuggestion | null>(null);
  const [hooking, setHooking] = useState<number | null>(null);
  const [hooks, setHooks] = useState<HookSuggestion | null>(null);
  const [now, setNow] = useState(Date.now());
  const [uploadingPpt, setUploadingPpt] = useState(false);
  const [pptDragging, setPptDragging] = useState(false);
  const [pptError, setPptError] = useState('');
  const [showSlidesModal, setShowSlidesModal] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  // Writing needs no tools, so any local model will do.
  const choice = useEngine({ tools: false });
  /** Counts the looks made from here, for the picks to read the library again. */
  const [looksMade, setLooksMade] = useState(0);
  const state = useBoardJob(useCallback((name: string) => { location.href = `/storyboard.html?board=${encodeURIComponent(name)}`; }, []));
  const { job, last } = state;

  useEffect(() => { store.set(DRAFT, draft); }, [draft]);
  useEffect(() => {
    newBoardApi.profiles().then(list => {
      setProfiles(list);
      // A first brief starts from the default audience.
      setDraft(d => d.audience || !list[0] ? d : { ...d, profile: list[0].id, audience: list[0].name, points: profilePoints(list[0], d.points) });
    }).catch(() => undefined);
    newBoardApi.briefs().then(setExamples).catch(() => undefined);
    boardApi.list().then(setBoards).catch(() => undefined);
  }, []);
  useEffect(() => {
    if (!job && suggesting === null && hooking === null) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [job?.id, suggesting, hooking]);

  const set = (change: Partial<Draft>) => setDraft(d => ({ ...d, ...change }));
  // An edit to who it is for is no longer the profile as saved.
  const setPoints = useCallback((change: (points: Points) => Points) => setDraft(d => {
    const points = change(d.points);
    return { ...d, points, ...(WHO.some(s => points[s] !== d.points[s]) && { profile: '' }) };
  }), []);
  const setLooks = useCallback((change: (picked: Draft['looks']) => Draft['looks']) => setDraft(d => { const looks = change(d.looks); return looks === d.looks ? d : { ...d, looks }; }), []);

  const pickProfile = (id: string) => {
    const p = profiles.find(x => x.id === id);
    if (p) setDraft(d => ({ ...d, profile: p.id, audience: p.name, points: profilePoints(p, d.points) }));
  };
  const saveProfile = async () => {
    setError(''); setSaid('');
    try {
      const about = textsOf(draft, 'about');
      const p = await newBoardApi.saveProfile({ name: draft.audience, knows: textsOf(draft, 'knows'), newTo: textsOf(draft, 'newTo'), ...(about.length && { notes: about.join('\n') }) });
      setProfiles(list => [...list.filter(x => x.id !== p.id), p]);
      set({ profile: p.id });
      setSaid(`Saved as the profile “${p.name}”.`);
    } catch (e) { setError((e as Error).message); }
  };

  const suggest = async () => {
    setError(''); setSuggested(null); setSuggesting(Date.now());
    const current: BriefPoints = {
      knows: textsOf(draft, 'knows'), newTo: textsOf(draft, 'newTo'), about: textsOf(draft, 'about'), objective: textsOf(draft, 'objective'),
      facts: draft.points.facts.filter(p => p.text.trim()).map(p => ({ statement: p.text.trim(), ...(p.source && { source: p.source }) })),
    };
    try {
      const s = await newBoardApi.suggest({
        topic: draft.topic,
        ...(draft.audience.trim() && { audience: draft.audience.trim() }),
        minutes: draft.minutes,
        language: draft.language,
        ...(draft.presentation && { presentation: draft.presentation }),
        ...(draft.buildsOn.length && { buildsOn: draft.buildsOn }),
        current,
        engine: choice.engine,
        model: choice.model,
        ...(choice.effort && { effort: choice.effort }),
      });
      const ai = (texts: string[]) => texts.map(t => point(t, { ai: true }));
      // Suggested facts are the model's, not checked: they go to the planner as supplied until you tick them.
      setPoints(all => ({
        ...all, knows: [...all.knows, ...ai(s.knows)], newTo: [...all.newTo, ...ai(s.newTo)], about: [...all.about, ...ai(s.about)], objective: [...all.objective, ...ai(s.objective)],
        facts: [...all.facts, ...s.facts.map(f => point(f.statement, { ...(f.source && { source: f.source }), checked: false, ai: true }))],
      }));
      // Described from the deck: the creator's to edit, and kept if they wrote one meanwhile.
      if (s.topic) setDraft(d => d.topic.trim().length < 8 ? { ...d, topic: s.topic! } : d);
      setSuggested(s);
    } catch (e) { setError((e as Error).message); }
    finally { setSuggesting(null); }
  };

  // Ways to open the video, from the brief as it stands: the creator opens with one, and may try others as versions.
  const suggestHooks = async () => {
    setError(''); setHooking(Date.now());
    try {
      setHooks(await newBoardApi.hooks({
        topic: draft.topic, minutes: draft.minutes, language: draft.language,
        ...(draft.audience.trim() && { audience: draft.audience.trim() }),
        about: textsOf(draft, 'about'), objective: textsOf(draft, 'objective'), misconceptions: textsOf(draft, 'misconceptions'),
        facts: draft.points.facts.filter(p => p.text.trim()).map(p => ({ statement: p.text.trim(), ...(p.source && { source: p.source }) })),
        ...(draft.presentation && { presentation: draft.presentation }),
        engine: choice.engine, model: choice.model, ...(choice.effort && { effort: choice.effort }),
      }));
    } catch (e) { setError((e as Error).message); }
    finally { setHooking(null); }
  };
  const openWith = (lines: string) => setDraft(d => ({ ...d, hook: 'supplied', hookText: lines, hookAlternatives: d.hookAlternatives.filter(h => h.trim() !== lines.trim()) }));
  const tryToo = (lines: string, on: boolean) => setDraft(d => ({ ...d, hookAlternatives: on ? [...d.hookAlternatives, lines].slice(0, MAX_HOOK_ALTERNATIVES) : d.hookAlternatives.filter(h => h !== lines) }));

  const handlePptFile = async (file: File) => {
    if (!file) return;
    if (isMarkdownFile(file.name)) {
      setPptError('');
      try {
        const presentation = parseMarkdown(await file.text(), file.name);
        set({
          presentation,
          ...(draft.topic.trim().length < 8 && presentation.slides[0]?.title && { topic: presentation.slides[0].title }),
        });
        setSaid(`Attached document “${presentation.filename}” (${presentation.slideCount} section${presentation.slideCount === 1 ? '' : 's'}): the planner reads it whole.`);
      } catch (e) { setPptError((e as Error).message); }
      return;
    }
    if (!/\.pptx$/i.test(file.name)) {
      setPptError(tr('Please attach a PowerPoint presentation (.pptx) or a Markdown document (.md).'));
      return;
    }
    const MAX_PPTX_BYTES = 150 * 1024 * 1024; // 150 MB
    if (file.size > MAX_PPTX_BYTES) {
      setPptError(`Presentation file is too large (${Math.round(file.size / (1024 * 1024))}MB). Maximum supported size is 150MB.`);
      return;
    }
    setPptError('');
    setUploadingPpt(true);
    try {
      const res = await newBoardApi.parsePresentation({ filename: file.name, file });
      if (res.ok && res.presentation) {
        // Its pictures are scaled to what a model reads, so the planner and the director can be sent them.
        const presentation = await fitSlidePictures(res.presentation), pictures = pictureCount(presentation);
        set({
          presentation,
          ...(draft.topic.trim().length < 8 && presentation.slides[0]?.title && !/^Slide \d+$/.test(presentation.slides[0].title) && {
            topic: presentation.slides[0].title,
          }),
        });
        setSaid(`Attached presentation “${presentation.filename}” (${presentation.slideCount} slides${pictures ? `, ${pictures} picture${pictures === 1 ? '' : 's'} the planner and the visual director will see` : ''}).`);
      }
    } catch (e) {
      setPptError((e as Error).message);
    } finally {
      setUploadingPpt(false);
    }
  };

  const handlePptDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setPptDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void handlePptFile(file);
  };

  const fillFromPresentation = () => {
    if (!draft.presentation) return;
    const p = draft.presentation;
    const title = p.slides[0]?.title ?? p.filename.replace(/\.(pptx|md|markdown)$/i, '');
    const overview = p.slides.slice(1, 5).map(s => s.title).filter(Boolean);
    const newTopic = draft.topic.trim().length >= 8 ? draft.topic : `${title}: ${overview.join(', ')}`;
    const slideBullets = p.slides.flatMap(s => s.bullets).filter(b => b.length > 8 && b.length < 140);
    const factsToAdd = slideBullets.slice(0, 5).map(b => point(b, { source: p.filename, checked: true }));

    setPoints(cur => ({
      ...cur,
      objective: cur.objective.length ? cur.objective : [point(`Explain ${title} and its core ideas`)],
      facts: [...cur.facts, ...factsToAdd.filter(f => !cur.facts.some(x => x.text === f.text))],
    }));
    set({ topic: newTopic });
    setSaid(p.kind === 'markdown' ? tr('Filled brief points from the document.') : tr('Filled brief points from presentation slides.'));
  };
  const suggestions = ALL.reduce((n, s) => n + draft.points[s].filter(p => p.ai).length, 0);
  const settle = (keep: boolean) => setPoints(all => Object.fromEntries(ALL.map(s => [s, !all[s].some(p => p.ai) ? all[s] : keep ? all[s].map(({ ai: _, ...p }) => p) : all[s].filter(p => !p.ai)])) as Points);
  const added = suggested ? suggested.knows.length + suggested.newTo.length + suggested.about.length + suggested.objective.length + suggested.facts.length : 0;

  const startOver = () => {
    if (!confirm('Clear the whole brief and start over?')) return;
    const p = profiles[0];
    setDraft({ ...EMPTY, ...(p && { profile: p.id, audience: p.name, points: profilePoints(p, emptyPoints()) }) });
    setSuggested(null); setHooks(null); setSaid(''); setError('');
  };

  const busy = !!job;
  const topicReady = draft.topic.trim().length >= 8;
  const ready = topicReady && !!draft.audience.trim() && (draft.hook !== 'supplied' || !!draft.hookText.trim()) && choice.ready && !job;
  const write = async () => {
    setError('');
    try {
      await state.start({
        prompt: draft.topic, minutes: draft.minutes, brief: briefOf(draft),
        ...(draft.presentation && { presentation: draft.presentation }),
        ...(draft.target && { target: draft.target }), ...(draft.looks.length && { looks: draft.looks }),
        engine: choice.engine, model: choice.model, ...(choice.effort && { effort: choice.effort }),
      });
    } catch (e) { setError((e as Error).message); }
  };
  const count = ALL.reduce((n, s) => n + draft.points[s].length, 0);
  const missing = [!topicReady && 'say what the video explains', !draft.audience.trim() && 'name the audience', draft.hook === 'supplied' && !draft.hookText.trim() && 'write the hook'].filter(Boolean);
  const section = (s: Section) => <PointSection key={s} section={s} points={draft.points} disabled={busy} dragging={dragging} onDrag={setDragging} setPoints={setPoints} />;

  return (
    <div className="sb new-page">
      <TopBar section="storyboards" engine>
        <nav className="crumbs" aria-label={tr('Where you are')}>
          <a href="/storyboard.html">{tr('Storyboards')}</a>
          <span aria-hidden="true">/</span>
          <span className="crumb-here" aria-current="page">{tr('New storyboard')}</span>
        </nav>
        <div className="spacer" />
        <SettingsMenu />
      </TopBar>

      <div className="wrap new-wrap">
        <header className="new-head">
          <div className="kicker">{tr('Storyboard')}</div>
          <h1>{tr('New storyboard')}</h1>
          <p className="lede">{tr('Say what the video explains and to whom. One plan is written from it, with the evidence-based rules in library/learning: narration, scenes timed to it, beats, on-screen words. Then every scene is sketched as a plain mock to review the explanation by, before it is produced in a look.')}</p>
        </header>

        <div className="new-layout">
          <div className="new-main">
            <section className="new-sec" aria-labelledby="new-video">
              <div className="sec-head"><h2 className="sec" id="new-video"><span className="new-n">1</span>{tr('The video')}</h2>
                {!!examples.length && (
                  <select aria-label={tr('Start from an example')} value="" disabled={busy} onChange={e => { const b = examples.find(x => x.id === e.target.value); if (b) { setDraft(d => draftOf(b.brief, d)); setSuggested(null); } }}>
                    <option value="">{tr('Start from an example…')}</option>
                    {examples.map(x => <option key={x.id} value={x.id}>{x.brief.topic.slice(0, 70)}{x.brief.topic.length > 70 ? '…' : ''}</option>)}
                  </select>
                )}
              </div>
              <label className="vfield">
                <span className="field-label">{tr('What does the video explain?')}</span>
                <textarea rows={4} maxLength={MAX_TOPIC_CHARS} value={draft.topic} disabled={busy} onChange={e => set({ topic: e.target.value })} autoFocus
                  placeholder={tr('e.g. How a hash table finds a value in one step, and what a collision costs. A whole plan or script can be pasted in too.')} />
              </label>

              {/* PowerPoint Presentation Attachment Area */}
              <div className="vfield">
                <span className="field-label">{tr('Source: presentation or document')}</span>
                {!draft.presentation ? (
                  <div
                    className={`ppt-dropzone${pptDragging ? ' dragging' : ''}`}
                    onDragOver={e => { e.preventDefault(); setPptDragging(true); }}
                    onDragLeave={() => setPptDragging(false)}
                    onDrop={handlePptDrop}>
                    <input
                      type="file"
                      ref={fileInputRef}
                      accept=".pptx,.md,.markdown"
                      style={{ display: 'none' }}
                      onChange={e => { const f = e.target.files?.[0]; if (f) void handlePptFile(f); }}
                    />
                    <button
                      type="button"
                      className="btn-ppt-upload"
                      disabled={busy || uploadingPpt}
                      onClick={() => fileInputRef.current?.click()}>
                      {uploadingPpt ? tr('Reading PowerPoint…') : <><Presentation className="glyph" aria-hidden="true" /> {tr('Attach PowerPoint (.pptx) or Markdown (.md)')}</>}
                    </button>
                    <span className="hint">{tr('Drop a .pptx slide deck or a .md document here to base the video plan on it.')}</span>
                    {pptError && <span className="error">{pptError}</span>}
                  </div>
                ) : (
                  <div className="ppt-attached-card">
                    <div className="ppt-icon-col">
                      <span className="ppt-badge">{draft.presentation.kind === 'markdown' ? 'MD' : 'PPTX'}</span>
                    </div>
                    <div className="ppt-info-col">
                      <div className="ppt-filename">{draft.presentation.filename}</div>
                      <div className="ppt-meta">
                        {draft.presentation.slideCount} {draft.presentation.kind === 'markdown' ? tr('sections') : tr('slides extracted')}
                        {draft.presentation.slides[0]?.title && ` · “${draft.presentation.slides[0].title}”`}
                      </div>
                    </div>
                    <div className="ppt-actions-col">
                      <button
                        type="button"
                        className="btn-sm"
                        disabled={busy}
                        onClick={() => setShowSlidesModal(true)}
                        title={tr('Preview presentation slides')}>
                        {draft.presentation.kind === 'markdown' ? tr('View sections') : tr('View slides')}
                      </button>
                      <button
                        type="button"
                        className="btn-sm"
                        disabled={busy}
                        onClick={fillFromPresentation}
                        title={tr('Populate topic and points from slides')}>
                        ✦ {draft.presentation.kind === 'markdown' ? tr('Use document for brief') : tr('Use slides for brief')}
                      </button>
                      <button
                        type="button"
                        className="chip-icon"
                        disabled={busy}
                        onClick={() => set({ presentation: undefined })}
                        title={tr('Remove presentation')}
                        aria-label={tr('Remove presentation')}>
                        ×
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="new-row">
                <div className="vfield">
                  <span className="field-label">{tr('Length')}</span>
                  <div className="seg-btns" role="radiogroup" aria-label={tr('Length')}>
                    {BOARD_MINUTES.map(m => <button key={m} type="button" role="radio" aria-checked={draft.minutes === m} disabled={busy} onClick={() => set({ minutes: m })}>{m} {tr('min')}</button>)}
                  </div>
                </div>
                <div className="vfield">
                  <span className="field-label">{tr('Language')}</span>
                  <div className="lang-selector-group">
                    <div className="seg-btns" role="radiogroup" aria-label={tr('Language')}>
                      <button
                        type="button"
                        role="radio"
                        aria-checked={draft.language === 'English'}
                        disabled={busy}
                        onClick={() => set({ language: 'English' })}>
                        English
                      </button>
                      <button
                        type="button"
                        role="radio"
                        aria-checked={draft.language === 'Ukrainian' || draft.language === 'Українська'}
                        disabled={busy}
                        onClick={() => set({ language: 'Ukrainian' })}>
                        🇺🇦 Українська
                      </button>
                    </div>
                    {draft.language !== 'English' && draft.language !== 'Ukrainian' && draft.language !== 'Українська' && (
                      <input
                        value={draft.language}
                        disabled={busy}
                        style={{ width: '130px' }}
                        onChange={e => set({ language: e.target.value })}
                      />
                    )}
                  </div>
                  {(draft.language === 'Ukrainian' || draft.language === 'Українська') && (
                    <span className="hint-uk">🇺🇦 План, дикторський текст та підписи створюватимуться українською мовою.</span>
                  )}
                </div>
              </div>
              <div className="new-suggest">
                <button type="button" className="go" disabled={(!topicReady && !draft.presentation) || busy || suggesting !== null || !choice.ready} onClick={suggest}>
                  {suggesting !== null ? `Filling in… ${clock((now - suggesting) / 1000)}` : tr('✦ Fill in with AI')}
                </button>
                <p className="hint">
                  {suggesting !== null ? `${ENGINE_LABEL[choice.engine]} ${choice.model} ` + tr('is writing what they know, what is new to them, about them, the objective and the facts.')
                    : !topicReady && draft.presentation ? `${ENGINE_LABEL[choice.engine]} ${choice.model} ` + tr('describes the video from the attached presentation and suggests the points below. Your own points stay; its points are marked ✦.')
                    : !topicReady ? tr('Describe the video or attach a presentation first, then let AI suggest the points below.')
                      : `${ENGINE_LABEL[choice.engine]} ${choice.model} ` + tr('suggests what they know, what is new to them, about them, the objective and facts from the description. Your own points stay; its points are marked ✦.')}
                </p>
              </div>
              {suggested && suggesting === null && (
                <p className="hint" role="status">
                  {suggested.topic ? `${tr('Described the video from the presentation.')} ` : ''}{added ? `Added ${added} suggestion${added === 1 ? '' : 's'}` : tr('Nothing to add: the brief already has what it needs')} {tr('in')} {took(suggested.seconds)}{andSpend(suggested.cost)}{tr('. Suggested facts are taken as supplied until you tick ✓.')}
                </p>
              )}
              {!!suggestions && (
                <div className="new-settle">
                  <span className="hint">{suggestions} {tr('suggested point')}{suggestions === 1 ? '' : 's'} {tr('marked ✦')}</span>
                  <button type="button" className="quiet" disabled={busy} onClick={() => settle(true)}>{tr('Keep them all')}</button>
                  <button type="button" className="quiet" disabled={busy} onClick={() => settle(false)}>{tr('Remove them')}</button>
                </div>
              )}
            </section>

            <section className="new-sec" aria-labelledby="new-who">
              <div className="sec-head"><h2 className="sec" id="new-who"><span className="new-n">2</span>{tr('Who it is for')}</h2><p>{tr('One audience per video')}</p></div>
              <div className="new-row new-audience">
                <select aria-label={tr('Audience profile')} value={draft.profile} disabled={busy} onChange={e => pickProfile(e.target.value)}>
                  <option value="">{tr('No profile')}</option>
                  {profiles.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
                <input aria-label={tr('Audience name')} value={draft.audience} disabled={busy} onChange={e => set({ audience: e.target.value, profile: '' })} placeholder={tr('e.g. Backend engineers')} />
                <button type="button" className="quiet" onClick={saveProfile} disabled={busy || !draft.audience.trim()}>{tr('Save as profile')}</button>
              </div>
              {said && <p className="hint" role="status">{said}</p>}
              <div className="points-grid three">{WHO.map(section)}</div>
            </section>

            <section className="new-sec" aria-labelledby="new-right">
              <div className="sec-head"><h2 className="sec" id="new-right"><span className="new-n">3</span>{tr('What the plan must get right')}</h2><p>{tr('Drag a point between any lists, or move it with ⇄')}</p></div>
              <div className="points-grid">{RIGHT.map(section)}</div>
            </section>

            <section className="new-sec" aria-labelledby="new-looks">
              <div className="sec-head"><h2 className="sec" id="new-looks"><span className="new-n">4</span>{tr('Look')}</h2><p>{tr('One per video · hover to play')}</p></div>
              <p className="hint">{tr('The plan and its mock stay plain. The look you pick comes first in Look & style and in the 2D animatic.')}</p>
              <p className="new-look-mix">{tr('One look per video. To use two or three looks together, mix them into a new look in the Looks library, then pick the mix here.')}{' '}
                <a href={`/looks.html?mix=${draft.looks[0]?.look ?? ''}`} target="_blank" rel="noreferrer">{tr('Mix looks in the library')}</a></p>
              <DeckLook presentation={draft.presentation} choice={choice} disabled={busy} then={tr('It is picked for this video.')}
                onMade={look => { setLooks(() => [{ look: look.id, version: look.versions[0].id }]); setLooksMade(n => n + 1); }} />
              <LookPicks picked={draft.looks} disabled={busy} fresh={looksMade} onChange={setLooks} />
              <div className="vfield">
                <span className="field-label">{tr('Produce in')}<span>{tr('Optional · decides what the visual direction can do; the plan is the same either way')}</span></span>
                <div className="seg-btns" role="radiogroup" aria-label={tr('Produce in')}>
                  {([['', 'Decide later'], ['canvas', 'Canvas 2D'], ['blender', 'Blender 3D']] as const).filter(([v]) => show3d() || v !== 'blender').map(([v, label]) => (
                    <button key={v} type="button" role="radio" aria-checked={draft.target === v} disabled={busy} onClick={() => set({ target: v })}>{label}</button>
                  ))}
                </div>
              </div>
            </section>

            <section className="new-sec" aria-labelledby="new-more">
              <div className="sec-head"><h2 className="sec" id="new-more"><span className="new-n">5</span>{tr('The rest')}</h2><p>{tr('Optional')}</p></div>
              <div className="vfield">
                <span className="field-label">{tr('Hook')}<span>{tr('How the first seconds give the viewer a reason to stay')}</span></span>
                <div className="hook-row">
                  <div className="seg-btns" role="radiogroup" aria-label={tr('Hook')}>
                    {HOOKS.map(h => <button key={h.id} type="button" role="radio" aria-checked={draft.hook === h.id} disabled={busy} onClick={() => set({ hook: h.id })}>{h.label}</button>)}
                  </div>
                  <button type="button" className="quiet" disabled={busy || !topicReady || hooking !== null || !choice.ready} onClick={suggestHooks}
                    title={topicReady ? tr('Three or four ways to open it, each a different kind, from the brief as it stands') : tr('Say what the video explains first')}>
                    {hooking !== null ? `${tr('Suggesting hooks…')} ${took((now - hooking) / 1000)}` : `✦ ${tr('Suggest hooks')}`}</button>
                </div>
                {draft.hook === 'supplied' && <textarea rows={3} aria-label={tr('The hook')} value={draft.hookText} disabled={busy} onChange={e => set({ hookText: e.target.value })} placeholder={tr('The question or moment to open on')} />}
                {!!hooks?.hooks.length && <div className="hook-cards">{hooks.hooks.map(h => {
                  const opening = draft.hook === 'supplied' && draft.hookText.trim() === h.lines.trim(), also = draft.hookAlternatives.includes(h.lines);
                  return <article key={h.kind} className={`hook-card${opening ? ' on' : also ? ' also' : ''}`}>
                    <p className="hook-card-head"><span className="hook-kind">{tr(HOOK_KIND_LABEL[h.kind] ?? h.kind)}</span> <b>{h.label}</b></p>
                    <p className="hook-lines">“{h.lines}”</p>
                    {h.payoff && <p className="hint">{tr('Pays off:')} {h.payoff}</p>}
                    <div className="hook-card-actions">
                      <button type="button" className="quiet" disabled={busy || opening} onClick={() => openWith(h.lines)}>{opening ? tr('Opens the video') : tr('Open with this')}</button>
                      {!opening && <label className="check"><input type="checkbox" checked={also} disabled={busy || (!also && draft.hookAlternatives.length >= MAX_HOOK_ALTERNATIVES)} onChange={e => tryToo(h.lines, e.target.checked)} /> {tr('Also try it as a version')}</label>}
                    </div>
                  </article>;
                })}</div>}
                {!!alternativesOf(draft).length && <div className="hook-also">
                  <p className="hint">{tr('Written after the plan as versions of its opening, to play in the whole video and keep one:')}</p>
                  <ul className="chips">{alternativesOf(draft).map(h => <li key={h} className="chip"><span className="chip-text">{h.length > 90 ? `${h.slice(0, 90)}…` : h}</span>
                    <button type="button" className="chip-x" aria-label={tr('Remove')} disabled={busy} onClick={() => tryToo(h, false)}><X className="glyph" /></button></li>)}</ul>
                </div>}
              </div>
              <label className="check research-check" title={tr('The planner, the versions and the educator search and read sources for anything that can change or be disputed, instead of relying on what they remember. Slower, and a little more expensive.')}>
                <input type="checkbox" checked={draft.research} disabled={busy || choice.engine !== 'claude'} onChange={e => set({ research: e.target.checked })} />
                {tr('Check facts on the web while planning and reviewing')}{choice.engine !== 'claude' && <span className="hint"> {tr('(on Claude)')}</span>}
              </label>
              {!!boards.length && (
                <div className="vfield">
                  <span className="field-label">{tr('Builds on')}<span>{tr('Earlier videos whose objectives the viewer already has')}</span></span>
                  <div className="brief-boards">
                    {boards.map(b => <label key={b.name} className="check"><input type="checkbox" disabled={busy} checked={draft.buildsOn.includes(b.name)}
                      onChange={e => set({ buildsOn: e.target.checked ? [...draft.buildsOn, b.name] : draft.buildsOn.filter(x => x !== b.name) })} /> {b.title}</label>)}
                  </div>
                </div>
              )}
              <label className="vfield"><span className="field-label">{tr('Check question')}<span>{tr('Never shown to the planner; asked of the plan at review')}</span></span>
                <textarea rows={2} value={draft.question} disabled={busy} onChange={e => set({ question: e.target.value })} placeholder={tr('A question the viewer should be able to answer afterwards')} /></label>
              {draft.question.trim() && <label className="vfield"><span className="field-label">{tr('Its expected reasoning')}</span>
                <textarea rows={2} value={draft.reasoning} disabled={busy} onChange={e => set({ reasoning: e.target.value })} /></label>}
            </section>
          </div>

          <aside className="new-aside" aria-label={tr('Plan it')}>
            <h2 className="sec">{tr('Plan it')}</h2>
            <dl className="new-summary">
              <div><dt>{tr('Video')}</dt><dd>{topicReady ? `${draft.minutes} min · ${draft.language || 'English'}` : tr('Not described yet')}</dd></div>
              <div><dt>{tr('Audience')}</dt><dd>{draft.audience.trim() || tr('Not named yet')}</dd></div>
              <div><dt>{tr('Points')}</dt><dd>{count}{suggestions ? ` · ${suggestions} suggested` : ''}</dd></div>
              <div><dt>{tr('Look')}</dt><dd>{draft.looks.length ? tr('Picked') : tr('Choose later')}</dd></div>
            </dl>
            <EngineNote choice={choice} />
            <div className="actions">
              {job
                ? <button type="button" className="go stop" onClick={state.cancel}>{tr('Stop')}</button>
                : <button type="button" className="go" disabled={!ready} onClick={write}>{tr('Plan the storyboard')}</button>}
            </div>
            {job && <p className="hint ticking"><span role="status">{jobLine(job)}</span> · {ENGINE_LABEL[job.engine]} {job.model} · {clock((now - job.started) / 1000)}</p>}
            {!job && !!missing.length && <p className="hint">{tr('To plan it,')} {missing.join(' and ')}.</p>}
            {!job && !missing.length && <p className="hint">{tr('A few minutes for a long video, then the board opens and its scenes are sketched one by one. It keeps going if you leave this page.')}</p>}
            {error && <p className="error" role="alert">{error}</p>}
            {!job && last && !last.ok && <p className="error">{last.error}</p>}
            <button type="button" className="quiet new-over" disabled={busy} onClick={startOver}>{tr('Start over')}</button>
          </aside>
        </div>
      </div>

      {showSlidesModal && draft.presentation && <SlidesModal presentation={draft.presentation} onClose={() => setShowSlidesModal(false)} />}
    </div>
  );
}

/** The slides or sections read from the attached file, over the page. */
function SlidesModal({ presentation, onClose }: { presentation: PresentationAttachment; onClose(): void }) {
  const box = useRef<HTMLDivElement>(null);
  useModalFocus(box);
  return (
    <div className="slides-modal-backdrop" onClick={onClose}>
      <div className="slides-modal" role="dialog" aria-modal="true" aria-labelledby="slides-modal-h" tabIndex={-1} ref={box}
        onClick={e => e.stopPropagation()} onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } }}>
        <div className="slides-modal-head">
          <h3 id="slides-modal-h">
            <Presentation className="glyph" aria-hidden="true" /> {presentation.filename} ({presentation.slideCount} {presentation.kind === 'markdown' ? tr('sections') : tr('slides extracted')})
          </h3>
          <button type="button" className="chip-icon" onClick={onClose} title={tr('Close')} aria-label={tr('Close')}><X className="glyph" /></button>
        </div>
        <div className="slides-modal-body">
          {presentation.slides.map(slide => (
            <div key={slide.number} className="slide-item-card">
              <div className="slide-item-title">
                <span className="slide-num-pill">#{slide.number}</span>
                {slide.title}
              </div>
              {!!slide.pictures?.length && (
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', margin: '8px 0' }}>
                  {slide.pictures.map(src => <img key={src} src={`/${src}`} alt="" loading="lazy" style={{ maxHeight: '140px', maxWidth: '100%', borderRadius: '6px', border: '1px solid var(--line, rgba(128,128,128,.3))' }} />)}
                </div>
              )}
              {!!slide.bullets.length && (
                <ul className="slide-item-bullets">
                  {slide.bullets.map((b, idx) => <li key={idx}>{b}</li>)}
                </ul>
              )}
              {presentation.kind === 'markdown' && !slide.bullets.length && slide.text && (
                <div className="slide-item-notes">{slide.text.length > 600 ? `${slide.text.slice(0, 600)}…` : slide.text}</div>
              )}
              {slide.notes && (
                <div className="slide-item-notes">
                  <strong>Notes:</strong> {slide.notes}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
