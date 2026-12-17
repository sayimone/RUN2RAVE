/* PC(가로 화면) 배경 사진 바꾸기 — 「바꿔요」를 누르면 같은 장소의 다른 사진으로 (js/photos.js의 PHOTO_SETS) */
const PhotoSwap = (() => {
  const API = 'https://commons.wikimedia.org/w/api.php';
  const SKIP = /\b(maps?|logo|aerial|drone|satellite|diagram|floor ?plan|location|seal|emblem|signboard|poster|ticket|menu|panorama)\b|bird'?s.eye|from above|\b1[89]\d\d\b/i;
  const state = {};          // { courseId: { list: [], i: 0, sources: [...], done: false, busy: null } }
  let current = null, layer = 0;
  const $ = (s) => document.querySelector(s);

  function st(id) {
    if (!state[id]) {
      const first = PHOTOS[id];
      state[id] = { list: (PHOTO_SETS[id] || []).slice(), i: 0, sources: [], done: true, busy: null };   // 골라 둔 사진만 (실시간 검색 안 함)
    }
    return state[id];
  }

  const text = (html) => { const d = document.createElement('div'); d.innerHTML = html || ''; return (d.textContent || '').replace(/\s+/g, ' ').trim(); };

  function url(src) {
    const p = new URLSearchParams({
      action: 'query', format: 'json', origin: '*', prop: 'imageinfo',
      iiprop: 'url|size|mime|extmetadata', iiurlwidth: '1280', iiextmetadatafilter: 'Artist|LicenseShortName'
    });
    if (src.cat) { p.set('generator', 'categorymembers'); p.set('gcmtitle', `Category:${src.cat}`); p.set('gcmtype', 'file'); p.set('gcmlimit', '60'); }
    else { p.set('generator', 'search'); p.set('gsrsearch', `${src.q} filetype:bitmap`); p.set('gsrnamespace', '6'); p.set('gsrlimit', '40'); }
    return `${API}?${p}`;
  }

  /* 가로로 넓고 충분히 큰 일반 사진만 */
  function pick(page) {
    const ii = page.imageinfo && page.imageinfo[0];
    if (!ii || !/jpe?g/i.test(ii.mime || '') || SKIP.test(page.title)) return null;
    const r = ii.width / ii.height;
    if (ii.width < 1200 || r < 1.25 || r > 2.4 || !ii.thumburl) return null;
    const m = ii.extmetadata || {};
    return {
      src: ii.thumburl,
      credit: text(m.Artist && m.Artist.value) || 'Wikimedia Commons',
      license: text(m.LicenseShortName && m.LicenseShortName.value) || '',
      page: ii.descriptionurl
    };
  }

  /* 사진이 6장 넘게 모이거나 찾을 곳이 없을 때까지 하나씩 더 찾는다 */
  function more(id) {
    const s = st(id);
    if (s.busy) return s.busy;
    const job = (async () => {
      while (!s.done && s.list.length - s.i < 2) {
        const src = s.sources.shift();
        if (!src) { s.done = true; break; }
        try {
          const res = await fetch(url(src));
          const data = await res.json();
          const pages = Object.values((data.query && data.query.pages) || {}).sort(() => Math.random() - 0.5);
          pages.map(pick).filter(Boolean).forEach((p) => {
            if (!s.list.some((x) => x.src === p.src || x.page === p.page)) s.list.push(p);
          });
        } catch (e) { /* 네트워크가 안 되면 다음 소스로 */ }
        if (s.list.length >= 6 && s.list.length - s.i >= 2) break;
      }
    })();
    s.busy = job;
    job.finally(() => { if (s.busy === job) s.busy = null; });
    return job;
  }

  function preload(p) {
    return new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(p); im.onerror = no; im.src = p.src; });
  }

  /* 두 장을 겹쳐 두고 번갈아 페이드 */
  function paint(p) {
    const a = $('#desk-photo'), b = $('#desk-photo-2');
    const [show, hide] = layer ? [a, b] : [b, a];
    layer = 1 - layer;
    show.style.backgroundImage = `url('${p.src}')`;
    show.classList.add('on'); hide.classList.remove('on');
    $('#desk').classList.add('has-photo');
    const c = $('#desk-credit');
    c.textContent = `${p.credit}${p.license ? ' · ' + p.license : ''} · Wikimedia Commons`;
    c.href = p.page;
  }

  async function show(id) {
    current = id;
    const s = st(id);
    if (!s.list.length) await more(id);
    if (current !== id) return;
    const p = s.list[s.i];
    if (!p) { $('#desk').classList.remove('has-photo'); $('#desk').classList.add('no-photo'); setSwap(false); return; }
    $('#desk').classList.remove('no-photo');
    setSwap(true);
    try { await preload(p); } catch (e) { /* 그래도 그린다 */ }
    if (current === id) paint(p);
    more(id);   // 다음 사진을 미리 찾아 둔다
  }

  async function next() {
    if (!current) return;
    const id = current, s = st(id), btn = $('#photo-swap');
    btn.disabled = true; btn.classList.add('busy');
    if (s.i + 1 >= s.list.length && !s.done) await more(id);
    s.i = s.list.length ? (s.i + 1) % s.list.length : 0;
    const p = s.list[s.i];
    if (p) {
      try { await preload(p); if (current === id) paint(p); }
      catch (e) { s.list.splice(s.i, 1); s.i = Math.max(0, s.i - 1); }   // 안 열리는 사진은 빼고
    }
    btn.disabled = false; btn.classList.remove('busy');
    setSwap(s.list.length > 1 || !s.done);
    more(id);
  }

  function setSwap(on) { $('#desk-swap').hidden = !on; }

  return { show, next };
})();
