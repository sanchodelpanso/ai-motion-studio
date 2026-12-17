"""Weather: 1941 as it was, or a draw round the long-run climate. mobility: how fast armies move; cold: 0..1 hard frost."""
import datetime as dt
def draw(w):
    r, real = w.rng, not w.scenario.get('normal_weather')
    for y in range(1941, 1949):
        mud = r.gauss(0, 5); w.weather[y] = {
            'mud': dt.date(y, 10, 9) + dt.timedelta(days=round(0 if real and y == 1941 else mud + 5)),
            'frost': dt.date(y, 11, 9) + dt.timedelta(days=round(0 if real and y == 1941 else r.gauss(12, 6))),
            'hard': 1.0 if real and y == 1941 else min(1, max(.1, r.gauss(.45, .2)))}
def step(w):
    y, d = w.date.year, w.date; W = w.weather.get(y, w.weather[1948]); P = w.weather.get(y - 1, W)
    w.cold, m = 0.0, 1.0
    if W['mud'] <= d < W['frost']: m = .35
    elif d.month == 4 or (d.month == 3 and d.day > 18): m = .4
    elif d >= dt.date(y, 12, 1): m, w.cold = .75, W['hard']
    elif d >= W['frost']: m, w.cold = .8, .4 * W['hard']
    elif d.month <= 2 or d.month == 3: m, w.cold = .75, P['hard']
    w.mobility = {'N': m, 'C': m, 'F': m, 'E': m, 'X': m, 'W': max(m, .7), 'S': min(1, m + .15), 'K': min(1, m + .3)}
