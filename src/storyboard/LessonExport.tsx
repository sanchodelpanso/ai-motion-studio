// The Export workspace of a lesson board: the lesson as a standalone artifact (tools/lesson-export.ts), a website
// folder or a JavaScript library, with how the page sizes it and, when it has live conversations, where their lines are
// answered: the export's own Node server (Claude, configured here) or a backend of the creator's. Each export is built
// on this computer, can be opened here as it will run elsewhere, and downloads as a zip. Or a video of the whole flow,
// played through by itself (LessonVideo.tsx).
import { useCallback, useEffect, useState } from 'react';
import { lang, tr } from '../i18n/index.ts';
import LessonVideo from './LessonVideo.tsx';
import type { StoryboardDoc } from './types.ts';

type Format = 'site' | 'library';
type Fit = 'window' | 'width' | 'fixed';
type Effort = 'low' | 'medium' | 'high';
interface Talk { live: boolean; endpoint: string; server: boolean; model: string; effort: Effort; keyEnv: string; origins: string }
interface Settings { format: Format; fit: Fit; urlState: boolean; talk: Talk }
interface FileInfo { path: string; bytes: number; gzip?: number }
interface Summary { format: Format; at: number; settings: Settings; size: [number, number]; files: FileInfo[]; bytes: number; talk: { id: string; title: string }[]; notes: string[] }
interface Info { settings: Settings; talk: { id: string; title: string }[]; size: [number, number]; explore: boolean; last: Partial<Record<Format, Summary>> }

