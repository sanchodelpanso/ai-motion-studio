// The Editor's controls: a fader that is heard while it moves and saved when let go, and how levels are written.
import { useEffect, useRef, useState } from 'react';
import type { EditOp } from './ops.ts';

/** Applies edits: heard at once while `preview`, saved when not. */
export type EditCut = (ops: EditOp[], preview?: boolean) => void;

/**
 * A level control: dragged, its value is heard at once; let go (or changed with the keyboard), it is saved.
 * Double-click puts it back to `reset`.
 */
export function Fader({ label, value, min, max, step = 0.5, reset, format, onChange }: {
  label: string; value: number; min: number; max: number; step?: number; reset: number; format(v: number): string;
  onChange(value: number, preview: boolean): void;
}) {
  const [local, setLocal] = useState(value);
  // A value heard but not saved yet: the preview moves `value` too, so it cannot tell what is left to save.
  const pending = useRef<number | null>(null);
  useEffect(() => { if (pending.current === null) setLocal(value); }, [value]);
  const commit = () => { const v = pending.current; pending.current = null; if (v !== null) onChange(v, false); };
  return <label className="fader">
    <span className="fader-name">{label}</span>
    <input type="range" min={min} max={max} step={step} value={Math.min(max, Math.max(min, local))} aria-label={label} aria-valuetext={format(local)}
      onPointerUp={commit} onPointerCancel={commit} onKeyUp={commit} onBlur={commit}
      onChange={e => { const v = Number(e.target.value); setLocal(v); pending.current = v; onChange(v, true); }}
      onDoubleClick={() => { pending.current = null; setLocal(reset); onChange(reset, false); }} />
    <span className="fader-value">{format(local)}</span>
  </label>;
}

export const formatDb = (db: number) => db === -Infinity ? '−∞ dB' : `${db > 0 ? '+' : db < 0 ? '−' : ''}${Math.abs(db).toFixed(1)} dB`;
