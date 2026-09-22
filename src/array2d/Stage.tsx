import { easeCubicInOut, easeCubicOut } from 'd3-ease';
import { interpolateNumber } from 'd3-interpolate';
import { useId } from 'react';
import type { VisualStyle } from './useTheme';
import { address, clamp, SCENES, takeaway, type Frame, type Project } from './model';

const INK = 'var(--stage-ink)';
const MUTED = 'var(--stage-muted)';
const BLUE = 'var(--stage-blue)';
const PURPLE = 'var(--stage-purple)';
const GREEN = 'var(--stage-green)';

function tween(progress: number, start: number, end: number, reduced: boolean) {
  const t = clamp((progress - start) / (end - start));
  return reduced ? Number(t >= .5) : easeCubicInOut(t);
}

export default function Stage({ project, frame, reducedMotion = false, visualStyle = 'studio' }: { project: Project; frame: Frame; reducedMotion?: boolean; visualStyle?: VisualStyle }) {
  const uid = useId();
  const { id, progress: p, activeIndex, values } = frame;
  const scene = SCENES[frame.sceneIndex];
  const n = values.length;
  const gap = n > 6 ? 12 : 18;
  const width = Math.min(174, (1088 - (n - 1) * gap) / n);
  const startX = (1280 - (n * width + (n - 1) * gap)) / 2;
  const center = (i: number) => startX + i * (width + gap) + width / 2;
  const cellY = 286;
  const height = id === 'lockers' ? 172 : 134;
  const isMemory = id === 'memory';
  const isWrite = id === 'write';
  const indexAlpha = id === 'lockers' ? 0 : id === 'indices' ? tween(p, .1, .4, reducedMotion) : 1;
  const addressAlpha = isMemory ? tween(p, .12, .35, reducedMotion) : isWrite || id === 'read' ? 1 : 0;
  const targetVisible = id === 'search' ? frame.comparisons > 0 : id === 'lockers' ? false : p >= .2;
  const readTravel = tween(p, .32, .55, reducedMotion);
  const writeTravel = tween(p, .36, .56, reducedMotion);
  const valueFont = (v: number) => Math.min(n > 6 ? 47 : 58, (width - 22) / (String(v).length * .62));
  const takeawayText = takeaway(project, frame);
  const cellRadius = visualStyle === 'bold' ? 2 : visualStyle === 'editorial' ? 6 : 20;
  const boxRadius = visualStyle === 'bold' ? 2 : visualStyle === 'editorial' ? 5 : 14;
  const titleEntrance = tween(p, 0, .12, reducedMotion);

  return <svg className="stage-svg" data-stage-style={visualStyle} viewBox="0 0 1280 720" role="img" aria-labelledby={`${uid}-title ${uid}-description`}>
    <title id={`${uid}-title`}>{scene.title}</title>
    <desc id={`${uid}-description`}>{takeawayText} Values: {values.join(', ')}. Focus index {project.focusIndex}.</desc>
    <defs>
      <radialGradient id={`${uid}-light`} cx="50%" cy="0%" r="80%"><stop offset="0%" stopColor="var(--stage-ambient)" stopOpacity=".32" /><stop offset="100%" stopColor="var(--stage-ambient)" stopOpacity="0" /></radialGradient>
      <pattern id={`${uid}-dots`} x="0" y="0" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".7" fill="var(--stage-ink)" opacity=".08" /></pattern>
      <filter id={`${uid}-shadow`} x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="5" stdDeviation="5" floodColor="var(--stage-shadow)" floodOpacity=".055" /></filter>
      <marker id={`${uid}-arrow`} markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0 0L7 4L0 8" fill="none" stroke={BLUE} strokeWidth="1.5" /></marker>
    </defs>
    <rect width="1280" height="720" fill="var(--stage-bg)" />
    {visualStyle === 'studio' && <rect width="1280" height="720" fill={`url(#${uid}-light)`} />}
    {visualStyle !== 'editorial' && <rect width="1280" height="720" fill={`url(#${uid}-dots)`} />}
    {visualStyle === 'editorial' && <path d="M1030 -10C1115 63 1037 122 1153 145S1304 212 1300 100V-10Z" fill="var(--stage-ambient)" opacity=".3" />}
    {visualStyle === 'bold' && <g transform="translate(1162 120) rotate(12)" stroke="var(--stage-ink)" fill={scene.color} strokeWidth="2" aria-hidden="true"><path d="M0 -28 7 -10 24 -17 16 0 30 12 10 14 5 31-5 15-23 23-16 5-31-4-11-10-14-29 0-19Z" /></g>}
    <rect x="0" y="0" width="1280" height={visualStyle === 'bold' ? 6 : 2} fill={scene.color} />
    <g fill={MUTED} fontSize="16" fontWeight="600" letterSpacing="2.3">
      <text x="64" y="59">ARRAYS / FIRST PRINCIPLES</text>
      <text x="1216" y="59" textAnchor="end">{String(frame.sceneIndex + 1).padStart(2, '0')} — {scene.label}</text>
    </g>
    <g transform={`translate(0 ${interpolateNumber(9, 0)(titleEntrance)})`} opacity={.86 + .14 * titleEntrance}>
      <text className="stage-title" x="640" y="149" textAnchor="middle" fontSize={visualStyle === 'editorial' ? 65 : visualStyle === 'bold' ? 58 : 59} fontStyle={visualStyle === 'editorial' ? 'italic' : undefined} letterSpacing={visualStyle === 'editorial' ? '-1.8' : '-2.3'} fill={INK}>{scene.title}</text>
    </g>
    <text x="640" y="191" textAnchor="middle" fontSize="23" fill={MUTED}>{scene.subtitle}</text>

    {id === 'search' && <g>
      <rect x="508" y="208" width="264" height="34" rx="17" fill="var(--stage-amber-soft)" />
      <text x="640" y="231" textAnchor="middle" fontSize="19" fill="var(--stage-amber)">Looking for <tspan fontFamily="DM Mono, monospace" fontWeight="500">{frame.target}</tspan></text>
    </g>}

    {values.map((value, i) => {
      const x = startX + i * (width + gap);
      const active = targetVisible && activeIndex === i;
      const compared = id === 'search' && i < activeIndex;
      const success = active && ((id === 'search' && frame.found) || (isWrite && frame.written));
      const accent = success ? GREEN : isMemory ? PURPLE : id === 'search' ? 'var(--stage-amber)' : BLUE;
      const fill = active ? success ? 'var(--stage-green-soft)' : isMemory ? 'var(--stage-purple-soft)' : id === 'search' ? 'var(--stage-amber-soft)' : 'var(--stage-blue-soft)' : 'var(--stage-cell)';
      const lockerReveal = tween(p, .19 + i * .06, .36 + i * .06, reducedMotion);
      const appear = id === 'lockers' ? (reducedMotion ? 1 : .92 + .08 * easeCubicOut(clamp(p / .15))) : 1;
      const index = id === 'indices' && indexAlpha < .5 ? `${i + 1}${i === 0 ? 'st' : i === 1 ? 'nd' : i === 2 ? 'rd' : 'th'}` : String(i);
      return <g key={i} transform={`translate(0 ${interpolateNumber(18, 0)(appear)})`} opacity={appear}>
        {id !== 'lockers' && <g opacity={id === 'indices' ? 1 : indexAlpha}>
          <text x={center(i)} y="265" textAnchor="middle" fontFamily="DM Mono, monospace" fontSize="26" fill={active ? accent : MUTED}>{index}</text>
          {active && id !== 'search' && <circle cx={center(i)} cy="229" r="4" fill={accent} />}
        </g>}
        {visualStyle !== 'editorial' && <rect x={x + (visualStyle === 'bold' ? 6 : 0)} y={cellY + (visualStyle === 'bold' ? 7 : 9)} width={width} height={height} rx={cellRadius} fill="var(--stage-depth)" />}
        <rect x={x} y={cellY} width={width} height={height} rx={cellRadius} fill={fill} stroke={active ? accent : 'var(--stage-cell-border)'} strokeWidth={visualStyle === 'bold' ? 3 : active ? 2.5 : 1.5} filter={visualStyle === 'studio' ? `url(#${uid}-shadow)` : undefined} />
        <text x={center(i)} y={cellY + (id === 'lockers' ? 106 : isMemory ? 74 : 84)} textAnchor="middle" fontFamily="DM Mono, monospace" fontWeight="400" fontSize={valueFont(value)} fill={active ? accent : INK} opacity={compared ? .4 : 1}>{value}</text>
        {id === 'lockers' && <g opacity={1 - lockerReveal}>
          <rect x={x + 7} y={cellY + 7} width={width - 14} height={height - 14} rx={Math.max(2, cellRadius - 6)} fill={i === project.focusIndex ? 'var(--stage-locker-active)' : 'var(--stage-locker)'} stroke="var(--stage-locker-line)" />
          <path d={`M${x + 25} ${cellY + 26}h${width - 50} M${x + 25} ${cellY + 33}h${width - 50} M${x + 25} ${cellY + 40}h${width - 50}`} stroke="var(--stage-locker-line)" strokeWidth="2" />
          <rect x={center(i) - 23} y={cellY + 67} width="46" height="30" rx="5" fill="var(--stage-plate)" stroke="var(--stage-locker-line)" />
          <text x={center(i)} y={cellY + 88} textAnchor="middle" fill="var(--stage-plate-ink)" fontSize="18" fontFamily="DM Mono, monospace">{String(i + 1).padStart(2, '0')}</text>
          <rect x={x + width - 27} y={cellY + 109} width="5" height="25" rx="2.5" fill="var(--stage-locker-line)" />
        </g>}
        {isMemory && <g opacity={addressAlpha}>
          {Array.from({ length: 4 }, (_, byte) => <rect key={byte} x={x + 10 + byte * (width - 20) / 4} y={cellY + 99} width={(width - 20) / 4 - 3} height="23" rx="3" fill={active ? 'var(--stage-byte-active)' : 'var(--stage-byte)'} />)}
        </g>}
        {addressAlpha > 0 && <g opacity={addressAlpha}>
          <path d={`M${center(i)} 429v12`} stroke={active ? PURPLE : 'var(--stage-line)'} strokeWidth="1.5" />
          <text x={center(i)} y="470" textAnchor="middle" fill={active ? PURPLE : MUTED} fontSize={n > 6 ? 19 : 24} fontFamily="DM Mono, monospace">{address(project, i)}</text>
        </g>}
        {id === 'search' && compared && <text x={center(i)} y="453" textAnchor="middle" fontSize="21" fill={MUTED}>no match</text>}
        {id === 'search' && active && <g>
          <path d={`M${center(i) - 6} 454l6 -8 6 8`} fill="none" stroke={accent} strokeWidth="2" />
          <text x={center(i)} y="483" textAnchor="middle" fontSize="22" fill={accent}>{frame.found ? 'found' : 'compare'}</text>
        </g>}
      </g>;
    })}

    {id === 'lockers' && <g opacity={tween(p, .45, .65, reducedMotion)}>
      <path d={`M${startX} 485v10h${n * width + (n - 1) * gap}v-10`} fill="none" stroke="var(--stage-muted)" strokeWidth="1.5" />
      <text x="640" y="535" textAnchor="middle" fill={MUTED} fontSize="25">{n} places. {n} values. One collection.</text>
    </g>}
    {id === 'indices' && <g opacity={tween(p, .28, .5, reducedMotion)}>
      <path d={`M${center(0)} 448v20H${center(project.focusIndex)}v-20`} fill="none" stroke={BLUE} strokeWidth="2" />
      <text x="640" y="526" textAnchor="middle" fill={BLUE} fontSize="28"><tspan fontFamily="DM Mono, monospace">index {project.focusIndex}</tspan> = {project.focusIndex} {project.focusIndex === 1 ? 'step' : 'steps'} from the start</text>
    </g>}
    {isMemory && <g opacity={tween(p, .37, .6, reducedMotion)}>
      <rect x="325" y="503" width="630" height="62" rx={boxRadius} fill="var(--stage-purple-soft)" stroke={visualStyle === 'bold' ? PURPLE : 'none'} strokeWidth="2" />
      <text x="640" y="544" textAnchor="middle" fontFamily="DM Mono, monospace" fontSize={String(project.baseAddress).length > 5 ? 28 : 33} fill={PURPLE}>{project.baseAddress} + {project.focusIndex} × 4 = {address(project, project.focusIndex)}</text>
    </g>}
    {id === 'read' && <g opacity={tween(p, .35, .57, reducedMotion)}>
      <path d={`M${center(project.focusIndex)} 482 C${center(project.focusIndex)} 490 640 486 640 498`} fill="none" stroke={BLUE} strokeWidth="2" strokeDasharray="4 5" markerEnd={`url(#${uid}-arrow)`} />
      <rect x="480" y="498" width="320" height="62" rx={boxRadius} fill="var(--stage-blue-soft)" stroke="var(--stage-line)" />
      <text x="505" y="537" fontSize="21" fill={BLUE}>returns</text>
      <text x="775" y="539" textAnchor="end" fontFamily="DM Mono, monospace" fontSize={String(frame.target).length > 5 ? 20 : 32} fill={BLUE}>{frame.resultVisible ? frame.target : '…'}</text>
    </g>}
    {id === 'search' && <g opacity={tween(p, .08, .2, reducedMotion)}>
      <text x="640" y="548" textAnchor="middle" fill={frame.found ? GREEN : MUTED} fontSize="27"><tspan fontFamily="DM Mono, monospace" fontWeight="500">{frame.comparisons}</tspan> {frame.comparisons === 1 ? 'comparison' : 'comparisons'}{frame.found ? ' · match found' : ''}</text>
    </g>}
    {isWrite && <g opacity={tween(p, .15, .3, reducedMotion)}>
      <rect x="390" y="501" width="500" height="62" rx={boxRadius} fill={frame.written ? 'var(--stage-green-soft)' : 'var(--stage-byte)'} />
      <text x="640" y="541" textAnchor="middle" fontFamily="DM Mono, monospace" fontSize={String(project.replacement).length + String(frame.target).length > 13 ? 23 : 32} fill={frame.written ? GREEN : MUTED}>{frame.target} → {project.replacement}<tspan fontFamily="DM Sans Variable, sans-serif" fontSize="22">{frame.written ? '   written' : '   ready to write'}</tspan></text>
    </g>}

    {id === 'read' && readTravel > 0 && readTravel < 1 && <g transform={`translate(${interpolateNumber(center(project.focusIndex), 758)(readTravel)},${interpolateNumber(353, 527)(readTravel)})`}>
      <rect x="-43" y="-26" width="86" height="52" rx="10" fill="var(--stage-cell)" stroke={BLUE} strokeWidth="2" />
      <text y="10" textAnchor="middle" fontFamily="DM Mono, monospace" fontSize={String(frame.target).length > 4 ? 13 : 29} fill={BLUE}>{frame.target}</text>
    </g>}
    {isWrite && writeTravel > 0 && writeTravel < 1 && <g transform={`translate(${interpolateNumber(640, center(project.focusIndex))(writeTravel)},${interpolateNumber(530, 353)(writeTravel)})`}>
      <rect x="-48" y="-29" width="96" height="58" rx="10" fill="var(--stage-green-soft)" stroke={GREEN} strokeWidth="2" />
      <text y="11" textAnchor="middle" fontFamily="DM Mono, monospace" fontSize={String(project.replacement).length > 4 ? 13 : 32} fill={GREEN}>{project.replacement}</text>
    </g>}

    <line x1="64" x2="1216" y1="604" y2="604" stroke="var(--stage-line)" />
    <circle cx="78" cy="643" r="5" fill={scene.color} />
    <text x="96" y="650" fill={INK} fontSize="23">{takeawayText}</text>
    <text x="64" y="695" fill="var(--stage-muted)" fontSize="14" letterSpacing="1.2">ARRAY STUDIO</text>
    <text x="1216" y="695" fill="var(--stage-muted)" fontSize="14" textAnchor="end">{isMemory ? 'ILLUSTRATIVE ADDRESSES · 4 BYTES PER INTEGER' : 'SMALL IDEAS, CLEARLY EXPLAINED'}</text>
    <rect x="1090" y="635" width="126" height="5" rx="2.5" fill="var(--stage-line)" />
    <rect x="1090" y="635" width={126 * p} height="5" rx="2.5" fill="var(--stage-muted)" />
  </svg>;
}
