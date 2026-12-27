# A traced SVG → each colour as a soft top-to-bottom gradient, with a viewBox, ready for the stage.
import re, sys, colorsys
src, out, pre = sys.argv[1], sys.argv[2], sys.argv[3]
s = open(src).read()
w, h = re.search(r'width="(\d+)" height="(\d+)"', s).groups()
cols = sorted(set(re.findall(r'fill="(#[0-9A-Fa-f]{6})"', s)))
def shade(c, dl):
    r, g, b = (int(c[i:i+2], 16) / 255 for i in (1, 3, 5)); hh, l, ss = colorsys.rgb_to_hls(r, g, b)
    r, g, b = colorsys.hls_to_rgb(hh, max(0, min(1, l + dl)), ss); return '#%02x%02x%02x' % tuple(round(v * 255) for v in (r, g, b))
defs = ''.join(f'<linearGradient id="{pre}{c[1:]}" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stop-color="{shade(c, .07)}"/><stop offset="1" stop-color="{shade(c, -.035)}"/></linearGradient>' for c in cols)
s = re.sub(r'fill="(#[0-9A-Fa-f]{6})"', lambda m: f'fill="url(#{pre}{m.group(1)[1:]})"', s)
s = re.sub(r'<\?xml[^>]*>\s*<!--[^>]*-->\s*', '', s)
s = re.sub(r'<svg [^>]*>', f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}"><defs>{defs}</defs>', s, count=1)
open(out, 'w').write(s); print(out, w, h, len(cols), 'colours', len(s) // 1024, 'KB')
