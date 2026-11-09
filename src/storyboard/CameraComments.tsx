// Under the player in the Camera view: the scene's camera moves on a strip of its seconds, to pick a move (click) or
// any stretch (drag, or the From and To fields), and a comment on it saved as an edit note over that stretch, naming
// the camera clips it covers, so the agent changes exactly those rather than guessing from words.
import { useEffect, useMemo, useRef, useState } from 'react';
import { cameraMoves, cameraNoteText, movesIn, type CameraMove } from '../mg/camera-view.ts';
import type { MotionScene } from '../mg/playback.ts';
import { tr } from '../i18n/index.ts';

const round1 = (v: number) => Math.round(v * 10) / 10;

export function CameraComments({ ms, scene, now, range, onRange, onSeek, onSend }: {
  ms: MotionScene | null; scene: string;
  /** The playhead, in seconds of the scene. */
  now: number;
  range: [number, number] | null; onRange(r: [number, number] | null): void;
  /** Moves the playhead to seconds of the scene. */
  onSeek(s: number): void;
  /** Saves the comment over the stretch (seconds of the scene). */
  onSend(text: string, range: [number, number]): Promise<void>;
}) {
  const moves = useMemo<CameraMove[]>(() => (ms ? cameraMoves(ms) : []), [ms, ms?.shown()]);
  const len = ms ? (ms.played.span?.length ?? ms.played.duration) : 0;
  const [words, setWords] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState(''), [sent, setSent] = useState('');
  const bar = useRef<HTMLDivElement>(null), drag = useRef<{ x: number; t: number } | null>(null);
  // a new scene starts with nothing picked
  useEffect(() => { onRange(null); setSent(''); }, [scene]);
  if (!ms) return <div className="camera-comments"><p className="hint">{tr('This scene plays no motion graph, so it has no camera moves to show.')}</p></div>;
  const tOf = (clientX: number) => { const r = bar.current!.getBoundingClientRect(); return Math.max(0, Math.min(len, (clientX - r.left) / r.width * len)); };
  const pct = (t: number) => `${(t / Math.max(1e-6, len)) * 100}%`;
  const covered = range ? movesIn(moves, range) : [];
  const pick = (m: CameraMove) => { onRange([m.from, m.to]); onSeek(m.from + Math.min(.05, (m.to - m.from) / 2)); };
  const send = async () => {
    if (!range || !words.trim() || busy) return;
    setBusy(true); setError('');
    try {
      await onSend(cameraNoteText(words.trim(), { scene, range, moves: covered, take: ms.motion }), range);
      setSent(`${tr('Saved as a comment over')} ${range[0].toFixed(1)}–${range[1].toFixed(1)} s`); setWords('');
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  const field = (i: 0 | 1) => <input type="number" step={0.1} min={0} max={round1(len)} value={range ? round1(range[i]) : ''} placeholder={i ? round1(len).toString() : '0'} aria-label={i ? tr('To, seconds of the scene') : tr('From, seconds of the scene')}
    onChange={e => { const v = Math.max(0, Math.min(len, Number(e.target.value))); const r: [number, number] = range ? [...range] : [0, round1(len)]; r[i] = v; onRange(r[0] <= r[1] ? r : [r[1], r[0]]); }} />;
  return <div className="camera-comments">
    <div className="camera-comments-head">
      <strong>{tr('Camera moves')}</strong>
      <span className="hint">{moves.filter(m => !m.still).length} {tr('moves')} · {moves.filter(m => m.still).length} {tr('holds')} · {tr('click a move or drag over a stretch to comment on it')}</span>
    </div>
    <div ref={bar} className="camera-strip" role="group" aria-label={tr('Camera moves over the scene')}
      onPointerDown={e => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX, t: tOf(e.clientX) }; }}
      onPointerMove={e => { const d = drag.current; if (!d || Math.abs(e.clientX - d.x) < 4) return; const t = tOf(e.clientX); onRange([round1(Math.min(d.t, t)), round1(Math.max(d.t, t))]); }}
      onPointerUp={e => {
        const d = drag.current; drag.current = null;
        if (!d) return;
        if (Math.abs(e.clientX - d.x) >= 4) { const t = tOf(e.clientX); onSeek(Math.min(d.t, t)); return; }
        // a click: the move there (the shortest, when they overlap), or the playhead moved there
        const there = moves.filter(m => d.t >= m.from && d.t <= m.to).sort((a, b) => (a.to - a.from) - (b.to - b.from))[0];
        if (there) pick(there); else onSeek(d.t);
      }}>
      {moves.map(m => <div key={m.id} className={`camera-move${m.still ? ' still' : ''}${covered.includes(m) ? ' on' : ''}`} style={{ left: pct(m.from), width: pct(m.to - m.from) }}
        title={`${m.id} · ${m.from.toFixed(1)}–${m.to.toFixed(1)} s${m.still ? ` · ${tr('a hold')}` : ''}`}><span>{m.id}</span></div>)}
      {range && <div className="camera-range" style={{ left: pct(range[0]), width: pct(range[1] - range[0]) }} />}
      <div className="camera-playhead" style={{ left: pct(Math.max(0, Math.min(len, now))) }} />
    </div>
    <div className="camera-scale" aria-hidden="true"><span>0 s</span><span>{(len / 2).toFixed(1)} s</span><span>{len.toFixed(1)} s</span></div>
    <div className="camera-pick">
      <label>{tr('From')} {field(0)}</label><label>{tr('to')} {field(1)} s</label>
      <span className="camera-covers">{range ? covered.length ? `${tr('Covers')} ${covered.map(m => m.id).join(', ')}` : tr('No camera clip runs then') : tr('Nothing picked')}</span>
      {range && <button type="button" className="quiet" onClick={() => onRange(null)}>{tr('Clear')}</button>}
    </div>
    <div className="camera-say">
      <textarea value={words} disabled={!range} placeholder={range ? tr('e.g. this camera move is not needed, remove it') : tr('Pick a move or a stretch first')} onChange={e => { setWords(e.target.value); setSent(''); }}
        onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send(); } }} />
      <button type="button" className="go" disabled={!range || !words.trim() || busy} onClick={() => void send()}>{busy ? tr('Saving…') : tr('Comment on this move')}</button>
    </div>
    {(sent || error) && <p className={error ? 'error' : 'hint'}>{error || sent}</p>}
  </div>;
}
