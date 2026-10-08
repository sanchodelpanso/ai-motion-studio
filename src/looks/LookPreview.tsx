// A look in the library list, previewed by what it renders rather than by the pictures it was made from: its 3D
// loop, else its 2D applications playing one after another, else a 3D still.
import { tr } from '../i18n/index.ts';
import { useEffect, useRef, useState } from 'react';
import { drawSketch, FRAME_H, FRAME_W } from '../storyboard/sketches/index.ts';
import type { StoryboardDoc } from '../storyboard/types.ts';
import { libraryApi, showcaseDoc, type LibraryLookSummary } from './library.ts';

/** Frames a second a 2D preview draws at: enough to read the motion, without every look in view redrawing at 60. */
const FPS = 20;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The drawn applications of the version shown and the doc they draw from, for the drawing they were fetched for. */
interface Played { key: string; doc: StoryboardDoc; apps: number[] }

/**
 * The version's 2D drawing, each drawn application in turn at its own length. Its code is in the full look, not
 * the list, so it is fetched once the preview scrolls near, and it only moves while in view.
 */
function Drawn2D({ look, playing }: { look: LibraryLookSummary; playing: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const epoch = useRef(performance.now());
  const [visible, setVisible] = useState(false);
  const [played, setPlayed] = useState<Played | null>(null);
  const key = `${look.version}/${look.drawnAt}/${look.drawn}`;

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const seen = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: '120px' });
    seen.observe(el);
    return () => seen.disconnect();
  }, []);

  useEffect(() => {
    if (!visible || played?.key === key) return;
    let stale = false;
    libraryApi.get(look.id).then(full => {
      const v = full.versions.find(x => x.id === look.version);
      if (stale || !v?.sketch) return;
      const doc = showcaseDoc(full, v);
      setPlayed({ key, doc, apps: doc.scenes.flatMap((s, i) => v.sketch!.scenes[s.id] ? [i] : []) });
    }).catch(() => undefined);
    return () => { stale = true; };
  }, [visible, key, look.id, look.version, played?.key]);

  useEffect(() => {
    const c = canvas.current?.getContext('2d');
    if (!c || !played?.apps.length || !visible) return;
    const { doc, apps } = played;
    if (!playing || reduced()) { drawSketch(c, doc, apps[0], doc.scenes[apps[0]].thumb); return; }
    const lengths = apps.map(i => doc.scenes[i].end - doc.scenes[i].start), total = lengths.reduce((a, b) => a + b, 0);
    let frame = 0, last = 0;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (now - last < 1000 / FPS) return;
      last = now;
      // Where the cycle is: it carries on from where it was when the preview scrolls back into view.
      let at = ((now - epoch.current) / 1000) % total, k = 0;
      while (k < apps.length - 1 && at >= lengths[k]) at -= lengths[k++];
      drawSketch(c, doc, apps[k], at / lengths[k]);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [played, playing, visible]);

  return <canvas ref={canvas} width={FRAME_W / 4} height={FRAME_H / 4} className="look-loop" />;
}

/** Moving, the 3D loop over the 2D drawing; still, a 3D still over a 2D frame. */
export default function LookPreview({ look, playing }: { look: LibraryLookSummary; playing: boolean }) {
  const moving = playing && !reduced();
  if (look.loops.length && moving) return <video className="look-loop" src={`/${look.loops[0]}`} autoPlay loop muted playsInline />;
  if (look.drawn && (moving || !look.stills.length)) return <Drawn2D look={look} playing={playing} />;
  if (look.stills.length) return <img className="look-loop" src={`/${look.stills[0]}`} alt="" />;
  return <span className="look-loop empty-loop">{tr('Not drawn yet')}</span>;
}
