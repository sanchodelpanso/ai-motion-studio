"""Docs/SPEC.md and its tables -> data/inputs/*.csv. Run once on the pasted pack: extract_spec.py <pack.txt>.
Each row keeps the pack's own cells; value_low / value_high: the first number of the value cell, and the second when it reads "a to b"; a cell that needs more
reading than that is read in data/inputs/params.csv, with its source."""
import csv, re, sys, pathlib
here = pathlib.Path(__file__).parent
L = [l.strip() for l in open(sys.argv[1], encoding='utf8').read().split('\n')]
# file, first header cell, columns, section line the table follows, the line after the table (None: the next blank-ish prose is matched by prefix)
T = [
 ('territory','Variable',4,'Territory and population','Moscow city, end of 1940'),
 ('moscow_city','Variable',3,'Moscow city, end of 1940','Source: Moscow city site'),
 ('east_front_strength','Year',3,'Eastern Front field strength','Source: summary of Glantz'),
 ('armed_forces','Country',7,'Total armed forces, millions','Battle of Moscow, start'),
 ('battle_of_moscow','Item',3,'Battle of Moscow, start','Keep two tank variables'),
 ('moscow_losses','Side',3,'Monthly losses in the Moscow battle','Soviet Far East'),
 ('far_east','Variable',3,'Soviet Far East','The transferred divisions were'),
 ('german_supply','Variable',4,'German supply','Moscow as a rail hub'),
 ('lateral_lines','Line',4,'Lateral lines east of Moscow','Not found anywhere'),
 ('munitions','Item',7,'Munitions output, thousands','GDP, $ billion'),
 ('gdp','Country',7,'GDP, $ billion','Where Soviet arms were made'),
 ('plants','Plant',3,'Where Soviet arms were made','Six sites built'),
 ('evacuation','Variable',3,'Evacuation','German oil supply, thousand'),
 ('german_oil','Year',6,'German oil supply, thousand','Soviet oil'),
 ('soviet_oil','Variable',3,'Soviet oil','Baku oil moved'),
 ('lend_lease_routes','Route',4,'US shipments to the USSR by route','Port capacity claimed'),
 ('lend_lease_items','Item',3,'Items delivered','Share of Soviet supply'),
 ('soviet_losses_quarter','Quarter',3,'Soviet losses by quarter','Totals and disputes'),
 ('loss_totals','Variable',3,'Totals and disputes','German military dead in the East'),
 ('german_dead_east','Year',2,'German military dead in the East','Total German military deaths'),
 ('political_rules','Actor',4,'Political behavior rules','Fitting: the Axis-partner'),
 ('command_rules','Side',3,'High-command rules','Levers for the causal switch'),
 ('switch_levers','Lever',3,'Levers for the causal switch','In mid-October 1941'),
 ('technology','Item',3,'Technology timelines','Still to collect'),
 ('weather','Variable',4,'Weather is a random draw','Effects to model'),
 ('operations','Operation',4,'Soviet losses by operation','Effectiveness and exchange data'),
 ('effectiveness','Variable',3,'Effectiveness and exchange data','Still needed: advance rates'),
 ('external_series','Series',3,'Other theaters','None of these series'),
 ('checkpoints','Checkpoint',2,'Calibration checkpoints','Also check the map'),
 ('check_only','Event',3,'Check-only estimates',"Historians' positions"),
]
find = lambda s, a=0: next(i for i in range(a, len(L)) if L[i].startswith(s))
num = lambda s: [float(x.replace(',', '')) for x in re.findall(r'-?\d[\d,]*(?:\.\d+)?', s)]
spans = []
for f, head, n, after, end in T:
    a = L.index(head, find(after, 300 if f == 'weather' else 0)); b = find(end, a); cells = [c for c in L[a:b] if c]
    if len(cells) % n: raise SystemExit(f'{f}: {len(cells)} cells do not fit {n} columns\n' + '\n'.join(cells))
    rows = [cells[i:i+n] for i in range(0, len(cells), n)]; spans.append((a, b, rows))
    with open(here / 'inputs' / f'{f}.csv', 'w', newline='', encoding='utf8') as h:
        w = csv.writer(h); V = 'Value' in rows[0]; w.writerow([c.lower().replace(' ', '_') for c in rows[0]] + (['value_low', 'value_high'] if V else []))
        for r in rows[1:]:
            v = num(r[1]) ; rng = re.search(r'\d\s*(?:to|/)\s*(?:over |about )?-?\d', r[1]) and ' / ' not in r[1]
            w.writerow(r + ([v[0] if v else '', v[1] if rng and len(v) > 1 else (v[0] if v else '')] if V else []))
md, i = [], 0
while i < len(L):
    s = next((s for s in spans if s[0] == i), None)
    if s:
        r = s[2]; md += ['', '| ' + ' | '.join(r[0]) + ' |', '|' + '---|' * len(r[0])] + ['| ' + ' | '.join(x) + ' |' for x in r[1:]] + ['']; i = s[1]
    else: md.append(L[i]); i += 1
(here.parent / 'docs' / 'SPEC.md').write_text('\n'.join(md) + '\n', encoding='utf8')
print(len(T), 'tables')