const api = (board: string, rest = '') => `/api/storyboards/${encodeURIComponent(board)}/lesson/export${rest}`;
const size = (n: number) => n >= 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`;
const when = (at: number) => new Date(at).toLocaleString(lang, { dateStyle: 'medium', timeStyle: 'short' });

export default function LessonExport({ doc }: { doc: StoryboardDoc }) {
  const [info, setInfo] = useState<Info | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [video, setVideo] = useState(false);
  const load = useCallback(async () => {
    try {
      const res = await fetch(api(doc.id)), body = await res.json() as Info & { error?: string };
      if (!res.ok) throw new Error(body.error ?? res.statusText);
      setInfo(body); setSettings(s => s ?? body.settings);
    } catch (e) { setError((e as Error).message); }
  }, [doc.id]);
  useEffect(() => { void load(); }, [load]);

  if (!info || !settings) return <p className="hint">{error || tr('Loading…')}</p>;
  const set = (patch: Partial<Settings>) => setSettings({ ...settings, ...patch });
  const setTalk = (patch: Partial<Talk>) => setSettings({ ...settings, talk: { ...settings.talk, ...patch } });
  const { format, talk } = settings, [W, H] = info.size, last = info.last[format], site = format === 'site';
  const ownEndpoint = !/^(https?:\/\/|\/)/.test(talk.endpoint), off = !talk.live;

  const run = async () => {
    setBusy(true); setError('');
    try {
      const res = await fetch(api(doc.id), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(settings) });
      const body = await res.json() as Summary & { error?: string };
      if (!res.ok) throw new Error(body.error ?? res.statusText);
      setInfo({ ...info, settings: body.settings, last: { ...info.last, [body.format]: body } });
      setSettings(body.settings);
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };

  return <section aria-labelledby="lesson-export-h">
    <h2 className="visually-hidden" id="lesson-export-h">{tr('Export the lesson')}</h2>
    <div className="export">
      <div className="export-grid">
        <div className="vfield">
          <span className="field-label">{tr('As')}</span>
          <div className="seg-btns" role="radiogroup" aria-label={tr('Export as')}>
            <button role="radio" aria-checked={!video && site} disabled={busy} onClick={() => { setVideo(false); set({ format: 'site' }); }}>{tr('Website (HTML + JS)')}</button>
            <button role="radio" aria-checked={!video && !site} disabled={busy} onClick={() => { setVideo(false); set({ format: 'library' }); }}>{tr('JavaScript library')}</button>
            <button role="radio" aria-checked={video} disabled={busy} onClick={() => setVideo(true)}>{tr('Video (MP4)')}</button>
          </div>
          <p className="hint">{video
            ? tr('The whole lesson played through by itself, as a learner would: each step\'s lines heard, its task done by a hand on the real controls, then on to the next. With its voice and sounds; live conversations answer from their written lines.')
            : site
              ? tr('A folder to upload to any static host: index.html, the player, the lesson and its files. Open it as a page, or frame it in another.')
              : tr('A module for your own site or app: mount(element, options) or the <lesson-player> element, with the lesson beside it, types and a demo page.')}</p>
        </div>
        {!video && <div className="vfield">
          <span className="field-label">{tr('On the page')}<span>{tr('the card is {w} × {h}: set it with Viewport in the Lesson tab', { w: W, h: H })}</span></span>
          <div className="seg-btns" role="radiogroup" aria-label={tr('On the page')}>
            <button role="radio" aria-checked={settings.fit === 'window'} disabled={busy} onClick={() => set({ fit: 'window' })}>{tr('Fill the window')}</button>
            <button role="radio" aria-checked={settings.fit === 'width'} disabled={busy} onClick={() => set({ fit: 'width' })}>{tr('Container width')}</button>
            <button role="radio" aria-checked={settings.fit === 'fixed'} disabled={busy} onClick={() => set({ fit: 'fixed' })}>{tr('Actual size')}</button>
          </div>
          <p className="hint">{settings.fit === 'window' ? tr('As large as the browser window allows, in the card\'s aspect.')
            : settings.fit === 'width' ? tr('As wide as the element it is in; its height follows.')
            : tr('At {w} px wide, smaller only when the page is.', { w: W })}{!site && ` ${tr('The library\'s mount() takes fit too.')}`}</p>
        </div>}
        {!video && info.explore && <div className="vfield">
          <span className="field-label">{tr('Links')}</span>
          <label className="check"><input type="checkbox" checked={settings.urlState} disabled={busy} onChange={e => set({ urlState: e.target.checked })} /> {tr('Keep the view in the page\'s address, so a link opens it where it was')}</label>
        </div>}
      </div>

      {video && <LessonVideo doc={doc} />}

      {!video && info.talk.length > 0 && <div className="export-mode lesson-export-talk">
        <h3>{tr('Live conversations')}</h3>
        <p className="hint">{off
          ? tr('{steps}: with no backend, the learner picks the tasks\' lines and the character says the answers written in the lesson. For static hosts such as GitHub Pages.', { steps: info.talk.map(s => `“${s.title}”`).join(', ') })
          : tr('{steps}: the learner talks with a character Claude plays. The page posts each line to a backend; the characters\' prompts stay there (server/talk.json), never on the page.', { steps: info.talk.map(s => `“${s.title}”`).join(', ') })}</p>
        <div className="export-grid">
          <div className="vfield">
            <span className="field-label">{tr('Answered by')}</span>
            <div className="seg-btns" role="radiogroup" aria-label={tr('Answered by')}>
              <button role="radio" aria-checked={!off} disabled={busy} onClick={() => setTalk({ live: true })}>{tr('A backend (live)')}</button>
              <button role="radio" aria-checked={off} disabled={busy} onClick={() => setTalk({ live: false })}>{tr('No backend')}</button>
            </div>
          </div>
          <label className="vfield">
            <span className="field-label">{tr('Address')}<span>{ownEndpoint ? tr('from the export\'s folder: its own server answers there') : tr('a path on the page\'s site, or a full address')}</span></span>
            <input type="text" value={talk.endpoint} disabled={busy || off} spellCheck={false} onChange={e => setTalk({ endpoint: e.target.value })} placeholder="api/lesson-talk" />
          </label>
          <div className="vfield">
            <span className="field-label">{tr('Server')}</span>
            <label className="check"><input type="checkbox" checked={talk.server} disabled={busy || off} onChange={e => setTalk({ server: e.target.checked })} /> {tr('Put a Node server for it in the export (server/: npm install, npm start)')}</label>
          </div>
          <label className="vfield">
            <span className="field-label">{tr('Model')}<span>{tr('the export\'s server calls Claude through the Anthropic SDK')}</span></span>
            <input type="text" value={talk.model} disabled={busy || off || !talk.server} spellCheck={false} onChange={e => setTalk({ model: e.target.value })} placeholder="claude-haiku-5-5" />
          </label>
          <div className="vfield">
            <span className="field-label">{tr('Effort')}</span>
            <div className="seg-btns" role="radiogroup" aria-label={tr('Effort')}>
              {(['low', 'medium', 'high'] as const).map(e => <button key={e} role="radio" aria-checked={talk.effort === e} disabled={busy || off || !talk.server} onClick={() => setTalk({ effort: e })}>{tr(e)}</button>)}
            </div>
          </div>
          <label className="vfield">
            <span className="field-label">{tr('API key from')}<span>{tr('the environment variable the server reads')}</span></span>
            <input type="text" value={talk.keyEnv} disabled={busy || off || !talk.server} spellCheck={false} onChange={e => setTalk({ keyEnv: e.target.value.toUpperCase() })} placeholder="ANTHROPIC_API_KEY" />
          </label>
          <label className="vfield">
            <span className="field-label">{tr('Other sites allowed')}<span>{tr('origins that may call it, separated by commas, or *')}</span></span>
            <input type="text" value={talk.origins} disabled={busy || off || !talk.server} spellCheck={false} onChange={e => setTalk({ origins: e.target.value })} placeholder="https://www.example.com" />
          </label>
        </div>
        {!off && !talk.server && ownEndpoint && <p className="hint warn">{tr('With no server in the export, give the address of a backend of yours: the README says what it receives and answers.')}</p>}
      </div>}

      {!video && <div className="export-mode">
        <h3>{site ? tr('Website') : tr('JavaScript library')}</h3>
        <div className="lesson-export-actions">
          <button type="button" className="go" disabled={busy} onClick={() => void run()}>{busy ? tr('Exporting…') : last ? tr('Export again') : tr('Export')}</button>
          {last && !busy && <>
            <a className="quiet btn" href={api(doc.id, `.zip?format=${format}`)} download>{tr('Download .zip')} · {size(last.bytes)}</a>
            <a className="quiet btn" href={api(doc.id, `/${format}/${site ? 'index.html' : 'demo.html'}`)} target="_blank" rel="noreferrer" title={tr('The export as it runs on its own, served from this computer')}>{tr('Open')}</a>
            <a className="quiet btn" href={api(doc.id, `/${format}/README.md`)} target="_blank" rel="noreferrer">README</a>
          </>}
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        {last && <div className="lesson-export-last">
          <p className="hint">{tr('Exported {when} · card {w} × {h} · {fit}', { when: when(last.at), w: last.size[0], h: last.size[1], fit: last.settings.fit === 'window' ? tr('fills the window') : last.settings.fit === 'width' ? tr('container width') : tr('actual size') })}
            {JSON.stringify(last.settings) !== JSON.stringify(settings) && ` · ${tr('the settings changed since: export again to use them')}`}</p>
          {last.notes.map((n, i) => <p key={i} className="hint warn">{n}</p>)}
          <table className="lesson-export-files">
            <thead><tr><th>{tr('File')}</th><th>{tr('Size')}</th><th>{tr('gzip')}</th></tr></thead>
            <tbody>{last.files.map(f => <tr key={f.path}><td>{f.path}</td><td>{size(f.bytes)}</td><td>{f.gzip ? size(f.gzip) : ''}</td></tr>)}</tbody>
          </table>
        </div>}
      </div>}
    </div>
  </section>;
}
