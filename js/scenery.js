/* 달리는 화면 지도의 배경: 도시 블록 · 한강 · 하천 · 호수 · 산·공원(면) + 코스 주변 실제 시설(js/pois.js)
 * 실제 지도 타일 없이 그린다. 한강은 서울 구 경계(js/seoul.js)에서 뽑은 선을 실제 위치에 놓고,
 * 산 꼭대기·호수는 아래 좌표로 실제 위치에 둔다. 건물·나무는 코스마다 같은 모양이 나오도록 시드 난수로 흩뿌린다.
 * 요소 수가 많아서 같은 색은 path 하나에 모아 그린다(휴대폰에서도 지도 이동이 부드럽게). */
const Scenery = (() => {
  const NS = 'http://www.w3.org/2000/svg';
  // 코스별 풍경. city: 건물 블록, han: 한강, stream: 코스 옆 하천, lakes·loopLake: 호수, peaks: 산(숲 면), park: 공원(숲 면)
  const SCENE = {
    easy:      { city: true },
    cheonggye: { city: true, stream: 'right' },
    seokchon:  { city: true, loopLake: 22 },   // 호수 둘레를 도는 코스: 길 안쪽을 호수로 채운다
    normal:    { city: true, han: true },
    yeouido:   { city: true, han: true },
    yangjae:   { city: true, stream: 'left' },
    olympic:   { city: true, park: [37.5208, 127.1214, 720], lakes: [[37.5187, 127.1196, 120, 70]] },
    hard:      { city: true, peaks: [[37.5512, 126.9882, 900]] },
    inwang:    { city: true, peaks: [[37.5850, 126.9578, 1350]] },
    haneul:    { city: true, han: true, peaks: [[37.5683, 126.8857, 420], [37.5639, 126.8783, 480]] },
    anyang:      { city: true, stream: 'left' },   // 남쪽으로 달리는 서쪽 둑길: 안양천은 왼쪽(동쪽)
    dreamforest: { city: true, park: [37.6210, 127.0412, 380], lakes: [[37.62146, 127.04206, 45, 28], [37.61961, 127.04424, 34, 22]] },
    gwanak:      { city: true, peaks: [[37.4600, 126.9420, 650], [37.4739, 126.9451, 260]] }
  };

  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  // 시드 난수 (mulberry32)
  function rng(seed) {
    let a = 0; for (let i = 0; i < seed.length; i++) a = (a * 31 + seed.charCodeAt(i)) | 0;
    return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  // 점과 선분 거리, 점과 폴리라인 거리
  function segDist(px, py, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, L = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / L));
    return Math.hypot(px - (a.x + dx * t), py - (a.y + dy * t));
  }
  function lineDist(px, py, pts) {
    let m = Infinity;
    for (let i = 1; i < pts.length; i++) { const d = segDist(px, py, pts[i - 1], pts[i]); if (d < m) m = d; }
    return m;
  }
  // 선을 한쪽으로 평행 이동 (side: +1 오른쪽 / -1 왼쪽, 진행 방향 기준)
  function offset(pts, dist) {
    return pts.map((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1;
      return { x: p.x - dy / L * dist, y: p.y + dx / L * dist };
    });
  }
  const dPath = (pts, close) => 'M' + pts.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L') + (close ? 'Z' : '');
  function chaikin(pts, n = 2) {
    for (let k = 0; k < n; k++) {
      const out = [pts[0]];
      for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; out.push({ x: a.x * .75 + b.x * .25, y: a.y * .75 + b.y * .25 }, { x: a.x * .25 + b.x * .75, y: a.y * .25 + b.y * .75 }); }
      out.push(pts[pts.length - 1]); pts = out;
    }
    return pts;
  }
  // 울퉁불퉁한 닫힌 고리 (등고선·호수 모양)
  function blob(cx, cy, rx, ry, rand, wob = 0.18, n = 48) {
    const ph = [rand() * 6.28, rand() * 6.28, rand() * 6.28];
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2;
      const k = 1 + wob * (0.55 * Math.sin(a * 2 + ph[0]) + 0.3 * Math.sin(a * 3 + ph[1]) + 0.15 * Math.sin(a * 5 + ph[2]));
      pts.push({ x: cx + Math.cos(a) * rx * k, y: cy + Math.sin(a) * ry * k });
    }
    return pts;
  }
  function inPoly(x, y, P) {
    let c = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i].y > y) !== (P[j].y > y) && x < (P[j].x - P[i].x) * (y - P[i].y) / (P[j].y - P[i].y) + P[i].x) c = !c;
    return c;
  }
  const inBlob = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1;

  /* 한강 중심선(서울 구 경계에서 추출)을 이 코스의 미터 좌표로 */
  function hanLine(r) {
    const p = SEOUL.proj, n = SEOUL.river.match(/-?[\d.]+/g).map(Number), pts = [];
    for (let i = 0; i < n.length; i += 2) {
      const lo = (n[i] - p.pad) / (p.k * p.s) + p.minLon, la = p.maxLat - (n[i + 1] - p.pad) / p.s;
      pts.push(r.proj(la, lo));
    }
    return chaikin(pts, 3);
  }

  function draw(cam, r, course, u = 1) {
    const S = SCENE[course.id] || { city: true };
    const rand = rng(course.id);
    const b = r.bbox, pad = 650;
    const X0 = b.x - pad, Y0 = b.y - pad, X1 = b.x + b.w + pad, Y1 = b.y + b.h + pad;
    const g = el('g', { class: 'scenery' });
    cam.insertBefore(g, cam.firstChild.nextSibling);   // 격자 바로 위, 경로 아래
    const route = r.pts;

    // ----- 물: 한강 / 호수 / 하천 -----
    let han = null;
    let HAN_W = 950;
    if (S.han) {
      han = hanLine(r).filter((p) => p.x > X0 - 3000 && p.x < X1 + 3000 && p.y > Y0 - 3000 && p.y < Y1 + 3000);
      if (han.length > 1) {
        // 구 경계선은 거칠어서, 강변 길이 물에 잠기지 않게 길에서 가장 가까운 거리에 맞춰 강폭을 줄인다
        const near = Math.min(...route.map((p) => lineDist(p.x, p.y, han)));
        HAN_W = Math.max(300, Math.min(950, (near - 28) * 2));
        el('path', { d: dPath(han), class: 'sc-han-bank', 'stroke-width': HAN_W + 60 }, g);
        el('path', { d: dPath(han), class: 'sc-han', 'stroke-width': HAN_W }, g);
        [-260, -90, 120, 300].forEach((o, i) => el('path', { d: dPath(offset(han, o)), class: 'sc-ripple', 'stroke-dasharray': `${40 + i * 12} ${120 + i * 30}` }, g));
      } else han = null;
    }
    const lakes = (S.lakes || []).map(([la, lo, rx, ry]) => { const c = r.proj(la, lo); return { x: c.x, y: c.y, rx, ry }; });
    lakes.forEach((L) => {
      const pts = blob(L.x, L.y, L.rx, L.ry, rand, 0.12);
      el('path', { d: dPath(pts, true), class: 'sc-lake' }, g);
      el('path', { d: dPath(blob(L.x, L.y, L.rx * .6, L.ry * .55, rand, .1), true), class: 'sc-ripple', 'stroke-dasharray': '30 60' }, g);
    });
    if (S.loopLake) {
      // 길 고리의 안쪽 방향을 넓이 부호로 정한 뒤, 그만큼 안으로 들인 선을 호수로 채운다
      let A = 0; for (let i = 0; i < route.length; i++) { const a = route[i], c = route[(i + 1) % route.length]; A += a.x * c.y - c.x * a.y; }
      const inner = chaikin(offset(route, (A > 0 ? 1 : -1) * S.loopLake), 2);
      el('path', { d: dPath(inner, true), class: 'sc-lake' }, g);
      el('path', { d: dPath(offset(inner, (A > 0 ? 1 : -1) * 40), true), class: 'sc-ripple', 'stroke-dasharray': '30 60' }, g);
      lakes.push({ poly: inner });
    }
    let stream = null;
    if (S.stream) {
      stream = offset(route, (S.stream === 'right' ? 1 : -1) * 16);
      el('path', { d: dPath(stream), class: 'sc-stream', 'stroke-width': 14 }, g);
      el('path', { d: dPath(stream), class: 'sc-ripple', 'stroke-dasharray': '18 34' }, g);
    }

    // ----- 산: 숲 면 하나로 (등고선·나무 없이 단순하게) -----
    const peaks = (S.peaks || []).map(([la, lo, R]) => { const c = r.proj(la, lo); return { x: c.x, y: c.y, R }; });
    peaks.forEach((P) => el('path', { d: dPath(blob(P.x, P.y, P.R * 1.05, P.R * .86, rand, .16, 64), true), class: 'sc-green' }, g));
    const parkC = S.park ? (() => { const c = r.proj(S.park[0], S.park[1]); return { x: c.x, y: c.y, R: S.park[2] }; })() : null;
    if (parkC) el('path', { d: dPath(blob(parkC.x, parkC.y, parkC.R, parkC.R * .9, rand, .12), true), class: 'sc-green' }, g);

    // 어디가 땅인지 (물 위나 길 위에는 건물·나무를 두지 않는다)
    const isWater = (x, y, m = 0) => (han && lineDist(x, y, han) < HAN_W / 2 + 30 + m) || lakes.some((L) => L.poly ? inPoly(x, y, L.poly) : inBlob(x, y, L.x, L.y, L.rx * 1.12 + m, L.ry * 1.12 + m));
    const isGreen = (x, y) => peaks.some((P) => Math.hypot(x - P.x, (y - P.y) / .82) < P.R * 1.05) || (parkC && Math.hypot(x - parkC.x, y - parkC.y) < parkC.R);

    // ----- 도시 블록 (건물) -----
    const shades = ['', '', ''];
    if (S.city) {
      const C = 58;   // 블록 한 칸(m)
      for (let y = Math.floor(Y0 / C) * C; y < Y1; y += C) {
        for (let x = Math.floor(X0 / C) * C; x < X1; x += C) {
          if (rand() < 0.14) continue;                    // 빈터·작은 공원
          const cx = x + C / 2, cy = y + C / 2;
          if (isGreen(cx, cy) || isWater(cx, cy, 20)) continue;
          if (lineDist(cx, cy, route) < 52) continue;
          // 한 블록을 1~3개 건물로 나눈다
          const parts = 1 + Math.floor(rand() * 3), inset = 9;
          let bx = x + inset, bw = C - inset * 2;
          for (let k = 0; k < parts; k++) {
            const w = k === parts - 1 ? bw : bw * (0.3 + rand() * 0.4);
            const h = (C - inset * 2) * (0.55 + rand() * 0.45);
            const by = y + inset + rand() * (C - inset * 2 - h);
            if (w > 6) shades[Math.floor(rand() * 3)] += `M${bx.toFixed(0)} ${by.toFixed(0)}h${(w - 3).toFixed(0)}v${h.toFixed(0)}h${(-(w - 3)).toFixed(0)}z`;
            bx += w; bw -= w;
          }
        }
      }
      shades.forEach((d, i) => d && el('path', { d, class: `sc-bld sc-bld${i}` }, g));
    }

    // ----- 다리: 이름에 '대교'가 있는 체크포인트에서 강을 가로지른다 -----
    if (han) course.checkpoints.filter((cp) => /대교/.test(cp.name)).forEach((cp) => {
      const p = Route.at(r, cp.at);
      let best = null;
      for (const q of han) { const d = Math.hypot(q.x - p.x, q.y - p.y); if (!best || d < best.d) best = { q, d }; }
      const ux = (best.q.x - p.x) / best.d, uy = (best.q.y - p.y) / best.d, L = best.d + HAN_W / 2 + 120;
      el('path', { d: `M${p.x} ${p.y}L${p.x + ux * L} ${p.y + uy * L}`, class: 'sc-bridge', 'stroke-width': 26 }, g);
    });

    // ----- 100m마다 길 위 눈금 -----
    let ticks = '';
    for (let m = 100; m < r.total; m += 100) {
      const q = Route.at(r, m / r.total), L = Math.hypot(q.dx, q.dy) || 1, nx = -q.dy / L, ny = q.dx / L, k = m % 500 === 0 ? 15 : 9;
      ticks += `M${(q.x - nx * k).toFixed(1)} ${(q.y - ny * k).toFixed(1)}L${(q.x + nx * k).toFixed(1)} ${(q.y + ny * k).toFixed(1)}`;
    }
    // ----- 코스 주변 실제 시설 (OpenStreetMap) -----
    const pois = (typeof POIS !== 'undefined' && POIS[course.id]) || [];
    const pg = el('g', { class: 'sc-pois' });
    pois.forEach(([la, lo, type, name]) => {
      const p = r.proj(la, lo), k = POI_LOOK[type] || POI_LOOK.attraction;
      const m = el('g', { class: `poi poi-${k.c}`, transform: `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) scale(${u})` }, pg);
      el('circle', { r: 11 }, m);
      const t = el('text', { y: 4, 'text-anchor': 'middle', class: 'poi-g' }, m); t.textContent = k.g;
      const label = type === 'station' ? `${name}역` : name || (type === 'toilets' || type === 'drinking_water' ? k.n : '');
      if (label) { const l = el('text', { x: 15, y: 4, class: 'poi-l' }, m); l.textContent = label; }
    });
    return { ticks, pois: pg };
  }

  // 시설 표시: 글자 하나 배지 (g) + 색 묶음 (c)
  const POI_LOOK = {
    toilets: { g: 'WC', c: 'blue', n: '화장실' }, drinking_water: { g: '물', c: 'blue', n: '음수대' },
    convenience: { g: '편', c: 'white' }, station: { g: 'M', c: 'white' }, fitness_station: { g: '운', c: 'white' },
    viewpoint: { g: '★', c: 'lime' }, historic: { g: '★', c: 'lime' }, attraction: { g: '★', c: 'lime' }, museum: { g: '★', c: 'lime' }
  };

  return { draw, SCENE };
})();
