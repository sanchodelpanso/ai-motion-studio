// Look & style: combine the video's 2D looks by role, one look's ground, another's things, another's type and
// another's motion in every frame. No model call: the combination is a new 2D look card, made at once.
import { useState } from 'react';
import { tr } from '../i18n/index.ts';
import { look2dApi } from './api.ts';
import { COMPOSE_ROLES, ROLE_LABEL, compositionErrors, type Composition } from './look-compose.ts';
import { pad2, type Look2D, type StoryboardDoc } from './types.ts';

export function ComposeLooks({ doc, busy, onMade }: { doc: StoryboardDoc; busy: (look: string) => boolean; onMade(look: string): void }) {
  // Looks drawn as canvas code only (a scene graph look has no style to hand a role over from), and not combinations
  // themselves: their looks are offered as they are.
  const looks = (doc.looks2d ?? []).filter((l): l is Look2D => !l.graph && !l.composed && !!l.style.trim());
  const most = looks.slice().sort((a, b) => Object.keys(b.scenes).length - Object.keys(a.scenes).length)[0];
  const [open, setOpen] = useState(false);
  const [roles, setRoles] = useState<Partial<Composition>>({});
  const [saving, setSaving] = useState(false);
  const [said, setSaid] = useState('');
  const [error, setError] = useState('');
  if (looks.length < 2) return null;

  // Every role starts on the look with the most drawn scenes: the creator moves the roles they want elsewhere.
  const chosen = Object.fromEntries(COMPOSE_ROLES.map(r => [r, roles[r] && looks.some(l => l.id === roles[r]) ? roles[r] : most.id])) as Composition;
  const problems = compositionErrors(looks, chosen);
  const things = looks.find(l => l.id === chosen.things)!;
  const name = (id: string) => looks.find(l => l.id === id)?.name ?? '';
  const combine = async () => {
    setError(''); setSaid(''); setSaving(true);
    try {
      const r = await look2dApi.compose(doc.id, chosen);
      const dropped = r.failed.map(f => `SC ${pad2(doc.scenes.findIndex(s => s.id === f.scene) + 1)}`).join(', ');
      setSaid(`${tr('Combined')}: ${r.carried} ${r.carried === 1 ? tr('scene') : tr('scenes')} ${tr('carried over from')} ${things.name}${dropped ? `; ${dropped} ${tr('did not run on the combination and are left to draw')}` : ''}.`);
      setRoles({});
      onMade(r.look);
    } catch (e) { setError((e as Error).message); } finally { setSaving(false); }
  };

  if (!open) return <button type="button" className="quiet compose-looks-start" onClick={() => setOpen(true)}
    title={tr('Use several looks in every frame: one look\'s ground, another\'s things, another\'s type and another\'s motion.')}>{tr('Combine looks by role…')}</button>;

  return <section className="compose-looks" aria-labelledby="compose-looks-h">
    <div className="field-label" id="compose-looks-h">{tr('Combine looks by role')}<span>{tr('Each look keeps drawing its own part exactly as it does on its card. No model call: a new card is made at once.')}</span></div>
    <div className="compose-looks-roles">
      {COMPOSE_ROLES.map(r => <label key={r} className="vfield">
        <span className="field-label">{tr(ROLE_LABEL[r].label)}</span>
        <select value={chosen[r]} disabled={saving} onChange={e => setRoles(all => ({ ...all, [r]: e.target.value }))}>
          {looks.map(l => <option key={l.id} value={l.id}>{l.name}{l.library ? ` ${l.library.version}` : ''} · {Object.keys(l.scenes).length} {tr('drawn')}</option>)}
        </select>
        <span className="hint">{tr(ROLE_LABEL[r].what)}</span>
      </label>)}
    </div>
    <p className="hint">{problems.length ? problems[0]
      : `${Object.keys(things.scenes).length} ${tr('scenes drawn in')} ${things.name} ${tr('carry over, now with')} ${[...new Set(COMPOSE_ROLES.filter(r => r !== 'things' && chosen[r] !== chosen.things).map(r => `${name(chosen[r])}'s ${tr(ROLE_LABEL[r].label.toLowerCase())}`))].join(', ')}. ${tr('Draw the rest in it like any look.')}`}</p>
    <div className="actions">
      <button type="button" className="go" disabled={saving || !!problems.length || COMPOSE_ROLES.some(r => busy(chosen[r]))} onClick={combine}>{saving ? tr('Combining…') : tr('Combine into a new look')}</button>
      <button type="button" className="quiet" disabled={saving} onClick={() => { setOpen(false); setError(''); }}>{tr('Cancel')}</button>
    </div>
    {said && <p className="hint" role="status">{said}</p>}
    {error && <p className="error" role="alert">{error}</p>}
  </section>;
}
