import { useCallback, useEffect, useRef, useState } from 'react';
import type { SceneDoc } from '../engine/index.ts';
import { meshAsset, meshPreview, type MeshAsset } from './mesh.ts';
import { TRELLIS_QUALITIES, meshApi, scenesImageBase64, waitForMesh, type MeshFile, type TrellisJob, type TrellisQuality, type TrellisStatus } from './trellis.ts';

interface Props {
  /** The animation engine chosen in the top bar can run. */
  engineReady: boolean;
  engineLabel: string;
  /** The animation engine can look at the mesh's source picture. */
  vision: boolean;
  /** An animation is being written. */
  busy: boolean;
  onPreview(doc: SceneDoc | null): void;
  onAnimate(asset: MeshAsset, prompt: string, image: string | null): void;
  onStop(): void;
  /** Off when another panel builds the models, as the Blender flow does; the library and animate stay. */
  showBuild?: boolean;
  /** Changing this re-lists the library, for a model another panel just built. */
  refreshToken?: number;
  /** Select this file once it appears in the library. */
  selectName?: string | null;
}

interface Placement { longest: number; yaw: number }

const KEYS = { selected: 'cs-motion.generator.mesh', placement: 'cs-motion.generator.mesh-placement', quality: 'cs-motion.generator.trellis-quality' };
const MOTIONS = [
  'hops in from the left, looks around, then spins',
  'drives across the stage and stops with a little bounce',
  'floats up, slowly turns, then lands with a squash',
  'waddles forward, then does a front flip',
  'rocks side to side as if dancing',
];
const FACING = [
  { yaw: 0, label: 'as built' },
  { yaw: 90, label: 'turn 90° left' },
  { yaw: 180, label: 'turn 180°' },
  { yaw: -90, label: 'turn 90° right' },
];
const DEFAULT_PLACEMENT: Placement = { longest: 2, yaw: 0 };

const store = {
  get<T>(key: string, fallback: T): T { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) as T : fallback; } catch { return fallback; } },
  set(key: string, value: unknown) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* a convenience */ } },
};
const kilo = (n: number) => n >= 1000 ? `${Math.round(n / 1000)}k` : String(n);
const megabytes = (n: number) => `${(n / 1e6).toFixed(n < 1e7 ? 1 : 0)} MB`;
const seconds = (s: number) => s >= 90 ? `${Math.floor(s / 60)}m ${String(Math.round(s % 60)).padStart(2, '0')}s` : `${Math.round(s)}s`;

