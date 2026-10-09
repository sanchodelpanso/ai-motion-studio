// A 2D context for Node that draws nothing and records everything: each paint (fill, stroke, text, rect) with the
// path, transform and style it was made with. Two draws are the same picture when their records are equal, so a test
// can ask whether a skin drew at all, and whether two states look different, without pixels.

/** DOMMatrix, as much of it as the runtime uses, for Node. */
class Matrix {
  a = 1; b = 0; c = 0; d = 1; e = 0; f = 0;
  constructor(m?: number[] | Matrix) {
    if (Array.isArray(m)) [this.a, this.b, this.c, this.d, this.e, this.f] = m;
    else if (m) ({ a: this.a, b: this.b, c: this.c, d: this.d, e: this.e, f: this.f } = m);
  }
  multiply(n: Matrix | number[]): Matrix {
    const o = n instanceof Matrix ? n : new Matrix(n as number[]);
    return new Matrix([this.a * o.a + this.c * o.b, this.b * o.a + this.d * o.b, this.a * o.c + this.c * o.d, this.b * o.c + this.d * o.d, this.a * o.e + this.c * o.f + this.e, this.b * o.e + this.d * o.f + this.f]);
  }
  apply(x: number, y: number): [number, number] { return [this.a * x + this.c * y + this.e, this.b * x + this.d * y + this.f]; }
}
if (typeof (globalThis as { DOMMatrix?: unknown }).DOMMatrix === 'undefined') (globalThis as unknown as { DOMMatrix: typeof Matrix }).DOMMatrix = Matrix;

const STYLE = ['fillStyle', 'strokeStyle', 'lineWidth', 'globalAlpha', 'font', 'textAlign', 'textBaseline', 'lineCap', 'lineJoin', 'miterLimit', 'lineDashOffset', 'shadowColor', 'shadowBlur', 'shadowOffsetX', 'shadowOffsetY', 'globalCompositeOperation', 'filter', 'imageSmoothingEnabled', 'direction', 'letterSpacing'] as const;
const r = (v: number) => Math.round(v * 10) / 10;
const styleKey = (v: unknown) => (v && typeof v === 'object' ? (v as { key?: string }).key ?? 'object' : String(v));

export interface Recording { ctx: CanvasRenderingContext2D; ops: string[]; reset(): void }

