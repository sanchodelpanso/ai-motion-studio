import { useEffect, useMemo, useState } from 'react';
import { compile, type SceneDoc } from '../engine';
import { api, type SceneSummary } from './api';
import { snapshot } from './exporter';

const ORDER_KEY = 'cs-motion.storyboard-order';

export default function StoryboardDialog({ scenes, currentName, currentDoc, onClose, onOpen }: { scenes: SceneSummary[]; currentName: string; currentDoc: SceneDoc; onClose(): void; onOpen(name: string): void }) {
  const [order, setOrder] = useState<string[]>(() => {
    try { const value = JSON.parse(localStorage.getItem(ORDER_KEY) ?? '[]'); if (Array.isArray(value)) return value; } catch { /* optional */ }
    return [];
  });
  const names = useMemo(() => [...order.filter(name => scenes.some(scene => scene.name === name)), ...scenes.map(scene => scene.name).filter(name => !order.includes(name))], [scenes, order]);
  const [cards, setCards] = useState<Record<string, { doc: SceneDoc; duration: number; image: string }>>({});
  useEffect(() => {
    let live = true; const urls: string[] = [];
    (async () => {
      const next: typeof cards = {};
      for (const name of names) {
        const doc = name === currentName ? currentDoc : await api.read(name);
        // Most scenes reveal their objects over time, so the first frame is often empty; show where each scene lands.
        const compiled = compile(doc), blob = await snapshot(compiled, compiled.contentEnd, false, 420), image = URL.createObjectURL(blob); urls.push(image);
        next[name] = { doc, duration: compiled.duration, image };
        if (live) setCards({ ...next });
      }
    })().catch(() => undefined);
    return () => { live = false; urls.forEach(URL.revokeObjectURL); };
  }, [currentName, currentDoc, names.join('|')]);
  const move = (index: number, delta: number) => {
    const next = [...names], target = index + delta; if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]]; setOrder(next);
    try { localStorage.setItem(ORDER_KEY, JSON.stringify(next)); } catch { /* optional */ }
  };
  const total = names.reduce((sum, name) => sum + (cards[name]?.duration ?? 0), 0);
  return <div className="modal-backdrop storyboard-backdrop" role="presentation"><section className="modal storyboard" role="dialog" aria-modal="true" aria-label="Storyboard">
    <header><div><span className="eyebrow">Sequence</span><h2>Storyboard</h2><p className="panel-doc">{names.length} scenes · {total.toFixed(1)} seconds loaded</p></div><button className="icon-btn" aria-label="Close" onClick={onClose}>×</button></header>
    <div className="storyboard-grid">{names.map((name, index) => { const summary = scenes.find(scene => scene.name === name)!; const card = cards[name]; return <article className={name === currentName ? 'current' : ''} key={name}>
      <button className="story-preview" onClick={() => onOpen(name)}>{card ? <img src={card.image} alt="" /> : <span>Rendering…</span>}</button>
      <div className="story-meta"><span className="story-number">{String(index + 1).padStart(2, '0')}</span><div><strong>{summary.title}</strong><small>{card?.duration.toFixed(2) ?? '…'}s · {summary.steps} steps · {card?.doc.timeline.filter(step => step.note).length ?? 0} cues</small></div></div>
      <div className="story-actions"><button className="mini-btn" disabled={!index} onClick={() => move(index, -1)}>Move earlier</button><button className="mini-btn" disabled={index === names.length - 1} onClick={() => move(index, 1)}>Move later</button></div>
    </article>; })}</div>
    <footer><button className="btn" onClick={onClose}>Done</button></footer>
  </section></div>;
}
