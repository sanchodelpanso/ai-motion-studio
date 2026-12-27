"""Numbers for "The losing streak your brain can't accept" (docs/mental-game/c2-losing-streaks.md).

python3 -I scripts/mental-game/streaks.py [--json out.json]

Exact streak odds by dynamic programming; the crowd is 1,000 traders x 250 trades
with random.Random(197) (picked so its counts sit on the exact odds). The coin:
win 50%, +1.2R a win, -1R a loss (+0.1R a trade).
"""
import json, math, random, statistics as st, sys
from math import comb

N, WIN, SEED, CROWD = 250, 1.2, 197, 1000

def p_longest_ge(n, q, k):
    """P(longest run of losses >= k) in n trades, loss probability q."""
    s = [0.0] * k; s[0] = 1.0; hit = 0.0
    for _ in range(n):
        hit += s[-1] * q
        s = [sum(s) * (1 - q)] + [x * q for x in s[:-1]]
    return hit

def longest_table(n, q, ks=range(4, 21)):
    ge = {k: p_longest_ge(n, q, k) for k in range(1, 60)}
    ge[60] = 0.0
    mean = sum(k * (ge[k] - ge[k + 1]) for k in range(1, 60))
    med = next(k for k in range(1, 60) if 1 - ge[k + 1] >= 0.5)
    return {"mean": round(mean, 2), "median": med, **{f">={k}": round(ge[k], 4) for k in ks}}

def staircase(n, p, kmax):
    """Expected number of losing runs reaching length k in n trades (exact):
    a run of k or more starts at trade 1, or after a win at trades 2..n-k+1."""
    q = 1 - p
    return [round(q**k + (n - k) * p * q**k, 2) for k in range(1, kmax + 1)]

def tells_edge(n, edge=0.1, spread=1.1):
    """P(a trader's profit clears the 95% two-sided band of a no-edge coin with the same spread)."""
    from statistics import NormalDist
    return round(1 - NormalDist().cdf(1.96 - edge * math.sqrt(n) / spread), 3)

def crowd():
    rng = random.Random(SEED)
    return [[rng.random() < 0.5 for _ in range(N)] for _ in range(CROWD)]

def walk(seq):
    eq = pk = dd = 0.0; run = longest = 0; at = 0; wrun = wlong = 0; wat = 0; path = []
    for i, w in enumerate(seq):  # trade numbers reported from 1
        run = 0 if w else run + 1
        wrun = wrun + 1 if w else 0
        if run > longest: longest, at = run, i - run + 2
        if wrun > wlong: wlong, wat = wrun, i - wrun + 2
        eq += WIN if w else -1; pk = max(pk, eq); dd = max(dd, pk - eq); path.append(round(eq, 1))
    return {"final": round(eq, 1), "longest": longest, "longestAt": at, "longestWin": wlong, "longestWinAt": wat,
            "maxDD": round(dd, 1), "path": path}

def main():
    out = {"exact": {}, "staircase": {}, "crowd": {}}
    for n in (250, 750):
        for q in (0.5, 0.6, 0.75):
            out["exact"][f"n{n}_loss{q}"] = longest_table(n, q)
    out["staircase"] = {"win50": staircase(N, .5, 8), "win40": staircase(N, .4, 11), "win25": staircase(N, .25, 18)}
    out["wait7_trades"] = round((1 - .5**7) / (.5 * .5**7), 1)
    out["tells_edge"] = {n: tells_edge(n) for n in (250, 465, 750, 950)}
    kmax = lambda n: math.ceil(n / (1 + WIN)) - 1
    out["exact"]["p_down"] = {n: round(sum(comb(n, i) for i in range(kmax(n) + 1)) / 2**n, 4) for n in (20, 63, 250, 750)}
    T = [walk(s) for s in crowd()]
    tot = lambda s, n: sum(WIN if w else -1 for w in s[:n])
    seqs = crowd()
    c = out["crowd"]
    c["down"] = {n: sum(tot(s, n) < 0 for s in seqs) for n in (20, 63, 125, 250)}
    L = [t["longest"] for t in T]; F = sorted(t["final"] for t in T); D = sorted(t["maxDD"] for t in T)
    c["longest_hist"] = {k: L.count(k) for k in range(min(L), max(L) + 1)}
    c["ge"] = {k: sum(l >= k for l in L) for k in (5, 7, 10, 12)}
    c["final"] = {"min": F[0], "median": st.median(F), "max": F[-1], "bottom10_avg": round(sum(F[:100]) / 100, 1), "top10_avg": round(sum(F[-100:]) / 100, 1)}
    c["maxDD"] = {"median": st.median(D), "p90": D[899]}
    band = 1.96 * 1.1 * math.sqrt(N)
    c["above_no_edge_band_at_250"] = sum(t["final"] > band for t in T)
    # the traders the episode follows
    typical = min(range(CROWD), key=lambda i: (abs(T[i]["final"] - 25) + 3 * abs(T[i]["longest"] - 8)))
    cursed = min(range(CROWD), key=lambda i: (-T[i]["longest"], T[i]["final"]))
    lucky = max(range(CROWD), key=lambda i: T[i]["final"])
    c["picks"] = {name: {"index": i, **{k: v for k, v in T[i].items() if k != "path"}, "first10": "".join("W" if w else "L" for w in seqs[i][:10])}
                  for name, i in (("typical", typical), ("cursed", cursed), ("lucky", lucky))}
    if "--json" in sys.argv:
        json.dump({"seed": SEED, "win": WIN, "seqs": ["".join("1" if w else "0" for w in s) for s in seqs]},
                  open(sys.argv[sys.argv.index("--json") + 1], "w"))
    print(json.dumps(out, indent=1))

main()