export default function MeshPanel(p: Props) {
  const [status, setStatus] = useState<TrellisStatus | null>(null);
  const [library, setLibrary] = useState<MeshFile[]>([]);
  const [selectedName, setSelectedName] = useState<string | null>(() => store.get(KEYS.selected, null));
  const [placements, setPlacements] = useState<Record<string, Placement>>(() => store.get(KEYS.placement, {}));
  const [picture, setPicture] = useState<{ name: string; data: string; url: string } | null>(null);
  const [label, setLabel] = useState('');
  const [quality, setQuality] = useState<TrellisQuality>(() => store.get(KEYS.quality, 'standard'));
  const [job, setJob] = useState<TrellisJob | null>(null);
  const [buildError, setBuildError] = useState('');
  const [libraryError, setLibraryError] = useState('');
  const [motion, setMotion] = useState('');
  const [, setTick] = useState(0);
  const following = useRef<AbortController | null>(null);
  // Callbacks from the parent change every render; effects below must not restart because of that.
  const latest = useRef(p);
  latest.current = p;

  const selected = library.find(m => m.name === selectedName) ?? null;
  const placement = (selected && placements[selected.name]) ?? DEFAULT_PLACEMENT;
  const asset = selected ? meshAsset(selected, placement.longest, placement.yaw) : null;

  const refresh = useCallback(async () => {
    try { setLibrary(await meshApi.list()); setLibraryError(''); } catch (e) { setLibraryError((e as Error).message); }
  }, []);

  const follow = useCallback(async (id: string) => {
    following.current?.abort();
    const controller = new AbortController();
    following.current = controller;
    try {
      const mesh = await waitForMesh(id, { signal: controller.signal, onProgress: setJob });
      await refresh();
      setSelectedName(mesh.name);
      latest.current.onPreview(meshPreview(meshAsset(mesh)));
    } catch (e) {
      if (!controller.signal.aborted) setBuildError((e as Error).message);
    } finally {
      if (following.current === controller) { following.current = null; setJob(null); }
    }
  }, [refresh]);

  useEffect(() => {
    refresh();
    meshApi.status().then(s => { setStatus(s); if (s.job) { setJob(s.job); follow(s.job.id); } }).catch(e => setBuildError((e as Error).message));
    return () => following.current?.abort();
  }, [refresh, follow]);
  useEffect(() => {
    if (!p.refreshToken) return;
    refresh().then(() => {
      const name = latest.current.selectName;
      if (!name) return;
      setSelectedName(name);
      meshApi.list().then(all => {
        const mesh = all.find(m => m.name === name);
        if (mesh) latest.current.onPreview(meshPreview(meshAsset(mesh)));
      }).catch(() => undefined);
    });
  }, [p.refreshToken, refresh]);
  useEffect(() => { store.set(KEYS.selected, selectedName); }, [selectedName]);
  useEffect(() => { store.set(KEYS.placement, placements); }, [placements]);
  useEffect(() => { store.set(KEYS.quality, quality); }, [quality]);
  useEffect(() => {
    if (!job) return;
    const timer = setInterval(() => setTick(t => t + 1), 1000);
    return () => clearInterval(timer);
  }, [job]);

  const select = (mesh: MeshFile) => {
    setSelectedName(mesh.name);
    const place = placements[mesh.name] ?? DEFAULT_PLACEMENT;
    p.onPreview(meshPreview(meshAsset(mesh, place.longest, place.yaw)));
  };
  const place = (change: Partial<Placement>) => {
    if (!selected) return;
    const next = { ...placement, ...change };
    setPlacements(all => ({ ...all, [selected.name]: next }));
    p.onPreview(meshPreview(meshAsset(selected, next.longest, next.yaw)));
  };

  const onPicture = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const url = String(reader.result);
      setPicture({ name: file.name, url, data: url.slice(url.indexOf(',') + 1) });
      if (!label) setLabel(file.name.replace(/\.[a-z0-9]+$/i, '').replace(/[-_]+/g, ' '));
    };
    reader.readAsDataURL(file);
  };

  const build = async () => {
    if (!picture) return;
    setBuildError('');
    try {
      const started = await meshApi.start({ image: picture.data, label: label.trim() || 'model', quality });
      setJob(started);
      follow(started.id);
    } catch (e) { setBuildError((e as Error).message); }
  };

  const importGlb = async (file: File | undefined) => {
    if (!file) return;
    setLibraryError('');
    try { const mesh = await meshApi.import(file); await refresh(); select(mesh); } catch (e) { setLibraryError((e as Error).message); }
  };

  const remove = async (mesh: MeshFile) => {
    if (!window.confirm(`Delete "${mesh.label}" (${mesh.src})? Saved scenes that use it will show an empty box.`)) return;
    try {
      await meshApi.remove(mesh.name);
      if (mesh.name === selectedName) { setSelectedName(null); p.onPreview(null); }
      await refresh();
    } catch (e) { setLibraryError((e as Error).message); }
  };

  const animate = async () => {
    if (!asset || !motion.trim() || p.busy || !p.engineReady) return;
    const image = p.vision && selected?.image ? await scenesImageBase64(selected.image).catch(() => null) : null;
    p.onAnimate(asset, motion.trim(), image);
  };

  const elapsed = job ? Math.max(0, (Date.now() - job.started) / 1000) : 0;

  return (
    <>
      {(p.showBuild ?? true) && <section className="gen-section">
        <h2 className="gen-label">1 · Mesh from a picture</h2>
        {status && !status.ready && (
          <div className="mesh-setup">
            <strong>TRELLIS.2 is not ready</strong>
            {status.problems.map((problem, i) => (
              <div key={i} className="mesh-problem">
                <p>{problem.message}{problem.link && <> <a href={problem.link} target="_blank" rel="noreferrer">Open the model page ↗</a></>}</p>
                {problem.fix && <code>{problem.fix}</code>}
              </div>
            ))}
            <p className="muted">Until then you can still import a GLB below and animate it.</p>
            <button className="btn compact" onClick={() => meshApi.status().then(setStatus)}>Check again</button>
          </div>
        )}
        <div className="gen-image">
          {picture ? (
            <div className="gen-thumb"><img src={picture.url} alt="Picture to model" /><span>{picture.name}</span><button className="linklike" onClick={() => setPicture(null)}>Remove</button></div>
          ) : (
            <label className="btn ghost" title="One object, clearly visible; the background is removed automatically">
              Choose a picture…
              <input type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={e => { onPicture(e.target.files?.[0]); e.target.value = ''; }} />
            </label>
          )}
        </div>
        <label className="mesh-field">What is it?
          <input value={label} placeholder="a toy robot" onChange={e => setLabel(e.target.value)} />
        </label>
        <label className="mesh-field">Quality
          <select aria-label="TRELLIS quality" value={quality} onChange={e => setQuality(e.target.value as TrellisQuality)}>
            {TRELLIS_QUALITIES.map(q => <option key={q.id} value={q.id}>{q.label} · {q.note}</option>)}
          </select>
        </label>
        {job ? (
          <div className="mesh-progress" role="status">
            <div className="mesh-progress-head">
              <span className="spinner" aria-hidden="true" />
              <span>Building “{job.label}” · {job.stage ? `step ${job.stage.index || '?'} of ${job.stage.total}: ${job.stage.label}` : 'starting'} · {seconds(elapsed)}</span>
            </div>
            <progress max={job.stage?.total ?? 1} value={job.stage?.index ?? 0} />
            {job.line && <span className="mono muted mesh-line">{job.line}</span>}
            <button className="btn compact" onClick={() => meshApi.cancel().catch(e => setBuildError((e as Error).message))}>Cancel build</button>
          </div>
        ) : (
          <div className="gen-actions">
            <button className="btn primary" disabled={!picture || !status?.ready} onClick={build}>Build mesh · TRELLIS.2</button>
          </div>
        )}
        {buildError && <p className="field-error">{buildError}</p>}
        <p className="muted small">Runs on this Mac through trellis2mlx. The build keeps going if you leave the page; finished meshes land in the library below.</p>
      </section>}

      <section className="gen-section">
        <div className="mesh-head">
          <h2 className="gen-label">Library</h2>
          <label className="btn compact ghost" title="Add a .glb file from anywhere">
            Import GLB…
            <input type="file" accept=".glb,model/gltf-binary" hidden onChange={e => { importGlb(e.target.files?.[0]); e.target.value = ''; }} />
          </label>
        </div>
        {!library.length && <p className="muted small">Meshes you build or import are kept in scenes/models/.</p>}
        <ul className="mesh-list">
          {library.map(m => (
            <li key={m.name} className={m.name === selectedName ? 'selected' : ''}>
              <button className="mesh-item" onClick={() => select(m)} aria-pressed={m.name === selectedName}>
                {m.image ? <img src={`/scenes/${m.image}`} alt="" /> : <span className="mesh-icon" aria-hidden="true" />}
                <span className="v-title">{m.label}</span>
                <span className="muted mono">{m.source === 'trellis' ? `TRELLIS${m.quality ? ` ${m.quality}` : ''}${m.seconds ? ` · ${seconds(m.seconds)}` : ''}` : 'imported'} · {kilo(m.triangles)} tris · {megabytes(m.bytes)}</span>
              </button>
              <button className="icon-btn" aria-label={`Delete ${m.label}`} title="Delete" onClick={() => remove(m)}>×</button>
            </li>
          ))}
        </ul>
        {libraryError && <p className="field-error">{libraryError}</p>}
      </section>

      {selected && asset && (
        <section className="gen-section">
          <h2 className="gen-label">2 · Animate “{selected.label}”</h2>
          <div className="mesh-place">
            <label className="mesh-field">Longest side
              <span className="mesh-unit"><input type="number" min={0.1} max={50} step={0.1} value={placement.longest}
                onChange={e => { const v = Number(e.target.value); if (v > 0) place({ longest: v }); }} /> m</span>
            </label>
            <label className="mesh-field">Front
              <select aria-label="Turn the model so its front faces the viewer" value={placement.yaw} onChange={e => place({ yaw: Number(e.target.value) })}>
                {FACING.map(f => <option key={f.yaw} value={f.yaw}>{f.label}</option>)}
              </select>
            </label>
          </div>
          <p className="muted small">Size {asset.size.join(' × ')} m. The turntable starts facing you: if the front isn't toward you, turn it.</p>
          <label className="gen-label" htmlFor="mesh-motion">Describe how it moves</label>
          <textarea id="mesh-motion" rows={3} value={motion} placeholder={MOTIONS[0]}
            onChange={e => setMotion(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); animate(); } }} />
          <div className="gen-chips" aria-label="Motion examples">
            {MOTIONS.map(x => <button key={x} className="chip" onClick={() => setMotion(x)}>{x}</button>)}
          </div>
          <div className="gen-actions">
            {p.busy ? <button className="btn" onClick={p.onStop}>Stop</button>
              : <button className="btn primary" disabled={!motion.trim() || !p.engineReady} onClick={animate}>Animate <kbd>⌘↵</kbd></button>}
          </div>
          <p className="muted small">
            {p.engineLabel} writes the motion. The mesh is one rigid piece, so it moves as a whole: travel, hop, turn, tilt, squash and stretch.
            {p.vision && selected.image ? ' It also sees the picture the mesh was built from.' : ''}
          </p>
        </section>
      )}
    </>
  );
}
