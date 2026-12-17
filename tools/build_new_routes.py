# 추가 코스 7개(02·03·05·06·07·09·10)의 경로를 data/routes.json에 합친다.
# 원본: data/new-routes-raw.json — OpenStreetMap API(api.openstreetmap.org/api/0.6/map)로 받은 길 데이터에서
#       경유 지점(명소·하천 중심선·호수 둘레)을 이어 최단 경로로 뽑은 결과. © OpenStreetMap contributors (ODbL)
# 실행: python3 tools/build_new_routes.py → data/routes.json 갱신 → python3 tools/build_elevation.py <SRTM 폴더>
import json, math

def dist(p, q):
    return math.hypot((q[1] - p[1]) * math.cos(math.radians(p[0])) * 111320, (q[0] - p[0]) * 110540)

def drop_spurs(pts):
    """갔다가 되돌아오는 짧은 곁가지(A→B→A)를 지운다."""
    changed = True
    while changed:
        changed = False
        for i in range(1, len(pts) - 1):
            if dist(pts[i - 1], pts[i + 1]) < 3:
                del pts[i:i + 2]
                changed = True
                break
    return pts

def cum(pts):
    c = [0.0]
    for p, q in zip(pts, pts[1:]):
        c.append(c[-1] + dist(p, q))
    return c

def frac_near(pts, la, lo, after=0.0):
    """after 이후 구간에서 (la, lo)에 가장 가까운 지점의 진행률"""
    c = cum(pts); L = c[-1]
    best = min((i for i in range(len(pts)) if c[i] / L >= after), key=lambda i: dist(pts[i], (la, lo)))
    return round(c[best] / L, 3), round(dist(pts[best], (la, lo)))

# 코스별 체크포인트: (이름, 위도, 경도) — 순서대로 찾는다. 'KM'은 거리 기준
CPS = {
    'cheonggye': [('광통교', 37.56850, 126.98292), ('수표교', 37.56842, 126.99070), ('세운교', 37.56857, 126.99529)],
    'seokchon': [('서호 남단', 37.50717, 127.10124), ('동호', 37.51300, 127.10690), ('잠실호수교', 37.51030, 127.10300)],
    'yeouido': [('마포대교', 37.52969, 126.93071), ('원효대교', 37.52184, 126.93939)],
    'yangjae': ['KM'],
    'olympic': [('몽촌토성', 37.52274, 127.11871), ('88호수', 37.52204, 127.12572)],
    'inwang': [('수성동계곡', 37.58121, 126.96294), ('무무대', 37.58391, 126.96395), ('초소책방', 37.58597, 126.96425)],
    'haneul': [('하늘공원', 37.56897, 126.88635), ('노을공원 입구', 37.56959, 126.88065)],
}
KEYS = {'cg': 'cheonggye', 'sc': 'seokchon', 'yd': 'yeouido', 'yj': 'yangjae', 'op': 'olympic', 'iw': 'inwang', 'hn': 'haneul'}

raw = json.load(open('data/new-routes-raw.json'))
routes = json.load(open('data/routes.json'))
for k, cid in KEYS.items():
    pts = drop_spurs([list(p) for p in raw[k]['route']])
    if cid == 'seokchon':   # 한 바퀴 코스: 출발점과 베뉴 표시가 겹치지 않게 마지막 150m 앞에서 끝낸다
        while dist(pts[-2], pts[0]) < 150: pts.pop()
    L = cum(pts)[-1]
    cps, after = [], 0.0
    for cp in CPS[cid]:
        if cp == 'KM':
            cps += [{'at': round(m / L, 3), 'name': f'{m // 1000} KM'} for m in range(1000, int(L), 1000) if m / L < 0.95]
        elif cp[1] is None:
            m = int(cp[0].split()[0]) * 1000
            cps.append({'at': round(m / L, 3), 'name': cp[0]})
        else:
            f, d = frac_near(pts, cp[1], cp[2], after)
            cps.append({'at': f, 'name': cp[0]}); after = f + 0.02
            print(f'  {cid} {cp[0]}: {f} ({d}m)')
    routes[cid] = {'len': L, 'route': [[round(a, 6), round(b, 6)] for a, b in pts], 'cps': {}, 'checkpoints': cps}
    print(cid, 'pts', len(pts), 'len', round(L), 'cps', cps)
json.dump(routes, open('data/routes.json', 'w'), ensure_ascii=False)
