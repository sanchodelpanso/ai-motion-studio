import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { compile, sample, type Compiled, type SceneDoc } from '../engine/index.ts';
import { SceneRenderer } from '../render/SceneRenderer.ts';
import { snapshot } from '../studio/exporter.ts';
import RefStrip from './RefStrip.tsx';
import ShotPanel from './ShotPanel.tsx';
import { SKETCH_FONTS, drawGuides, drawSketch } from './sketches/index.ts';
import { chapterEnd, chapterStart, durationOf, narrationParts, pad2, sceneAt, shotName, timecode, wordCount, type StoryboardDoc, type StoryboardPatch } from './types.ts';

/** What the frame shows: the 2D animatic, the 3D shot, or both split by a wipe. */
type View = 'sketch' | '3d' | 'compare';
const VIEW_KEY = 'cs-motion.storyboard.view';
const VIEWS: { id: View; label: string; title: string }[] = [
  { id: 'sketch', label: 'Sketch', title: 'The 2D animatic from the storyboard' },
  { id: '3d', label: '3D', title: 'The built 3D shot, where there is one' },
  { id: 'compare', label: 'Compare', title: 'Sketch on the left, 3D on the right: drag the divider' },
];
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const Play = ({ playing }: { playing: boolean }) => <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">{playing ? <path d="M4 2.5h3v11H4zM9 2.5h3v11H9z" fill="currentColor" /> : <path d="M4 2.5v11L13.5 8z" fill="currentColor" />}</svg>;

interface Props {
  doc: StoryboardDoc;
  /** The shots that are built, by scene file name. */
  shots: Record<string, SceneDoc>;
  onPatch(patch: StoryboardPatch): Promise<void>;
  onRefresh(): void;
}

