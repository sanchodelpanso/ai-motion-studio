// The clock: a cardboard plate standing on the table, YEAR N over the place and month (params.place, params.start
// "YYYY-MM"); channel m = months since the start. params.date: only MONTH YEAR, from channel ym (year + month/12). params.years: show only YEAR N (a buying-today pair has no date).
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
function build(p) { const o = new THREE.Group(), pl = standing(p.w ?? 260, p.h ?? 110, ['YEAR 0', ''], .18); o.add(named(pl, 'plate')); o.userData.pl = pl; return o; }
function update(o, p, ch) {
  const m = Math.max(0, Math.round(ch.m ?? 0)), [y0, m0] = (p.start || '2006-03').split('-').map(Number), mm = m0 - 1 + m;
  if (p.date) { const y = Math.floor(ch.ym ?? 2006), mo = Math.min(11, Math.floor(((ch.ym ?? 2006) - y) * 12 + 1e-6)); o.userData.pl.userData.text([`${MONTHS[mo].toUpperCase()} ${y}`]); return; }
  o.userData.pl.userData.text(p.years ? [`YEAR ${Math.floor(m / 12)}`] : [`YEAR ${Math.floor(m / 12)}`, `${p.place || 'Detroit'}, ${MONTHS[mm % 12]} ${y0 + Math.floor(mm / 12)}`]);
}