export function recordingCanvas(): Recording {
  type State = Record<(typeof STYLE)[number], unknown> & { m: Matrix; dash: number[] };
  const fresh = (): State => ({ fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, globalAlpha: 1, font: '10px sans-serif', textAlign: 'start', textBaseline: 'alphabetic', lineCap: 'butt', lineJoin: 'miter', miterLimit: 10, lineDashOffset: 0, shadowColor: 'transparent', shadowBlur: 0, shadowOffsetX: 0, shadowOffsetY: 0, globalCompositeOperation: 'source-over', filter: 'none', imageSmoothingEnabled: true, direction: 'inherit', letterSpacing: '0px', m: new Matrix(), dash: [] });
  let s = fresh();
  const stack: State[] = [], ops: string[] = [];
  let path: string[] = [];
  const pt = (x: number, y: number) => s.m.apply(x, y).map(r).join(',');
  const paint = (what: string, style: unknown, extra = '') => ops.push(`${what} ${styleKey(style)} a${r(s.globalAlpha as number)} w${r(s.lineWidth as number)} d${s.dash.join('/')} ${extra}`);
  const gradient = (kind: string, ...args: number[]) => { const stops: string[] = []; return { key: `${kind}(${args.map(r).join(',')})`, addColorStop(o: number, c: string) { stops.push(`${o}:${c}`); this.key = `${kind}(${args.map(r).join(',')})[${stops.join(' ')}]`; } }; };
  const ctx = {
    canvas: { width: 1600, height: 900 },
    save() { stack.push({ ...s, m: new Matrix(s.m), dash: [...s.dash] }); },
    restore() { const top = stack.pop(); if (top) s = top; },
    translate(x: number, y: number) { s.m = s.m.multiply([1, 0, 0, 1, x, y]); },
    scale(x: number, y: number) { s.m = s.m.multiply([x, 0, 0, y, 0, 0]); },
    rotate(a: number) { const c = Math.cos(a), n = Math.sin(a); s.m = s.m.multiply([c, n, -n, c, 0, 0]); },
    transform(a: number, b: number, c: number, d: number, e: number, f: number) { s.m = s.m.multiply([a, b, c, d, e, f]); },
    setTransform(a: number | Matrix, b?: number, c?: number, d?: number, e?: number, f?: number) { s.m = typeof a === 'number' ? new Matrix([a, b!, c!, d!, e!, f!]) : new Matrix(a); },
    resetTransform() { s.m = new Matrix(); },
    getTransform() { return new Matrix(s.m); },
    beginPath() { path = []; },
    closePath() { path.push('Z'); },
    moveTo(x: number, y: number) { path.push(`M${pt(x, y)}`); },
    lineTo(x: number, y: number) { path.push(`L${pt(x, y)}`); },
    arc(x: number, y: number, rad: number, a0: number, a1: number, ccw = false) { path.push(`A${pt(x, y)} ${r(rad)} ${r(a0)} ${r(a1)} ${ccw}`); },
    arcTo(x1: number, y1: number, x2: number, y2: number, rad: number) { path.push(`T${pt(x1, y1)} ${pt(x2, y2)} ${r(rad)}`); },
    ellipse(x: number, y: number, rx: number, ry: number, rot: number, a0: number, a1: number) { path.push(`E${pt(x, y)} ${r(rx)} ${r(ry)} ${r(rot)} ${r(a0)} ${r(a1)}`); },
    rect(x: number, y: number, w: number, h: number) { path.push(`R${pt(x, y)} ${pt(x + w, y + h)}`); },
    roundRect(x: number, y: number, w: number, h: number) { path.push(`RR${pt(x, y)} ${pt(x + w, y + h)}`); },
    bezierCurveTo(a: number, b: number, c: number, d: number, x: number, y: number) { path.push(`C${pt(a, b)} ${pt(c, d)} ${pt(x, y)}`); },
    quadraticCurveTo(a: number, b: number, x: number, y: number) { path.push(`Q${pt(a, b)} ${pt(x, y)}`); },
    fill() { paint('fill', s.fillStyle, path.join(' ')); },
    stroke() { paint('stroke', s.strokeStyle, path.join(' ')); },
    clip() { ops.push(`clip ${path.join(' ')}`); },
    fillRect(x: number, y: number, w: number, h: number) { paint('fillRect', s.fillStyle, `${pt(x, y)} ${pt(x + w, y + h)}`); },
    strokeRect(x: number, y: number, w: number, h: number) { paint('strokeRect', s.strokeStyle, `${pt(x, y)} ${pt(x + w, y + h)}`); },
    clearRect(x: number, y: number, w: number, h: number) { ops.push(`clear ${pt(x, y)} ${pt(x + w, y + h)}`); },
    fillText(text: string, x: number, y: number) { paint('fillText', s.fillStyle, `${s.font} ${s.textAlign} ${JSON.stringify(text)} ${pt(x, y)}`); },
    strokeText(text: string, x: number, y: number) { paint('strokeText', s.strokeStyle, `${s.font} ${JSON.stringify(text)} ${pt(x, y)}`); },
    measureText(text: string) { const px = Number(/(\d+(?:\.\d+)?)px/.exec(String(s.font))?.[1] ?? 10), width = text.length * px * 0.58; return { width, actualBoundingBoxAscent: px * 0.8, actualBoundingBoxDescent: px * 0.2, actualBoundingBoxLeft: 0, actualBoundingBoxRight: width }; },
    setLineDash(d: number[]) { s.dash = [...d]; },
    getLineDash() { return [...s.dash]; },
    createLinearGradient: (...a: number[]) => gradient('linear', ...a),
    createRadialGradient: (...a: number[]) => gradient('radial', ...a),
    createConicGradient: (...a: number[]) => gradient('conic', ...a),
    createPattern: () => ({ key: 'pattern' }),
    drawImage() { ops.push(`image a${r(s.globalAlpha as number)}`); },
    isPointInPath: () => false,
  } as Record<string, unknown>;
  for (const k of STYLE) Object.defineProperty(ctx, k, { get: () => s[k], set: v => { s[k] = v; }, enumerable: true });
  return { ctx: ctx as unknown as CanvasRenderingContext2D, ops, reset() { ops.length = 0; path = []; stack.length = 0; s = fresh(); } };
}
