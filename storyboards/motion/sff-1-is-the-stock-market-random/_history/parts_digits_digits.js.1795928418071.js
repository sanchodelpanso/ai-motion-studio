// The bell's waiting times as whole numbers of days: their lengths against the universe's age.
const _D10 = '66,000,000,000,000,000,000,000', _DU = '5,000,000,000,000';
const _D20 = (() => { const s = '182' + '0'.repeat(86); let o = ''; for (let i = 0; i < s.length; i++) { o += s[i]; const r = s.length - 1 - i; if (r > 0 && r % 3 === 0) o += ','; } return o; })();
function draw(c, p, ch, x) {
  const k = clamp(ch.k == null ? 1 : ch.k), ink = role('ink', k), mut = role('muted', k), cob = role('cobalt', k), dm = 1 - .7 * eio(clamp(ch.dim || 0));
  const X0 = 330, S = 26, cw = (() => { c.save(); c.font = MONO(S, 500); const w = c.measureText('0').width; c.restore(); return w; })();
  c.save(); c.globalAlpha *= dm;
  const row = (label, s, y, p1, cnt, pn, unit) => {
    if (p1 <= 0) return; const n = Math.ceil(s.length * clamp(p1));
    num(c, label, X0 - 24, y, { size: 22, col: cob, align: 'right', w: 500 });
    num(c, s.slice(0, n) + (p1 >= 1 ? '  ' + unit : ''), X0, y, { size: S, col: ink, align: 'left', w: 500 });
    if (pn > 0) caps(c, cnt, X0 + (s.length + unit.length + 2) * cw + 18, y, { size: 16, col: cob, track: 2.5, w: 700, a: pn });
  };
  row('10σ · once in', _D10, 150, ch.r10 || 0, '23 digits', clamp(ch.n10 || 0), 'days');
  const r2 = ch.r20 || 0;
  if (r2 > 0) {
    const split = 59, n = Math.ceil(_D20.length * clamp(r2)), a = _D20.slice(0, Math.min(n, split)), b = n > split ? _D20.slice(split, n) : '';
    num(c, '20σ · once in', X0 - 24, 220, { size: 22, col: cob, align: 'right', w: 500 });
    num(c, a, X0, 220, { size: S, col: ink, align: 'left', w: 500 });
    if (b) num(c, b + (r2 >= 1 ? '  days' : ''), X0, 262, { size: S, col: ink, align: 'left', w: 500 });
    const pn = clamp(ch.n20 || 0); if (pn > 0) caps(c, '89 digits', X0 + (_D20.length - split + 6) * cw + 18, 262, { size: 16, col: cob, track: 2.5, w: 700, a: pn });
  }
  const ru = ch.ru || 0;
  if (ru > 0) { const n = Math.ceil(_DU.length * clamp(ru)); num(c, 'the universe', X0 - 24, 340, { size: 22, col: mut, align: 'right', w: 500 }); num(c, _DU.slice(0, n) + (ru >= 1 ? '  days old' : ''), X0, 340, { size: S, col: ink, align: 'left', w: 500 }); const pn = clamp(ch.nu || 0); if (pn > 0) caps(c, '13 digits', X0 + (_DU.length + 11) * cw + 18, 340, { size: 16, col: mut, track: 2.5, w: 700, a: pn }); }
  c.restore();
}
