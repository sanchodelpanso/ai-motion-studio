// Inline SVG factory: Lucide-like 1.75 px strokes with round caps.
// Inter and JetBrains Mono Latin subsets omit → and ✓, so all arrows, ticks, and icons are SVG.

const SVG_NS = 'http://www.w3.org/2000/svg';

export function svgEl(tag, attrs = {}, children = []) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  for (const c of children) {
    if (c) el.appendChild(c);
  }
  return el;
}

function iconBase(size, strokeWidth = 1.75, viewBox = '0 0 24 24', className = '') {
  const attrs = {
    width: size,
    height: size,
    viewBox,
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': strokeWidth,
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    'aria-hidden': 'true',
  };
  if (className) attrs.class = className;
  return attrs;
}

export function iconArrowRight(size = 24, strokeWidth = 2, className = '') {
  return svgEl('svg', iconBase(size, strokeWidth, '0 0 24 24', className), [
    svgEl('path', { d: 'M5 12h14' }),
    svgEl('path', { d: 'm13 6 6 6-6 6' }),
  ]);
}

// Wide architectural arrow for S01 "3h 10m -> 1 post" with individually animatable stem + head
export function heroArrowSvg() {
  const stem = svgEl('line', {
    x1: '4', y1: '24', x2: '62', y2: '24',
    stroke: 'currentColor', 'stroke-width': '3',
    'stroke-linecap': 'round',
    'stroke-dasharray': '60',
    'stroke-dashoffset': '60',
    class: 'hero-arrow-stem',
  });
  const head = svgEl('path', {
    d: 'M48 11 L63 24 L48 37',
    fill: 'none',
    stroke: 'currentColor', 'stroke-width': '3',
    'stroke-linecap': 'round', 'stroke-linejoin': 'round',
    'stroke-dasharray': '42',
    'stroke-dashoffset': '42',
    class: 'hero-arrow-head',
  });
  const svg = svgEl('svg', {
    width: '68', height: '48', viewBox: '0 0 68 48',
    fill: 'none', class: 'hero-arrow-svg', 'aria-hidden': 'true',
  }, [stem, head]);
  return { svg, stem, head };
}

export function iconCheck(size = 24, strokeWidth = 2.2, className = '') {
  return svgEl('svg', iconBase(size, strokeWidth, '0 0 24 24', className), [
    svgEl('path', { d: 'M20 6 9 17l-5-5' }),
  ]);
}

// Interactive architectural clock for S01 hero time chip (hands rotated deterministically by seek(t))
export function heroClockSvg(size = 84) {
  const ticks = [];
  for (let i = 0; i < 12; i++) {
    const a = (i * 30 * Math.PI) / 180;
    const major = i % 3 === 0;
    const r1 = major ? 31 : 33;
    const r2 = 36;
    ticks.push(svgEl('line', {
      x1: (44 + Math.sin(a) * r1).toFixed(2),
      y1: (44 - Math.cos(a) * r1).toFixed(2),
      x2: (44 + Math.sin(a) * r2).toFixed(2),
      y2: (44 - Math.cos(a) * r2).toFixed(2),
      stroke: major ? 'var(--ink)' : 'var(--muted)',
      'stroke-width': major ? '2.2' : '1.4',
      'stroke-linecap': 'round',
      opacity: major ? '0.65' : '0.55',
    }));
  }

  const progressArc = svgEl('circle', {
    cx: '44', cy: '44', r: '40',
    fill: 'none',
    stroke: 'var(--ink)',
    'stroke-width': '2.2',
    'stroke-linecap': 'round',
    'stroke-dasharray': '251.33',
    'stroke-dashoffset': '251.33',
    transform: 'rotate(-90 44 44)',
    opacity: '0.22',
  });

  const hourHand = svgEl('line', {
    x1: '44', y1: '44', x2: '44', y2: '24',
    stroke: 'var(--ink)',
    'stroke-width': '3.2',
    'stroke-linecap': 'round',
  });

  const minHand = svgEl('line', {
    x1: '44', y1: '44', x2: '44', y2: '15',
    stroke: 'var(--ink)',
    'stroke-width': '2.4',
    'stroke-linecap': 'round',
  });

  const secHand = svgEl('line', {
    x1: '44', y1: '50', x2: '44', y2: '13',
    stroke: 'var(--slate)',
    'stroke-width': '1.4',
    'stroke-linecap': 'round',
    opacity: '0.7',
  });

  const centerDot = svgEl('circle', {
    cx: '44', cy: '44', r: '3.2',
    fill: 'var(--ink)',
  });

  const outerRing = svgEl('circle', {
    cx: '44', cy: '44', r: '40',
    fill: 'var(--ground)',
    stroke: 'var(--hairline)',
    'stroke-width': '1.8',
  });

  const svg = svgEl('svg', {
    width: size, height: size, viewBox: '0 0 88 88',
    fill: 'none', class: 'hero-clock-svg', 'aria-hidden': 'true',
  }, [outerRing, progressArc, ...ticks, hourHand, minHand, secHand, centerDot]);

  return { svg, hourHand, minHand, secHand, progressArc };
}

