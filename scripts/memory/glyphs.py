# Run with fontTools + brotli (pip install fonttools brotli): python3 scripts/memory/glyphs.py node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2 > scripts/memory/glyphs.json
# Archivo's outlines at fixed instances as SVG path data, for scripts/memory-kit.js (canvas text drawn as paths)
import json, sys
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
SRC = sys.argv[1]
base = TTFont(SRC)
print('axes', [(a.axisTag, a.minValue, a.defaultValue, a.maxValue) for a in base['fvar'].axes], file=sys.stderr)
CAPS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'; LOW = 'abcdefghijklmnopqrstuvwxyz'; DIG = '0123456789'; PUN = ' .,:;·×()-–/%+#\'"µ!?&'
FACES = {'display': ({'wdth': 62.5, 'wght': 800}, CAPS + DIG + PUN), 'text': ({'wdth': 87.5, 'wght': 500}, CAPS + LOW + DIG + PUN), 'bold': ({'wdth': 87.5, 'wght': 700}, CAPS + DIG + PUN), 'wide': ({'wdth': 100, 'wght': 330}, CAPS + DIG + PUN)}
out = {}
for name, (loc, chars) in FACES.items():
    f = instantiateVariableFont(TTFont(SRC), loc)
    gs, cmap, hmtx = f.getGlyphSet(), f.getBestCmap(), f['hmtx']
    upm = f['head'].unitsPerEm; cap = getattr(f['OS/2'], 'sCapHeight', 700); xh = getattr(f['OS/2'], 'sxHeight', 500)
    g = {}
    for ch in chars:
        gn = cmap.get(ord(ch))
        if gn is None: print('missing', name, repr(ch), file=sys.stderr); continue
        pen = SVGPathPen(gs, ntos=lambda v: str(int(round(v))))
        gs[gn].draw(pen)
        g[ch] = [hmtx[gn][0], pen.getCommands()]
    # pair kerning from GPOS (format 1 pairs only, enough for capitals and figures)
    kern = {}
    try:
        for lookup in f['GPOS'].table.LookupList.Lookup:
            if lookup.LookupType != 2: continue
            for st in lookup.SubTable:
                if getattr(st, 'Format', None) != 1: continue
                cov = st.Coverage.glyphs
                for i, ps in enumerate(st.PairSet):
                    for pv in ps.PairValueRecord:
                        v = pv.Value1.XAdvance if pv.Value1 and hasattr(pv.Value1, 'XAdvance') else 0
                        if v: kern[(cov[i], pv.SecondGlyph)] = v
    except Exception as e: print('kern', e, file=sys.stderr)
    rev = {gn: ch for ch, gn in ((c, cmap.get(ord(c))) for c in chars) if gn}
    k = {a + b: v for (ga, gb), v in kern.items() if ga in rev and gb in rev for a, b in [(rev[ga], rev[gb])]}
    out[name] = {'upm': upm, 'cap': cap, 'xh': xh, 'g': g, 'k': k}
    print(name, len(g), 'glyphs', len(k), 'kern pairs', file=sys.stderr)
print(json.dumps(out, separators=(',', ':'), ensure_ascii=False))
