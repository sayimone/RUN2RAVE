# 추가 코스 3개(11 안양천 · 12 우이천·북서울꿈의숲 · 13 관악산 둘레길)의 경로·고도를 만든다.
# 원본: data/new-routes-2-raw.json — OpenStreetMap API(api/0.6/map)에서 받은 길 위 최단 경로(곁가지 제거, RDP 2.5m)
# 고도: SRTM 1초 타일(build_elevation.py와 같은 방법, 225m 이동평균 · 100m 단위 경사 ±3%)
# 실행: python3 tools/build_new_routes_2.py <SRTM 폴더>  → data/routes.json · data/elevation.json 갱신, 코스 JS 조각 출력
import sys, json, math
import numpy as np
D = sys.argv[1] if len(sys.argv) > 1 else '.'
T = {}
def tile(key):
    if key not in T:
        a = np.fromfile(f'{D}/{key}.hgt', dtype='>i2'); n = int(math.isqrt(a.size)); T[key] = (a.reshape(n, n).astype(float), n)
    return T[key]
def elev(la, lo):
    a, n = tile(f'N{int(la)}E{int(lo)}')
    r = (int(la) + 1 - la) * (n - 1); c = (lo - int(lo)) * (n - 1); r0, c0 = int(r), int(c); fr, fc = r - r0, c - c0
    return a[r0, c0] * (1 - fr) * (1 - fc) + a[r0 + 1, c0] * fr * (1 - fc) + a[r0, c0 + 1] * (1 - fr) * fc + a[r0 + 1, c0 + 1] * fr * fc
def dist(p, q): return math.hypot((q[1] - p[1]) * math.cos(math.radians(p[0])) * 111320, (q[0] - p[0]) * 110540)

raw = json.load(open('data/new-routes-2-raw.json'))
keys = [k for k in sys.argv[2:]] or [k for k in raw if not k.startswith('_')]
routes = json.load(open('data/routes.json')); E = json.load(open('data/elevation.json'))
STEP = 25
for k in keys:
    pts = raw[k]['route']; cum = [0]
    for p, q in zip(pts, pts[1:]): cum.append(cum[-1] + dist(p, q))
    total = cum[-1]; samples = []
    for s in np.arange(0, total + 0.01, STEP):
        i = max(1, min(len(cum) - 1, int(np.searchsorted(cum, s))))
        t = (s - cum[i - 1]) / ((cum[i] - cum[i - 1]) or 1); a, b = pts[i - 1], pts[i]
        samples.append(elev(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
    e = np.array(samples)
    sm = np.convolve(np.pad(e, 4, mode='edge'), np.ones(9) / 9, mode='valid')
    seg = []; W = 4
    for i in range(0, len(sm) - 1, W):
        j = min(i + W, len(sm) - 1); g = (sm[j] - sm[i]) / ((j - i) * STEP) * 100
        ty = 'up' if g > 3 else 'down' if g < -3 else 'flat'
        f0, f1 = i * STEP / total, min(1, j * STEP / total)
        if seg and seg[-1]['type'] == ty: seg[-1]['to'] = round(f1, 3)
        else: seg.append({'from': round(f0, 3), 'to': round(f1, 3), 'type': ty})
    seg[-1]['to'] = 1
    ev = {'profile': [round(x, 1) for x in sm[::2]], 'terrain': seg, 'min': round(float(sm.min()), 1), 'max': round(float(sm.max()), 1), 'gain': round(float(np.clip(np.diff(sm), 0, None).sum()))}
    cps = [{'at': round(m / total, 3), 'name': f'{m / 1000:.1f} KM'} for m in range(500, int(total), 500) if total - m > 150]
    print(f'## {k}: {total:.0f}m  고도 {ev["min"]}~{ev["max"]}  누적 오르막 +{ev["gain"]}m  구간 {[(s["type"], s["from"], s["to"]) for s in seg]}')
    if k.startswith('_') or k.endswith('2'): continue
    routes[k] = {'route': pts}
    E[k] = ev
    print(json.dumps({'distanceKm': round(total / 1000, 1), 'checkpoints': cps, 'elevation': {'min': ev['min'], 'max': ev['max'], 'gain': ev['gain'], 'profile': ev['profile']}, 'terrain': seg}, ensure_ascii=False))
json.dump(routes, open('data/routes.json', 'w'), ensure_ascii=False)
json.dump(E, open('data/elevation.json', 'w'))
