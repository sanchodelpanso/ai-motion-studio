// Small static diagrams of each way of seeing (./perspectives.ts), drawn in a 160 × 90 frame: schematic on purpose,
// they show the camera and framing, not any look. Shared by the perspective picker and the overview of them all.
import { Fragment, type ReactNode } from 'react';
import { perspectiveOf } from './perspectives.ts';

const A = 'var(--cyan)';
const S = 'var(--soft)';
const F = 'var(--faint)';
const P = 'var(--panel2)';
const ink = { stroke: S, strokeWidth: 1.5, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
const line = { fill: 'none', ...ink };
const accent = { fill: `color-mix(in oklab, ${A} 30%, transparent)`, stroke: A, strokeWidth: 1.5, strokeLinejoin: 'round' as const };
const solid = { fill: A, stroke: A, strokeWidth: 1.5, strokeLinejoin: 'round' as const };

/** One schematic per perspective (by id; '' is any unused one), drawn in a 160 × 90 frame. */
export const DRAWINGS: Record<string, ReactNode> = {
  '': (
    <>
      {[[24, 16], [84, 16], [24, 50], [84, 50]].map(([x, y]) => <rect key={`${x}${y}`} x={x} y={y} width={52} height={26} rx={3} {...line} stroke={F} strokeDasharray="3 3" />)}
      <path d="M68 39 h24 m-6 -5 l6 5 -6 5 M92 51 h-24 m6 -5 l-6 5 6 5" {...line} stroke={A} transform="translate(0 -6)" />
    </>
  ),
  isometric: (
    <>
      <path d="M80 30 L124 52 L80 74 L36 52 Z" fill={P} {...ink} />
      <path d="M36 52 L36 58 L80 80 L124 58 L124 52 M80 74 L80 80" {...line} />
      <path d="M58 41 L102 63 M102 41 L58 63" {...line} stroke={F} strokeDasharray="2 3" />
      <path d="M86 26 L100 33 L86 40 L72 33 Z" {...accent} />
      <path d="M72 33 L72 49 L86 56 L86 40 Z" {...accent} />
      <path d="M86 40 L86 56 L100 49 L100 33 Z" {...solid} />
      <path d="M56 44 L64 48 L56 52 L48 48 Z M48 48 L48 54 L56 58 L64 54 L64 48 M56 52 L56 58" {...line} />
    </>
  ),
  flat: (
    <>
      <path d="M16 72 H144" {...line} />
      <rect x={58} y={36} width={40} height={36} {...accent} />
      <rect x={70} y={52} width={14} height={20} {...line} />
      <rect x={30} y={50} width={18} height={22} {...line} />
      <rect x={110} y={44} width={20} height={28} {...line} />
      <circle cx={122} cy={22} r={7} {...line} />
    </>
  ),
  'top-down': (
    <>
      <rect x={30} y={14} width={100} height={62} fill={P} {...ink} />
      <path d="M78 14 V44 M78 56 V76 M30 46 H60 M70 46 H78" {...line} />
      <circle cx={104} cy={45} r={11} {...accent} />
      {[[104, 28], [104, 62], [87, 45], [121, 45]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r={3} {...line} />)}
      <rect x={40} y={22} width={24} height={14} {...line} />
      <path d="M144 26 V14 M140 18 L144 13 L148 18" {...line} stroke={A} />
    </>
  ),
  // The ground seen at a slant from above: its lines meet at a point above the frame.
  'high-angle': (
    <>
      <path d="M10 86 L150 86 L114.4 22 L45.6 22 Z" fill={P} {...ink} />
      <path d="M45 86 L62.8 22 M115 86 L97.2 22 M23.3 62 H136.7 M34.4 42 H125.6" {...line} stroke={F} />
      <path d="M50 34 H62 L61 28 H51 Z" {...line} />
      <path d="M50 34 H62 V39 H50 Z" {...line} />
      <path d="M68 52 H94 L91 42 H71 Z" {...accent} />
      <path d="M68 52 H94 V62 H68 Z" {...solid} />
      <path d="M104 72 H124 L122 64 H106 Z" {...line} />
      <path d="M104 72 H124 V78 H104 Z" {...line} />
      <path d="M80 2 V13 M76 9 L80 14 L84 9" {...line} stroke={A} />
    </>
  ),
  'eye-level': (
    <>
      <path d="M0 45 H160" {...line} stroke={F} strokeDasharray="3 3" />
      <path d="M0 90 L80 45 L160 90 M40 90 L80 45 L120 90" {...line} stroke={F} />
      <path d="M68.8 42.9 L64 42 L64 70 L68.8 62.5 Z" {...line} />
      <rect x={34} y={42} width={30} height={28} fill={P} {...ink} />
      <path d="M91.2 42.9 L96 42 L96 70 L91.2 62.5 Z" {...solid} />
      <rect x={96} y={42} width={30} height={28} {...accent} />
      <circle cx={80} cy={45} r={2} fill={A} />
    </>
  ),
  'low-angle': (
    <>
      <path d="M0 84 H160" {...line} stroke={F} />
      <path d="M46 90 L62 18 L98 18 L114 90 Z" {...accent} />
      <path d="M62 18 L66 8 L94 8 L98 18" {...line} stroke={A} />
      <path d="M58 42 H102 M54 62 H106" {...line} stroke={A} strokeOpacity={0.6} />
      <path d="M18 86 L30 80 L30 88 Z" fill={S} />
      <path d="M32 82 L62 28" {...line} strokeDasharray="2 3" />
    </>
  ),
  // Seen through binoculars: the road runs to the horizon, the thing ahead in the middle.
  pov: (
    <>
      <path d="M80 20 A32 32 0 1 0 80 70 A32 32 0 1 0 80 20 Z" fill={P} {...ink} />
      <path d="M32 42 H128" {...line} stroke={F} />
      <path d="M62 74 L78 42 M98 74 L82 42" {...line} />
      <path d="M80 72 V46" {...line} stroke={F} strokeDasharray="3 3" />
      <rect x={94} y={31} width={14} height={11} {...accent} />
      <rect x={46} y={34} width={10} height={8} {...line} />
    </>
  ),
  wide: (
    <>
      <circle cx={126} cy={24} r={6} {...line} />
      <path d="M0 64 C30 50 50 52 72 60 S120 50 160 58" {...line} stroke={F} />
      <path d="M0 64 H160" {...line} />
      {[[64, 56, 4, 8], [70, 52, 4, 12], [76, 55, 5, 9], [83, 50, 4, 14], [89, 54, 4, 10]].map(([x, y, w, h]) => <rect key={x} x={x} y={y} width={w} height={h} {...accent} strokeWidth={1} />)}
      <path d="M4 4 H18 M4 4 V14 M156 4 H142 M156 4 V14 M4 86 H18 M4 86 V76 M156 86 H142 M156 86 V76" {...line} stroke={F} />
    </>
  ),
  // Far hills, near trees and the ground slide by at their own speeds while the cart stays in frame.
  tracking: (
    <>
      <path d="M0 40 C30 30 50 34 80 38 S130 30 160 36" {...line} stroke={F} />
      {[18, 46, 114, 142].map(x => <Fragment key={x}><path d={`M${x} 66 V52`} {...line} /><circle cx={x} cy={46} r={6} {...line} /></Fragment>)}
      <path d="M0 70 H160" {...line} />
      <path d="M6 78 H22 M40 78 H56 M74 78 H90 M108 78 H124 M142 78 H158" {...line} stroke={F} />
      <rect x={64} y={50} width={34} height={15} rx={3} {...accent} />
      <circle cx={72} cy={67} r={3.5} fill={P} {...ink} /><circle cx={90} cy={67} r={3.5} fill={P} {...ink} />
      <path d="M34 54 H56 M40 60 H56" {...line} stroke={F} />
      <path d="M64 24 H98 m-6 -5 l6 5 -6 5" {...line} stroke={A} />
    </>
  ),
  macro: (
    <>
      <rect x={20} y={54} width={18} height={12} {...line} />
      <path d="M24 54 V50 M29 54 V50 M34 54 V50" {...line} />
      <circle cx={29} cy={60} r={13} {...line} stroke={F} strokeDasharray="2 3" />
      <path d="M40 50 L78 18 M40 70 L82 72" {...line} stroke={F} />
      <circle cx={106} cy={45} r={32} fill={P} {...ink} />
      <rect x={86} y={38} width={40} height={26} {...accent} />
      <path d="M93 38 V26 M106 38 V24 M119 38 V26" {...line} stroke={A} strokeWidth={3} />
    </>
  ),
  // Frames inside frames, each a tenth of the last, down to the smallest.
  'scale-zoom': (
    <>
      <rect x={12} y={7} width={136} height={76} rx={3} {...line} stroke={F} />
      <path d="M12 7 L69 39 M148 7 L91 39 M12 83 L69 51 M148 83 L91 51" {...line} stroke={F} strokeDasharray="2 3" />
      <rect x={36} y={20} width={88} height={50} rx={3} fill={P} {...ink} />
      <rect x={56} y={31.5} width={48} height={27} rx={2} {...line} />
      <rect x={69} y={39} width={22} height={12} rx={2} {...accent} />
      <circle cx={80} cy={45} r={2.5} fill={A} />
    </>
  ),
  cutaway: (
    <>
      <path d="M80 12 A34 34 0 1 0 114 46 L80 46 Z" fill={P} {...ink} />
      <path d="M80 46 L114 46 A34 34 0 0 0 80 12 Z" fill={`color-mix(in oklab, ${A} 15%, transparent)`} stroke={A} strokeWidth={1.5} />
      <path d="M80 46 L104 46 A24 24 0 0 0 80 22 Z" fill={`color-mix(in oklab, ${A} 35%, transparent)`} stroke={A} strokeWidth={1.5} />
      <path d="M80 46 L94 46 A14 14 0 0 0 80 32 Z" fill={A} />
      <path d="M118 30 L136 22" {...line} /><path d="M136 22 H148" {...line} />
    </>
  ),
  // Three layers of one thing lifted apart, dashed lines showing where each sits.
  exploded: (
    <>
      <path d="M56 20 V42 M104 20 V42 M56 46 V68 M104 46 V68" {...line} stroke={F} strokeDasharray="2 3" />
      <path d="M80 58 L104 68 L80 78 L56 68 Z" fill={P} {...ink} />
      <path d="M56 68 V72 L80 82 L104 72 V68 M80 78 V82" {...line} />
      <path d="M80 32 L104 42 L80 52 L56 42 Z" fill={P} {...ink} />
      <path d="M56 42 V46 L80 56 L104 46 V42 M80 52 V56" {...line} />
      <path d="M72 39 L80 36 L88 39 L80 42 Z" {...line} />
      <path d="M80 6 L104 16 L80 26 L56 16 Z" {...accent} />
      <path d="M56 16 V20 L80 30 L104 20 V16 M80 26 V30" {...line} stroke={A} />
      <path d="M124 24 V8 M120 12 L124 7 L128 12" {...line} stroke={A} />
    </>
  ),
  // A faint shell, the works inside it plain, a scan line passing over.
  'x-ray': (
    <>
      <rect x={28} y={12} width={104} height={66} rx={12} {...line} fill={`color-mix(in oklab, ${A} 8%, transparent)`} stroke={F} strokeDasharray="3 3" />
      <circle cx={58} cy={45} r={14} {...line} strokeDasharray="4 3" />
      <circle cx={58} cy={45} r={5} {...line} />
      <path d="M72 45 H86" {...line} />
      <rect x={86} y={35} width={30} height={20} rx={2} {...accent} />
      <path d="M116 41 H119 V49 H116" {...line} stroke={A} />
      <path d="M24 62 H136" fill="none" stroke={A} strokeWidth={2} strokeOpacity={0.7} strokeLinecap="round" />
    </>
  ),
  screen: (
    <>
      <rect x={24} y={12} width={112} height={66} rx={5} fill={P} {...ink} />
      <path d="M24 22 H136" {...line} />
      {[30, 35, 40].map(x => <circle key={x} cx={x} cy={17} r={1.5} fill={S} />)}
      <path d="M50 22 V78" {...line} stroke={F} />
      <path d="M30 30 H44 M30 36 H42 M30 42 H44" {...line} stroke={F} />
      <rect x={58} y={30} width={34} height={22} rx={2} {...line} />
      <rect x={96} y={30} width={32} height={22} rx={2} {...line} />
      <rect x={58} y={60} width={30} height={10} rx={3} {...accent} />
      <path d="M100 58 L100 74 L104 70 L108 77 L110 76 L106 69 L112 69 Z" fill={S} />
    </>
  ),
  'title-card': (
    <>
      <text x={80} y={52} textAnchor="middle" fontFamily="var(--display)" fontWeight={800} fontSize={34} fill={A}>Aa</text>
      <path d="M50 62 H110" {...line} />
      <path d="M62 70 H98" {...line} stroke={F} />
      <path d="M58 22 H102" {...line} stroke={F} strokeWidth={1} />
    </>
  ),
  character: (
    <>
      <circle cx={68} cy={34} r={13} {...accent} />
      <circle cx={63} cy={32} r={1.8} fill={S} /><circle cx={73} cy={32} r={1.8} fill={S} />
      <path d="M63 39 Q68 43 73 39" {...line} />
      <path d="M46 80 C46 58 90 58 90 80" {...accent} />
      <path d="M96 14 H134 a5 5 0 0 1 5 5 V36 a5 5 0 0 1 -5 5 H108 L100 48 L101 41 H96 a5 5 0 0 1 -5 -5 V19 a5 5 0 0 1 5 -5 Z" {...line} />
      <path d="M115 20 V30 M115 35 V35.5" {...line} stroke={A} strokeWidth={2.5} />
    </>
  ),
  chart: (
    <>
      <path d="M30 14 V74 H136" {...line} />
      <rect x={40} y={52} width={14} height={22} {...line} />
      <rect x={62} y={42} width={14} height={32} {...line} />
      <rect x={84} y={46} width={14} height={28} {...line} />
      <rect x={106} y={24} width={14} height={50} {...accent} />
      <path d="M47 44 L69 34 L91 38 L113 16" {...line} stroke={A} strokeDasharray="3 3" />
    </>
  ),
  // A flowchart: one box branching to two, both joining at a node.
  diagram: (
    <>
      <rect x={16} y={34} width={36} height={22} rx={3} fill={P} {...ink} />
      <rect x={86} y={12} width={40} height={22} rx={3} {...line} />
      <rect x={86} y={56} width={40} height={22} rx={3} {...accent} />
      <path d="M52 45 H66 V23 H84 M66 45 V67 H84" {...line} />
      <path d="M79 19 L84 23 L79 27" {...line} /><path d="M79 63 L84 67 L79 71" {...line} stroke={A} />
      <path d="M126 23 C138 23 144 30 144 40 M126 67 C138 67 144 60 144 50" {...line} stroke={F} />
      <circle cx={144} cy={45} r={5} {...line} />
    </>
  ),
  // The same jar before and after, one on each side of the divide.
  'split-screen': (
    <>
      <rect x={8} y={8} width={144} height={74} rx={4} {...line} stroke={F} />
      <path d="M80 8 V82" {...line} strokeWidth={2} />
      <rect x={30} y={22} width={26} height={44} rx={3} {...line} />
      <rect x={33} y={54} width={20} height={9} rx={1.5} {...accent} />
      <rect x={104} y={22} width={26} height={44} rx={3} {...line} />
      <rect x={107} y={30} width={20} height={33} rx={1.5} {...accent} />
      <path d="M33 74 H53 M107 74 H127" {...line} stroke={F} />
    </>
  ),
  // Moments along a line, the present one lit, the next still to come.
  timeline: (
    <>
      <path d="M10 52 H148" {...line} />
      <path d="M143 47 L149 52 L143 57" {...line} />
      <path d="M30 36 V48 M66 56 V62 M102 36 V48" {...line} stroke={F} />
      <rect x={18} y={18} width={24} height={18} rx={2} {...line} />
      <rect x={54} y={62} width={24} height={18} rx={2} {...line} />
      <rect x={90} y={18} width={24} height={18} rx={2} {...accent} />
      <circle cx={30} cy={52} r={3.5} fill={S} /><circle cx={66} cy={52} r={3.5} fill={S} /><circle cx={102} cy={52} r={4} fill={A} />
      <circle cx={130} cy={52} r={3.5} {...line} fill={P} stroke={F} strokeDasharray="2 2" />
    </>
  ),
};

/** A perspective's drawing, by its id or its name. */
export function Drawing({ id, className }: { id: string; className?: string }) {
  return <svg className={className} viewBox="0 0 160 90" aria-hidden="true">{DRAWINGS[id ? perspectiveOf(id)?.id ?? id : '']}</svg>;
}
