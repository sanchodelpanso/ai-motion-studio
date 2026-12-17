# Moscow 1941 simulation: rules for anyone changing it

- No number in code. Every parameter is a row in `data/inputs` (range + source) or a line in `scenarios/`.
- A run is a scenario + a seed. Same pair, same war. Every event is logged with its date and the state behind it.
- Political outcomes are never typed in. `sim/politics.py` holds rules (world state → decision); only thresholds are sampled.
- `historical` must pass `calibrate/check.py` before any switch is run. Tolerances and held-back rows are in `calibrate/checkpoints.yaml`; don't move them after seeing a result.
- `data/inputs/check_only.csv` is never an input. Compare afterwards; on strong disagreement inspect the rules, don't tune.
- Compare a switch with `rules_only` (same rules, no switch), never with the real war directly.
- Always report what the Soviet-regime and Japan rules do to a result.
- Fit only `combat`, `logistics`, `manpower`, `command` parameters, on 8 seeds or more (3 seeds overfitted).

`calibrate/fit.py [gens] [pop] --on` → `calibrate/best.py write` → `calibrate/check.py 24 --hold` → `mc/run.py 3000 full` → `mc/questions.py full` → `viz/export.py`
