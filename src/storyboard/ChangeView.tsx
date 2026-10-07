// A change to the plan, field by field, as the Plan tab shows it: the value before beside the value after, narration
// as it is read and cues one to a line. Shared by the revision log and the plans regenerated from review notes.
import { isPause, type Cue, type Entity, type NarrationItem, type SceneChange } from './types.ts';

/** A changed field as text: narration as it is read, cues one to a line, anything else as it is. */
function shown(field: string, value: unknown): string {
  if (value === null || value === undefined) return '—';
  // Revisions from before narration parts had ids keep plain strings and pauses with a weight.
  if (field === 'narration' && Array.isArray(value)) return (value as (NarrationItem | string)[]).map(n => typeof n === 'string' ? n : isPause(n) ? `[${n.pause}${n.reason ? ` · ${n.reason}` : ''}${n.seconds ? ` · ${n.seconds} s` : ''}]` : n.say).join('\n\n');
  if (['beats', 'type', 'sfx'].includes(field) && Array.isArray(value)) return (value as Cue[]).map(([t, what, a]) => `${t} ${what}${a ? ` → ${a.part}${a.at === 'end' ? ' (end)' : ''}${a.attend ? ` · ${a.attend}` : ''}${a.inferred ? ' · inferred' : ''}` : ''}`).join('\n') || '—';
  if (field === 'entities' && Array.isArray(value)) return (value as Entity[]).map(e => `${e.name} (${e.id}): ${e.means}${e.states?.length ? ` · ${e.states.join(' → ')}` : ''}`).join('\n') || '—';
  if (['assumes', 'establishes'].includes(field) && Array.isArray(value)) return (value as string[]).join('\n') || '—';
  if (field === 'motion' && Array.isArray(value)) return (value as string[]).join('\n') || '—';
  return typeof value === 'string' ? value || '—' : JSON.stringify(value, null, 1);
}

export function Change({ c, scene }: { c: SceneChange; scene: string }) {
  return (
    <div className="proposal-field">
      <div className="field-label">{scene} · {c.field}</div>
      <div className="proposal-pair"><pre className="before">{shown(c.field, c.before)}</pre><pre className="after">{shown(c.field, c.after)}</pre></div>
    </div>
  );
}