export default function Board({ doc, shots, onPatch, onRefresh }: Props) {
  const T = useRef(doc.start ?? 0);
  const [index, setIndex] = useState(() => sceneAt(doc, T.current));
  const [part, setPart] = useState(0);
  const [second, setSecond] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [loop, setLoop] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [guides, setGuides] = useState(false);
  const [view, setView] = useState<View>(() => { try { return (localStorage.getItem(VIEW_KEY) as View) || 'sketch'; } catch { return 'sketch'; } });
  const [wipe, setWipe] = useState(0.5);
  const [shotThumbs, setShotThumbs] = useState<Record<number, string>>({});
  const [notes, setNotes] = useState(doc.look?.notes ?? '');
  const [notesFocused, setNotesFocused] = useState(false);
  const frame = useRef<HTMLDivElement>(null);
  const sketchCanvas = useRef<HTMLCanvasElement>(null);
  const glCanvas = useRef<HTMLCanvasElement>(null);
  const guideCanvas = useRef<HTMLCanvasElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const playhead = useRef<HTMLDivElement>(null);
  const thumbs = useRef<(HTMLCanvasElement | null)[]>([]);

  const compiled = useMemo(() => doc.scenes.map((_, i) => {
    const scene = shots[shotName(doc, i)];
    try { return scene ? compile(scene) : null; } catch { return null; }
  }), [doc, shots]);
  const parts = useMemo(() => doc.scenes.map(narrationParts), [doc]);

  // The loop reads the latest of everything through this, so it never has to restart.
  const live = useRef({ doc, compiled, parts, playing, loop, speed, guides, view, dirty: true });
  live.current = { ...live.current, doc, compiled, parts, playing, loop, speed, guides, view };
  // Frames are drawn on demand: a change marks the frame dirty and wakes the loop, which keeps running only
  // while the storyboard plays. A paused page costs nothing, 3D shot and finish included.
  const wake = useRef<() => void>(() => undefined);
  const invalidate = useCallback(() => { live.current.dirty = true; wake.current(); }, []);
  useEffect(invalidate, [doc, compiled, guides, view, playing, invalidate]);
  useEffect(() => { try { localStorage.setItem(VIEW_KEY, view); } catch { /* a convenience */ } }, [view]);
  useEffect(() => { if (!notesFocused) setNotes(doc.look?.notes ?? ''); }, [doc.look?.notes, notesFocused]);

  const seek = useCallback((t: number) => { T.current = clamp(t, 0, live.current.doc.duration - 0.001); invalidate(); }, [invalidate]);

  useEffect(() => {
    const sketch = sketchCanvas.current!.getContext('2d')!, overlay = guideCanvas.current!.getContext('2d')!;
    const renderer = new SceneRenderer(glCanvas.current!);
    let loaded: Compiled | null = null, raf = 0, last = 0, disposed = false;
    wake.current = () => { if (!raf && !disposed) raf = requestAnimationFrame(tick); };
    const fit = () => {
      const r = frame.current!.getBoundingClientRect();
      if (!r.width) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.round(r.width * dpr), h = Math.round(w * 9 / 16);
      for (const canvas of [sketchCanvas.current!, guideCanvas.current!]) if (canvas.width !== w) { canvas.width = w; canvas.height = h; }
      renderer.setSize(Math.round(r.width), Math.round(r.width * 9 / 16), dpr);
      live.current.dirty = true;
      wake.current();
    };
    const ro = new ResizeObserver(fit);
    ro.observe(frame.current!);
    const tick = (now: number) => {
      raf = 0;
      const L = live.current, d = L.doc;
      // Time only runs between frames of one playback, never across an idle gap.
      const dt = L.playing && last ? Math.min(0.1, (now - last) / 1000) : 0;
      last = L.playing ? now : 0;
      if (!L.dirty && !L.playing) return;
      if (L.playing) {
        const s = d.scenes[sceneAt(d, T.current)];
        T.current += dt * L.speed;
        if (L.loop) { if (T.current >= s.end) T.current = s.start + ((T.current - s.end) % durationOf(s)); }
        else if (T.current >= d.duration) { T.current = d.duration - 0.001; setPlaying(false); }
        L.dirty = true;
      }
      const i = sceneAt(d, T.current), s = d.scenes[i], local = T.current - s.start, f = local / durationOf(s), c = L.compiled[i];
      const show3d = L.view !== 'sketch' && !!c;
      if (show3d && c) {
        const fresh = c !== loaded;
        if (fresh) { renderer.load(c); loaded = c; }
        renderer.apply(sample(c, Math.min(local, c.duration)), { sceneCamera: true });
        renderer.render();
        // Model files load in the background: draw again when they have arrived.
        if (fresh) renderer.whenLoaded().then(() => { live.current.dirty = true; wake.current(); });
      }
      {
        if (!show3d || L.view === 'compare') drawSketch(sketch, d, i, f);
        if (L.guides) drawGuides(overlay, s);
        else { overlay.setTransform(1, 0, 0, 1, 0, 0); overlay.clearRect(0, 0, overlay.canvas.width, overlay.canvas.height); }
        playhead.current!.style.left = `${T.current / d.duration * 100}%`;
        const k = L.parts[i].findIndex(p => f < p.b);
        setIndex(i); setPart(k < 0 ? L.parts[i].length - 1 : k); setSecond(Math.floor(T.current));
        L.dirty = false;
      }
      if (L.playing) wake.current();
    };
    fit();
    wake.current();
    return () => { disposed = true; cancelAnimationFrame(raf); ro.disconnect(); renderer.dispose(); };
  }, []);

  // Space plays; the arrows step through scenes, as in the storyboard it came from.
  const step = useCallback((delta: number) => {
    const d = live.current.doc, i = sceneAt(d, T.current);
    if (delta > 0) seek(d.scenes[Math.min(d.scenes.length - 1, i + 1)].start);
    else seek(T.current - d.scenes[i].start > 1.5 ? d.scenes[i].start : d.scenes[Math.max(0, i - 1)].start);
  }, [seek]);
  const togglePlay = useCallback(() => {
    if (!live.current.playing && T.current >= live.current.doc.duration - 0.01) seek(0);
    setPlaying(p => !p);
  }, [seek]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target !== document.body) return;
      if (e.key === ' ') { e.preventDefault(); togglePlay(); }
      else if (e.key === 'ArrowRight') step(1);
      else if (e.key === 'ArrowLeft') step(-1);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [step, togglePlay]);

  // Card sketches, drawn once the storyboard's faces have loaded (canvas text does not wait for them).
  useEffect(() => {
    const draw = () => doc.scenes.forEach((s, i) => {
      const canvas = thumbs.current[i];
      if (!canvas) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(480 * dpr); canvas.height = Math.round(270 * dpr);
      drawSketch(canvas.getContext('2d')!, doc, i, s.thumb);
    });
    draw();
    Promise.all(SKETCH_FONTS.map(f => document.fonts.load(f))).catch(() => undefined).then(() => { draw(); invalidate(); });
  }, [doc]);

  // Card pictures of the built shots, at the same moment as their sketch, one at a time.
  useEffect(() => {
    let alive = true;
    const urls: string[] = [];
    (async () => {
      const next: Record<number, string> = {};
      for (const [i, c] of compiled.entries()) {
        if (!c || !alive) continue;
        try {
          const url = URL.createObjectURL(await snapshot(c, Math.min(c.duration, doc.scenes[i].thumb * durationOf(doc.scenes[i])), false, 480));
          urls.push(url);
          next[i] = url;
          if (alive) setShotThumbs({ ...next });
        } catch { /* the sketch stays */ }
      }
    })();
    return () => { alive = false; urls.forEach(URL.revokeObjectURL); };
  }, [compiled]);

  const scrub = (e: ReactPointerEvent) => { const r = track.current!.getBoundingClientRect(); seek((e.clientX - r.left) / r.width * doc.duration); };
  const dragWipe = (e: ReactPointerEvent) => { const r = frame.current!.getBoundingClientRect(); setWipe(clamp((e.clientX - r.left) / r.width, 0.02, 0.98)); };
  const goTo = (i: number) => {
    seek(doc.scenes[i].start);
    const r = frame.current!.getBoundingClientRect();
    if (r.top < 52 || r.bottom > innerHeight) frame.current!.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'center' });
  };

  const s = doc.scenes[index], cat = doc.categories[s.category], chapterIndex = doc.chapters.findIndex(c => c.id === s.chapter);
  const c = compiled[index], show3d = view !== 'sketch' && !!c, dur = durationOf(s);
  const sceneParts = parts[index], current = sceneParts[Math.min(part, sceneParts.length - 1)];
  const paras: { k: number; text: string; pause: boolean }[][] = [];
  sceneParts.forEach((p, k) => (paras[p.para] ??= []).push({ k, text: p.text, pause: p.pause }));
  const builtCount = compiled.filter(Boolean).length;
  const backlog = doc.scenes.flatMap((scene, i) => (scene.shot?.gaps ?? []).map(gap => ({ i, gap })));
  const saveNotes = () => { setNotesFocused(false); if (notes !== (doc.look?.notes ?? '')) onPatch({ look: { notes } }); };

  return (
    <div className="wrap">
      <header className="top">
        {doc.kicker && <div className="kicker">{doc.kicker}</div>}
        <h1>{doc.title}</h1>
        {doc.lede && <p className="lede">{doc.lede}</p>}
        <div className="meta">
          <span><b>{timecode(doc.duration)}</b> runtime</span>
          <span><b>{doc.scenes.length}</b> scenes</span>
          <span><b>{doc.chapters.length}</b> chapters</span>
          <span><b>{doc.scenes.filter(x => x.new).length}</b> new scenes</span>
          <span><b>~{Math.round(wordCount(doc) / 10) * 10}</b> words of VO</span>
          <span><b>16:9</b> frame</span>
          <span><b>{builtCount}</b> of {doc.scenes.length} built in 3D</span>
        </div>
        {!!doc.legend.length && (
          <ul className="legend" aria-label="Color language">
            {doc.legend.map(l => <li key={l.label}><i className={l.ghost ? 'gh' : undefined} style={{ '--sw': l.color } as CSSProperties} />{l.label}</li>)}
          </ul>
        )}
      </header>

      <section aria-labelledby="tl-h">
        <div className="sec-head">
          <h2 className="sec" id="tl-h">Timeline</h2>
          <div className="cats">
            {Object.values(doc.categories).map(k => <span key={k.label} style={{ '--cat': k.color } as CSSProperties}>{k.label}</span>)}
            <span className="hero">Hero shot</span><span className="new">New in this cut</span><span className="built">Built in 3D</span>
          </div>
        </div>
        <div className="chapters" aria-label="Chapters">
          {doc.chapters.map((h, k) => {
            const start = chapterStart(doc, h.id), end = chapterEnd(doc, h.id);
            return <button key={h.id} type="button" className={k === chapterIndex ? 'on' : ''} style={{ width: `${(end - start) / doc.duration * 100}%` }} title={`${timecode(start)} ${h.title}`} aria-label={`Chapter ${k + 1}: ${h.title}, ${timecode(start)}`} onClick={() => seek(start)}>{h.name}</button>;
          })}
        </div>
        <div className="track" ref={track} role="slider" tabIndex={0} aria-label="Timeline position" aria-valuemin={0} aria-valuemax={doc.duration} aria-valuenow={second} aria-valuetext={`${timecode(second)}, scene ${index + 1}, ${s.title}`}
          onPointerDown={e => { track.current!.setPointerCapture(e.pointerId); scrub(e); }}
          onPointerMove={e => { if (track.current!.hasPointerCapture(e.pointerId)) scrub(e); }}
          onKeyDown={e => {
            const by = e.shiftKey ? 1 : 5;
            if (e.key === 'ArrowRight') seek(T.current + by); else if (e.key === 'ArrowLeft') seek(T.current - by);
            else if (e.key === 'Home') seek(0); else if (e.key === 'End') seek(doc.duration); else return;
            e.preventDefault();
          }}>
          {doc.scenes.map((x, i) => (
            <div key={x.id} className={`seg${x.hero ? ' hero' : ''}${x.new ? ' new' : ''}${i === index ? ' on' : ''}`} style={{ width: `${durationOf(x) / doc.duration * 100}%`, '--cat': doc.categories[x.category]?.color } as CSSProperties} title={`${pad2(i + 1)} ${x.title} · ${timecode(x.start)}–${timecode(x.end)}`}>
              <span className="n">{pad2(i + 1)}</span><span className="st">{x.short}</span>
              {compiled[i] && <span className="b3">3D</span>}
            </div>
          ))}
          <div className="playhead" ref={playhead} />
        </div>
        <div className="ticks">
          {Array.from({ length: Math.floor(doc.duration / 60) + 1 }, (_, k) => <span key={k} style={{ left: `${k * 60 / doc.duration * 100}%` }}>{timecode(k * 60)}</span>)}
        </div>
      </section>

      <section className="stage">
        <div className="player">
          <div ref={frame} className={`frame${show3d ? ' show-3d' : ''}${view === 'compare' ? ' compare' : ''}`} style={{ '--wipe': `${wipe * 100}%` } as CSSProperties}>
            <canvas ref={sketchCanvas} className="sketch" aria-label="Animatic preview of the current scene" />
            <canvas ref={glCanvas} className="gl" aria-label="3D shot of the current scene" />
            <canvas ref={guideCanvas} className="guides" aria-hidden="true" />
            <div className="wipe" role="slider" tabIndex={0} aria-label="Compare divider" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(wipe * 100)}
              onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); dragWipe(e); }}
              onPointerMove={e => { if (e.currentTarget.hasPointerCapture(e.pointerId)) dragWipe(e); }}
              onKeyDown={e => { if (e.key === 'ArrowLeft') setWipe(w => clamp(w - 0.05, 0.02, 0.98)); else if (e.key === 'ArrowRight') setWipe(w => clamp(w + 0.05, 0.02, 0.98)); }} />
            <div className="frame-tag">SC {pad2(index + 1)} · {s.short.toUpperCase()}{view === '3d' && show3d ? ' · 3D' : view === 'sketch' || !c ? ' · SKETCH' : ''}</div>
            {view !== 'sketch' && !c && <div className="frame-tag right">No 3D shot yet</div>}
            {show3d && Math.abs(c.duration - dur) > 0.5 && <div className="frame-tag right warn">3D runs {c.duration.toFixed(1)} s of {dur} s</div>}
            {show3d && view === 'compare' && <><div className="frame-tag sides">SKETCH</div><div className="frame-tag sides right">3D</div></>}
          </div>
          <div className="controls">
            <button className="icon" aria-label="Previous scene" onClick={() => step(-1)}><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3h2v10H3zM13 3v10L6 8z" fill="currentColor" /></svg></button>
            <button className="primary" aria-label={playing ? 'Pause' : 'Play'} onClick={togglePlay}><Play playing={playing} /></button>
            <button className="icon" aria-label="Next scene" onClick={() => step(1)}><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M11 3h2v10h-2zM3 3v10l7-5z" fill="currentColor" /></svg></button>
            <span className="tc">{timecode(second)} / {timecode(doc.duration)}</span>
            <span className="spacer" />
            <span className="views" role="radiogroup" aria-label="Frame shows">
              {VIEWS.map(v => <button key={v.id} role="radio" aria-checked={view === v.id} title={v.title} onClick={() => setView(v.id)}>{v.label}</button>)}
            </span>
            <button aria-pressed={loop} onClick={() => setLoop(l => !l)}>Loop scene</button>
            <button aria-pressed={guides} onClick={() => setGuides(g => !g)}>Guides</button>
            <select aria-label="Playback speed" value={speed} onChange={e => setSpeed(Number(e.target.value))}>
              <option value={0.5}>0.5×</option><option value={1}>1×</option><option value={2}>2×</option>
            </select>
          </div>
          <div className="vo"><span className="vo-tag">VO</span><p className={current?.pause ? 'pause' : ''}>{current?.text}</p></div>
          <ShotPanel doc={doc} index={index} compiled={c} onPatch={onPatch} onRefresh={onRefresh} onSeek={goTo} />
        </div>

        <aside className="notes" aria-label="Scene notes" style={{ '--cat': cat?.color } as CSSProperties}>
          <div className="n-head"><span className="n-num">Scene {pad2(index + 1)} · {cat?.label}</span><span>{timecode(s.start)}–{timecode(s.end)} · {dur} s</span></div>
          <h2 className="n-title">{s.title}{s.hero && <span className="badge">Hero shot</span>}{s.new && <span className="badge new">New</span>}</h2>
          {chapterIndex >= 0 && <div className="n-ch">Chapter {chapterIndex + 1}: {doc.chapters[chapterIndex].title}</div>}
          <dl className="cam">
            <div><dt>Shot</dt><dd>{s.camera.shot}</dd></div>
            <div><dt>Angle</dt><dd>{s.camera.angle}</dd></div>
            <div><dt>Camera move</dt><dd>{s.camera.move}</dd></div>
            <div><dt>Transition in</dt><dd>{s.camera.transition}</dd></div>
          </dl>
          <div className="blk narr"><h3>Narration</h3>
            {paras.map((p, i) => <p key={i}>{p.map((x, j) => <span key={x.k}>{j ? ' ' : ''}<span className={`${x.pause ? 'pz' : ''}${x.k === part ? ' now' : ''}`.trim() || undefined}>{x.pause ? `[${x.text}]` : x.text}</span></span>)}</p>)}
          </div>
          <div className="blk"><h3>Visuals</h3><ul>{s.visuals.map(v => <li key={v}>{v}</li>)}</ul></div>
          <div className="blk"><h3>Motion</h3><ul>{s.motion.map(v => <li key={v}>{v}</li>)}</ul></div>
          <div className="blk"><h3>On-screen text</h3><div className="ost">{s.onScreen.map(v => <span key={v}>{v}</span>)}</div></div>
          <div className="blk"><h3>Composition</h3><p className="comp">{s.composition}</p></div>
        </aside>
      </section>

      <section aria-labelledby="board-h">
        <div className="sec-head"><h2 className="sec" id="board-h">All scenes</h2><p>Select a frame to load it in the player.</p></div>
        <div className="cards">
          {doc.scenes.map((x, i) => {
            const k = doc.categories[x.category];
            return (
              <button key={x.id} type="button" className={`card${i === index ? ' on' : ''}`} style={{ '--cat': k?.color } as CSSProperties} onClick={() => goTo(i)}
                aria-label={`Scene ${i + 1}: ${x.title}, ${timecode(x.start)} to ${timecode(x.end)}${x.new ? ', new' : ''}${compiled[i] ? ', built in 3D' : ''}`}>
                <div className="thumb">
                  <canvas ref={el => { thumbs.current[i] = el; }} aria-hidden="true" />
                  {shotThumbs[i] && compiled[i] && <img src={shotThumbs[i]} alt="" />}
                  {compiled[i] && <span className="badge solid">3D</span>}
                </div>
                <div className="card-meta"><span className="c">{pad2(i + 1)} · {k?.label}</span><span>{timecode(x.start)}–{timecode(x.end)}</span></div>
                <h3>{x.title}{x.hero && <span className="badge">Hero</span>}{x.new && <span className="badge new">New</span>}</h3>
                <p>{x.onScreen.join(' · ')}</p>
                {!!x.shot?.gaps?.length && <p className="gapcount">{x.shot.gaps.length} renderer gap{x.shot.gaps.length === 1 ? '' : 's'}</p>}
              </button>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="look-h">
        <div className="sec-head"><h2 className="sec" id="look-h">Look</h2><p>Every shot run reads these notes and sees these pictures.</p></div>
        <div className="look">
          <div>
            <div className="field-label">Art direction</div>
            <textarea value={notes} onChange={e => setNotes(e.target.value)} onFocus={() => setNotesFocused(true)} onBlur={saveNotes} aria-label="Art direction for every shot"
              placeholder="The look every shot shares: materials, lighting, lens and camera language, how things move, what to avoid. e.g. Matte, tactile clay-like volumes on a near-black stage; one soft key light; cyan light is the only glow; eased, weighty motion with small overshoot." />
          </div>
          <div>
            <div className="field-label">Look references<span>Up to six pictures</span></div>
            <RefStrip label="Look references" refs={doc.look?.refs ?? []} onChange={refs => onPatch({ look: { refs } })} />
          </div>
        </div>
      </section>

      <section aria-labelledby="prod-h">
        <div className="sec-head"><h2 className="sec" id="prod-h">Production notes</h2></div>
        <div className="prod">
          <div>
            <h3>Chapter markers</h3>
            <ul className="chaps">{doc.chapters.map(h => <li key={h.id}><span className="tcode">{timecode(chapterStart(doc, h.id))}</span><span>{h.title}</span></li>)}</ul>
          </div>
          {!!doc.production?.heroShots?.length && <div><h3>Hero shots, in priority order</h3><ol>{doc.production.heroShots.map(h => <li key={h.title}><b>{h.title}</b> {h.text}</li>)}</ol></div>}
          {!!doc.production?.continuity?.length && <div><h3>Continuity rules</h3><ul>{doc.production.continuity.map(v => <li key={v}>{v}</li>)}</ul></div>}
          {!!doc.production?.openQuestions?.length && <div><h3>Open questions</h3><ul>{doc.production.openQuestions.map(v => <li key={v}>{v}</li>)}</ul></div>}
          <div className="backlog">
            <h3>Renderer backlog</h3>
            {backlog.length
              ? <ul>{backlog.map(({ i, gap }) => <li key={`${i}:${gap}`}><button onClick={() => goTo(i)}>SC {pad2(i + 1)}</button>{gap}</li>)}</ul>
              : <p className="hint">Features the shots need and the renderer lacks collect here as shots are built: each run lists what its look asked for and the scene format could not express.</p>}
          </div>
        </div>
      </section>
    </div>
  );
}
