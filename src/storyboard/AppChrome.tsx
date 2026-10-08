// What every page's top bar shares: the studio's name and its settings.
import { LANGS, lang, setLang, tr, type Lang } from '../i18n/index.ts';

export const Brand = () => <div className="brand"><span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>Explanation Motion Studio</div>;

/** Settings that belong to this browser (or the desktop app): the interface language. */
export function SettingsMenu() {
  return (
    <details className="board-actions settings-menu" onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false; }} onKeyDown={e => { if (e.key === 'Escape') { e.currentTarget.open = false; e.currentTarget.querySelector('summary')?.focus(); } }}>
      <summary className="btn" aria-label={tr('Settings')} title={tr('Settings')}>⚙</summary>
      <div className="board-actions-menu">
        <label className="settings-field">
          <span>{tr('Interface language')}</span>
          <select value={lang} onChange={e => setLang(e.target.value as Lang)}>
            {LANGS.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </label>
      </div>
    </details>
  );
}
