/* RUN2RAVE 메인 로직: 화면 전환, 배경 음악, 코스 선택, 게임 루프, 결과 */
(() => {
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => document.querySelectorAll(s);
  const NS = 'http://www.w3.org/2000/svg';
  const params = new URLSearchParams(location.search);
  const FAST = Math.max(1, Number(params.get('fast')) || 1);   // 테스트용: ?fast=5
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function svg(tag, attrs, parent) {
    const el = document.createElementNS(NS, tag);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(el);
    return el;
  }

  /* <svg data-fig="fig-run"> 를 스프라이트 심볼로 채운다 (viewBox 복사로 비율 유지) */
  function hydrateFigs(root = document) {
    root.querySelectorAll('svg[data-fig]').forEach((el) => {
      const sym = document.getElementById(el.dataset.fig);
      if (!sym || el.firstChild) return;
      el.setAttribute('viewBox', sym.getAttribute('viewBox'));
      svg('use', { href: `#${el.dataset.fig}` }, el);
    });
  }
  hydrateFigs();
  // 소개(비핸스) 아래 크레딧: 코스 사진 저작자·라이선스를 데이터에서 채운다
  $('#credit-photos').innerHTML = COURSES.filter((c) => (PHOTO_SETS[c.id] || []).length).map((c) => `<li><b>${c.level.split(' ')[0]} ${c.name}</b> ${PHOTO_SETS[c.id].map((p) => `<a href="${p.page}" target="_blank" rel="noopener">${p.credit}</a> (${p.license})`).join(', ')}</li>`).join('');
  // 코스 사진 미리 불러오기
  setTimeout(() => Object.values(PHOTOS).filter(Boolean).forEach((p) => { const i = new Image(); i.src = p.src; }), 1500);

  /* ---------- 시작 화면: 로고 모션 영상 (열 때마다, 탭하거나 SKIP하면 건너뜀) ---------- */
  (() => {
    const intro = $('#intro'), vid = $('#intro-video');
    if (reduceMotion || params.has('screen') || params.has('nointro')) { intro.remove(); return; }   // 열 때마다 (새로고침 포함) 나온다
    document.body.classList.add('intro-on');
    let guard = null;
    const end = () => {
      if (!intro.isConnected || intro.classList.contains('out')) return;
      clearTimeout(guard);
      intro.classList.add('out');
      document.body.classList.remove('intro-on');
      document.body.classList.add('home-enter');
      setTimeout(() => { intro.remove(); document.body.classList.remove('home-enter'); }, 1200);
    };
    intro.addEventListener('pointerdown', (e) => { e.stopPropagation(); end(); });
    vid.addEventListener('ended', end);
    vid.addEventListener('error', end);
    // 자동 재생이 막히거나 영상이 늦게 오면 끝없이 기다리지 않는다
    const p = vid.play(); if (p) p.catch(() => end());
    guard = setTimeout(end, 9000);
    vid.addEventListener('playing', () => { clearTimeout(guard); guard = setTimeout(end, (vid.duration || 5) * 1000 + 1500); }, { once: true });
  })();

  /* 데스크톱에서는 폰 프레임이 화면에 들어오도록 축소 */
  function fitDevice() {
    const s = window.innerWidth >= 700 ? Math.min(1, (window.innerHeight - 40) / 868, (window.innerWidth - 40) / 414) : 1;
    document.documentElement.style.setProperty('--scale', s.toFixed(3));
  }
  fitDevice();
  window.addEventListener('resize', fitDevice);

  const engine = new BeatEngine();
  if (params.has('debug')) window.R2R = { engine, get course() { return course; }, get screen() { return document.body.dataset.screen; } };   // 테스트용
  let course = COURSES[0];
  let run = null;        // 진행 중인 게임 상태
  let result = null;     // 마지막 결과
  let passPending = false;   // 완주 직후 RAVE로 갈 때만 true → 레이브 패스 화면

  /* ---------- 배경 음악(You Know Me): 홈·코스 고르기·RAVE에서 나오고, 본게임(TO)에서만 끈다 ---------- */
  const bgm = $('#bgm');
  let musicOn = true;
  try { musicOn = localStorage.getItem('r2r-music') !== 'off'; } catch (e) { /* 저장소 없음 */ }
  let fadeTimer = null;
  function fadeTo(target, then) {
    clearInterval(fadeTimer);
    let n = 0;
    fadeTimer = setInterval(() => {
      const before = bgm.volume, v = before + (target > before ? 0.05 : -0.05);
      bgm.volume = Math.max(0, Math.min(1, v));
      // iOS는 볼륨을 바꿀 수 없어서(항상 1) 페이드가 끝나지 않는다 → 바로 끝낸다
      if (Math.abs(bgm.volume - target) < 0.06 || bgm.volume === before || ++n > 40) { bgm.volume = target; clearInterval(fadeTimer); then && then(); }
    }, 40);
  }
  let endPending = false;   // 도착 직후 엔딩 곡을 준비하는 중
  let plMode = null;   // 플레이리스트: null(자동) | 'bgm' | 'off' | 트랙 id
  // 배경 음악을 틀어도 되는 화면인가 (재생 요청이 늦게 끝나도 다시 확인한다: 코스로 들어가는 탭이 음악을 켜던 문제)
  function bgmAllowed() {
    return musicOn && (!plMode || plMode === 'bgm') && document.body.dataset.screen !== 'to' && $('#music-sheet').hidden;
  }
  function musicPlay() {
    if (!bgmAllowed() || engine.song || endPending) return;     // 엔딩 곡(오디오 버퍼)이 나오는(나올) 중이면 그대로 둔다
    if (bgm.paused) { bgm.volume = 0; bgm.play().then(() => { if (bgmAllowed()) fadeTo(0.7); else bgmOff(); }).catch(() => {}); }
    else fadeTo(0.7);
  }
  function musicStop() { engine.stopSong(); if (!bgm.paused) fadeTo(0, () => bgm.pause()); }
  function syncMusicBtn() {
    const b = $('#music-btn');
    b.setAttribute('aria-pressed', String(musicOn));
    b.textContent = '♪';
  }
  $('#music-btn').addEventListener('click', (e) => {
    e.stopPropagation();
    musicOn = !musicOn;
    try { localStorage.setItem('r2r-music', musicOn ? 'on' : 'off'); } catch (err) { /* 무시 */ }
    syncMusicBtn();
    musicOn ? musicPlay() : musicStop();
  });
  // 브라우저는 첫 클릭 전에는 소리를 막으므로, 첫 입력 때 시작한다
  document.addEventListener('pointerdown', (e) => {
    if (bgm.paused && !e.target.closest('#music-btn, .playlist')) musicPlay();
  }, { capture: true });
  syncMusicBtn();

  /* ---------- 화면 전환 ---------- */
  function go(id) {
    if (id === 'to' && !course) id = 'run';
    if (document.body.dataset.screen === 'to' && id !== 'to') stopRun();
    if (id !== 'rave' && engine.song) engine.stopSong();
    if (id !== 'rave') delete document.body.dataset.tier;   // 레이브 패스의 난이도 색은 그 화면에서만
    if (id !== 'rave' && plMode) plStop();
    // RAVE 탭은 플레이리스트만. 레이브 패스(결과·입장권)는 코스를 완주한 직후 한 번만 나온다
    if (id === 'rave') {
      const pass = passPending; passPending = false;
      $('#rave').classList.toggle('empty', !pass);
      $('#rave').classList.toggle('pass', pass);
      if (!pass) { $('#rave').dataset.venue = ''; delete document.body.dataset.tier; }
      renderPlaylist();
    }
    closeMenu();
    $$('.screen').forEach((s) => s.classList.toggle('active', s.id === id));
    document.body.dataset.screen = id;
    $$('.steps button').forEach((b) => b.setAttribute('aria-current', b.dataset.go === id ? 'step' : 'false'));
    if (id === 'to') prepareRun();
    if (id === 'to') musicStop(); else musicPlay();
    if (id === 'run') showMe();
    const scr = document.getElementById(id); if (scr) scr.scrollTop = 0;
    syncNavBg();
  }
  // 메뉴바 배경을 지금 화면 색과 맞춘다 (모바일에서 스크롤한 내용이 메뉴 글자와 겹치지 않게)
  function syncNavBg() {
    const scr = document.querySelector('.screen.active');
    if (scr) document.documentElement.style.setProperty('--nav-bg', getComputedStyle(scr).backgroundColor);
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-go]');
    if (b && !b.disabled) go(b.dataset.go);
  });

  /* ---------- 고도 프로필 그래프 (path d) ---------- */
  function elevArea(c, w, h) {
    const p = c.elevation.profile, lo = c.elevation.min - 5, hi = c.elevation.max + 5;
    const pts = p.map((v, i) => `${(i / (p.length - 1) * w).toFixed(1)} ${(h - (v - lo) / (hi - lo) * h).toFixed(1)}`);
    return `M0 ${h}L${pts.join('L')}L${w} ${h}Z`;
  }

  /* ---------- 1. 코스 선택: 서울 외곽선 지도 위 실제 경로 ---------- */
  // 코스 번호 라벨 위치 (코스 중심에서의 거리, 지도 좌표). 도심·송파처럼 가까운 코스끼리 겹치지 않게 방향을 나눔
  const PIN_LABEL = {
    easy: [-52, 12], cheonggye: [70, 12], seokchon: [0, 58], normal: [0, 52], yeouido: [-6, 52],
    yangjae: [58, 40], olympic: [46, -18], hard: [66, 22], inwang: [-50, 14], haneul: [50, -14],
    anyang: [-56, 10], dreamforest: [-58, -6], gwanak: [0, 54]
  };
  /* 한강 선: 들쭉날쭉한 꼭짓점을 걸러(RDP) 부드럽게 다듬는다(Chaikin) */
  function smoothPath(d) {
    let pts = d.match(/-?[\d.]+/g).map(Number).reduce((a, v, i) => (i % 2 ? a[a.length - 1].push(v) : a.push([v]), a), []);
    const rdp = (p, eps) => {
      if (p.length < 3) return p;
      const [a, b] = [p[0], p[p.length - 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      let im = 0, dm = 0;
      for (let i = 1; i < p.length - 1; i++) { const dd = Math.abs((b[0] - a[0]) * (a[1] - p[i][1]) - (a[0] - p[i][0]) * (b[1] - a[1])) / L; if (dd > dm) { dm = dd; im = i; } }
      return dm > eps ? rdp(p.slice(0, im + 1), eps).slice(0, -1).concat(rdp(p.slice(im), eps)) : [a, b];
    };
    pts = rdp(pts, 6);
    for (let k = 0; k < 3; k++) {
      const out = [pts[0]];
      for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]]; out.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); }
      out.push(pts[pts.length - 1]); pts = out;
    }
    return 'M' + pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L');
  }

  /* 현위치: 브라우저 위치를 받아 서울 안이면 지도에 표시 (한 번만 묻는다) */
  let askedLoc = false;
  function showMe() {
    if (askedLoc || !navigator.geolocation) return;
    askedLoc = true;
    navigator.geolocation.getCurrentPosition((pos) => {
      const { latitude: la, longitude: lo } = pos.coords;
      if (la < 37.41 || la > 37.72 || lo < 126.76 || lo > 127.19) return;   // 서울 밖이면 표시하지 않음
      const p = seoulXY(la, lo), g = svg('g', { class: 'me', 'aria-label': '현위치' }, $('#map'));
      svg('circle', { cx: p.x, cy: p.y, r: 18, class: 'me-pulse' }, g);
      svg('circle', { cx: p.x, cy: p.y, r: 14, class: 'me-dot' }, g);
    }, () => {}, { enableHighAccuracy: false, timeout: 8000, maximumAge: 600000 });
  }

  function buildMap() {
    const m = $('#map');
    m.setAttribute('viewBox', SEOUL.viewBox);
    $('#seoul-outline').setAttribute('d', SEOUL.outline);
    $('#seoul-districts').setAttribute('d', SEOUL.districts);
    const river = smoothPath(SEOUL.river);
    $('#seoul-river-o').setAttribute('d', river);
    $('#seoul-river-i').setAttribute('d', river);
    const pins = $('#pins');
    COURSES.forEach((c) => {
      const g = svg('g', { class: 'pin', 'data-id': c.id, tabindex: 0, role: 'button', 'aria-label': `${c.level} ${c.name}`, style: `--pin:${c.tier === 'easy' ? 'var(--black)' : c.color}` }, pins);   // 쉬움 코스의 형광 옐로는 지도 배경과 같아서 지도에서만 검정
      const pts = c.route.map(([la, lo]) => seoulXY(la, lo));
      const cx = pts.reduce((a, p) => a + p.x, 0) / pts.length, cy = pts.reduce((a, p) => a + p.y, 0) / pts.length;
      const k = 1.4;   // 실제 크기로는 너무 작아 보여서 제자리에서 조금만 확대 (가까운 코스끼리 겹치지 않을 만큼)
      const P = (p) => ({ x: cx + (p.x - cx) * k, y: cy + (p.y - cy) * k });
      svg('circle', { cx, cy, r: 46, class: 'pin-hit' }, g);
      const d = 'M' + pts.map(P).map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L');
      svg('path', { d, class: 'pin-route' }, g);
      const e = P(pts[pts.length - 1]);
      svg('circle', { cx: e.x, cy: e.y, r: 14, class: 'pin-core' }, g);
      const [dx, dy] = PIN_LABEL[c.id] || [0, -40];
      const t = svg('text', { x: cx + dx, y: cy + dy + 11, class: 'pin-label', 'text-anchor': 'middle' }, g);
      t.textContent = c.level.split(' ')[0];   // 코스 번호 01~10
      g.addEventListener('click', () => selectCourse(c.id));
      g.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); selectCourse(c.id); } });
    });
  }

  /* ---------- 음악: 코스마다 곡과 BPM ---------- */
  const pick = {};   // { courseId: { track, bpm } }
  function music(c = course) {
    if (!pick[c.id]) { const t = TRACKS.find((x) => x.id === DEFAULT_TRACK[c.id]); pick[c.id] = { track: t, bpm: t.bpm }; }
    return pick[c.id];
  }
  const baseKmh = (c, bpm) => c.baseKmh * bpm / 128;   // 빠른 음악 = 빠른 페이스

  /* ---------- 게임 속도: 실제 러닝 속도의 몇 배로 달릴지 ----------
   * ×1이면 실제 거리를 실제 시간만큼 달린다(1.8km면 10분 넘게). 숫자가 클수록 짧게 끝난다. */
  const SPEEDS = [5, 10, 20];
  let speedMul = 5;
  try { const v = Number(localStorage.getItem('r2r-speed')); if (SPEEDS.includes(v)) speedMul = v; } catch (e) { /* 저장소 없음 */ }
  const realSec = (c = course) => c.distanceKm / baseKmh(c, music(c).bpm) * 3600;   // 기준 속도로 실제로 달리면 걸리는 시간(초)
  function clock(sec) {
    sec = Math.round(sec);
    const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
    return h ? `${h}시간 ${m}분` : m ? `${m}분${s ? ` ${s}초` : ''}` : `${s}초`;
  }
  function renderSpeed() {
    $('#speed-opts').innerHTML = SPEEDS.map((v) => `<button role="radio" data-speed="${v}" aria-checked="${v === speedMul}">×${v}</button>`).join('');
    const game = realSec() / speedMul / FAST;
    $('#speed-note').innerHTML = `실제 러닝 속도의 <b>${speedMul}배</b> · 약 <b>${clock(game)}</b>`;
    $('#hud-mul').textContent = `×${speedMul}`;
  }
  $('#speed-opts').addEventListener('click', (e) => {
    const b = e.target.closest('[data-speed]');
    if (!b) return;
    e.stopPropagation();
    speedMul = Number(b.dataset.speed);
    try { localStorage.setItem('r2r-speed', String(speedMul)); } catch (err) { /* 무시 */ }
    renderSpeed();
  });

  function openSheet() {
    engine.unlock();
    musicStop();
    const m = music();
    $('#track-list').innerHTML = TRACKS.map((t, i) => `
      <li><button data-track="${t.id}" aria-pressed="${t.id === m.track.id}">
        <span class="no">${String(i + 1).padStart(2, '0')}</span>
        <span class="tt"><b>${t.name}</b></span>
        <span class="bpm">${t.bpm}</span>
      </button></li>`).join('');
    $$('[data-track]').forEach((b) => b.addEventListener('click', () => {
      engine.unlock();
      const t = TRACKS.find((x) => x.id === b.dataset.track);
      music().track = t; music().bpm = t.bpm;
      $$('[data-track]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      syncTempo(); preview();
    }));
    syncTempo();
    $('#music-sheet').hidden = false;
    preview();
  }
  function closeSheet() {
    engine.stop(); engine.pause();
    $('#music-sheet').hidden = true;
    renderPanel();
    musicPlay();
  }
  function syncTempo() {
    const m = music();
    $('#tempo').value = m.bpm;
    $('#tempo-bpm').textContent = m.bpm;
    $('#tempo-pace').textContent = pace(baseKmh(course, m.bpm));
  }
  let previewTimer = null;
  function preview() {
    clearTimeout(previewTimer);
    previewTimer = setTimeout(() => { const m = music(); engine.start(m.bpm, m.track, { preview: true }); }, 120);
  }
  $('#tempo').addEventListener('input', (e) => { music().bpm = Number(e.target.value); syncTempo(); preview(); });
  $('#sheet-done').addEventListener('click', closeSheet);
  $('#music-sheet').addEventListener('click', (e) => { if (e.target.id === 'music-sheet') closeSheet(); });

  // PC 배경 사진: 「바꿔요」를 누르면 같은 장소의 다른 사진으로
  $('#photo-swap').addEventListener('click', () => PhotoSwap.next());

  const TIERS = ['easy', 'normal', 'hard'];
  function selectCourse(id) {
    course = COURSES.find((c) => c.id === id);
    $$('.pin').forEach((p) => p.classList.toggle('on', p.dataset.id === id));
    document.documentElement.style.setProperty('--accent', course.color);
    // 코스를 고르면 PC 화면에서 폰 바깥 배경이 그 장소의 풍경으로 바뀐다
    PhotoSwap.show(course.id);
    // 사진이 없는 코스는 PC 배경에 코스 경로를 크게 그린다
    const r = Route.make(course.route), b = r.bbox, m = Math.max(b.w, b.h) * 0.12;
    $('#desk-art').setAttribute('viewBox', `${b.x - m} ${b.y - m} ${b.w + m * 2} ${b.h + m * 2}`);
    $('#desk-art-path').setAttribute('d', r.d);
    $('#desk-art-name').innerHTML = `<b>${course.level.split(' ')[0]}</b>${course.name}`;
    renderPanel();
    $('.steps [data-go="to"]').disabled = false;
  }
  function renderPanel() {
    const m = music();
    $('#course-panel').innerHTML = `
      <div class="tabs" role="tablist">${TIERS.map((t) => `<button role="tab" data-tier="${t}" aria-selected="${t === course.tier}">${t.toUpperCase()}</button>`).join('')}</div>
      <div class="chips">${COURSES.filter((c) => c.tier === course.tier).map((c) => `<button data-pick="${c.id}" aria-pressed="${c.id === course.id}"><b>${c.level.split(' ')[0]}</b>${c.name}</button>`).join('')}</div>
      <div class="panel-head"><span>${course.level.split(' ')[0]}</span><h3>${course.name}</h3></div>
      <svg class="panel-elev" viewBox="0 0 300 70" preserveAspectRatio="none" aria-hidden="true"><path d="${elevArea(course, 300, 70)}"/></svg>
      <p class="panel-nums"><span><b>${course.distanceKm.toFixed(1)}</b>KM</span><span><b>+${course.elevation.gain}</b>M</span><span><b>${pace(baseKmh(course, m.bpm))}</b>/KM</span></p>
      <button class="music-row" id="music-open" aria-label="음악 고르기"><span class="eq"><i></i><i></i><i></i></span><b>${m.track.name}</b><span>${m.bpm} BPM ›</span></button>
      <button class="btn big" data-go="to">출발 →</button>`;
    // 패널 안의 버튼만 (body·HUD에도 data-tier가 있어서 문서 전체로 찾으면 아무 데나 눌러도 코스가 되돌아가던 문제)
    const panel = $('#course-panel');
    panel.querySelectorAll('[data-pick]').forEach((b) => b.addEventListener('click', () => selectCourse(b.dataset.pick)));
    panel.querySelectorAll('[data-tier]').forEach((b) => b.addEventListener('click', () => selectCourse(COURSES.find((c) => c.tier === b.dataset.tier).id)));
    $('#music-open').addEventListener('click', openSheet);
  }

  /* ---------- 2. 게임: 실제 경로 지도 (2.5D) ----------
   * 지도를 바닥처럼 눕히고(rotateX) 진행 방향이 늘 위로 가게 돌린다(rotateZ). 러너는 화면 아래쪽 66% 지점.
   * 노트는 실제 길 위를 따라 러너 쪽으로 미끄러져 온다(한 박 = NOTE_GAP 미터), 판정 원도 바닥에 누운 타원 */
  const stage = $('#stage');
  const M_PER_PX = 0.5;     // 지도 1px = 0.5m (러너 높이 기준)
  const NOTE_GAP = 42;      // 노트 사이 간격(m) = 한 박
  const NOTE_LOOK = 6;      // 몇 박 앞까지 보여 줄지
  const RUN_Y = 0.68;       // 러너(공) 위치: 화면 높이의 68%
  let map = null;
  function setupMap() {
    const r = Route.make(course.route);
    const u = M_PER_PX;
    // 지도는 진행 방향으로 돌기 때문에, 러너(화면 68% 지점)를 중심으로 화면 모서리까지 덮는 정사각형으로 깐다
    const W = stage.clientWidth, H = stage.clientHeight, S = Math.ceil(2 * Math.hypot(W / 2, H * RUN_Y) + 8), mv0 = $('#map-view');
    Object.assign(mv0.style, { width: S + 'px', height: S + 'px', left: (W / 2 - S / 2) + 'px', top: (H * RUN_Y - S / 2) + 'px' });
    map = { r, face: -1, ang: null, ...Route.draw(mv0, $('#mini'), r, course, u) };
    // 글자(장소 이름·시설 아이콘)는 지도가 돌아도 늘 똑바로 서 있게 따로 반대로 돌린다
    map.labels = [...mv0.querySelectorAll('text')].filter((el) => !el.closest('.poi')).map((el) => ({ el, x: +el.getAttribute('x'), y: +el.getAttribute('y') }));
    map.pois = [...mv0.querySelectorAll('.poi')].map((el) => ({ el, base: el.getAttribute('transform') }));
    // 노트 그리기용: 홀드 막대(경로를 대시로 잘라 쓴다) + 탭 노트 원
    const NS = 'http://www.w3.org/2000/svg', g = document.createElementNS(NS, 'g');
    g.setAttribute('class', 'notes');
    map.cam.appendChild(g);
    const mk = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); g.appendChild(e); return e; };
    map.holds = Array.from({ length: 3 }, () => mk('path', { d: r.d, class: 'note-hold', 'stroke-width': 20, style: 'display:none' }));
    map.cores = Array.from({ length: 3 }, () => mk('path', { d: r.d, class: 'note-slide-core', 'stroke-width': 3, style: 'display:none' }));
    map.taps = Array.from({ length: NOTE_LOOK + 3 }, () => mk('circle', { r: 10, class: 'note-tap', 'stroke-width': 2.4, style: 'display:none' }));
    drawMap(0);
  }
  function drawMap(f) {
    if (!map) return;
    const mv = $('#map-view'), p = Route.at(map.r, f);
    const vw = M_PER_PX * mv.clientWidth, vh = M_PER_PX * mv.clientHeight;
    mv.setAttribute('viewBox', `${p.x - vw / 2} ${p.y - vh / 2} ${vw} ${vh}`);
    map.done.setAttribute('stroke-dashoffset', map.r.total * (1 - f));
    map.dot.setAttribute('cx', p.x); map.dot.setAttribute('cy', p.y);
    // 진행 방향: 40m 앞 지점을 향해, 화면 위쪽이 되도록 돌린다(부드럽게 따라간다)
    const q = Route.at(map.r, Math.min(1, f + 40 / map.r.total)), q0 = Route.at(map.r, Math.max(0, f - 10 / map.r.total));
    const want = Math.atan2(q.x - q0.x, -(q.y - q0.y)) || 0;
    if (map.ang === null) map.ang = want;
    let d = want - map.ang; d = Math.atan2(Math.sin(d), Math.cos(d));
    map.ang += d * 0.12;
    mv.style.transform = `rotate(${(-map.ang).toFixed(4)}rad)`;
    const deg = map.ang * 180 / Math.PI;
    if (Math.abs(deg - (map.labelDeg ?? 999)) > 0.4) {
      map.labelDeg = deg;
      for (const L of map.labels) L.el.setAttribute('transform', `rotate(${deg.toFixed(1)} ${L.x} ${L.y})`);
      for (const P of map.pois) P.el.setAttribute('transform', `${P.base} rotate(${deg.toFixed(1)})`);
    }
    map.face = 1;
  }
  /* 길 위의 노트: 앞으로 칠 박들을 길을 따라 놓는다. 친 노트는 지우고, 놓친 노트는 러너 뒤로 흘러가며 흐려진다 */
  function drawNotes(at, cur) {
    if (!map || !run) return;
    const r = map.r, base = run.km / course.distanceKm * r.total;
    let ti = 0, hi = 0;
    for (let i = Math.max(engine.countIn, cur - 1); i <= cur + NOTE_LOOK && ti < map.taps.length; i++) {
      const n = note(i);
      if (n.type === 'rest') continue;
      const tau = (engine.beatTime(i) - at) / engine.interval;
      if (tau > NOTE_LOOK || tau < -0.6) continue;
      const hitNow = run.judged.has(i);
      const dist = base + tau * NOTE_GAP;
      if ((n.type === 'hold' || n.type === 'slide') && hi < map.holds.length) {
        const holding = run.hold && run.hold.i === i;
        const d1 = holding ? base : dist, d2 = Math.min(r.total, base + (tau + n.len) * NOTE_GAP);
        if (d2 > d1 && (!hitNow || holding)) {
          const h = map.holds[hi++];
          h.style.display = '';
          h.setAttribute('stroke-dasharray', `0 ${Math.max(0, d1).toFixed(1)} ${(d2 - Math.max(0, d1)).toFixed(1)} ${r.total * 3}`);
          h.classList.toggle('on', !!holding);
          h.classList.toggle('slide', n.type === 'slide');
          const core = map.cores[hi - 1];
          core.style.display = n.type === 'slide' ? '' : 'none';
          core.setAttribute('stroke-dasharray', h.getAttribute('stroke-dasharray'));
        }
      }
      if (hitNow || dist > r.total) continue;
      const c = map.taps[ti++], pt = Route.at(r, dist / r.total);
      c.style.display = '';
      c.setAttribute('cx', pt.x.toFixed(1)); c.setAttribute('cy', pt.y.toFixed(1));
      c.style.opacity = tau < 0 ? String(Math.max(0, 1 + tau * 1.6)) : tau > NOTE_LOOK - 1.5 ? String(Math.max(0, (NOTE_LOOK - tau) / 1.5)) : '1';
      c.classList.toggle('hold', n.type === 'hold' || n.type === 'slide');
      c.classList.toggle('late', tau < 0);
    }
    for (; ti < map.taps.length; ti++) map.taps[ti].style.display = 'none';
    for (; hi < map.holds.length; hi++) { map.holds[hi].style.display = 'none'; map.cores[hi].style.display = 'none'; }
  }
  window.addEventListener('resize', () => { if (document.body.dataset.screen === 'to' && map) setupMap(); });

  function prepareRun() {
    stopRun();
    const c = course;
    $('#to').dataset.course = c.id;
    $('#hud-mix').dataset.tier = '0'; $('#hud-mix').dataset.sec = 'INTRO'; $('#mix-sec').textContent = 'INTRO';
    $('#ready-name').innerHTML = `<small>${c.level}</small>${c.name}`;
    $('#ready-track').textContent = `${c.from}  —  ${c.to}   ·   ${c.distanceKm.toFixed(1)} km`;
    $('#bpm-now').textContent = music().bpm;
    $('#paused').hidden = true;
    renderSpeed();
    $('#hud-combo').hidden = true;
    stage.classList.remove('fever');
    setupMap();
    $('#elev-bg').setAttribute('d', elevArea(c, 1000, 60));
    $('#elev-fg').setAttribute('d', elevArea(c, 1000, 60));
    $('#ready').hidden = false;
    $('#count').textContent = '';
    $('#judge').textContent = '';
    $('#cue').textContent = '';
    setHoldArc(0, false);
    $('#runner').style.transform = `translate(-50%, -50%) scaleX(${map.face})`;
    updateHud(0, 0, 'flat');
    setProgress(0);
  }

  function startRun() {
    engine.unlock();
    engine.loadSong(bgm.getAttribute('src'));      // 엔딩 곡을 미리 풀어 둔다(도착하면 탭 없이 재생)
    // 엔딩 곡을 나중에(탭 없이) 틀 수 있도록, 출발 탭 안에서 오디오를 한 번 깨워 둔다(모바일 자동 재생 제한)
    if (bgm.paused) { bgm.muted = true; bgm.play().then(() => { if (document.body.dataset.screen === 'to') bgm.pause(); bgm.muted = false; }).catch(() => { bgm.muted = false; }); }
    $('#ready').hidden = true;
    const c = course;
    run = {
      km: 0, elapsed: 0, speedTime: 0, speed: 0,
      scores: [], judged: new Set(), cpPassed: 0,
      base: baseKmh(c, music().bpm),
      mul: speedMul, compress: speedMul * FAST,   // 게임 속도 = 실제 러닝 속도 × mul
      last: performance.now(), done: false,
      chart: [], covered: -1, hold: null, paused: false, flashed: -1,
      combo: 0, maxCombo: 0, fever: false, count: { perfect: 0, good: 0, miss: 0, break: 0 }, splitKm: 1
    };
    engine.start(music().bpm, music().track, { countIn: 4 });
    engine.setTier(0);
    requestAnimationFrame(loop);
  }

  function stopRun() {
    engine.stop();
    clearInterval(resumeTick); resumeTick = null;
    $('#count').textContent = '';
    // 일시정지한 채로 나가면 오디오가 멈춘(suspend) 상태로 남아 다음 화면의 소리·미리듣기가 먹통이 된다 → 풀어 둔다
    if (engine.paused) engine.resume().catch(() => {});
    if (run) run.done = true;
    run = null;
  }

  function terrainAt(frac) {
    const seg = course.terrain.find((s) => frac >= s.from && frac < s.to) || course.terrain[course.terrain.length - 1];
    return seg.type;
  }

  /* ---------- 노트 차트: 기본은 탭, 오르막에서는 '홀드'(누르고 버티기) ---------- */
  const HOLD_LEN = 2;    // 박: 누르고 버티는 길이
  const HOLD_COUNT = 3;  // 박: 홀드 앞에 3·2·1을 세는 쉬는 박
  const SLIDE_LEN = 2;   // 박: 슬라이더 길이 (어려움 코스만)
  const HOLD_EVERY = 8;  // 박: 오르막에서 홀드가 돌아오는 주기
  function upAtBeat(j) {
    // 아직 오지 않은 박은 그 박에 도착할 위치의 지형으로 본다
    const ahead = Math.max(0, engine.beatTime(j) - nowT());
    const kmAhead = run.km + run.speed * ahead / 3600 * run.compress;
    return terrainAt(Math.min(0.999, kmAhead / course.distanceKm)) === 'up';
  }
  function note(i) {
    if (i < engine.countIn) return { type: 'rest' };
    while (run.chart.length <= i) {
      const j = run.chart.length;
      if (j < engine.countIn || j <= run.covered) { run.chart.push({ type: 'rest' }); continue; }
      const h = j + HOLD_COUNT;
      if ((h - engine.countIn) % HOLD_EVERY === 0 && h - engine.countIn >= HOLD_EVERY && upAtBeat(h)) {
        // 3·2·1(쉬는 박) → 0에서 홀드
        for (let k = HOLD_COUNT; k >= 1; k--) run.chart.push({ type: 'rest', count: k });
        run.chart.push({ type: 'hold', len: HOLD_LEN });
        run.covered = h + HOLD_LEN;
      } else if (course.tier === 'hard' && engine.sectionAtBeat(j) === 'drop' && (j - engine.countIn) % 8 === 4 && !upAtBeat(j)) {
        // 슬라이더(어려움 전용): 눌러서 길을 따라 두 박 동안 미끄러지고, 끝에서 뗀다
        run.chart.push({ type: 'slide', len: SLIDE_LEN });
        run.covered = j + SLIDE_LEN;
      } else if (engine.sectionAtBeat(j) === 'break' && (j - engine.countIn) % 2 === 1) {
        run.chart.push({ type: 'rest' });            // 브레이크(킥이 빠지는 구간)는 반 박자로 숨을 고른다
      } else run.chart.push({ type: 'tap' });
    }
    return run.chart[i];
  }

  function nowT() { return engine.now() - engine.latency(); }

  /* 누르기: 가까운 박의 노트를 판정. 홀드면 누르고 있는 상태로 */
  function press() {
    if (!run || run.done || run.hold || run.paused) return;
    const t = nowT();
    const i0 = Math.round((t - engine.startTime) / engine.interval);
    let best = null;
    for (let i = i0 - 1; i <= i0 + 1; i++) {
      if (i < engine.countIn || run.judged.has(i) || note(i).type === 'rest') continue;
      const diff = Math.abs(t - engine.beatTime(i));
      if (diff <= course.window && (!best || diff < best.diff)) best = { i, diff };
    }
    if (!best) return;
    const n = note(best.i);
    const perfect = best.diff <= course.window / 2;
    run.judged.add(best.i);
    if (n.type === 'hold' || n.type === 'slide') {
      run.hold = { i: best.i, end: engine.beatTime(best.i + n.len), score: perfect ? 1 : 0.6, label: perfect ? 'PERFECT' : 'GOOD' };
      showJudge(n.type === 'slide' ? 'SLIDE' : 'HOLD', 'hold');
    } else {
      record(perfect ? 1 : 0.6, perfect ? 'PERFECT' : 'GOOD');
    }
    pulse();
  }

  /* 떼기: 홀드를 끝까지 버텼는지 */
  function release() {
    if (!run || !run.hold) return;
    const h = run.hold;
    run.hold = null;
    setHoldArc(0, false);
    if (nowT() >= h.end - course.window) record(h.score, h.label);
    else record(0.3, 'BREAK');
  }

  /* 콤보에 따라 음악이 쌓인다(TFT 시즌 10·19식 레이어 단계): 콤보 8이면 코드·오픈 하이햇(LAYER UP),
   * 16부터 FEVER — 훅 멜로디·라이드가 더해지고 속도 +12%, 길이 빛난다. MISS·BREAK면 콤보와 함께 음악도 얇아진다 */
  const LAYER_AT = 8;
  const FEVER_AT = 16;
  function record(score, label) {
    run.scores.push(score);
    const k = label.toLowerCase();
    run.count[k] = (run.count[k] || 0) + 1;
    if (k === 'miss' || k === 'break') run.combo = 0; else run.combo++;
    run.maxCombo = Math.max(run.maxCombo, run.combo);
    const tier = run.combo >= FEVER_AT ? 2 : run.combo >= LAYER_AT ? 1 : 0;
    if (tier !== engine.tierWanted) {
      if (tier === 1 && engine.tierWanted === 0) toast('LAYER 2 — HARMONY');
      engine.setTier(tier);
    }
    const fever = tier === 2;
    if (fever !== run.fever) {
      run.fever = fever;
      stage.classList.toggle('fever', fever);
      if (fever) toast('LAYER 3 — FULL MIX · PACE +12%');
    }
    const hc = $('#hud-combo');
    hc.hidden = run.combo < 2;
    hc.innerHTML = `<b>${run.combo}</b><small>COMBO</small>`;
    hc.classList.remove('pop'); void hc.offsetWidth; hc.classList.add('pop');
    showJudge(label, k);
    if (k === 'perfect' || k === 'good' || k === 'hold') burst(k);
    if (k === 'perfect') vignette();
  }
  // 판정 글자: 원 바로 위에 크게 튀어 올랐다 사라진다
  function showJudge(label, cls) {
    const j = $('#judge');
    j.textContent = label;
    j.className = 'judge';
    void j.offsetWidth;
    j.className = `judge show ${cls}`;
    clearTimeout(showJudge.t);
    showJudge.t = setTimeout(() => (j.className = `judge ${cls}`), 520);
  }
  // 맞힌 자리에서 바닥 링이 퍼지고 불꽃 조각이 튄다 (PERFECT는 키 컬러, GOOD은 흰색)
  function burst(k) {
    if (reduceMotion) return;
    const box = $('#hit-fx'), add = (tag, cls) => { const e = document.createElement(tag); e.className = cls; e.addEventListener('animationend', () => e.remove()); box.appendChild(e); return e; };
    add('i', `fx-ring ${k}`);
    const n = k === 'perfect' ? 8 : 5;
    for (let s = 0; s < n; s++) {
      const sp = add('b', `fx-spark ${k}`), ang = (s / n) * Math.PI * 2 + Math.random() * 0.5, d = 46 + Math.random() * 26;
      sp.style.setProperty('--x', `${(Math.cos(ang) * d).toFixed(0)}px`);
      sp.style.setProperty('--y', `${(Math.sin(ang) * d * 0.62 - 18).toFixed(0)}px`);
    }
  }
  // PERFECT: 화면 가장자리가 코스 색(키 컬러)으로 번쩍
  function vignette() {
    if (reduceMotion) return;
    const v = $('#vignette');
    v.classList.remove('on'); void v.offsetWidth; v.classList.add('on');
  }
  function flash() {
    const f = $('#flash');
    f.classList.remove('on'); void f.offsetWidth; f.classList.add('on');
  }
  function pulse() {
    stage.classList.remove('hit'); void stage.offsetWidth; stage.classList.add('hit');
  }
  const ARC = 2 * Math.PI * 64;
  function setHoldArc(f, on) {
    const a = $('#hold-arc');
    a.classList.toggle('on', on);
    a.style.strokeDashoffset = String(ARC * (1 - f));
  }

  function loop(now) {
    if (!run || run.done) return;
    if (run.paused) { run.last = now; requestAnimationFrame(loop); return; }
    const dt = Math.min(0.1, (now - run.last) / 1000);
    run.last = now;
    const at = nowT();
    const first = engine.beatTime(engine.countIn);
    const cur = Math.floor((at - engine.startTime) / engine.interval);
    note(cur + HOLD_COUNT + 4);   // 차트를 미리 채운다 (홀드 카운트다운용)

    drawApproach(at, cur);

    // 카운트인 표시
    if (at < first) {
      $('#count').textContent = cur >= 0 ? String(engine.countIn - cur) : '';
      requestAnimationFrame(loop);
      return;
    }
    if ($('#count').textContent) {
      $('#count').textContent = 'GO';
      setTimeout(() => ($('#count').textContent = ''), 400);
    }
    // 믹스 표시: 지금 곡 구간(인트로·그루브·드롭·브레이크)과 쌓인 레이어 수
    const sec = engine.sectionAtBeat(cur).toUpperCase(), mix = $('#hud-mix');
    if (mix.dataset.sec !== sec) { mix.dataset.sec = sec; $('#mix-sec').textContent = sec; }
    if (mix.dataset.tier !== String(engine.curTier)) mix.dataset.tier = String(engine.curTier);

    // 노트 타이밍에 러너를 둘러싼 원이 반짝인다
    if (cur > run.flashed) {
      const n = note(cur);
      const hit = cur >= engine.countIn && (n.type !== 'rest' || n.count);
      run.flashed = cur;
      if (hit) flash();
    }

    // 놓친 노트
    for (let i = engine.countIn; i <= cur; i++) {
      const n = note(i);
      if (n.type !== 'rest' && !run.judged.has(i) && at > engine.beatTime(i) + course.window) {
        run.judged.add(i);
        record(0, 'MISS');
      }
    }
    // 홀드 진행: 끝까지 누르고 있으면 자동 성공
    if (run.hold) {
      const h = run.hold, st = engine.beatTime(h.i);
      setHoldArc(Math.min(1, (at - st) / (h.end - st)), true);
      if (at >= h.end + 0.05) { run.hold = null; setHoldArc(0, false); record(h.score, h.label); }
    }

    // 속도 계산
    const recent = run.scores.slice(-8);
    const acc8 = recent.length ? recent.reduce((a, b) => a + b, 0) / recent.length : 0.6;
    const frac = run.km / course.distanceKm;
    const ter = terrainAt(frac);
    const target = run.base * (0.7 + 0.5 * acc8) * TERRAIN_FACTOR[ter] * (run.fever ? 1.12 : 1);
    run.speed += (target - run.speed) * Math.min(1, dt * 3);

    run.elapsed += dt;
    run.speedTime += run.speed * dt;
    run.km = Math.min(course.distanceKm, run.km + run.speed * dt / 3600 * run.compress);

    // 체크포인트
    const cp = course.checkpoints[run.cpPassed];
    if (cp && run.km / course.distanceKm >= cp.at) {
      run.cpPassed++;
      if (!/KM$/.test(cp.name)) toast(cp.name);      // 'n KM' 체크포인트는 아래 구간 기록이 대신한다
    }
    // 1km마다 구간 기록 (평균 페이스)
    if (run.km >= run.splitKm && run.km < course.distanceKm - 0.05) {
      toast(`${run.splitKm} KM · ${pace(run.speedTime / run.elapsed)}/KM`);
      run.splitKm++;
    }

    const totalAcc = run.scores.length ? run.scores.reduce((a, b) => a + b, 0) / run.scores.length : null;
    updateHud(run.speed, run.km, ter);
    setProgress(run.km / course.distanceKm);
    drawMap(run.km / course.distanceKm);
    const phase = ((at - engine.startTime) / engine.interval) % 1;
    const hop = reduceMotion || run.hold ? 0 : Math.abs(Math.sin(phase * Math.PI)) * 10;
    $('#runner').style.transform = `translate(-50%, calc(-50% - ${hop}px)) scaleX(${map.face})`;
    $('#ball').style.setProperty('--hop', (hop / 10).toFixed(3));   // 박마다 통통 튀는 공 (0~1)

    if (run.km >= course.distanceKm) return finish(totalAcc || 0);
    requestAnimationFrame(loop);
  }

  /* 다가오는 링: 다음 노트까지 한 박 동안 줄어든다. 홀드면 굵은 링 + HOLD 표시 */
  function drawApproach(at, cur) {
    let i = Math.max(engine.countIn, cur);
    while (note(i).type === 'rest' || run.judged.has(i) || engine.beatTime(i) < at - course.window) i++;
    const p = Math.max(0, Math.min(1, (engine.beatTime(i) - at) / engine.interval));
    const el = $('#approach');
    const isHold = note(i).type === 'hold';
    el.classList.toggle('hold', isHold);
    el.style.transform = `translate(-50%,-50%) scale(${1 + p * 1.6})`;
    el.style.opacity = String(1 - p * 0.7);
    drawHoldCue(at);
    drawNotes(at, cur);
  }

  /* 홀드 예고: 박에 맞춰 3·2·1, 홀드 박에서 HOLD! */
  function drawHoldCue(at) {
    const cue = $('#cue');
    let txt = '';
    if (!run.hold) {
      const cur = Math.floor((at - engine.startTime) / engine.interval);
      for (let i = Math.max(engine.countIn, cur - 1); i <= cur + HOLD_COUNT + 1; i++) {
        if (note(i).type === 'slide' && !run.judged.has(i) && i - cur <= 1 && engine.beatTime(i) - at > -course.window) { txt = 'SLIDE'; break; }
        if (note(i).type !== 'hold' || run.judged.has(i)) continue;
        if (engine.beatTime(i) - at < -course.window) continue;
        const k = i - cur;          // 이번 박부터 홀드 박까지 남은 박
        if (k > HOLD_COUNT) break;
        txt = k >= 1 ? `HOLD <b>${k}</b>` : 'HOLD!';
        break;
      }
    }
    if (cue.innerHTML !== txt) {
      cue.innerHTML = txt;
      cue.classList.remove('tick'); void cue.offsetWidth; if (txt) cue.classList.add('tick');
    }
  }

  function updateHud(kmh, km, ter) {
    $('#hud-kmh').textContent = kmh.toFixed(1);
    const t = $('#hud-terrain');
    t.hidden = ter === 'flat';
    t.textContent = TERRAIN_LABEL[ter];
    t.dataset.t = ter;
    $('#prog-km').textContent = `${km.toFixed(1)} / ${course.distanceKm.toFixed(1)}`;
  }

  function setProgress(f) {
    $('#elev-clip-rect').setAttribute('width', String(f * 1000));
    $('#elev-dot').setAttribute('x1', String(f * 1000));
    $('#elev-dot').setAttribute('x2', String(f * 1000));
  }

  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toast.t);
    toast.t = setTimeout(() => t.classList.remove('show'), 1400);
  }

  function finish(acc) {
    run.done = true;
    engine.stop();
    engine.finale();
    // 엔딩: You Know Me를 처음부터, 피날레 킥이 끝날 즈음 올린다
    if (musicOn) {
      plMode = null;
      clearInterval(fadeTimer);
      bgm.pause();
      // 휴대폰은 탭 없이 <audio>를 못 튼다 → 출발 탭에서 깨운 오디오 컨텍스트로 튼다. 버퍼가 아직이면 <audio>로 시도
      endPending = true;
      engine.loadSong(bgm.getAttribute('src')).then((buf) => {
        endPending = false;
        const scr = document.body.dataset.screen;
        if (scr !== 'to' && scr !== 'rave') return;         // 그새 다른 화면으로 갔으면 틀지 않는다
        if (!engine.playSong(buf, 0.75, 0.45)) {
          bgm.muted = false; bgm.currentTime = 0; bgm.volume = 0;
          bgm.play().then(() => setTimeout(() => fadeTo(0.75), 450)).catch(() => {});
        }
      });
    }
    const avg = run.speedTime / run.elapsed;
    const a = Math.round(acc * 100);
    result = {
      course, avgKmh: avg, pace: pace(avg), acc: a,
      grade: a >= 95 ? 'S' : a >= 85 ? 'A' : a >= 70 ? 'B' : a >= 50 ? 'C' : 'D',
      realSec: course.distanceKm / avg * 3600,          // 이 평균 속도로 실제로 달렸다면 걸렸을 시간
      playSec: run.elapsed, mul: run.mul,
      maxCombo: run.maxCombo, count: { ...run.count },
      track: music().track.name, bpm: music().bpm
    };
    engine.setTier(0);
    $('.steps [data-go="rave"]').disabled = false;
    toast(`${course.venue.name}`);
    setTimeout(() => { showResult(); passPending = true; go('rave'); }, 900);
  }

  /* ---------- 3. 결과와 입장권 ---------- */
  function showResult() {
    const v = result.course.venue;
    $('#rave').dataset.venue = v.style;
    document.body.dataset.tier = result.course.tier;      // 이 화면의 라임 요소가 난이도 색으로
    $('#res-grade').textContent = result.grade;
    $('#res-grade').dataset.g = result.grade;
    $('#res-course').innerHTML = `<span>${result.course.level}</span>${result.course.name}`;
    countUp($('#res-acc'), result.acc, 0, '%');
    fitResult();
    const c = result.count;
    $('#res-detail').innerHTML = [
      ['평균 속도', `${result.avgKmh.toFixed(1)}<small>KM/H</small>`],
      ['거리', `${result.course.distanceKm.toFixed(1)}<small>KM</small>`],
      ['페이스', `${result.pace}<small>/KM</small>`],
      ['실제 기록', clockShort(result.realSec)],
      ['최대 콤보', `${result.maxCombo}`],
      ['PERFECT · GOOD', `${c.perfect} · ${c.good}`],
      ['MISS · BREAK', `${c.miss} · ${c.break}`],
      ['게임 속도', `×${result.mul}<small> · ${clockShort(result.playSec)}</small>`]
    ].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
    confetti();
    if (musicOn) engine.applause(3, 2.6);       // 폭죽과 함께 박수 (엔딩 곡보다 약 10dB 작게 — 곡이 올라오기 전엔 또렷하고 곡 밑으로 잦아든다)
    requestAnimationFrame(syncNavBg);
    makeTicket();
  }

  // 결과 글씨를 칸 폭에 맞춘다: 넘치면 글자 크기를 줄인다 (코스 이름 · 정확도 숫자)
  function fitResult() {
    const fit = (el, max, min, sample) => {
      if (!el) return;
      el.style.fontSize = max + 'px';
      const box = el.parentElement.clientWidth || el.clientWidth;
      if (sample) { const keep = el.textContent; el.textContent = sample; var w = el.scrollWidth; el.textContent = keep; } else var w = el.scrollWidth;
      if (w > box && box > 0) el.style.fontSize = Math.max(min, Math.floor(max * box / w)) + 'px';
    };
    requestAnimationFrame(() => {
      fit($('#res-course'), 26, 15);
      fit($('#res-acc'), 48, 26, '100%');      // 숫자가 올라가는 중에도 가장 긴 '100%' 기준으로
    });
  }
  window.addEventListener('resize', () => { if (document.body.dataset.screen === 'rave' && result) fitResult(); });

  function clockShort(sec) {
    sec = Math.round(sec);
    const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
    return h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;
  }
  function countUp(el, to, dec, suf = '') {
    if (reduceMotion) { el.textContent = to.toFixed(dec) + suf; return; }
    const t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / 900), e = 1 - Math.pow(1 - k, 3);
      el.textContent = (to * e).toFixed(dec) + suf;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  /* 도착 축하: 브랜드 색 조각과 별이 위에서 쏟아진다 */
  function confetti() {
    const box = $('#confetti');
    box.innerHTML = '';
    if (reduceMotion) return;
    const cols = ['var(--black)', 'var(--white)', 'var(--lime)', 'var(--blue)', 'var(--pink)', 'var(--green)'];
    for (let i = 0; i < 46; i++) {
      const star = i % 6 === 0, el = document.createElement('i');
      el.className = star ? 'cf star' : 'cf';
      if (star) el.innerHTML = '<svg viewBox="0 0 200 200"><use href="#r2r-star"/></svg>';
      el.style.cssText = `left:${Math.random() * 100}%;--c:${cols[i % cols.length]};--d:${(1.6 + Math.random() * 1.6).toFixed(2)}s;--dl:${(Math.random() * .5).toFixed(2)}s;--x:${((Math.random() - .5) * 120).toFixed(0)}px;--r:${(Math.random() * 720 - 360).toFixed(0)}deg`;
      box.appendChild(el);
    }
    setTimeout(() => (box.innerHTML = ''), 3800);
  }

  /* ---------- RAVE 플레이리스트: 배경 음악 + 테크노 13곡 ----------
   * 테크노는 미리 루프 오디오로 만들어 <audio>로 튼다. 그래야 모바일에서 화면을 꺼도 계속 나온다. */
  const BGM_INFO = { name: 'You Know Me', by: 'Jeremy Black' };
  const plAudio = $('#pl-audio');
  const plCache = {};          // 트랙 id → blob URL
  let plLoading = null;
  function plNow() { return plMode || (bgm.paused ? null : 'bgm'); }
  // 플레이리스트 순서: 그 곡을 기본으로 쓰는 코스 번호 순(01~13) → 곡 번호와 코스 번호가 같다
  const PL_KEY = (t) => { const i = COURSES.findIndex((c) => DEFAULT_TRACK[c.id] === t.id); return i < 0 ? 99 : i; };
  function plList() { return ['bgm'].concat(TRACKS.slice().sort((a, b) => PL_KEY(a) - PL_KEY(b)).map((t) => t.id)); }
  function plInfo(id) {
    if (id === 'bgm') return { title: BGM_INFO.name, artist: BGM_INFO.by };
    const t = TRACKS.find((x) => x.id === id);
    return { title: t.name, artist: `RUN2RAVE · ${t.bpm} BPM` };
  }
  function renderPlaylist() {
    const now = plNow();
    const row = (id, no, name, sub, bpm) => `
      <li><button data-pl="${id}" aria-pressed="${now === id}" aria-busy="${plLoading === id}" aria-label="${name} ${now === id ? '멈추기' : '재생'}">
        <span class="no">${no}</span>
        <span class="tt"><b>${name}</b><small>${sub}</small></span>
        <span class="bpm">${bpm}</span>
        <i class="pl-ic" aria-hidden="true"></i>
      </button></li>`;
    const items = plList().map((id, i) => {
      if (id === 'bgm') return row('bgm', '00', BGM_INFO.name, `BGM · ${BGM_INFO.by}`, '');
      const t = TRACKS.find((x) => x.id === id), c = COURSES.find((x) => DEFAULT_TRACK[x.id] === id);
      return row(id, String(i).padStart(2, '0'), t.name, `${t.mood}${c ? ' · ' + c.level.split(' ')[0] + ' ' + c.name : ''}`, `${t.bpm}<em>BPM</em>`);
    });
    $('#playlist').innerHTML = items.join('');
    $('#pl-count').textContent = `${TRACKS.length + 1}곡`;
  }
  function bgmOff() { clearInterval(fadeTimer); bgm.pause(); }
  /* 곡 파일을 만드는 동안은 음악 엔진으로 바로 튼다(누르자마자 소리). 파일이 다 되면 같은 자리에서 오디오 태그로 넘긴다 */
  let plLive = null;
  function liveStop() {
    if (!plLive) return;
    plLive = null;
    engine.stop();
    if (engine.master) engine.master.gain.setTargetAtTime(0, engine.now(), 0.06);
  }
  function plStop() {
    liveStop();
    plAudio.pause();
    plMode = null; plLoading = null;
    musicPlay();
  }
  function mediaSession(id) {
    if (!('mediaSession' in navigator)) return;
    const ms = navigator.mediaSession;
    if (!id) { ms.playbackState = 'paused'; return; }
    const i = plInfo(id);
    try {
      ms.metadata = new MediaMetadata({ title: i.title, artist: i.artist, album: 'RUN2RAVE',
        artwork: [{ src: 'assets/svg/brand/symbol.svg', sizes: '512x512', type: 'image/svg+xml' }] });
    } catch (err) { /* 미지원 */ }
    ms.playbackState = 'playing';
  }
  async function plPlay(id) {
    if (id === 'bgm') {
      liveStop();
      plAudio.pause();
      plMode = 'bgm'; plLoading = null;
      bgm.volume = 0.7;
      bgm.play().catch(() => {});
      mediaSession('bgm');
      return renderPlaylist();
    }
    bgmOff();                                   // 테크노를 틀면 배경 음악은 바로 끈다
    plAudio.pause();
    liveStop();
    plMode = id;
    const t = TRACKS.find((x) => x.id === id);
    let from = 0;
    if (!plCache[id]) {
      engine.unlock();
      engine.start(t.bpm, t, { barOffset: ARRANGE.intro, autoTier: true });
      plLive = id;
      mediaSession(id); renderPlaylist();
      await plMake(id);
      if (plMode !== id || plLive !== id) return;   // 만드는 사이 다른 곡을 골랐다
      const loopSec = ARRANGE.cycle * 4 * 60 / t.bpm;
      from = (((engine.now() - engine.startTime) % loopSec) + loopSec) % loopSec;
      liveStop();
    }
    plAudio.src = plCache[id];
    if (from) plAudio.addEventListener('loadedmetadata', () => { plAudio.currentTime = from + 0.05; }, { once: true });
    plAudio.play().catch(() => {});
    mediaSession(id);
    renderPlaylist();
  }
  /* 곡 오디오 만들기 (같은 곡을 두 번 만들지 않는다) */
  const plJobs = {};
  function plMake(id) {
    if (!plJobs[id]) {
      const t = TRACKS.find((x) => x.id === id);
      plJobs[id] = BeatEngine.renderLoop(t, t.bpm).then((blob) => { plCache[id] = URL.createObjectURL(blob); });
    }
    return plJobs[id];
  }
  // RAVE 화면을 열면 쉬는 동안 위에서부터 차례로 미리 만들어 둔다
  let plWarm = false;
  async function plPrefetch() {
    if (plWarm || !(window.OfflineAudioContext || window.webkitOfflineAudioContext)) return;
    plWarm = true;
    for (const id of plList().slice(1, 3)) {          // 한 곡이 약 1분이라 처음 두 곡만 미리 (나머지는 누를 때 만든다)
      await new Promise((r) => (window.requestIdleCallback || setTimeout)(r));
      await plMake(id);
    }
  }
  function plPause() {
    const now = plNow();
    if (now === 'bgm') bgmOff(); else { plAudio.pause(); liveStop(); }
    plMode = 'off'; plLoading = null;
    mediaSession(null);
    renderPlaylist();
  }
  function plSkip(d) {
    const list = plList(), cur = list.indexOf(plNow() || 'bgm');
    plPlay(list[(cur + d + list.length) % list.length]);
  }
  $('#playlist').addEventListener('click', (e) => {
    const b = e.target.closest('[data-pl]');
    if (!b) return;
    e.stopPropagation();
    if (plNow() === b.dataset.pl) plPause(); else plPlay(b.dataset.pl);
  });
  if ('mediaSession' in navigator) {
    const set = (a, f) => { try { navigator.mediaSession.setActionHandler(a, f); } catch (err) { /* 미지원 */ } };
    set('play', () => { const id = plMode && plMode !== 'off' ? plMode : 'bgm'; plPlay(id); });
    set('pause', plPause);
    set('nexttrack', () => plSkip(1));
    set('previoustrack', () => plSkip(-1));
  }
  bgm.addEventListener('play', () => { if (document.body.dataset.screen === 'rave') renderPlaylist(); });
  bgm.addEventListener('pause', () => { if (document.body.dataset.screen === 'rave') renderPlaylist(); });

  function makeTicket() {
    const d = new Date();
    const draw = () => drawTicket($('#ticket'), {
      ...result,
      name: ($('#runner-name').value.trim() || 'RUNNER'),
      date: `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`
    });
    draw();
    // 웹폰트가 늦게 오면 다 받은 뒤 한 번 더 그린다
    if (document.fonts && document.fonts.load) Promise.all(TICKET_FONTS.map((f) => document.fonts.load(f))).then(draw, () => {});
  }

  $('#runner-name').addEventListener('input', () => result && makeTicket());
  $('#save-btn').addEventListener('click', () => {
    try {
      const a = document.createElement('a');
      a.download = `run2rave-ticket-${result.course.venue.id}.png`;
      a.href = $('#ticket').toDataURL('image/png');
      a.click();
    } catch (e) {
      alert('여기서는 이미지를 저장할 수 없어요. GitHub Pages 주소에서 열어 주세요.');
    }
  });
  $('#again-btn').addEventListener('click', (e) => { e.stopPropagation(); openMenu('pass'); });

  /* ---------- 일시정지: 음악 시계를 멈추면 박자도 같이 멈춘다 ---------- */
  function pauseRun() {
    if (!run || run.done || run.paused || !$('#ready').hidden) return;
    if (run.hold) release();
    run.paused = true;
    engine.pause();
    syncPlayBtn();
    openMenu('pause');
  }
  /* 메뉴 팝업: mode 'pause'(가운데 재생 버튼으로 이어 달리기) · 'pass'(레이브 패스의 다시 달리기) */
  function openMenu(mode) {
    const m = $('#menu');
    m.dataset.mode = mode;
    $('#menu-resume').hidden = mode !== 'pause';
    $('#menu-kicker').textContent = mode === 'pause' ? 'PAUSED' : 'RUN AGAIN';
    $('#menu-title').textContent = `${course.level} · ${course.name}`;
    m.hidden = false;
  }
  function closeMenu() { const m = $('#menu'); if (m.contains(document.activeElement)) document.activeElement.blur(); m.hidden = true; }
  $('#menu').addEventListener('pointerdown', (e) => e.stopPropagation());
  $('#menu').addEventListener('click', (e) => { if (e.target.id === 'menu' && $('#menu').dataset.mode === 'pass') closeMenu(); });
  $('#menu-resume').addEventListener('click', (e) => { e.stopPropagation(); closeMenu(); resumeRun(); });
  $('#menu-retry').addEventListener('click', (e) => { e.stopPropagation(); closeMenu(); requestAnimationFrame(() => go('to')); });
  $('#menu-list').addEventListener('click', (e) => { e.stopPropagation(); closeMenu(); requestAnimationFrame(() => go('run')); });
  let resumeTick = null;
  function resumeRun() {
    if (!run || !run.paused) return;
    closeMenu();
    $('#paused').hidden = true;
    let n = 3;
    $('#count').textContent = n;
    clearInterval(resumeTick);
    const tick = resumeTick = setInterval(() => {
      n--;
      if (!run) { clearInterval(tick); return; }
      if (n > 0) { $('#count').textContent = n; return; }
      clearInterval(tick); resumeTick = null;
      $('#count').textContent = '';
      engine.resume().then(() => { if (run) { run.paused = false; run.last = performance.now(); } syncPlayBtn(); });
    }, 450);
  }
  // 오른쪽 아래 버튼: 달리는 중엔 일시정지, 멈췄을 땐 재생
  function syncPlayBtn() {
    const p = !!(run && run.paused);
    $('#pause-btn').classList.toggle('paused', p);
    $('#pause-btn').setAttribute('aria-label', p ? '재생' : '일시정지');
  }
  $('#pause-btn').addEventListener('click', (e) => { e.stopPropagation(); run && run.paused ? resumeRun() : pauseRun(); });

  // 왼쪽 아래 BPM 조절: 2씩, 110~150. 음악 템포와 기준 속도가 같이 바뀐다
  function setBpm(d) {
    const m = music();
    m.bpm = Math.max(110, Math.min(150, m.bpm + d));
    $('#bpm-now').textContent = m.bpm;
    if (!$('#ready').hidden) renderSpeed();
    if (run && !run.done) { run.base = baseKmh(course, m.bpm); if (!$('#ready').hidden) return; engine.setTempo(m.bpm); }
  }
  $('#bpm-down').addEventListener('click', (e) => { e.stopPropagation(); setBpm(-2); });
  $('#bpm-up').addEventListener('click', (e) => { e.stopPropagation(); setBpm(2); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pauseRun(); });

  /* ---------- 입력: 화면 누르기/떼기, Space 누르기/떼기 ---------- */
  $('#start-btn').addEventListener('click', (e) => { e.stopPropagation(); startRun(); });
  $('#to').addEventListener('pointerdown', (e) => {
    if (e.target.closest('.overlay, .nav, .ctl')) return;
    e.preventDefault();
    press();
  });
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  document.addEventListener('keydown', (e) => {
    if (document.body.dataset.screen !== 'to') return;
    if (e.code === 'Escape' || e.code === 'KeyP') { run && run.paused ? resumeRun() : pauseRun(); return; }
    if (e.code !== 'Space' && e.key !== ' ') return;
    if (run && run.paused) return;
    e.preventDefault();
    if (e.repeat) return;
    if (!$('#ready').hidden) startRun(); else press();
  });
  document.addEventListener('keyup', (e) => {
    if (e.code === 'Space' || e.key === ' ') release();
  });

  /* ---------- 유틸 ---------- */
  function pace(kmh) {
    const m = 60 / kmh;
    let mm = Math.floor(m), ss = Math.round((m - mm) * 60);
    if (ss === 60) { mm++; ss = 0; }
    return `${mm}'${String(ss).padStart(2, '0')}"`;
  }

  if (params.has('debug')) window.R2R = { engine, note: (i) => note(i), get map() { return map; }, get run() { return run; }, get course() { return course; } };

  /* 홈 카드: 코스 13곳의 실제 경로를 빠르게 넘기며 그린다. 넘길 때마다 카드 색도 바뀐다 [바탕, 경로, 글자] */
  const HC_LOOKS = [
    ['var(--black)', 'var(--lime)', 'var(--white)'], ['var(--blue)', 'var(--lime)', 'var(--white)'],
    ['var(--pink)', 'var(--black)', 'var(--black)'], ['var(--black)', 'var(--pink)', 'var(--white)'],
    ['var(--green)', 'var(--black)', 'var(--black)'], ['var(--white)', 'var(--blue)', 'var(--black)']
  ];
  function homeCard() {
    let i = 0;
    const show = () => {
      const c = COURSES[i % COURSES.length], r = Route.make(c.route), b = r.bbox, m = Math.max(b.w, b.h) * 0.1;
      const sv = $('#hc-route');
      sv.setAttribute('viewBox', `${b.x - m} ${b.y - m} ${b.w + m * 2} ${b.h + m * 2}`);
      const p = $('#hc-path'); p.setAttribute('d', r.d);
      const s0 = r.pts[0], e = r.pts[r.pts.length - 1];
      // 화면 1px이 지도 몇 단위인지 → 선 굵기·점 크기를 화면 기준으로 (사파리 호환: non-scaling-stroke 안 씀)
      const k = Math.max((b.w + m * 2) / (sv.clientWidth || 300), (b.h + m * 2) / (sv.clientHeight || 118));
      p.style.strokeWidth = 3 * k;
      $('#hc-start').setAttribute('cx', s0.x); $('#hc-start').setAttribute('cy', s0.y); $('#hc-start').setAttribute('r', 4 * k);
      $('#hc-end').setAttribute('cx', e.x); $('#hc-end').setAttribute('cy', e.y); $('#hc-end').setAttribute('r', 6 * k);
      // 실제 길이로 대시를 잡아 그려 나간다
      const L = p.getTotalLength();
      p.style.transition = 'none'; p.style.strokeDasharray = `${L} ${L}`; p.style.strokeDashoffset = String(L);
      p.getBoundingClientRect();
      requestAnimationFrame(() => requestAnimationFrame(() => { p.style.transition = 'stroke-dashoffset .9s cubic-bezier(.5,0,.2,1)'; p.style.strokeDashoffset = '0'; }));
      $('#hc-no').textContent = c.level.split(' ')[0];
      $('#hc-name').textContent = c.name;
      $('#hc-tier').textContent = c.tier.toUpperCase();
      $('#hc-km').textContent = `${c.distanceKm.toFixed(1)} km`;
      $('#hc-up').textContent = `+${c.elevation.gain} m`;
      const look = HC_LOOKS[i % HC_LOOKS.length], card = $('#home-card');
      card.style.setProperty('--hc-bg', look[0]); card.style.setProperty('--c', look[1]); card.style.setProperty('--hc-fg', look[2]);
      sv.classList.remove('draw'); void sv.getBoundingClientRect(); sv.classList.add('draw');
      i++;
    };
    show();
    setInterval(() => { if (document.body.dataset.screen === 'home' && !document.hidden) show(); }, 1700);
  }
  homeCard();

  buildMap();
  selectCourse('easy');
  syncNavBg();
  if (params.get('screen')) go(params.get('screen'));
})();
