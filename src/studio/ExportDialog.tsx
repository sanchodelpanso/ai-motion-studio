import { useState } from 'react';
import { ASPECTS, type Compiled } from '../engine';

export type ExportKind = 'webm' | 'png' | 'json' | 'vtt' | 'notes';
export interface ExportRequest { kind: ExportKind; width: number; height: number; fps: number; from: number; to: number; audio: File | null; audioOffset: number; audioVolume: number }

function dimensions(compiled: Compiled, shortEdge: number) {
  const [vw, vh] = ASPECTS[compiled.stage.aspect];
  const portrait = vh > vw;
  const width = portrait ? shortEdge : Math.round(shortEdge * vw / vh);
  const height = portrait ? Math.round(shortEdge * vh / vw) : shortEdge;
  return [width + width % 2, height + height % 2] as const;
}

export default function ExportDialog({ compiled, loopRange, busy, onClose, onExport, onCancel }: {
  compiled: Compiled; loopRange: [number, number] | null; busy: string | null; onClose(): void; onExport(request: ExportRequest): void; onCancel(): void;
}) {
  const [kind, setKind] = useState<ExportKind>('webm');
  const [quality, setQuality] = useState(1080);
  const [fps, setFps] = useState(60);
  const [range, setRange] = useState(loopRange ? 'loop' : 'all');
  const [from, setFrom] = useState(loopRange?.[0] ?? 0), [to, setTo] = useState(loopRange?.[1] ?? compiled.duration);
  const [audio, setAudio] = useState<File | null>(null), [audioOffset, setAudioOffset] = useState(0), [audioVolume, setAudioVolume] = useState(1);
  const [width, height] = dimensions(compiled, quality);
  const bounds: [number, number] = range === 'loop' && loopRange ? loopRange : range === 'custom' ? [from, to] : [0, compiled.duration];
  return <div className="modal-backdrop" role="presentation"><form className="modal export-dialog" role="dialog" aria-modal="true" aria-label="Export scene" onSubmit={e => { e.preventDefault(); onExport({ kind, width, height, fps, from: bounds[0], to: bounds[1], audio, audioOffset, audioVolume }); }}>
    <header><div><span className="eyebrow">Output</span><h2>Export scene</h2></div><button type="button" className="icon-btn" aria-label="Close" disabled={!!busy} onClick={onClose}>×</button></header>
    <label>Format<select aria-label="Export format" value={kind} disabled={!!busy} onChange={e => setKind(e.target.value as ExportKind)}><option value="webm">Video · WebM</option><option value="png">Current frame · PNG</option><option value="vtt">Captions · WebVTT</option><option value="notes">Narration notes · Markdown</option><option value="json">Scene source · JSON</option></select></label>
    {(kind === 'webm' || kind === 'png') && <div className="export-grid"><label>Resolution<select aria-label="Export resolution" value={quality} disabled={!!busy} onChange={e => setQuality(Number(e.target.value))}><option value={720}>720p</option><option value={1080}>1080p</option><option value={2160}>4K</option></select><small>{width} × {height}</small></label>{kind === 'webm' && <label>Frame rate<select aria-label="Export frame rate" value={fps} disabled={!!busy} onChange={e => setFps(Number(e.target.value))}><option value={24}>24 fps</option><option value={30}>30 fps</option><option value={60}>60 fps</option></select></label>}</div>}
    {kind === 'webm' && <><label>Range<select aria-label="Export range" value={range} disabled={!!busy} onChange={e => setRange(e.target.value)}><option value="all">Whole scene · {compiled.duration.toFixed(2)}s</option>{loopRange && <option value="loop">Loop range · {loopRange[0].toFixed(2)}–{loopRange[1].toFixed(2)}s</option>}<option value="custom">Custom range</option></select></label>{range === 'custom' && <div className="export-grid"><label>From<input type="number" min={0} max={to} step={0.1} value={from} onChange={e => setFrom(Number(e.target.value))} /></label><label>To<input type="number" min={from} max={compiled.duration} step={0.1} value={to} onChange={e => setTo(Number(e.target.value))} /></label></div>}
      <fieldset><legend>Voiceover (optional)</legend><label>Audio file<input type="file" accept="audio/*" disabled={!!busy} onChange={e => setAudio(e.target.files?.[0] ?? null)} /></label>{audio && <div className="export-grid"><label>Start at<input type="number" step={0.1} value={audioOffset} onChange={e => setAudioOffset(Number(e.target.value))} /><small>seconds on timeline</small></label><label>Volume<input type="range" min={0} max={2} step={0.05} value={audioVolume} onChange={e => setAudioVolume(Number(e.target.value))} /><small>{Math.round(audioVolume * 100)}%</small></label></div>}</fieldset></>}
    <p className="panel-doc">{kind === 'webm' ? 'Video records in real time so browser-rendered motion and optional audio stay synchronized.' : kind === 'vtt' ? 'Exports every visible caption with its resolved timeline timing.' : kind === 'notes' ? 'Exports narration notes with resolved timestamps.' : 'The current scene data is exported without changing the project.'}</p>
    <footer>{busy ? <><span className="export-progress">{busy}</span><button type="button" className="btn danger" onClick={onCancel}>Cancel</button></> : <><button type="button" className="btn" onClick={onClose}>Cancel</button><button className="btn primary">Export</button></>}</footer>
  </form></div>;
}