export function iconSearch(size = 18) {
  return svgEl('svg', iconBase(size, 1.75), [
    svgEl('circle', { cx: '11', cy: '11', r: '7' }),
    svgEl('path', { d: 'm20 20-3.8-3.8' }),
  ]);
}

export function iconGlobe(size = 18) {
  return svgEl('svg', iconBase(size, 1.75), [
    svgEl('circle', { cx: '12', cy: '12', r: '9' }),
    svgEl('path', { d: 'M3.5 12h17' }),
    svgEl('path', { d: 'M12 3a13 13 0 0 1 0 18' }),
    svgEl('path', { d: 'M12 3a13 13 0 0 0 0 18' }),
  ]);
}

export function iconDoc(size = 18) {
  return svgEl('svg', iconBase(size, 1.75), [
    svgEl('path', { d: 'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z' }),
    svgEl('path', { d: 'M14 3v5h5' }),
    svgEl('path', { d: 'M9 13h6' }),
    svgEl('path', { d: 'M9 17h4' }),
  ]);
}

export function iconPromptCursor(size = 24) {
  return svgEl('svg', iconBase(size, 1.75), [
    svgEl('path', { d: 'm5 8 5 4-5 4' }),
    svgEl('path', { d: 'M12 16h7' }),
  ]);
}

export function iconCalendar(size = 20) {
  return svgEl('svg', iconBase(size, 1.75), [
    svgEl('rect', { x: '3', y: '5', width: '18', height: '16', rx: '2' }),
    svgEl('path', { d: 'M16 3v4' }),
    svgEl('path', { d: 'M8 3v4' }),
    svgEl('path', { d: 'M3 10h18' }),
  ]);
}

export function iconSlotKind(index, size = 32) {
  switch (index % 4) {
    case 0: // Prototype fail — broken/part schematic
      return svgEl('svg', iconBase(size, 1.75), [
        svgEl('path', { d: 'M12 3 4 7.5v9L12 21l8-4.5v-9L12 3z' }),
        svgEl('path', { d: 'M12 12 20 7.5' }),
        svgEl('path', { d: 'M12 12v9' }),
        svgEl('path', { d: 'M12 12 4 7.5' }),
      ]);
    case 1: // Client win — spark/star badge
      return svgEl('svg', iconBase(size, 1.75), [
        svgEl('circle', { cx: '12', cy: '9', r: '5' }),
        svgEl('path', { d: 'm9.5 13.5-1.5 7 4-2 4 2-1.5-7' }),
      ]);
    case 2: // Process — stacked layers
      return svgEl('svg', iconBase(size, 1.75), [
        svgEl('path', { d: 'm12 3 9 4.5-9 4.5-9-4.5L12 3z' }),
        svgEl('path', { d: 'm3 12 9 4.5 9-4.5' }),
        svgEl('path', { d: 'm3 16.5 9 4.5 9-4.5' }),
      ]);
    default: // Opinion — speech/quote mark
      return svgEl('svg', iconBase(size, 1.75), [
        svgEl('path', { d: 'M21 12a8 8 0 0 1-8 8H5l2-3.5A8 8 0 1 1 21 12z' }),
        svgEl('path', { d: 'M9 11h6' }),
        svgEl('path', { d: 'M9 14h4' }),
      ]);
  }
}

export function iconImagePlaceholder(size = 36) {
  return svgEl('svg', iconBase(size, 1.5), [
    svgEl('rect', { x: '3', y: '5', width: '18', height: '14', rx: '2' }),
    svgEl('circle', { cx: '8.5', cy: '10', r: '1.5' }),
    svgEl('path', { d: 'm21 16-5-5-4.5 4.5L9 13l-6 6' }),
  ]);
}
