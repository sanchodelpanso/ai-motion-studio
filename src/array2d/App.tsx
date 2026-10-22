import { tr } from '../i18n/index.ts';
import { ArrowUpRight } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import Stage from './Stage';
import Icon from './Icon';
import { useTheme, type ThemePreference } from './useTheme';
import { clamp, createProject, duration, formatTime, narration, sample, SCENES, sceneStart, STORAGE_KEY, validateProject, type Project } from './model';

function restore() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return { project: stored ? validateProject(JSON.parse(stored)) : createProject(), recovered: false };
  } catch { return { project: createProject(), recovered: true }; }
}

function Miniature({ index }: { index: number }) {
  return <svg viewBox="0 0 104 64" aria-hidden="true">
    {[0, 1, 2, 3, 4].map(i => <g key={i}>
      {index > 0 && <text x={14 + i * 19} y="18" textAnchor="middle" fontSize="7" fill="var(--muted)">{i}</text>}
      <rect x={6 + i * 19} y={index === 0 ? 17 : 24} width="16" height={index === 0 ? 32 : 22} rx="3" fill={i === (index === 4 ? 1 : 2) ? SCENES[index].color : 'var(--mini-cell)'} stroke="var(--mini-border)" strokeWidth=".7" />
      {index === 0 ? <path d={`M${10 + i * 19} 23h8m-8 3h8m-1 12v5`} stroke="var(--mini-ink)" strokeWidth=".8" /> : <text x={14 + i * 19} y="38" textAnchor="middle" fontSize="7" fill={i === (index === 4 ? 1 : 2) ? '#17191e' : 'var(--ink)'}>{index === 5 && i === 2 ? 99 : [18, 7, 42, 11, 26][i]}</text>}
      {index === 2 && <path d={`M${7 + i * 19} 50h14`} stroke="var(--stage-purple)" strokeWidth="2" />}
    </g>)}
  </svg>;
}

