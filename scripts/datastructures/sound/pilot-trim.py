# The pilot's foley, tidied after generation (run after `pilot-sound.mjs effects`): a generated "one-shot" often holds
# several hits spread over its four seconds, or starts late. Single hits are cut to their loudest hit, starting on it;
# the typing is three of the tick; the first ripple reuses the denser second one; the whoosh loses its silent start.
#   python3 scripts/datastructures/sound/pilot-trim.py
import wave, struct, math, os
D = os.path.join(os.path.dirname(__file__), '../../../renders/sound/every-data-structure-pilot/effects')
def read(k):
    w = wave.open(os.path.join(D, k + '.wav')); n, ch, sr = w.getnframes(), w.getnchannels(), w.getframerate()
    s = struct.unpack('<%dh' % (n * ch), w.readframes(n)); return [list(s[c::ch]) for c in range(ch)], sr
def write(k, chans, sr):
    n = len(chans[0]); w = wave.open(os.path.join(D, k + '.wav'), 'w'); w.setnchannels(len(chans)); w.setsampwidth(2); w.setframerate(sr)
    w.writeframes(struct.pack('<%dh' % (n * len(chans)), *[max(-32767, min(32767, int(chans[c][i]))) for i in range(n) for c in range(len(chans))])); w.close()
def peak(chans): return max(1, max(abs(x) for c in chans for x in c))
def norm(chans, db): g = 32767 * 10 ** (db / 20) / peak(chans); return [[x * g for x in c] for c in chans]
def fade(chans, sr, out=0.2, inn=0.004):
    n = len(chans[0]); a, b = int(inn * sr), int(out * sr)
    return [[x * min(1, i / max(1, a)) * min(1, (n - 1 - i) / max(1, b)) for i, x in enumerate(c)] for c in chans]
def hit(k, length=0.6, db=-12):
    chans, sr = read(k); m = [max(abs(c[i]) for c in chans) for i in range(len(chans[0]))]; w = sr // 100
    env = [max(m[i:i + w]) for i in range(0, len(m) - w, w)]; top = max(range(len(env)), key=lambda i: env[i]); i = top
    while i > 0 and top - i < 30 and env[i - 1] > env[top] * 0.1: i -= 1
    a = max(0, i * w - sr // 200); b = min(len(m), a + int(length * sr))
    return fade(norm([c[a:b] for c in chans], db), sr), sr
for k, L in [('the-flood-0', 0.5), ('the-flood-1', 0.5), ('the-flood-2', 0.7), ('ten-1', 0.7), ('the-line-0', 0.7), ('the-line-3', 0.6)]:
    c, sr = hit(k, L); write(k, c, sr)
tick, sr = hit('the-flood-0', 0.14, -15)
gap = int(0.17 * sr); n = 2 * gap + len(tick[0])
write('ten-0', [[sum(ch[i - j * gap] for j in range(3) if 0 <= i - j * gap < len(ch)) for i in range(n)] for ch in tick], sr)
c, sr = read('the-line-2'); write('the-line-1', fade(norm([ch[:int(2.7 * sr)] for ch in c], -14), sr, 0.5, 0.05), sr)
write('the-line-2', fade(norm([ch[:int(3.4 * sr)] for ch in c], -14), sr, 0.6, 0.05), sr)
c, sr = read('the-flood-5'); write('the-flood-5', fade(norm([ch[int(0.5 * sr):int(3.4 * sr)] for ch in c], -16), sr, 0.4, 0.05), sr)
c, sr = read('the-flood-6'); write('the-flood-6', fade(norm([ch[:int(2.7 * sr)] for ch in c], -14), sr, 0.3), sr)
c, sr = read('the-flood-3'); write('the-flood-3', fade(norm(c, -18), sr, 0.3, 0.6), sr)
c, sr = read('the-flood-4'); write('the-flood-4', fade(norm([ch[:int(3.0 * sr)] for ch in c], -13), sr, 0.08, 0.3), sr)
c, sr = read('the-line-4'); write('the-line-4', norm(c, -14), sr)
print('trimmed')
