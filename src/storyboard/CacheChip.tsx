// The top bar's word on the prompt cache: while a look's style is cached (Claude), a scene or cut drawn in it before the
// hour runs out, on the model and effort it was cached for, reads the style from the cache instead of writing it again,
// which was most of what a call cost. An icon and the minutes left; what it means is in its tooltip.
import { Zap } from 'lucide-react';
import { useEffect, useState } from 'react';
import { tr } from '../i18n/index.ts';
import { look2dApi, type Look2DCache } from './api.ts';
import { useEngine } from './engine.tsx';
import type { StoryboardDoc } from './types.ts';

/** How often the cached looks are asked for again while one is warm: a run elsewhere (the chat's) may have used it. */
const AGAIN_MS = 60_000;

export function CacheChip({ doc }: { doc: StoryboardDoc }) {
  const choice = useEngine({ tools: false });
  const [caches, setCaches] = useState<Look2DCache[]>([]);
  const [now, setNow] = useState(Date.now());
  // Asked again when the board changes (a scene saved by a run) and every minute while a look is warm.
  useEffect(() => {
    let alive = true;
    const ask = () => look2dApi.status(doc.id).then(s => { if (alive) setCaches(s.caches ?? []); }, () => undefined);
    void ask();
    const id = setInterval(() => { setNow(Date.now()); void ask(); }, AGAIN_MS);
    return () => { alive = false; clearInterval(id); };
  }, [doc.id, doc.looks2d]);
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 30_000); return () => clearInterval(id); }, []);

  const warm = caches.filter(c => c.current && c.until > now).sort((a, b) => b.until - a.until);
  if (!warm.length) return null;
  const fits = (c: Look2DCache) => choice.engine === c.engine && choice.model === c.model && (choice.effort ?? '') === (c.effort ?? '');
  const chosen = `${choice.model}${choice.effort ? ` ${choice.effort}` : ''}`;
  const lines = warm.map(c => {
    const look = doc.looks2d?.find(l => l.id === c.look)?.name ?? c.look, min = minutes(c.until - now);
    return fits(c)
      ? tr('{look}: style cached for {min} more min · scenes and cuts drawn in it now read it from the cache{tokens}', { look, min, tokens: c.tokens ? tr(' (about {k}k tokens)', { k: Math.round(c.tokens / 1000) }) : '' })
      : tr('{look}: style cached on {model} for {min} more min · drawing on {chosen} probably writes it again', { look, model: `${c.model}${c.effort ? ` ${c.effort}` : ''}`, min, chosen });
  });
  const tip = [...lines, '', tr('Scene and cut calls in a look send its style as one shared prompt, which Claude keeps cached for an hour from the start of the last call to use it, for that model and effort. Within the hour a call reads the style from the cache, at a small part of the price of writing it, and starts the hour again. Comment fixes do not use it yet.')].join('\n');
  const first = warm.find(fits) ?? warm[0];
  return <span className={`cache-chip${warm.some(fits) ? ' warm' : ''}`} title={tip} aria-label={tip} role="status">
    <Zap className="glyph" aria-hidden="true" />{tr('{min} min', { min: minutes(first.until - now) })}
  </span>;
}

const minutes = (ms: number) => Math.max(1, Math.ceil(ms / 60_000));
