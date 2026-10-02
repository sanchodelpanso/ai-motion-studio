// A Blender shot's history: every version of its .blend (what each run left, edits caught before something
// changed the file, versions saved by hand), the renders made from each, which render the storyboard plays, and
// going back to any version.
import { useState } from 'react';
import { TAKE_PRESETS, blenderShotApi, type BlenderShotStatus, type ShotVersion } from './api.ts';
import { ENGINE_LABEL } from './engine.tsx';
import { activeTake, pad2, takeKey, takeUrl, type BlenderTake, type Shot } from './types.ts';

const clock = (s: number) => s >= 3600 ? `${Math.floor(s / 3600)}h ${pad2(Math.floor(s % 3600 / 60))}m` : `${Math.floor(s / 60)}:${pad2(Math.round(s % 60))}`;
const mb = (bytes: number) => `${Math.max(0.1, bytes / 1e6).toFixed(1)} MB`;
const when = (at: number) => new Date(at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const KIND: Record<ShotVersion['kind'], string> = { run: 'Run', edits: 'Edits', manual: 'Saved' };
/** Versions shown before "Show all". */
const FIRST = 6;

interface Props {
  board: string;
  scene: string;
  /** The shot's file name (blender/shots/<name>). */
  name: string;
  shot: Shot;
  status: BlenderShotStatus | null;
  /** A run or render on this shot is going: nothing may swap its file. */
  busy: boolean;
  /** Look at the shot's status again after a change. */
  onChanged(): void;
  onError(message: string): void;
}

export default function ShotVersions({ board, scene, name, shot, status, busy, onChanged, onError }: Props) {
  const [all, setAll] = useState(false);
  const [working, setWorking] = useState('');
  const takes = shot.blender?.takes ?? [];
  const playing = activeTake(shot);
  const versions = status?.versions ?? [];
  const shown = all ? versions : versions.slice(0, FIRST);
  // A render of the whole-video sequence names the sequence's version, not one of this shot's.
  const own = (v: ShotVersion) => takes.filter(t => !t.from && t.version === v.id);
  const loose = takes.filter(t => !t.from && (!t.version || !versions.some(v => v.id === t.version)));
  const fromSequence = takes.filter(t => t.from === 'sequence');
  const runOf = (v: ShotVersion) => v.run !== undefined ? shot.runs?.find(r => r.at === v.run) : undefined;

  const act = async (what: string, work: () => Promise<unknown>) => {
    setWorking(what);
    try { await work(); onChanged(); }
    catch (e) { onError((e as Error).message); }
    finally { setWorking(''); }
  };
  const save = () => act('save', () => blenderShotApi.saveVersion(board, scene));
  const restore = (v: ShotVersion) => {
    if (!confirm(`Make ${v.id} the working file?\n\nWhat is in the file now is kept as a version first, so you can come back to it.`)) return;
    return act(`restore:${v.id}`, async () => {
      await blenderShotApi.restore(board, scene, v.id);
      // Going back to a version shows it: the storyboard plays its newest render, when it has one.
      const newest = own(v)[0];
      if (newest) await blenderShotApi.pickTake(board, scene, takeKey(newest));
    });
  };
  const forget = (v: ShotVersion) => {
    if (!confirm(`Delete ${v.id} (${v.label})?\n\nIts .blend is removed from disk. Renders made from it stay.`)) return;
    return act(`delete:${v.id}`, () => blenderShotApi.deleteVersion(board, scene, v.id));
  };
  const pick = (t: BlenderTake) => act(`pick:${takeKey(t)}`, () => blenderShotApi.pickTake(board, scene, takeKey(t)));
  const drop = (t: BlenderTake) => {
    if (!confirm(`Delete this ${TAKE_PRESETS[t.quality].label.toLowerCase()} render from ${when(t.at)}?\n\nIts frames and preview are removed from disk.`)) return;
    return act(`drop:${takeKey(t)}`, () => blenderShotApi.deleteTake(board, scene, takeKey(t)));
  };

  const takeRow = (t: BlenderTake) => {
    const key = takeKey(t), on = playing && takeKey(playing) === key;
    return (
      <li key={key} className={`take${on ? ' on' : ''}`}>
        <label className="check" title="The storyboard and the video export use this render">
          <input type="radio" name={`take-${board}-${scene}`} checked={!!on} disabled={!!working} onChange={() => pick(t)} />
          <span className="badge">{TAKE_PRESETS[t.quality].label}</span>
        </label>
        <span className="mono">{t.width} × {t.height} · {t.frames} fr · {t.engine === 'CYCLES' ? 'Cycles' : 'EEVEE'} · {clock(t.seconds)}</span>
        <span className="hint">{when(t.at)}{t.from === 'sequence' && t.version ? ` · sequence ${t.version}` : ''}{on ? ' · plays' : ''}</span>
        <span className="row-actions">
          <a href={takeUrl(name, t, 'preview.mp4')} target="_blank" rel="noreferrer">MP4 ↗</a>
          <button type="button" className="quiet" onClick={() => drop(t)} disabled={!!working || busy}>Delete</button>
        </span>
      </li>
    );
  };

  if (!status?.exists && !takes.length) return null;
  const current = versions.find(v => v.id === status?.working);
  return (
    <div className="versions">
      <div className="field-label">Versions and renders<span>Every run leaves a version; go back to any of them</span></div>
      {status?.exists && <div className="actions working">
        <span className="hint">
          {current
            ? <>The working file is <b>{current.id}</b>{status?.live === 'open' ? ', open in your Blender' : ''}.</>
            : versions.length
              ? <>The working file has changed since {versions[0].id} (edits in Blender, or a run that is still going). It is kept as a version before the next run, render or restore.</>
              : <>No versions yet. The working file becomes v1 before the next run, render or restore.</>}
        </span>
        <button type="button" className="quiet" onClick={save} disabled={!!working || busy || !status?.exists} title="Keep the working file as a version now (your open Blender saves first)">Save version</button>
      </div>}

      {!!shown.length && (
        <ol className="version-list">
          {shown.map(v => {
            const run = runOf(v), renders = own(v), isWorking = v.id === status?.working;
            return (
              <li key={v.id} className={isWorking ? 'on' : undefined}>
                <div className="version-head">
                  <b className="mono">{v.id}</b>
                  <span className="badge">{KIND[v.kind]}</span>
                  <span className="version-label" title={v.label}>{v.label}</span>
                  <span className="hint">{when(v.at)}{run ? ` · ${ENGINE_LABEL[run.engine as keyof typeof ENGINE_LABEL] ?? run.engine} ${run.model}` : ''} · {mb(v.bytes)}{isWorking ? ' · working file' : ''}</span>
                  <span className="row-actions">
                    {!isWorking && <button type="button" className="quiet" onClick={() => restore(v)} disabled={!!working || busy}>{working === `restore:${v.id}` ? 'Restoring…' : 'Restore'}</button>}
                    <button type="button" className="quiet" onClick={() => forget(v)} disabled={!!working || busy || isWorking} title={isWorking ? 'The working file is this version' : undefined}>Delete</button>
                  </span>
                </div>
                {!!renders.length && <ul className="take-list">{renders.map(takeRow)}</ul>}
              </li>
            );
          })}
        </ol>
      )}
      {versions.length > FIRST && <button type="button" className="quiet" onClick={() => setAll(a => !a)}>{all ? 'Show fewer' : `Show all ${versions.length} versions`}</button>}

      {!!loose.length && (
        <div>
          <div className="field-label">{versions.length ? 'Renders from before versions were kept' : 'Renders'}</div>
          <ul className="take-list">{loose.map(takeRow)}</ul>
        </div>
      )}

      {!!fromSequence.length && (
        <div>
          <div className="field-label">Renders from the whole-video sequence<span>This scene's frames of it</span></div>
          <ul className="take-list">{fromSequence.map(takeRow)}</ul>
        </div>
      )}
    </div>
  );
}
