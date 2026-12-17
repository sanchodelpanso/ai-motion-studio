"""One run, month by month: trace.py [scenario] [seed]"""
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
from sim.engine import run, scenario
from sim.data import middle, MAP
def trace(w):
    ev = {}
    for e in w.events: ev.setdefault(e['date'][:7], []).append((e['side'] + ':' + e['node']) if e['kind'] == 'capture' else '*' + e['text'])
    seen = set()
    for i, s in enumerate(w.log):
        m = s['date'][:7]
        if m in seen: continue
        seen.add(m); L = sum(x['loss_s'] for x in w.log if x['date'][:7] == m); lg = 0
        sec = {}
        for a in s['armies']:
            k = MAP.sector[a[2]]; sec[k] = sec.get(k, [0, 0]); sec[k]['GSW'.index(a[1]) if a[1] != 'W' else 0] += a[3] if a[1] != 'W' else 0
        print(m, 'G%5d S%5d W%5d' % tuple(s['men'][k] for k in 'GSW'), 'sup %.2f/%.2f' % (s['supply']['G'], s['supply']['S']), 'lossS %4d' % L, 'stress %.2f' % s['stress'], 'ns %3d out %.2f' % (s['ns_trains'], s['output']), ' '.join(f'{k}{v[0]}/{v[1]}' for k, v in sec.items() if k in 'NCSK'), '|', ' '.join(ev.get(m, [])))
if __name__ == '__main__':
    n = sys.argv[1] if len(sys.argv) > 1 else 'historical'; trace(run(scenario(n), int(sys.argv[2]) if len(sys.argv) > 2 else 0, middle(), record=True))
