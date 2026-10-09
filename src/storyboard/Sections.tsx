// The section layout shared by the workspaces: numbered sections with a mono title whose description is a tooltip,
// divided grids of labelled cells, and points as chips. Styled under `.sections` in storyboard.css.
import { useId, type ReactNode } from 'react';
import { tr } from '../i18n/index.ts';

const text = (label: ReactNode) => typeof label === 'string' ? tr(label) : label;

/** A label whose description shows as a tooltip instead of a line under it. */
export function Tip({ label, tip, id }: { label: ReactNode; tip?: string; id?: string }) {
  return tip
    ? <span id={id} className="brief-tip" tabIndex={0} aria-label={typeof label === 'string' ? `${tr(label)}: ${tr(tip)}` : undefined} data-tooltip={tr(tip)}>{text(label)}</span>
    : <span id={id}>{text(label)}</span>;
}

/** A section's header: its number, its title with the description as a tooltip, a count, then what sits on the right. */
export function SectionHead({ n, title, tip, count, id, children }: { n?: number; title: ReactNode; tip?: string; count?: ReactNode; id?: string; children?: ReactNode }) {
  return <header className="sec-head">
    <h3 className="sec" id={id}>{n !== undefined && <span className="new-n">{n}</span>}<Tip label={title} tip={tip} />{count !== undefined && <span className="sec-count">{count}</span>}</h3>
    {children}
  </header>;
}

/** A numbered section: a card with its header, then cells, chips or anything else. */
export function Section({ n, title, tip, count, aside, className = '', children }: {
  n?: number; title: ReactNode; tip?: string; count?: ReactNode; aside?: ReactNode; className?: string; children?: ReactNode;
}) {
  const id = useId();
  return <section className={`new-sec ${className}`.trim()} aria-labelledby={id}>
    <SectionHead n={n} title={title} tip={tip} count={count} id={id}>{aside}</SectionHead>
    {children}
  </section>;
}

/** One column of a divided grid: a label with its description as a tooltip, then its content, or "Not specified". */
export function Cell({ label, tip, empty = 'Not specified', className = '', children }: { label: ReactNode; tip?: string; empty?: string; className?: string; children?: ReactNode }) {
  return <div className={`points ${className}`.trim()}>
    <div className="field-label"><Tip label={label} tip={tip} /></div>
    {children ?? <p className="brief-empty">{tr(empty)}</p>}
  </div>;
}

/** Points as chips, one under another. */
export function Chips({ items, label }: { items: ReactNode[]; label?: string }) {
  return <ul className="chips" aria-label={label && tr(label)}>{items.map((item, i) => <li key={i} className="chip"><span className="chip-text">{item}</span></li>)}</ul>;
}

const HEX = /#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g;

/** Text with its colour codes shown as boxes of the colour; hovering a box gives its code. */
export function Colored({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(HEX)) {
    parts.push(text.slice(last, m.index), <span key={m.index} className="swatch" style={{ background: m[0] }} title={m[0]} role="img" aria-label={m[0]} />);
    last = m.index + m[0].length;
  }
  return <>{parts}{text.slice(last)}</>;
}