export default function App() {
  const { theme, preference, setPreference, visualStyle, setVisualStyle } = useTheme();
  const [initial] = useState(restore);
  const [project, setProject] = useState<Project>(initial.project);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [presenting, setPresenting] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [saveState, setSaveState] = useState('Saved on this device');
  const [notification, setNotification] = useState(initial.recovered ? 'Could not restore saved settings. A fresh example is ready.' : '');
  const [help, setHelp] = useState(false);
  // Closed, the help gives focus back to the button that opened it.
  const helpOpener = useRef<HTMLElement | null>(null);
  useEffect(() => { if (!help) helpOpener.current?.focus(); }, [help]);
  const [error, setError] = useState('');
  const [valuesInput, setValuesInput] = useState(project.values.join(', '));
  const [indexInput, setIndexInput] = useState(String(project.focusIndex));
  const [baseInput, setBaseInput] = useState(String(project.baseAddress));
  const [replacementInput, setReplacementInput] = useState(String(project.replacement));
  const total = duration(project);
  const frame = sample(project, time);
  const scene = SCENES[frame.sceneIndex];
  const [noteInput, setNoteInput] = useState('');
  const [durationInput, setDurationInput] = useState('10');
  const [sceneError, setSceneError] = useState('');
  const importRef = useRef<HTMLInputElement>(null);
  const presentButton = useRef<HTMLButtonElement>(null);
  const stageContainer = useRef<HTMLDivElement>(null);
  const previousProject = useRef<Project | null>(null);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const stateRef = useRef({ project, time, total, presenting, help });
  stateRef.current = { project, time, total, presenting, help };

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(project)); setSaveState('Saved on this device'); }
    catch { setSaveState('Autosave unavailable · export a backup'); }
  }, [project]);

  useEffect(() => {
    setValuesInput(project.values.join(', ')); setIndexInput(String(project.focusIndex));
    setBaseInput(String(project.baseAddress)); setReplacementInput(String(project.replacement));
  }, [project.values, project.focusIndex, project.baseAddress, project.replacement]);

  useEffect(() => {
    setNoteInput(project.scenes[frame.sceneIndex].note);
    setDurationInput(String(project.scenes[frame.sceneIndex].duration));
    setSceneError('');
  }, [frame.sceneIndex, project.scenes]);

  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (!notification) return;
    const timer = setTimeout(() => setNotification(''), 6500);
    return () => clearTimeout(timer);
  }, [notification]);

  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const delta = Math.min((now - last) / 1000, .25) * speed;
      last = now;
      setTime(t => Math.min(total, t + delta));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed, total]);

  useEffect(() => { if (time >= total && playing) setPlaying(false); }, [time, total, playing]);
  useEffect(() => {
    const pauseWhenHidden = () => { if (document.hidden) setPlaying(false); };
    document.addEventListener('visibilitychange', pauseWhenHidden);
    return () => document.removeEventListener('visibilitychange', pauseWhenHidden);
  }, []);

  const togglePlay = useCallback(() => {
    setTime(t => t >= stateRef.current.total ? 0 : t);
    setPlaying(p => !p);
  }, []);

  const seek = (value: number) => { setPlaying(false); setTime(clamp(value, 0, total)); };
  const selectScene = (index: number) => seek(sceneStart(project, clamp(index, 0, SCENES.length - 1)));
  const exitPresentation = useCallback(() => {
    setPresenting(false);
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    requestAnimationFrame(() => presentButton.current?.focus());
  }, []);

  useEffect(() => {
    const keyboard = (event: KeyboardEvent) => {
      const el = event.target as HTMLElement;
      if (event.key === 'Escape') {
        if (stateRef.current.help) setHelp(false);
        else if (stateRef.current.presenting) exitPresentation();
        return;
      }
      if (el.closest('input, textarea, select, button, [contenteditable="true"]') || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.code === 'Space') { event.preventDefault(); togglePlay(); }
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault(); setPlaying(false);
        setTime(t => clamp(t + (event.key === 'ArrowRight' ? 1 : -1), 0, stateRef.current.total));
      }
    };
    window.addEventListener('keydown', keyboard);
    return () => window.removeEventListener('keydown', keyboard);
  }, [togglePlay, exitPresentation]);

  const awakenControls = () => {
    clearTimeout(idleTimer.current);
    setShowControls(true);
    if (presenting && playing) idleTimer.current = setTimeout(() => setShowControls(false), 2200);
  };
  useEffect(() => {
    setShowControls(true);
    if (presenting && playing) idleTimer.current = setTimeout(() => setShowControls(false), 1800);
    return () => clearTimeout(idleTimer.current);
  }, [presenting, playing]);

  const applyProject = (next: Project, index = frame.sceneIndex) => {
    setPlaying(false); setProject(next); setTime(sceneStart(next, index));
  };

  function updateExample(event: FormEvent) {
    event.preventDefault();
    try {
      const parts = valuesInput.split(',').map(v => v.trim());
      if (!parts.every(v => /^-?\d+$/.test(v))) throw new Error('Separate whole numbers with commas, for example 18, 7, 42, 11, 26.');
      if (![indexInput, baseInput, replacementInput].every(v => /^-?\d+$/.test(v.trim()))) throw new Error('Fill each setting with a whole number.');
      const next = validateProject({ ...project, values: parts.map(Number), focusIndex: Number(indexInput), baseAddress: Number(baseInput), replacement: Number(replacementInput) });
      applyProject(next); setError(''); setNotification('Example updated across all six scenes.');
    } catch (err) { setError((err as Error).message); }
  }

  function updateScene() {
    try {
      const scenes = project.scenes.map((s, i) => i === frame.sceneIndex ? { ...s, duration: Number(durationInput), note: noteInput } : s);
      const next = validateProject({ ...project, scenes });
      applyProject(next); setSceneError(''); setNotification('Scene timing and narration saved.');
    } catch (err) { setSceneError((err as Error).message); }
  }

  function exportProject() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a'); link.href = url; link.download = 'array-studio-project.json'; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotification('Project settings exported. Video capture uses your screen recorder.');
  }

  async function importProject(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      if (file.size > 100000) throw new Error('Choose a project file smaller than 100 KB.');
      const next = validateProject(JSON.parse(await file.text()));
      previousProject.current = project; applyProject(next, 0); setNotification('Project imported. Your previous example is available with Undo reset/import.');
      setError('');
    } catch (err) { setNotification(`Import failed: ${(err as Error).message}`); }
  }

  const dirty = valuesInput !== project.values.join(', ') || indexInput !== String(project.focusIndex) || baseInput !== String(project.baseAddress) || replacementInput !== String(project.replacement);
  const sceneDirty = noteInput !== project.scenes[frame.sceneIndex].note || durationInput !== String(project.scenes[frame.sceneIndex].duration);

  const transport = (presentation = false) => <div className={`transport ${presentation ? 'presentation-transport' : ''}`}>
    <div className="transport-buttons">
      <button className="icon-button" aria-label={tr('Restart sequence')} title={tr('Restart sequence')} onClick={() => seek(0)}><Icon name="reset" /></button>
      <button className="icon-button" aria-label={tr('Previous scene')} title={tr('Previous scene')} disabled={frame.sceneIndex === 0} onClick={() => selectScene(frame.sceneIndex - 1)}><Icon name="previous" size={16} /></button>
      <button className="play-button" aria-label={playing ? tr('Pause sequence') : tr('Play sequence')} title={tr('Play / pause · Space')} onClick={togglePlay}><Icon name={playing ? 'pause' : 'play'} size={18} /></button>
      <button className="icon-button" aria-label={tr('Next scene')} title={tr('Next scene')} disabled={frame.sceneIndex === 5} onClick={() => selectScene(frame.sceneIndex + 1)}><Icon name="next" size={16} /></button>
    </div>
    <div className="timecode"><span>{formatTime(time)}</span><span className="time-divider">/</span><span className="total-time">{formatTime(total)}</span></div>
    <div className="transport-end">
      <label className="speed-control"><span className="sr-only">{tr('Playback speed')}</span><select value={speed} onChange={e => setSpeed(Number(e.target.value))}>{[.5, 1, 1.5, 2].map(s => <option value={s} key={s}>{s}×</option>)}</select></label>
      {presentation ? <button className="icon-button" aria-label={tr('Exit presentation')} title={tr('Exit · Esc')} onClick={exitPresentation}><Icon name="close" /></button> : <span className="key-hint"><kbd>{tr('space')}</kbd> {tr('to play')}</span>}
    </div>
  </div>;

  return <div className="app" data-theme={theme} data-visual-style={visualStyle}>
    <div className="workspace" inert={presenting || help ? true : undefined}>
      <header className="topbar">
        <a className="brand" href="#" onClick={e => { e.preventDefault(); seek(0); }} aria-label={tr('Array Studio, restart sequence')}><span className="brand-mark"><i /><i /><i /></span><span>{tr('array')}<span className="brand-light">{tr('studio')}</span><span className="brand-dot">.</span></span></a>
        <div className="project-name"><span className="topbar-divider" />{tr('First principles')}<span className="draft-tag">{tr('PROJECT 01')}</span></div>
        <div className="topbar-actions">
          <span className="saved-status"><span className={saveState.startsWith('Saved') ? 'status-dot' : 'status-dot warning'} />{saveState}</span>
          <label className="theme-control" title={tr('Color theme')}><Icon name={preference === 'system' ? 'monitor' : preference === 'dark' ? 'moon' : 'sun'} size={16} /><span className="sr-only">{tr('Color theme')}</span><select aria-label={tr('Color theme')} value={preference} onChange={e => setPreference(e.target.value as ThemePreference)}><option value="system">{tr('System')}</option><option value="light">{tr('Light')}</option><option value="dark">{tr('Dark')}</option></select></label>
          <button className="icon-button" onClick={() => importRef.current?.click()} aria-label={tr('Import project')} title={tr('Import project JSON')}><Icon name="upload" /></button>
          <button className="icon-button" onClick={exportProject} aria-label={tr('Export project')} title={tr('Export project JSON')}><Icon name="download" /></button>
          <button ref={presentButton} className="primary-button" onClick={() => { setPresenting(true); requestAnimationFrame(() => stageContainer.current?.focus()); }}><Icon name="play" size={15} />{tr('Present')}<span className="present-key" aria-hidden="true"><ArrowUpRight className="glyph" /></span></button>
        </div>
        <input ref={importRef} type="file" accept="application/json,.json" onChange={importProject} className="sr-only" tabIndex={-1} />
      </header>

      <div className="workspace-grid">
        <aside className="storyboard">
          <div className="sidebar-heading"><span className="eyebrow">{tr('STORYBOARD')}</span><span className="count-badge">01—06</span></div>
          <h1>{tr('Arrays.')}<br /><span>{tr('Explained.')}</span></h1>
          <p className="sidebar-description">{tr('First principles, frame by frame.')}</p>
          <nav className="scene-list" aria-label={tr('Storyboard')}>
            {SCENES.map((s, i) => <button key={s.id} className={`scene-card ${frame.sceneIndex === i ? 'selected' : ''}`} style={{ '--scene-color': s.color } as React.CSSProperties} aria-current={frame.sceneIndex === i ? 'step' : undefined} onClick={() => selectScene(i)}>
              <div className="scene-thumb"><Miniature index={i} />{frame.sceneIndex === i && <span className={`thumb-indicator ${playing ? 'is-playing' : ''}`} />}</div>
              <div className="scene-card-copy"><span className="scene-number">{tr('SCENE')} {String(i + 1).padStart(2, '0')}</span><strong>{s.name}</strong><span className="scene-duration">{project.scenes[i].duration}s <span>· {['Analogy', 'Position', 'Memory', 'Read', 'Search', 'Write'][i]}</span></span></div>
            </button>)}
          </nav>
          <div className="storyboard-footer"><span className="tiny-spark" aria-hidden="true"><ArrowUpRight className="glyph" /></span><p>{tr('A small sequence.')}<br /><strong>{tr('A bigger understanding.')}</strong></p></div>
        </aside>

        <main className="main-panel">
          <div className="canvas-heading"><div><span className="eyebrow"><span className="workspace-indicator" />{tr('YOUR ANIMATION STUDIO')}</span><h2>{tr('Make it')} <span>{tr('click.')}</span></h2></div><div className="canvas-meta"><span className="format-badge"><span />16:9 <span className="format-separator">/</span> {tr('SVG canvas')}</span><span className="canvas-subtitle">{tr('Six scenes. One clear idea.')}</span></div></div>
          <div className="art-direction"><span className="eyebrow">{tr('CHOOSE YOUR LOOK')}</span><div className="style-switcher" role="group" aria-label={tr('Visual style')}>{([{ id: 'studio', label: tr('Modern Studio') }, { id: 'bold', label: tr('Playful Bold') }, { id: 'editorial', label: tr('Editorial') }] as const).map(style => <button key={style.id} aria-pressed={visualStyle === style.id} onClick={() => setVisualStyle(style.id)}><span className={`style-swatch swatch-${style.id}`} aria-hidden="true" />{style.label}</button>)}</div></div>
          <div className="preview-frame"><Stage project={project} frame={frame} reducedMotion={reduced} visualStyle={visualStyle} /></div>
          <div className="preview-caption"><span><span className={`preview-dot ${playing ? 'live' : ''}`} />{playing ? tr('Playing sequence') : tr('Preview paused')}</span><span>{tr('Scene')} {String(frame.sceneIndex + 1).padStart(2, '0')} <span className="caption-slash">/</span> {scene.name}</span></div>
          <section className="timeline-panel" aria-label={tr('Sequence timeline')}>
            {transport()}
            <div className="timeline"><div className="timeline-ruler">{[0, .25, .5, .75, 1].map(t => <span key={t}>{formatTime(total * t)}</span>)}</div>
              <div className="timeline-clips">{SCENES.map((s, i) => <button key={s.id} style={{ flex: project.scenes[i].duration, '--clip-color': s.color } as React.CSSProperties} className={`timeline-clip ${frame.sceneIndex === i ? 'current' : ''}`} aria-label={`Jump to ${s.name}`} onClick={() => selectScene(i)}><span>{String(i + 1).padStart(2, '0')}</span><i /><i /><i /></button>)}</div>
              <input className="timeline-scrubber" aria-label={tr('Sequence playhead')} aria-valuetext={`${formatTime(time)} of ${formatTime(total)}`} type="range" min="0" max={total} step=".05" value={time} onChange={e => seek(Number(e.target.value))} />
            </div>
            <div className="timeline-footer"><span><span className="timeline-legend" />{tr('6 scenes')} <span>·</span> {formatTime(total)} {tr('total')}</span><span>{tr('Drag the playhead to explore')}</span></div>
          </section>
          <section className="narration-card"><div className="narration-symbol">“</div><div><div className="narration-title"><span className="eyebrow">{tr('NARRATION CUE')}</span><span>{tr('Your voice, your pace')}</span></div><p>{narration(project, frame.sceneIndex)}</p></div></section>
          <div className="workspace-footnote"><span>{tr('Built for explaining. Ready for recording.')}</span><button className="text-button" onClick={e => { helpOpener.current = e.currentTarget; setHelp(true); }}><Icon name="help" size={15} />{tr('Recording & shortcuts')}</button></div>
        </main>

        <aside className="inspector" onFocusCapture={() => setPlaying(false)}>
          <div className="inspector-title"><span className="inspector-icon"><Icon name="settings" size={18} /></span><h2>{tr('The details')}</h2></div>
          <p className="inspector-intro">{tr('Your example. Your way of explaining.')}</p>
          <form className="example-form" onSubmit={updateExample}>
            <div className="section-label"><span>{tr('THE EXAMPLE')}</span><span className="small-badge">{tr('ALL SCENES')}</span></div>
            <label className="field-label" htmlFor="array-values">{tr('Array values')}</label>
            <input id="array-values" value={valuesInput} onChange={e => setValuesInput(e.target.value)} spellCheck={false} aria-describedby="values-hint" />
            <p id="values-hint" className="field-hint">{tr('3–8 whole numbers, separated by commas.')}</p>
            <div className="field-row"><div><label className="field-label" htmlFor="focus-index">{tr('Focus index')}</label><input id="focus-index" inputMode="numeric" value={indexInput} onChange={e => setIndexInput(e.target.value)} /></div><div><label className="field-label" htmlFor="replacement">{tr('New value')}</label><input id="replacement" inputMode="numeric" value={replacementInput} onChange={e => setReplacementInput(e.target.value)} /></div></div>
            <label className="field-label" htmlFor="base-address">{tr('Starting address')}</label><div className="input-with-unit"><input id="base-address" inputMode="numeric" value={baseInput} onChange={e => setBaseInput(e.target.value)} /><span>{tr('bytes')}</span></div>
            <p className="field-hint">{tr('Four bytes per integer in this example.')}</p>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button type="submit" className="secondary-button update-button" disabled={!dirty}>{tr('Update example')}<Icon name="arrow" size={16} /></button>
          </form>
          <div className="scene-settings"><div className="section-label"><span>{tr('THIS SCENE')}</span><span className="small-badge">{String(frame.sceneIndex + 1).padStart(2, '0')}</span></div>
            <label className="field-label" htmlFor="scene-duration">{tr('Duration')}</label><div className="input-with-unit"><input id="scene-duration" type="number" min="3" max="45" step="1" value={durationInput} onChange={e => setDurationInput(e.target.value)} /><span>{tr('seconds')}</span></div>
            <label className="field-label" htmlFor="scene-note">{tr('Narration note')} <span>{tr('optional')}</span></label><textarea id="scene-note" rows={3} maxLength={1200} value={noteInput} onChange={e => setNoteInput(e.target.value)} placeholder={tr('Add your own words…')} />
            {sceneError && <p className="form-error" role="alert">{sceneError}</p>}
            <button className="secondary-button update-button" disabled={!sceneDirty} onClick={updateScene}>{tr('Save scene')}<Icon name="check" size={16} /></button>
          </div>
          <label className="motion-toggle"><input type="checkbox" checked={reduced} onChange={e => setReduced(e.target.checked)} /><span className="toggle-track" /><span>{tr('Reduce motion')}</span></label>
          <div className="recording-tip"><span className="tip-label"><span />{tr('A NOTE FOR CREATORS')}</span><p>{tr('Hit')} <strong>{tr('Present')}</strong> {tr('for a clean frame.')}<br />{tr('Your screen recorder does the rest.')}</p></div>
          <button className="text-button reset-example" onClick={() => { previousProject.current = project; applyProject(createProject(), 0); setError(''); setNotification('Default example restored. You can undo this reset.'); }}><Icon name="reset" size={14} />{tr('Reset to original example')}</button>
          {previousProject.current && <button className="text-button reset-example" onClick={() => { const previous = previousProject.current; previousProject.current = null; if (previous) applyProject(previous, 0); setNotification('Previous project restored.'); }}>{tr('Undo reset/import')}</button>}
        </aside>
      </div>
    </div>

    {presenting && <div ref={stageContainer} className={`presentation ${showControls ? '' : 'hide-controls'}`} tabIndex={-1} role="region" aria-label={tr('Clean presentation')} onPointerMove={awakenControls} onPointerDown={awakenControls} onFocusCapture={awakenControls}>
      <div className="presentation-stage"><Stage project={project} frame={frame} reducedMotion={reduced} visualStyle={visualStyle} /></div>
      <div className="presentation-tools" onPointerEnter={() => clearTimeout(idleTimer.current)} onMouseDown={e => { if ((e.target as HTMLElement).closest('button')) e.preventDefault(); }}><span className="presentation-label">{tr('RECORDING VIEW')} <span>{tr('Controls hide during playback')}</span></span>
        <button className="icon-button" aria-label={tr('Enter fullscreen')} title={tr('Fullscreen')} onClick={() => stageContainer.current?.requestFullscreen?.().catch(() => setNotification('Fullscreen is unavailable. The clean presentation view is ready.'))}><Icon name="expand" /></button>
        {transport(true)}
      </div>
    </div>}

    {notification && <div className="toast" role="status"><Icon name="check" size={17} /><span>{notification}</span><button className="icon-button" aria-label={tr('Dismiss notification')} onClick={() => setNotification('')}><Icon name="close" size={15} /></button></div>}
    {help && <div className="modal-backdrop" onClick={() => setHelp(false)}><section className="help-dialog" role="dialog" aria-modal="true" aria-labelledby="help-title" onClick={e => e.stopPropagation()}><button className="icon-button modal-close" aria-label={tr('Close recording help')} autoFocus onClick={() => setHelp(false)}><Icon name="close" /></button><span className="eyebrow">{tr('FROM PREVIEW TO VIDEO')}</span><h2 id="help-title">{tr('Your next take starts here.')}</h2><p>{tr('Prepare your example and narration, then choose')} <strong>{tr('Present')}</strong>{tr('. Capture the clean frame with your usual screen recorder. The composition is 16:9 and scales with your window.')}</p><p>{tr('Playback controls fade away while the sequence plays. Move your pointer to reveal them. Narration cues stay in the workspace for rehearsal; this MVP does not generate voiceover or export video.')}</p><div className="shortcut-list"><span>{tr('Play / pause')}<kbd>{tr('Space')}</kbd></span><span>{tr('Seek one second')}<kbd>← →</kbd></span><span>{tr('Leave presentation')}<kbd>{tr('Esc')}</kbd></span></div><p className="help-footer">{tr('Project export saves your example, scene timing, and narration as a reusable JSON file.')}</p></section></div>}
  </div>;
}
