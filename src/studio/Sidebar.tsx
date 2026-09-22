import { useState } from 'react';
import { PRIMITIVES, type Compiled, type SceneDoc } from '../engine';
import type { SceneSummary } from './api';
import type { Selection } from './Inspector';

interface Props {
  scenes: SceneSummary[];
  current: string;
  doc: SceneDoc;
  compiled: Compiled;
  selection: Selection;
  onOpen(name: string): void;
  onNew(): void;
  onSelect(sel: Selection): void;
  onAdd(type: string): void;
}

export default function Sidebar(p: Props) {
  const [adding, setAdding] = useState(false);
  const children = new Map<string | undefined, string[]>();
  for (const o of p.doc.objects) {
    const parent = o.parent && p.compiled.base[o.parent] ? o.parent : undefined;
    children.set(parent, [...(children.get(parent) ?? []), o.id]);
  }
  const selectedId = p.selection?.kind === 'object' ? p.selection.id : null;
  const tree = (parent: string | undefined, depth: number): React.ReactNode =>
    (children.get(parent) ?? []).map(id => (
      <li key={id}>
        <button className={`outline-item${selectedId === id ? ' selected' : ''}${p.compiled.base[id]?.visible === false ? ' hidden-start' : ''}`}
          style={{ paddingLeft: 10 + depth * 14 }} onClick={() => p.onSelect({ kind: 'object', id })}
          title={p.compiled.base[id]?.visible === false ? 'Starts hidden (appears later)' : undefined}>
          <span className={`type-dot ${p.compiled.types[id]}`} />{id}<span className="muted">{p.compiled.types[id]}</span>
        </button>
        {children.has(id) && <ul>{tree(id, depth + 1)}</ul>}
      </li>
    ));

  return (
    <nav className="sidebar" aria-label="Scenes and objects">
      <section className="side-section">
        <header><h2>Scenes</h2><button className="mini-btn" onClick={p.onNew} title="New scene">+ New</button></header>
        <ul className="scene-list">
          {p.scenes.map(s => (
            <li key={s.name}>
              <button className={s.name === p.current ? 'selected' : ''} onClick={() => p.onOpen(s.name)} title={s.error ?? s.title}>
                <span className="scene-title">{s.title}</span>
                <span className="muted mono">{s.error ? 'invalid JSON' : `${s.name}.json`}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
      <section className="side-section grow">
        <header>
          <h2>Objects</h2>
          <div className="add-menu">
            <button className="mini-btn" aria-expanded={adding} onClick={() => setAdding(a => !a)}>+ Add</button>
            {adding && (
              <ul className="menu" role="menu" onMouseLeave={() => setAdding(false)}>
                {Object.entries(PRIMITIVES).map(([type, spec]) => (
                  <li key={type}><button role="menuitem" onClick={() => { setAdding(false); p.onAdd(type); }} title={spec.doc}><span className={`type-dot ${type}`} />{type}</button></li>
                ))}
              </ul>
            )}
          </div>
        </header>
        <button className={`outline-item scene-row${p.selection === null ? ' selected' : ''}`} onClick={() => p.onSelect(null)}>Scene settings</button>
        <ul className="outline">{tree(undefined, 0)}</ul>
      </section>
      <section className="side-section claude-hint">
        <h2>Direct with Claude</h2>
        <p>In Claude Code, describe a concept or attach a reference image:</p>
        <code>Animate how a stack push works in scene "{p.current}"</code>
        <p className="muted">Claude edits this scene file and it reloads here. Undo reverts its change.</p>
      </section>
    </nav>
  );
}
