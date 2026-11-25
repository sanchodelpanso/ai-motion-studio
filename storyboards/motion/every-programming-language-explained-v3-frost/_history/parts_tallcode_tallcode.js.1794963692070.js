// Thirty lines of C (2026-11-16 rebuild, chapter 9): a tall white card, C's tab, its lines small and scrolling up as it
// is read; 30 LINES at its foot. channels: on 0 → 1 slides in; scroll 0 → 1 the lines scroll by; dim 0 → 1 greys back.
const __tcK = { CARD: '#ffffff', SIDE: '#dcd4c4', INK: '#26282c', SOFT: '#6b6f74', TAB: '#f4efe4' };
const __tcL = ['#include <stdio.h>', '#include <stdlib.h>', '#include <string.h>', '', 'typedef struct {', '    char video[64];', '    int count;', '} Row;', '', 'int main(void) {', '    FILE *f = fopen("likes.csv", "r");', '    if (!f) return 1;', '    Row rows[1024];', '    int n = 0;', '    char line[256];', '    while (fgets(line, sizeof line, f)) {', '        char *v = strtok(line, ",");', '        int found = 0;', '        for (int i = 0; i < n; i++) {', '            if (strcmp(rows[i].video, v) == 0) {', '                rows[i].count++;', '                found = 1; break;', '            }', '        }', '        if (!found) {', '            strcpy(rows[n].video, v);', '            rows[n++].count = 1;', '        }', '    }', '    /* …and now draw a chart */', '}'];
function __tcC(v) { return Math.max(0, Math.min(1, v)); }
function build(p) {
  const g = new THREE.Group(), U = {}, W = 330, H = 430;
  U.card = card(W, H, (c, cw, ch, s) => { s = s || {}; c.fillStyle = __tcK.TAB; c.fillRect(0, 0, cw, 32); logo(c, 'c-logo-2', 10, 6, 20, 20); txt(c, 'C', 36, 17, 14, { font: 'cond', weight: 800, col: __tcK.INK, base: 'middle', track: .12 });
    c.save(); c.beginPath(); c.rect(0, 34, cw, ch - 70); c.clip(); const off = (s.scroll || 0) * (__tcL.length * 15 - (ch - 80));
    __tcL.forEach((ln, i) => { const y = 50 + i * 15 - off; if (y < 30 || y > ch - 30) return; txt(c, ln, 12, y, 10.5, { font: 'mono', weight: 500, col: __tcK.INK, base: 'middle', max: cw - 20 }); }); c.restore();
    txt(c, '30 LINES', cw / 2, ch - 18, 15, { font: 'cond', weight: 800, col: __tcK.SOFT, align: 'center', base: 'middle', track: .2 });
    if ((s.dim || 0) > .01) { c.fillStyle = `rgba(242,239,232,${.62 * s.dim})`; c.fillRect(0, 0, cw, ch); }
  }, { t: 1.6, col: __tcK.CARD, side: __tcK.SIDE, r: 4, ppu: 7, state: {} });
  U.card.traverse(m => { if (m.isMesh && !m.userData.flat) m.castShadow = true; }); g.add(U.card);
  g.userData = U; return g;
}
function update(g, p, ch) { const U = g.userData, on = __tcC(ch.on ?? 1), e = on < .5 ? 4 * on * on * on : 1 - Math.pow(-2 * on + 2, 3) / 2; g.visible = on > .002; U.card.position.x = -500 * (1 - e); reink(U.card.userData.print, { scroll: Math.round(__tcC(ch.scroll ?? 0) * 120) / 120, dim: Math.round(__tcC(ch.dim ?? 0) * 20) / 20 }); }
