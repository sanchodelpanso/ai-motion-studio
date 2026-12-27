# The design system's type as outlines (scripts/memory/glyphs.py made general): each font of fonts.json baked at its
# faces' fixed instances (label, strong, numeral, code) as SVG path data, advances and pair kerning, into
# ../glyphs/<font>.json. The system draws type as these paths (DS.text), so a word is the same in every page, in a
# record for Blender, and never at the mercy of a web font in the shared render page (2026-11-13: slanted and wide).
#
#   python bake.py <dir with the font files> [font …]      (fontTools + brotli: pip install fonttools brotli)
#
# Numerals take the font's tabular figures where it has them (a value that changes on a tape keeps its width).
import json, os, sys
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen

# another system's fonts (FONTS_HOME: its fonts/ folder, with its own fonts.json; the pencil system, 2026-12-11)
HERE = os.environ.get('FONTS_HOME') or os.path.dirname(os.path.abspath(__file__))
SPEC = json.load(open(os.path.join(HERE, 'fonts.json')))
OUT = os.path.join(HERE, '..', 'glyphs')
CAPS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'; LOW = 'abcdefghijklmnopqrstuvwxyz'; DIG = '0123456789'
PUN = ' .,:;·×()[]-–—/%+#\'"!?&=<>*_@$~^|{}≈→←↑↓°'
# Cyrillic (2026-11-16, Russian documents and an auction page): a font without it simply has none of these glyphs
CYR = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯабвгдеёжзийклмнопрстуфхцчшщъыьэюя«»№₽'
SETS = {'label': CAPS + LOW + DIG + PUN + CYR, 'strong': CAPS + LOW + DIG + PUN + CYR, 'numeral': CAPS + DIG + PUN + '№₽',
        'code': ''.join(chr(c) for c in range(32, 127)) + '·×–—→≈' + CYR}


def substitutions(f, feature):
    """Single substitutions a GSUB feature makes (tnum): glyph name → glyph name."""
    out = {}
    if 'GSUB' not in f: return out
    t = f['GSUB'].table
    if not t.FeatureList: return out
    idx = {i for fr in t.FeatureList.FeatureRecord if fr.FeatureTag == feature for i in fr.Feature.LookupListIndex}
    for i in idx:
        lk = t.LookupList.Lookup[i]
        for st in lk.SubTable:
            if lk.LookupType == 7: st = st.ExtSubTable
            if getattr(st, 'mapping', None): out.update(st.mapping)
    return out


def kerning(f, names):
    """Pair kerning from GPOS (pair lookups, glyph and class pairs, through extensions) between the glyphs in names."""
    kern = {}
    if 'GPOS' not in f: return kern
    want = set(names)
    for lk in f['GPOS'].table.LookupList.Lookup:
        for st in lk.SubTable:
            typ = lk.LookupType
            if typ == 9: typ, st = st.ExtensionLookupType, st.ExtSubTable
            if typ != 2: continue
            cov = st.Coverage.glyphs
            if st.Format == 1:
                for i, ps in enumerate(st.PairSet):
                    a = cov[i]
                    if a not in want: continue
                    for pv in ps.PairValueRecord:
                        v = getattr(pv.Value1, 'XAdvance', 0) if pv.Value1 else 0
                        if v and pv.SecondGlyph in want: kern.setdefault((a, pv.SecondGlyph), v)
            elif st.Format == 2:
                c1, c2 = st.ClassDef1.classDefs, st.ClassDef2.classDefs
                for a in cov:
                    if a not in want: continue
                    rec = st.Class1Record[c1.get(a, 0)]
                    for b in want:
                        r2 = rec.Class2Record[c2.get(b, 0)]
                        v = getattr(r2.Value1, 'XAdvance', 0) if r2.Value1 else 0
                        if v: kern.setdefault((a, b), v)
    return kern


def face(src, at, chars, tnum):
    f = TTFont(src)
    if 'fvar' in f and at: f = instantiateVariableFont(f, {k: v for k, v in at.items()})
    gs, cmap, hmtx = f.getGlyphSet(), f.getBestCmap(), f['hmtx']
    sub = substitutions(f, 'tnum') if tnum else {}
    upm = f['head'].unitsPerEm; os2 = f['OS/2']
    cap = getattr(os2, 'sCapHeight', 0) or int(upm * .7); xh = getattr(os2, 'sxHeight', 0) or int(upm * .5)
    g, names = {}, {}
    for ch in chars:
        gn = cmap.get(ord(ch))
        if gn is None:
            continue
        if ch in DIG and gn in sub: gn = sub[gn]
        pen = SVGPathPen(gs, ntos=lambda v: str(int(round(v))))
        gs[gn].draw(pen)
        g[ch] = [hmtx[gn][0], pen.getCommands()]
        names[gn] = ch
    k = {names[a] + names[b]: v for (a, b), v in kerning(f, names).items()}
    return {'upm': upm, 'cap': cap, 'xh': xh, 'g': g, 'k': k}


def bake(font_id, dirpath):
    spec = SPEC['fonts'][font_id]
    out = {'name': spec['name'], 'about': spec.get('about', ''), 'license': spec.get('license', 'OFL'), 'faces': {}}
    for name, fc in spec['faces'].items():
        out['faces'][name] = face(os.path.join(dirpath, fc['file']), fc.get('at'), SETS[name], name == 'numeral')
        print(font_id, name, len(out['faces'][name]['g']), 'glyphs', len(out['faces'][name]['k']), 'kern pairs', file=sys.stderr)
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, f'{font_id}.json'), 'w') as fh:
        json.dump(out, fh, separators=(',', ':'), ensure_ascii=False)


if __name__ == '__main__':
    d = sys.argv[1]
    for fid in (sys.argv[2:] or list(SPEC['fonts'])): bake(fid, d)
