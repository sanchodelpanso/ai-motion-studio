"""The fitted values before they are written: totals, map, trace of one seed (political breakdowns off)."""
import sys, json, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent)); sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from sim.engine import run, scenario; from sim.data import middle; from trace import trace
p = middle(); p.update(json.load(open(pathlib.Path(__file__).parent / 'best.json'))[1]); p['breaking'] = 9
trace(run(scenario('historical'), int(sys.argv[1]) if len(sys.argv) > 1 else 1, p, record=True))
