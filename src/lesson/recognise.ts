// The learner's speech checked by the recogniser their own browser has (the Web Speech API), so a lesson needs no server:
//   - Safari on a Mac, an iPhone or an iPad: the operating system's own (Siri's engine; Siri or dictation must be on);
//   - Chrome (139 on) and Firefox (160 on) on a computer, Windows or Mac: a speech model on the device, its language pack
//     fetched by the browser the first time;
//   - anything else (Edge's and an older Chrome's online service) only when the lesson allows it ("any"): the voice leaves
//     the device there;
//   - none (Edge, Android, a browser inside another app, the studio's own window), or no microphone: the speaking parts of
//     the lesson are off, and it says which browser has them (`Speech`). A recording of the lesson pretends (`demo`: the
//     page sets `__lessonSpeech`), its words lighting as they would be heard.
// What was heard is set beside what there was to say, word by word (`compare`), and nothing is kept.

type Alternative = { transcript: string };
interface ResultList { length: number; [i: number]: { isFinal: boolean; length: number; [k: number]: Alternative } }
interface Recognition {
  lang: string; continuous: boolean; interimResults: boolean; maxAlternatives: number; processLocally?: boolean;
  onresult: ((e: { results: ResultList }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(track?: MediaStreamTrack): void; stop(): void; abort(): void;
}
interface RecognitionClass {
  new (): Recognition;
  available?(o: { langs: string[]; processLocally: boolean }): Promise<string>;
  install?(o: { langs: string[]; processLocally: boolean }): Promise<boolean>;
}
const recognition = (): RecognitionClass | null => {
  const w = globalThis as unknown as { SpeechRecognition?: RecognitionClass; webkitSpeechRecognition?: RecognitionClass };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};

/** What checks the speech: a model on the device, the system's own recogniser (Safari), or a service online. */
export interface Engine { kind: 'device' | 'system' | 'service'; lang: string }
export type SpeechPolicy = 'device' | 'any' | 'off';
/** English as spoken where the lesson is, then the one every pack has. */
const LANGS = ['en-GB', 'en-US'];
/** It failed here (the microphone refused, Siri off, no service behind it): not asked again until `retrySpeech`. */
let dead = false;

/** Whether the learner can speak here, and why not: no engine in this browser, no microphone, Siri and dictation off. */
export interface Speech { state: 'ready' | 'fetching' | 'off' | 'demo'; engine: Engine | null; why?: 'browser' | 'mic' | 'siri' }
let now: Speech | null = null, why: Speech['why'];
const told = new Set<(s: Speech) => void>();
/** What was last found (null: not looked yet). */
export const speechNow = () => now;
/** Told each time it changes (a pack arrived, the microphone refused). */
export function onSpeech(f: (s: Speech) => void) { told.add(f); return () => { told.delete(f); }; }
function set(s: Speech) { const was = now; now = s; if (!was || was.state !== s.state || was.why !== s.why) told.forEach(f => f(s)); return s; }
/** It cannot be used after all. */
export function speechFailed(because: NonNullable<Speech['why']>) { dead = true; why = because; set({ state: 'off', engine: null, why }); }
/** Asked for again (the microphone allowed since). */
export function retrySpeech(policy: SpeechPolicy) { dead = false; why = undefined; return checkSpeech(policy); }
const demo = () => (globalThis as { __lessonSpeech?: string }).__lessonSpeech === 'demo';
/** Looks (a language pack is fetched where the browser has one for it), and says what the learner can do now. */
export async function checkSpeech(policy: SpeechPolicy): Promise<Speech> {
  if (demo()) return set({ state: 'demo', engine: null });
  if (dead) return set({ state: 'off', engine: null, why });
  const engine = await speechEngine(policy);
  if (engine) return set({ state: 'ready', engine });
  const f = await (found ??= look(policy));
  if (f.pack && !navigator.webdriver) { void prepareSpeech(policy); return set({ state: 'fetching', engine: null }); }
  return set({ state: 'off', engine: null, why: 'browser' });
}
let found: Promise<{ engine: Engine | null; pack?: string }> | null = null;

/** Safari's recogniser, known at once: it must be started in the press itself. */
export function systemEngine(policy: SpeechPolicy): Engine | null {
  const C = recognition();
  return !dead && policy !== 'off' && C && typeof C.available !== 'function' && /Apple/.test(navigator.vendor) ? { kind: 'system', lang: 'en-GB' } : null;
}

async function look(policy: SpeechPolicy): Promise<{ engine: Engine | null; pack?: string }> {
  const C = recognition(), system = systemEngine(policy);
  if (!C || policy === 'off') return { engine: null };
  if (system) return { engine: system };
  let pack: string | undefined;
  if (typeof C.available === 'function') {
    for (const lang of LANGS) {
      const s = await C.available({ langs: [lang], processLocally: true }).catch(() => 'unavailable');
      if (s === 'available') return { engine: { kind: 'device', lang } };
      if (s === 'downloadable' || s === 'downloading') pack ??= lang;
    }
  }
  return { engine: policy === 'any' ? { kind: 'service', lang: LANGS[0] } : null, pack };
}
/** The engine ready now, if there is one (never waits for a pack). */
export async function speechEngine(policy: SpeechPolicy): Promise<Engine | null> {
  if (dead) return null;
  return (await (found ??= look(policy))).engine;
}
let fetching: Promise<void> | null = null, tries = 0;
/** The language pack asked for, where the browser has one to fetch; asked once more on the learner's next press if it was not given. */
export function prepareSpeech(policy: SpeechPolicy): Promise<void> {
  return fetching ??= (async () => {
    const C = recognition(), f = await (found ??= look(policy));
    // (a page driven by a script, a recording's or a test's, fetches nothing)
    if (!f.pack || f.engine || !C?.install || navigator.webdriver) return;
    tries++;
    if (await C.install({ langs: [f.pack], processLocally: true }).catch(() => false)) { found = Promise.resolve({ engine: { kind: 'device', lang: f.pack } }); void checkSpeech(policy); return; }
    fetching = null;
    if (tries < 2) window.addEventListener('pointerdown', () => { void prepareSpeech(policy); }, { once: true });
    else { found = Promise.resolve({ engine: null }); void checkSpeech(policy); }
  })();
}

export interface Hearing { texts: string[]; error?: string }
/** One listening: `onText` is told what is heard as it goes (the likeliest first); `ended` is the last of it. */
export function recognise(e: Engine, o: { track?: MediaStreamTrack | null; onText?(texts: string[]): void }): { stop(): void; ended: Promise<Hearing> } {
  const C = recognition()!, r = new C();
  let texts: string[] = [], error: string | undefined, stopped = false, end: () => void = () => {};
  const ended = new Promise<Hearing>(res => { end = () => res({ texts, error }); });
  r.lang = e.lang; r.continuous = true; r.interimResults = true; r.maxAlternatives = 3;
  if (e.kind === 'device') r.processLocally = true;
  r.onresult = ev => {
    const list: string[] = [];
    for (let k = 0; k < 3; k++) {
      const parts: string[] = [];
      for (let i = 0; i < ev.results.length; i++) { const x = ev.results[i]; parts.push((x[Math.min(k, x.length - 1)]?.transcript ?? '').trim()); }
      const t = parts.filter(Boolean).join(' ');
      if (t && !list.includes(t)) list.push(t);
    }
    texts = list;
    o.onText?.(list);
  };
  r.onerror = ev => {
    error = ev.error;
    // refused, or nothing behind it: this browser is not asked again
    if (['not-allowed', 'audio-capture'].includes(ev.error)) speechFailed('mic');
    else if (ev.error === 'service-not-allowed') speechFailed(e.kind === 'system' && /^((?!CriOS|FxiOS|EdgiOS|OPT\/).)*Safari/.test(navigator.userAgent) ? 'siri' : 'browser');
    else if (['network', 'language-not-supported'].includes(ev.error)) speechFailed('browser');
  };
  let gone = false;
  r.onend = () => { gone = true; end(); };
  const fail = () => { error = 'start'; speechFailed('browser'); end(); };
  try { if (o.track) r.start(o.track); else r.start(); } catch { try { r.start(); } catch { fail(); } }
  return {
    stop() {
      if (stopped) return;
      stopped = true;
      try { r.stop(); } catch { /* ended already */ }
      // one that never says it ended (Safari now and then) is let go
      setTimeout(() => { if (!gone) { try { r.abort(); } catch { /* gone */ } } end(); }, 1600);
    },
    ended,
  };
}

// ---- what was heard beside what there was to say ----
const NUMBERS: Record<string, string> = Object.fromEntries('zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ').map((w, i) => [w, String(i)]));
const tokens = (s: string) => s.toLowerCase().replace(/[‘’]/g, '\'').replace(/‑/g, '-')
  .replace(/\bwon't\b/g, 'will not').replace(/\bcan't\b/g, 'can not').replace(/n't\b/g, ' not').replace(/\b(it|that|here|there|what|where|who)'s\b/g, '$1 is').replace(/'m\b/g, ' am').replace(/'re\b/g, ' are').replace(/'ll\b/g, ' will').replace(/'ve\b/g, ' have').replace(/'d\b/g, ' would')
  .replace(/\bml\b|\bmillilitres?\b|\bmilliliters?\b/g, 'ml').replace(/\b(a|one) hundred\b/g, '100').replace(/'/g, '').split(/[^\p{L}\p{N}]+/u).filter(Boolean).map(w => NUMBERS[w] ?? w);
/** Two words taken as one: the same, or (a long one) a letter apart, as a recogniser's spelling or a clipped ending is. */
function same(a: string, b: string) {
  if (a === b) return true;
  if (Math.min(a.length, b.length) < 4 || Math.abs(a.length - b.length) > 1 || /\d/.test(a + b)) return false;
  let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return a.length === b.length ? a.slice(i + 1) === b.slice(i + 1) : a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}
export interface Compared { /** Each unit (a word, a tile) heard or not. */ hits: boolean[]; /** The share of the words heard, 0 … 1. */ share: number; heard: number; of: number; /** The transcript it is judged by. */ text: string }
/** The units of a line (its words as shown) set beside each transcript, in order; the best of them. */
export function compare(units: string[], texts: string[]): Compared {
  const want = units.flatMap((u, k) => tokens(u).map(t => ({ t, k })));
  const score = (text: string): Compared => {
    const got = tokens(text), n = want.length, m = got.length;
    // the longest run of words in common, in order
    const L = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = same(want[i].t, got[j]) ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    const hit = new Array<boolean>(n).fill(false);
    for (let i = 0, j = 0; i < n && j < m;) { if (same(want[i].t, got[j]) && L[i][j] === L[i + 1][j + 1] + 1) { hit[i] = true; i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++; }
    // words written apart or together ("carry on", "carryon")
    for (let i = 0; i + 1 < n; i++) if ((!hit[i] || !hit[i + 1]) && got.includes(want[i].t + want[i + 1].t)) hit[i] = hit[i + 1] = true;
    const hits = units.map((_, k) => want.every((w, i) => w.k !== k || hit[i])), heard = hit.filter(Boolean).length;
    return { hits, share: n ? heard / n : 0, heard: hits.filter(Boolean).length, of: units.length, text };
  };
  return (texts.length ? texts : ['']).map(score).reduce((a, b) => b.share > a.share ? b : a);
}
/** A transcript as a sentence: its first letter, the pronoun and its mark. */
export function sentence(text: string): string {
  const t = text.trim().replace(/\s+/g, ' ').replace(/\bi\b/g, 'I').replace(/\bi'/g, 'I\'');
  if (!t) return '';
  return t[0].toUpperCase() + t.slice(1) + (/[.?!]$/.test(t) ? '' : /^(could|can|would|will|may|is|are|do|does|what|where|when|how|who)\b/i.test(t) ? '?' : '.');
}
