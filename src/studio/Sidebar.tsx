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
  onSelectObject(id: string, additive: boolean): void;
  onAdd(type: string): void;
  hiddenIds: Set<string>;
  lockedIds: Set<string>;
  soloId: string | null;
  onToggleHidden(id: string): void;
  onToggleLocked(id: string): void;
  onSolo(id: string): void;
}

export default function Sidebar(p: Props) {
  const [adding, setAdding] = useState(false);
  const [query, setQuery] = useState('');
  const [collapsed, setCollapsed] = useState(() => new Set<string>());
  const children = new Map<string | undefined, string[]>();
  for (const o of p.doc.objects) {
    const parent = o.parent && p.compiled.base[o.parent] ? o.parent : undefined;
    children.set(parent, [...(children.get(parent) ?? []), o.id]);
  }
  const selected = new Set(p.selection?.kind === 'object' ? (p.selection.ids?.length ? p.selection.ids : [p.selection.id]) : []);
  const matches = (id: string): boolean => {
    if (!query || `${id} ${p.compiled.types[id]}`.toLowerCase().includes(query.toLowerCase())) return true;
    return (children.get(id) ?? []).some(matches);
  };
  const tree = (parent: string | undefined, depth: number): React.ReactNode =>
    (children.get(parent) ?? []).filter(matches).map(id => (
      <li key={id}>
        <div className="outline-line">
        {children.has(id) ? <button className="tree-toggle" style={{ marginLeft: depth * 14 }} aria-label={`${collapsed.has(id) ? 'Expand' : 'Collapse'} ${id}`} onClick={() => setCollapsed(current => { const next = new Set(current); if (next.has(id)) next.delete(id); else next.add(id); return next; })}>{collapsed.has(id) ? '▸' : '▾'}</button> : <span className="tree-spacer" style={{ marginLeft: depth * 14 }} />}
        <button className={`outline-item${selected.has(id) ? ' selected' : ''}${p.compiled.base[id]?.visible === false ? ' hidden-start' : ''}`}
          onClick={e => p.onSelectObject(id, e.shiftKey || e.metaKey || e.ctrlKey)}
          title={p.compiled.base[id]?.visible === false ? 'Starts hidden (appears later)' : undefined}>
          <span className={`type-dot ${p.compiled.types[id]}`} />{id}<span className="muted">{p.compiled.types[id]}</span>
        </button>
        <span className="object-row-actions"><button className={p.hiddenIds.has(id) ? 'active' : ''} aria-label={`${p.hiddenIds.has(id) ? 'Show' : 'Hide'} ${id} in editor`} onClick={() => p.onToggleHidden(id)}>{p.hiddenIds.has(id) ? '○' : '●'}</button><button className={p.lockedIds.has(id) ? 'active' : ''} aria-label={`${p.lockedIds.has(id) ? 'Unlock' : 'Lock'} ${id}`} onClick={() => p.onToggleLocked(id)}>{p.lockedIds.has(id) ? '◆' : '◇'}</button><button className={p.soloId === id ? 'active' : ''} aria-label={`Solo ${id}`} onClick={() => p.onSolo(id)}>S</button></span>
        </div>
        {children.has(id) && !collapsed.has(id) && <ul>{tree(id, depth + 1)}</ul>}
      </li>
    ));

  return (
    <nav className="sidebar" aria-label="Scenes and objects">
      <section className="side-section">
        <header><h2>Scenes</h2><button className="mini-btn" onClick={p.onNew} title="New scene">+ New</button></header>
        <ul className="scene-list">
          {p.scenes.map(s => (
            <li key={s.name}>
              <button className={s.name === p.current ? 'selected' : ''} onClick={() => p.onOpen(s.name)} title={s.error ?? s.title} aria-label={`${s.title} (${s.name}.json)`}>
                <span className="scene-title">{s.title}</span>
                <span className="muted mono">{s.error ? 'invalid JSON' : `${s.objects} objects · ${s.steps} steps`}</span>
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
        <input className="object-search" type="search" aria-label="Search objects" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search objects" />
        <ul className="outline">{tree(undefined, 0)}</ul>
      </section>
      <details className="side-section claude-hint"><summary>Direct with Claude</summary><p>Describe a concept or attach a reference image:</p><code>Animate how a stack push works in scene "{p.current}"</code><p className="muted">Changes reload here and remain undoable.</p></details>
    </nav>
  );
}
