"""Put calibrate/best.json's values in as params.csv's middles (the ranges move along, 60% of the prior width). best.py write"""
import csv, json, sys, pathlib
R = pathlib.Path(__file__).resolve().parent.parent; f = R / 'data/inputs/params.csv'; best = json.load(open(R / 'calibrate/best.json'))[1]
rows = list(csv.DictReader(open(R / 'data/inputs/params_prior.csv')))     # the ranges before any fitting
for r in rows:
    if r['name'] in best:
        lo, m, hi = (float(r[k]) for k in ('low', 'mode', 'high')); v = best[r['name']]; w = min(.5, (hi - lo) / 2 / m) * .6
        r['low'], r['mode'], r['high'] = (f'{x:.4g}' for x in (v * (1 - w), v, v * (1 + w)))
if 'write' in sys.argv:
    with open(f, 'w', newline='') as h: w = csv.DictWriter(h, rows[0].keys(), lineterminator='\n'); w.writeheader(); w.writerows(rows)
