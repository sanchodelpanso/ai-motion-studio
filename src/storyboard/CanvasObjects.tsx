// Objects of a canvas 2D look: what the objects scan (src/storyboard/object-scan.ts) finds in its code, parsed, not
// read by a model. The model-named candidates and the old library are gone from here; the scan's view is built on this.
import { useEffect, useState } from 'react';
import { tr } from '../i18n/index.ts';
import { objectsApi } from './api.ts';
import type { ObjectScan } from './object-scan.ts';
import type { Look2D, StoryboardDoc } from './types.ts';

export function CanvasObjects({ doc, look, picker }: { doc: StoryboardDoc; look: Look2D; /** The look picker, shown in the toolbar. */ picker?: React.ReactNode }) {
  /** The last scan: undefined while it is read, null when the look has none. */
  const [scan, setScan] = useState<ObjectScan | null | undefined>(undefined);
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  useEffect(() => { setScan(undefined); objectsApi.scan(doc.id, look.id).then(setScan, e => setError((e as Error).message)); }, [doc.id, look.id]);
  const rescan = async () => {
    setBusy(true); setError('');
    try { setScan(await objectsApi.rescan(doc.id, look.id)); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  const n = scan?.totals;

  return <div className="objects-fit">
    <div className="objects-toolbar">
      {picker}
      <button type="button" className="quiet" disabled={busy} onClick={rescan}>{busy ? tr('Scanning…') : tr('Scan the code')}</button>
      {scan && <span className="objects-toolbar-status hint">{tr('Scanned')} {new Date(scan.at).toLocaleString()}</span>}
    </div>
    {error && <p className="error" role="alert">{error}</p>}
    <div className="workspace-empty objects-empty">
      <h2>{tr('Objects')}</h2>
      {scan === undefined ? <p className="hint">{tr('Reading the last scan…')}</p>
        : n ? <p>{tr('{functions} functions, {drawing} of them drawing; {variants} written apart; {families} families of copies; {inline} paints left inline in scenes.', { functions: n.functions, drawing: n.drawing, variants: n.variants, families: n.families, inline: n.inlinePaints })}</p>
        : <p>{tr('Not scanned yet. The scan parses the look\'s code (no model) for the things it draws and the copies of each.')}</p>}
    </div>
  </div>;
}
