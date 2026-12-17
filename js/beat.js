/* 음악 엔진: Web Audio로 테크노 곡(js/tracks.js)을 실시간 합성하고 정확한 시각에 예약한다.
 * 박자 판정은 이 엔진의 시계(ctx.currentTime)를 기준으로 하므로, 일시정지는 시계를 멈추는 방식(suspend)이다.
 *
 * v2 — "리듬게임 BGM"이 아니라 테크노처럼 들리게 고친 점
 *  · 사이드체인 펌핑: 킥이 칠 때마다 베이스·코드·리버브가 숨을 쉬듯 눌렸다 올라온다
 *  · 스윙·셋잇단 폴리리듬·강약: 16분음표가 기계적으로 똑같이 찍히지 않는다
 *  · 마디 단위가 아니라 2·4·8마디 프레이즈와 코드 진행으로 움직인다
 *  · 필터가 곡 구성(인트로→그루브→드롭)을 따라 천천히 열리고, 프레이즈 끝에 덥 딜레이를 던진다
 *  · TFT 리믹스 럼블(시즌 10)·프리즈매틱 투어(시즌 19)식 레이어 단계: 콤보가 쌓이면 곡이 한 단계씩
 *    풍성해지고(티어 0 → 1 → 2), 미스로 콤보가 끊기면 다시 얇아진다. 준비(카운트인)는 잔잔하게, 출발하면 터진다.
 */
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

/* 곡 구성: 인트로 8마디 뒤 32마디(그루브 8 → 드롭 16 → 브레이크 8)를 끝없이 반복한다.
 * 그래서 오래 달려도 같은 한 마디만 도는 느낌이 없다. 게임 노트도 이 구성을 따라간다(브레이크에선 반 박자). */
const ARRANGE = { intro: 8, cycle: 32, groove: 8, drop: 16, brk: 8 };
function sectionOf(bar) {
  if (bar < ARRANGE.intro) return 'intro';
  const c = (bar - ARRANGE.intro) % ARRANGE.cycle;
  return c < ARRANGE.groove ? 'groove' : c < ARRANGE.groove + ARRANGE.drop ? 'drop' : 'break';
}
const cycleBar = (bar) => (bar - ARRANGE.intro) % ARRANGE.cycle;

/* 플레이리스트(자동 재생)용 티어: 그루브 후반부터 한 단계, 드롭 후반과 브레이크는 최고 단계 */
function autoTierOf(sec, cb) {
  if (sec === 'intro') return 0;
  if (sec === 'groove') return cb < 4 ? 0 : 1;
  if (sec === 'drop') return cb < ARRANGE.groove + 8 ? 1 : 2;
  return 2;
}

/* 스텝마다 고정된 '사람 손' 강약(같은 자리면 같은 값이라 루프 이음새가 튀지 않는다) */
const human = (n) => { const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return 0.82 + 0.18 * (x - Math.floor(x)); };

class BeatEngine {
  /* 브레이크에 남기는 레이어(멜로디·가벼운 하이햇), 그루브에서 아껴 두는 레이어(드롭에서 터뜨린다) */
  static BREAK_KEEP = new Set(['pad', 'stab', 'arp', 'blip', 'hoover', 'shaker', 'hat', 'tick', 'ride', 'conga', 'rim']);
  static GROOVE_DROP = new Set(['pad', 'hoover', 'lead']);
  /* 새 악기(_inst): 일렉피아노·레이브 피아노·벨·마림바·오르간·보컬 찹·스트링·콰이어·멜로디카 */
  static INST = new Set(['ep', 'piano', 'bell', 'mallet', 'organ', 'vox', 'strings', 'choir', 'reed']);

  constructor() {
    this.ctx = null;
    this.timer = null;
    this.paused = false;
    this.barOffset = 0;
    this.tierWanted = 0;     // 게임이 콤보에 따라 정한다
    this.curTier = 0;        // 실제로 연주 중인 티어(마디 첫 박에 바뀐다)
    this.autoTier = false;
    this.inBreak = false;
  }

  /* 예전 코드 호환: fever = 티어 2 */
  set fever(v) { this.setTier(v ? 2 : 0); }
  get fever() { return this.tierWanted >= 2; }

  /* 레이어 단계 바꾸기. 올라가는 건 다음 마디 첫 박에(크래시와 함께), 내려가면 그 자리에서 필터가 확 먹먹해졌다가 돌아온다 */
  setTier(n) {
    n = Math.max(0, Math.min(2, n | 0));
    if (n < this.tierWanted && this.ctx && this.timer && !this.inBreak && !this.paused) {
      const t = this.now(), f = this.filter.frequency;
      f.cancelScheduledValues(t);
      f.setValueAtTime(f.value, t);
      f.exponentialRampToValueAtTime(700, t + 0.06);
      f.exponentialRampToValueAtTime(20000, t + this.interval * 2);
    }
    this.tierWanted = n;
  }

  /* 사용자 탭 안에서 호출해야 브라우저가 소리를 허락한다 */
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this._build(new AC());
    }
    if (this.ctx.state === 'suspended' && !this.paused) this.ctx.resume();
  }

  /* 소리 그래프: 악기 → (사이드체인 버스) → 마스터 → 필터 → 컴프 → 출력 */
  _build(c) {
    this.ctx = c;
    this.master = c.createGain();
    this.master.gain.value = 0.7;
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.005; comp.release.value = 0.15;
    this.filter = c.createBiquadFilter();          // 브레이크에서 닫았다가 드롭 직전에 확 여는 마스터 필터
    this.filter.type = 'lowpass'; this.filter.frequency.value = 20000; this.filter.Q.value = 0.7;
    const lim = c.createDynamicsCompressor();      // 마지막 리미터: 찢어지지 않게
    lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.08;
    const soft = c.createWaveShaper(), sc = new Float32Array(2048);   // 소프트 클리퍼: 순간 피크를 둥글게 눌러 0dB를 넘지 않게
    for (let i = 0; i < 2048; i++) { const x = (i / 1024 - 1) * 1.25; sc[i] = Math.tanh(x) * 0.96 / Math.tanh(1.25); }
    soft.curve = sc; soft.oversample = '2x';
    const trim = c.createGain(); trim.gain.value = 0.82;
    this.master.connect(this.filter).connect(comp).connect(lim).connect(trim).connect(soft).connect(c.destination);
    // 사이드체인 버스: 킥이 칠 때 눌린다(베이스·코드·패드·리드와 리버브·딜레이 꼬리가 여기로)
    this.bus = c.createGain();
    this.bus.connect(this.master);
    // 화성 악기 버스: 저역을 깎아 킥·베이스 자리를 비운다
    this.mbus = c.createBiquadFilter(); this.mbus.type = 'highpass'; this.mbus.frequency.value = 150; this.mbus.Q.value = 0.6;
    this.mbus.connect(this.bus);
    // 핑퐁 딜레이(덥 에코가 좌우로 오간다)
    this.delayIn = c.createGain(); this.delayIn.gain.value = 0.45;
    const dhp = c.createBiquadFilter(); dhp.type = 'highpass'; dhp.frequency.value = 350;
    const dlp = c.createBiquadFilter(); dlp.type = 'lowpass'; dlp.frequency.value = 3200;
    this.delay = c.createDelay(2); this.delay2 = c.createDelay(2);
    const fb1 = c.createGain(), fb2 = c.createGain(); fb1.gain.value = 0.42; fb2.gain.value = 0.42;
    const pl = c.createStereoPanner(), pr = c.createStereoPanner(); pl.pan.value = -0.75; pr.pan.value = 0.75;
    this.delayIn.connect(dhp).connect(dlp).connect(this.delay);
    this.delay.connect(pl).connect(this.bus); this.delay.connect(fb1).connect(this.delay2);
    this.delay2.connect(pr).connect(this.bus); this.delay2.connect(fb2).connect(this.delay);
    // 리버브: 짧은 프리딜레이 + 어둡게 사라지는 꼬리, 저역은 깎는다
    this.verb = c.createConvolver();
    this.verb.buffer = this._impulse(2.8);
    this.verbIn = c.createGain(); this.verbIn.gain.value = 0.35;
    const vhp = c.createBiquadFilter(); vhp.type = 'highpass'; vhp.frequency.value = 220;
    this.verbIn.connect(vhp).connect(this.verb).connect(this.bus);
    this._pans = {};
    this.noise = this._makeNoise();
    // 드라이브(디스토션)
    this.drive = c.createWaveShaper();
    const curve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; curve[i] = Math.tanh(x * 4); }
    this.drive.curve = curve;
    const dg = c.createGain(); dg.gain.value = 0.55;
    this.drive.connect(dg).connect(this.master);
    // 베이스용 드라이브: 휴대폰 스피커에서도 베이스가 들리도록 배음을 만든다(사이드체인을 탄다)
    this.bdrive = c.createWaveShaper();
    const bc = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; bc[i] = Math.tanh(x * 2.2); }
    this.bdrive.curve = bc;
    const bg = c.createGain(); bg.gain.value = 0.8;
    this.bdrive.connect(bg).connect(this.bus);
  }

  /* 곡을 끊김 없는 루프 오디오로 미리 만든다(오디오 태그로 틀면 화면이 꺼져도 재생된다).
   * arrange=true면 인트로 뒤 한 사이클(32마디: 그루브·드롭·브레이크)을 통째로 만든다(약 1분, loop로 계속 반복).
   * 티어는 사이클 안에서 저절로 올라간다(autoTier). 끝에서 넘친 리버브·딜레이 꼬리는 앞쪽에 겹쳐 더해서 이음새가 들리지 않게 한다. */
  static async renderLoop(track, bpm, bars = ARRANGE.cycle, arrange = true) {
    const sr = 32000, loopSec = bars * 4 * 60 / bpm, tail = 3;
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const off = new OAC(2, Math.ceil((loopSec + tail) * sr), sr);
    const e = new BeatEngine();
    e._build(off);
    e.interval = 60 / bpm; e.countIn = 0; e.preview = !arrange; e.track = track;
    e.autoTier = arrange;
    e.master.gain.value = 0.7 * (track.gain || 1);
    e.barOffset = arrange ? ARRANGE.intro : 0;
    e.delay.delayTime.value = e.delay2.delayTime.value = e.interval * 0.75;
    e.startTime = 0; e.nextStep = 0;
    e.now = () => loopSec - 0.13;
    e._schedule();
    const buf = await off.startRendering();
    const n = Math.round(loopSec * sr);
    const chs = [0, 1].map((ch) => {
      const d = buf.getChannelData(ch), out = d.slice(0, n);
      for (let i = n; i < d.length; i++) out[i - n] += d[i];
      return out;
    });
    return BeatEngine.wav(chs, sr);
  }

  static wav(chs, sr) {
    const n = chs[0].length, data = new DataView(new ArrayBuffer(44 + n * 4));
    const str = (o, t) => { for (let i = 0; i < t.length; i++) data.setUint8(o + i, t.charCodeAt(i)); };
    str(0, 'RIFF'); data.setUint32(4, 36 + n * 4, true); str(8, 'WAVEfmt ');
    data.setUint32(16, 16, true); data.setUint16(20, 1, true); data.setUint16(22, 2, true);
    data.setUint32(24, sr, true); data.setUint32(28, sr * 4, true); data.setUint16(32, 4, true); data.setUint16(34, 16, true);
    str(36, 'data'); data.setUint32(40, n * 4, true);
    let o = 44;
    for (let i = 0; i < n; i++) for (let c = 0; c < 2; c++) { const v = Math.max(-1, Math.min(1, chs[c][i])); data.setInt16(o, v < 0 ? v * 0x8000 : v * 0x7fff, true); o += 2; }
    return new Blob([data], { type: 'audio/wav' });
  }

  now() { return this.ctx ? this.ctx.currentTime : performance.now() / 1000; }

  /* 소리가 실제로 귀에 닿는 지연 */
  latency() {
    if (!this.ctx) return 0;
    return (this.ctx.outputLatency || 0) + (this.ctx.baseLatency || 0) * 0.5;
  }

  /* opts: countIn(박), preview(모든 레이어 바로), barOffset, autoTier(플레이리스트) */
  start(bpm, track, opts = {}) {
    this.stop();
    this.unlock();
    this.paused = false;
    if (this.ctx.state === 'suspended') this.ctx.resume();
    this.interval = 60 / bpm;
    this.countIn = opts.countIn || 0;
    this.preview = !!opts.preview;
    this.autoTier = !!opts.autoTier;
    this.track = track;
    this.tierWanted = 0; this.curTier = this.preview ? 2 : 0; this.inBreak = false; this._lastBass = 0;
    this.delay.delayTime.value = this.delay2.delayTime.value = this.interval * 0.75;   // 점8분 핑퐁
    this.barOffset = opts.barOffset || 0;              // 플레이리스트는 인트로를 건너뛰고 곡 구성부터
    const t = this.now();
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setValueAtTime(0.7 * (track.gain || 1), t);   // 곡마다 체감 음량을 맞춘다
    this.bus.gain.cancelScheduledValues(t);
    this.bus.gain.setValueAtTime(1, t);
    this.filter.frequency.cancelScheduledValues(t);
    this.filter.frequency.setValueAtTime(20000, t);
    this.startTime = t + 0.15;
    this.nextStep = 0;           // 16분음표 단위
    this._schedule();
    this.timer = setInterval(() => this._schedule(), 25);
  }

  stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  pause() {
    if (!this.ctx || this.paused) return;
    this.paused = true;
    this.ctx.suspend();
  }

  resume() {
    if (!this.ctx || !this.paused) return Promise.resolve();
    this.paused = false;
    return this.ctx.resume();
  }

  /* 연주 중에 템포 바꾸기: 다음에 칠 16분음표 자리는 그대로 두고, 그 뒤부터 새 간격으로 */
  setTempo(bpm) {
    if (!this.ctx || !this.interval) return;
    const next = this.startTime + this.nextStep * this.interval / 4;
    this.interval = 60 / bpm;
    this.startTime = next - this.nextStep * this.interval / 4;
    this.delay.delayTime.setTargetAtTime(this.interval * 0.75, this.now(), 0.05);
    this.delay2.delayTime.setTargetAtTime(this.interval * 0.75, this.now(), 0.05);
  }

  beatTime(i) { return this.startTime + i * this.interval; }

  /* i번째 박이 곡의 어느 부분인지 (게임 노트 차트가 쓴다) */
  sectionAtBeat(i) {
    if (this.preview || i < this.countIn) return 'drop';
    return sectionOf(Math.floor((i - this.countIn) / 4) + this.barOffset);
  }

  /* 곡 데이터(kit + layers)를 레이어 목록 하나로 정리해 둔다 */
  static layersOf(T) {
    if (T._L) return T._L;
    const L = [];
    for (const k in T.kit || {}) {
      const v = T.kit[k];
      L.push(typeof v === 'string' ? { kind: 'drum', name: k, p: v } : { kind: 'drum', name: k, ...v });
    }
    for (const l of T.layers || []) L.push(l);
    return (T._L = L);
  }

  /* 레이어를 이 마디에 칠지: 티어 → 인트로(enter대로 쌓기) → 구성(그루브·드롭·브레이크) */
  _on(l, bar, sec) {
    if ((l.tier || 0) > this.curTier) return false;
    if (l.sec) {                                   // 특정 구간에만 나오는 레이어(예: 브레이크 멜로디)
      if (this.preview) return l.sec.includes('drop');
      if (sec === 'intro') return l.sec.includes('intro') && bar >= (l.enter || 0);
      return l.sec.includes(sec);
    }
    if (this.preview) return true;
    const name = l.kind === 'drum' ? l.name : l.kind;
    if (sec === 'intro') return bar >= (l.enter || 0);
    if (sec === 'break') return BeatEngine.BREAK_KEEP.has(name);
    if (sec === 'groove') return !BeatEngine.GROOVE_DROP.has(name);
    return true;
  }

  /* 지금 코드: prog = { len(마디), roots(루트 이동, 반음), chords(구성음) } */
  _chord(lb) {
    const P = this.track.prog;
    if (!P) return { root: 0, tones: [0, 3, 7, 10] };
    const i = Math.floor(lb / P.len) % P.roots.length;
    const r = P.roots[i];
    return { root: r, tones: P.chords[i % P.chords.length].map((x) => x + r) };
  }

  /* 코드 구성음을 center 근처 한 옥타브 안으로 모은다(보이스 리딩: 코드가 바뀌어도 뚝뚝 튀지 않게) */
  _voice(tones, center) {
    return tones.map((x) => { let m = this.track.root + x; while (m < center - 6) m += 12; while (m >= center + 6) m -= 12; return m; }).sort((a, b) => a - b);
  }

  /* 곡 구성에 따른 밝기(0~1): 필터가 인트로→그루브→드롭으로 갈수록 열린다. 티어가 오르면 더 밝아진다 */
  _bright(sec, lb, s, tier) {
    let b;
    if (this.preview) b = 0.85;
    else if (sec === 'intro') b = 0.2 + 0.45 * (lb + s / 16) / ARRANGE.intro;
    else if (sec === 'groove') b = 0.45 + 0.25 * (lb + s / 16) / ARRANGE.groove;
    else if (sec === 'drop') b = 0.65 + 0.3 * (lb - ARRANGE.groove + s / 16) / ARRANGE.drop;
    else b = 0.4;
    return Math.min(1, b + tier * 0.08);
  }

  /* 마디 첫 박: 티어 바꾸기, 섹션 크래시 */
  _barStart(t, bar, sec, cb) {
    this.inBreak = sec === 'break';
    let want = this.preview ? 2 : this.autoTier ? autoTierOf(sec, cb) : this.tierWanted;
    if (!this.preview && !this.autoTier && sec === 'drop' && cb >= ARRANGE.groove + 8) want = Math.max(want, 1);   // 드롭 후반은 최소 한 단계
    const up = want > this.curTier;
    this.curTier = want;
    const sectionHit = !this.preview && (cb === 0 || cb === ARRANGE.groove || bar === ARRANGE.intro);
    if (sectionHit || (up && sec !== 'break')) this._crash(t);
  }

  _schedule() {
    if (!this.ctx || this.paused) return;
    const ahead = this.now() + 0.12;
    const step = this.interval / 4;
    const T = this.track, LAY = BeatEngine.layersOf(T);
    while (this.startTime + this.nextStep * step < ahead) {
      const n = this.nextStep++;
      const beat = Math.floor(n / 4);
      const t0 = this.startTime + n * step;
      if (beat < this.countIn) { this._countIn(t0, n, beat); continue; }
      const s = n % 16;
      const t = t0 + (s % 2 ? (T.swing || 0) * step : 0);      // 스윙: 뒤 16분음표를 살짝 늦게
      const bar = Math.floor((beat - this.countIn) / 4) + this.barOffset;
      const sec = this.preview ? 'drop' : sectionOf(bar);
      const cb = sec === 'intro' ? -1 : cycleBar(bar);
      const lb = this.preview || sec === 'intro' ? bar : cb;      // 패턴·코드 진행용 마디 번호
      const pos = lb * 16 + s;                                    // 패턴 안 위치(2·4마디 패턴, 3·5·7스텝 폴리리듬)
      if (s === 0) this._barStart(t0, bar, sec, cb);
      if (this.countIn && beat === this.countIn && s === 0) this._crash(t0);   // 출발!
      const tier = this.curTier;
      const bright = this._bright(sec, lb, s, tier);
      const ch = this._chord(lb);
      this._chRoot = ch.root;
      const hit = (p) => !!p && p[pos % p.length] === 'x';
      const thr = !this.preview && lb % 8 === 7 && s >= 10;      // 8마디 프레이즈 끝: 덥 딜레이 던지기
      const vel = human(pos);

      // 8마디마다 마지막 박에 필인(16마디마다는 스네어 롤), 4마디마다 작은 변주
      const fill = !this.preview && sec !== 'break' && (bar + 1) % 8 === 0 && s >= 12;
      const mini = !this.preview && sec !== 'break' && sec !== 'intro' && (bar + 1) % 4 === 0 && (bar + 1) % 8 !== 0;
      if (sec === 'break') this._breakFx(t0, s, cb, step);
      else if (!fill || s < 12) { if (hit(T.kick)) this._kick(t0, T.kickType); }
      if (fill) this._fill(t, s, (bar + 1) % 16 === 0);
      if (mini && s === 14) this._hat(t, 0.08, 0.16);

      for (const l of LAY) {
        if (!this._on(l, bar, sec)) continue;
        switch (l.kind) {
          case 'drum':
            if (hit(l.p)) this._drum(l.name, t, s, T, vel * (l.vol || 1), l);
            break;
          case 'bass': {
            const v = l.notes[pos % l.notes.length];
            if (v === null || v === undefined) break;
            this._bass(t, mtof(T.root + ch.root + v + (l.oct || 0)), step * (l.len || 1), l, hit(l.accent), hit(l.slide), bright, vel);
            break;
          }
          case 'stab':
            if (!hit(l.p)) break;
            if (BeatEngine.INST.has(l.wave)) this._inst(t, this._voice(ch.tones, T.root + 27 + (l.oct || 0)).map(mtof), step * (l.len || 1), l, bright, thr);
            else this._stab(t, this._voice(ch.tones, T.root + 27 + (l.oct || 0)).map(mtof), step * (l.len || 1), this._cut(l, bright, 500, 3000), thr);
            break;
          case 'pad': {
            const plen = (T.prog && T.prog.len) || 2;
            if (s !== 0 || lb % plen !== 0) break;
            const fs = this._voice(ch.tones, T.root + 27 + (l.oct || 0)).map(mtof), plenSec = this.interval * 4 * plen;
            if (BeatEngine.INST.has(l.wave)) this._inst(t, fs, plenSec * 0.96, l, bright, false);
            else this._pad(t, fs, plenSec, this._cut(l, bright, 500, 1800));
            break;
          }
          case 'arp': {
            const d = l.deg[pos % l.deg.length];
            if (d === null || d === undefined) break;
            const tones = ch.tones.slice().sort((a, b) => a - b), k = tones.length;
            const m = T.root + 24 + (l.oct || 0) + tones[d % k] + 12 * Math.floor(d / k);
            if (BeatEngine.INST.has(l.wave)) this._inst(t, [mtof(m)], step * (l.len || 1), l, bright, thr, vel);
            else this._lead(t, mtof(m), step * (l.len || 1), l, bright, thr, vel);
            break;
          }
          case 'lead': {
            const v = l.notes[pos % l.notes.length];
            if (v === null || v === undefined) break;
            let len = l.len || 1;
            if (l.legato) { len = 1; while (len < 8 && l.notes[(pos + len) % l.notes.length] == null) len++; len *= 0.92; }
            if (BeatEngine.INST.has(l.wave)) this._inst(t, [mtof(T.root + 24 + (l.oct || 0) + v)], step * len, l, bright, thr);
            else this._lead(t, mtof(T.root + 24 + (l.oct || 0) + v), step * len, l, bright, thr, 1);
            break;
          }
          case 'blip': {
            const v = l.notes[pos % l.notes.length];
            if (v !== null && v !== undefined) this._blip(t, mtof(T.root + 24 + v), (l.vol || 0.12) * vel, thr);
            break;
          }
          case 'hoover':
            if (hit(l.p)) this._hoover(t, this._voice(ch.tones, T.root + 22).map(mtof), step * (l.len || 4));
            break;
          case 'riser':
            if (s === 0 && bar % l.every === l.every - 1) this._riser(t0, this.interval * 4);
            break;
        }
      }
    }
  }

  _cut(l, b, lo, hi) {
    const c = l.cut || [lo, hi];
    return c[0] * Math.pow(c[1] / c[0], b);
  }

  /* ---------- 구성용 효과 ---------- */
  /* 카운트인(준비): 금속 틱으로 박을 세고, 첫 코드가 필터에 갇힌 채 부풀며, 마지막 박은 스네어 롤로 출발을 당긴다 */
  _countIn(t, n, beat) {
    const last = beat === this.countIn - 1;
    if (n % 4 === 0) { this._hat(t, last ? 0.1 : 0.07, 0.05); this._kick(t, 'muffled'); }   // 박을 세는 낮은 킥 + 하이햇
    if (n === 0) {
      const len = this.interval * this.countIn;
      this._riser(t, len);
      this._pad(t, this._voice(this._chord(0).tones, this.track.root + 27).map(mtof), len, 700);
    }
    if (last && n % 4 >= 1) this._snare(t, 0.3 + (n % 4) * 0.15);
  }

  /* 브레이크: 킥·베이스를 빼고 필터를 닫았다가, 마지막 두 마디에 스네어 롤 + 라이저 + 필터를 열며 드롭으로 */
  _breakFx(t, s, cb, step) {
    const k = cb - (ARRANGE.groove + ARRANGE.drop);      // 브레이크 안에서 몇 번째 마디(0~7)
    const len = ARRANGE.brk;
    if (s === 0 && k === 0) {
      this.filter.frequency.cancelScheduledValues(t);
      this.filter.frequency.setValueAtTime(20000, t);
      this.filter.frequency.exponentialRampToValueAtTime(1600, t + step * 8);
    }
    if (s === 0 && k === len - 2) {
      this.filter.frequency.setValueAtTime(1600, t);
      this.filter.frequency.exponentialRampToValueAtTime(18000, t + step * 32);
      this._riser(t, step * 32);
    }
    if (k === len - 2 && s % 4 === 0) this._snare(t, 0.4 + s / 40);
    if (k === len - 1 && (s < 8 ? s % 2 === 0 : true)) this._snare(t, 0.6 + s / 30);
    if (k < len - 2 && k % 2 === 1 && s === 0) this._kick(t, 'muffled');   // 숨 쉬듯 두 마디에 한 번 낮은 킥
  }

  _fill(t, s, roll) {
    if (roll) { this._snare(t, 0.4 + (s - 12) * 0.18); return; }          // 16분 스네어 롤
    if (s === 12 || s === 14) this._tom(t, 120);
    if (s === 13) this._tom(t, 96);
    if (s === 15) this._snare(t, 0.9);
  }

  _crash(t) {
    this._noise(t, 'highpass', 5200, 0.6, 0.16, 1.4, 0, true);
    this._noise(t, 'bandpass', 9000, 0.8, 0.08, 0.9);
  }

  /* 사이드체인: 킥 순간 버스를 눌렀다가 박 사이에 다시 올린다 */
  _pump(t) {
    const d = this.track && this.track.pump !== undefined ? this.track.pump : 0.5;
    if (!d) return;
    const g = this.bus.gain;
    g.setTargetAtTime(1 - d, t, 0.004);
    g.setTargetAtTime(1, t + 0.05, this.interval * 0.17);
  }

  /* ---------- 악기 ---------- */
  _env(g, t, peak, a, d) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }

  /* 킥 종류: 곡마다 다른 킥. 몸통(사인) + 노크(작은 스피커에서도 들리는 중역) + 클릭 */
  /* 킥 꼬리 음정: 곡의 으뜸음을 40~60Hz로 접는다(요즘 테크노처럼 킥·럼블을 키에 맞춘다) */
  _tuned(midi) { let f = mtof(midi); while (f > 60) f /= 2; while (f < 40) f *= 2; return f; }
  _kick(t, type = 'punch') {
    this._pump(t);
    const tf = this.track ? this._tuned(this.track.root) : 45;
    if (type === 'industrial') return this._kickHard(t, false, tf);
    if (type === 'crush') return this._kickHard(t, true, tf);
    const K = {
      deep:    { f0: 125, f1: 40, sw: 0.11, dec: 0.5, knock: 0.25, click: 0.08 },
      punch:   { f0: 160, f1: 46, sw: 0.1, dec: 0.36, knock: 0.32, click: 0.14 },
      hard:    { f0: 200, f1: 46, sw: 0.1, dec: 0.3, drive: true, knock: 0.2, click: 0.16 },
      tight:   { f0: 320, f1: 60, sw: 0.04, dec: 0.2, knock: 0.25, click: 0.24 },
      muffled: { f0: 115, f1: 40, sw: 0.1, dec: 0.46, lp: 170, knock: 0.12 },
      gabber:  { f0: 320, f1: 56, sw: 0.07, dec: 0.33, drive: true, gain: 2.1, click: 0.2 },
      dusty:   { f0: 105, f1: 44, sw: 0.13, dec: 0.4, lp: 900, knock: 0.16, click: 0.03 },          // 둥글고 먹먹한 딥하우스 킥
      nine:    { f0: 200, f1: 50, sw: 0.06, dec: 0.42, knock: 0.3, click: 0.22 },                        // 909: 짧고 단단한 어택
      rave:    { f0: 260, f1: 50, sw: 0.08, dec: 0.38, drive: true, gain: 1.4, knock: 0.2, click: 0.18 },   // 요즘 하드 테크노: 단단하고 살짝 찌그러진
      garage:  { f0: 180, f1: 48, sw: 0.07, dec: 0.27, lp: 2600, knock: 0.24, click: 0.1 },               // UK 개러지: 짧고 동그란 킥(2스텝)
      electro: { f0: 150, f1: 42, sw: 0.15, dec: 0.6,  knock: 0.16, click: 0.09 },                        // 일렉트로·브레이크: 길게 우는 808 붐
      poptek:  { f0: 290, f1: 50, sw: 0.06, dec: 0.34, drive: true, gain: 1.25, knock: 0.32, click: 0.24 }   // 팝 테크노: 밝고 탄탄한 어택
    }[type] || {};
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(K.f0, t);
    o.frequency.exponentialRampToValueAtTime(type === 'muffled' ? K.f1 : tf, t + K.sw);
    g.gain.setValueAtTime(K.gain || 1, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + K.dec);
    let node = o;
    if (K.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = K.lp; node = o.connect(f); }
    node.connect(g).connect(K.drive ? this.drive : this.master);
    o.start(t); o.stop(t + K.dec + 0.02);
    if (K.knock) {
      const k = c.createOscillator(), kg = c.createGain();
      k.type = 'triangle'; k.frequency.setValueAtTime(220, t); k.frequency.exponentialRampToValueAtTime(130, t + 0.04);
      kg.gain.setValueAtTime(K.knock, t); kg.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      k.connect(kg).connect(this.master); k.start(t); k.stop(t + 0.06);
    }
    if (K.click) this._noise(t, 'highpass', 3500, 0.7, K.click, 0.008);
  }

  /* 드럼은 좌우에 나눠 앉힌다(가운데는 킥·스네어·클랩·베이스) */
  static PAN = { hat: 0.22, ohat: -0.18, shaker: 0.35, crispy: -0.28, tick: 0.3, mohat: -0.12, ride: 0.32,
    conga: -0.4, rim: 0.38, tom: -0.25, metal: 0.42, perc: -0.35 };
  get out() { return this._dst || this.master; }
  _panBus(v) {
    if (!v) return null;
    if (!this._pans[v]) { const p = this.ctx.createStereoPanner(); p.pan.value = v; p.connect(this.master); this._pans[v] = p; }
    return this._pans[v];
  }
  /* 화성 악기 한 음을 좌우로 벌린다 */
  _sp(node, pan, dest) {
    const p = this.ctx.createStereoPanner(); p.pan.value = pan; node.connect(p).connect(dest); return p;
  }

  /* 드럼 키트: 이름 → 소리. v = 강약 */
  _drum(k, t, s, T, v = 1, l = {}) {
    this._dst = this._panBus(l.pan !== undefined ? l.pan : BeatEngine.PAN[k]);
    try { return this._drum0(k, t, s, T, v, l); } finally { this._dst = null; }
  }
  _drum0(k, t, s, T, v = 1, l = {}) {
    switch (k) {
      case 'hat': return this._hat(t, (s % 4 === 2 ? 0.075 : s % 2 ? 0.035 : 0.05) * v, l.dec || 0.035, l.f);
      case 'ohat': return this._hat(t, 0.09 * v, l.dec || 0.16, l.f);
      case 'hallclap': this._clap(t); return this._noise(t, 'bandpass', 1300, 0.7, 0.1, 0.5, 0.01, true);   // 넓은 홀 꼬리
      case 'tclap': return this._noise(t, 'bandpass', 1900, 1.4, 0.32 * v, 0.07);
      case 'dubsnare': return this._dubSnare(t);
      case 'raveclap': this._clap(t); return this._snare(t, 0.55);
      case 'ukclap': this._noise(t, 'bandpass', 2400, 1.4, 0.26 * v, 0.07, 0, true); return this._snare(t, 0.32 * v);   // 개러지: 바삭한 클랩 + 스네어 크랙
      case 'eclap': [0, 0.009, 0.019, 0.03].forEach((d, i) => this._noise(t + d, 'bandpass', 1050, 1.1, (i < 3 ? 0.18 : 0.28) * v, i < 3 ? 0.012 : 0.14, 0, i === 3)); return;   // 808 클랩: 네 번 튀는 노이즈
      case 'popclap': this._clap(t); this._snare(t, 0.6 * v); return this._noise(t, 'highpass', 4200, 0.7, 0.14 * v, 0.22, 0, true);   // 팝 테크노: 크고 넓은 겹친 클랩
      case 'clave': return this._clave(t, v);
      case 'tamb': return this._tamb(t, v);
      case 'shaker': return this._noise(t, 'bandpass', 6200, 1.2, (s % 2 ? 0.07 : 0.04) * v, 0.06, 0.012);
      case 'crispy': return this._noise(t, 'highpass', 11000, 0.7, (s % 4 === 2 ? 0.12 : 0.06) * v, 0.02);
      case 'tick': return this._metalHat(t, 0.03, (s % 4 === 2 ? 0.06 : 0.032) * v);
      case 'mohat': return this._metalHat(t, 0.16, 0.07 * v);
      case 'ride': return this._ride(t, v);
      case 'clap': return this._clap(t);
      case 'snap': return this._noise(t, 'bandpass', 2600, 2.2, 0.34 * v, 0.05, 0, true);
      case 'snare': return this._snare(t, v);
      case 'burst': return this._burst(t);
      case 'rim': return this._rim(t, 1750, v);
      case 'tom': return this._tom(t, s < 8 ? 110 : 82);
      case 'conga': return this._conga(t, s % 8 < 4 ? 330 : 250, v);
      case 'cowbell': return this._cowbell(t);
      case 'metal': return this._metal(t, v);
      case 'rumble': return this._rumble(t, T.rumbleVol, this._tuned(T.root + (this._chRoot || 0)));
    }
  }

  _noise(t, type, freq, q, vol, len, attack = 0, verb = false) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; f.type = type; f.frequency.value = freq; f.Q.value = q;
    if (attack) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); }
    else g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + attack + len);
    s.connect(f).connect(g); g.connect(this.out); if (verb) g.connect(this.verbIn);
    s.start(t, Math.random() * 0.1); s.stop(t + attack + len + 0.02);
  }

  /* 금속 하이햇: 노이즈가 주, 808 사각파 배음은 살짝만(종소리처럼 울리지 않게) */
  _metalHat(t, len, vol) {
    const c = this.ctx, f = c.createBiquadFilter(), g = c.createGain(), mg = c.createGain();
    f.type = 'highpass'; f.frequency.value = 9000;
    g.gain.setValueAtTime(vol * 0.35, t); g.gain.exponentialRampToValueAtTime(0.001, t + len * 0.7);
    f.connect(g).connect(this.out);
    [2, 3, 4.16, 5.43, 6.79, 8.21].forEach((r) => { const o = c.createOscillator(); o.type = 'square'; o.frequency.value = 330 * r; o.connect(f); o.start(t); o.stop(t + len + 0.02); });
    this._noise(t, 'highpass', 8000, 0.7, vol * 1.1, len);
  }

  _snare(t, v = 1) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(240, t); o.frequency.exponentialRampToValueAtTime(180, t + 0.05);
    g.gain.setValueAtTime(0.22 * v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    o.connect(g).connect(this.out); o.start(t); o.stop(t + 0.12);
    this._noise(t, 'highpass', 1600, 0.7, 0.2 * v, 0.16, 0, true);
  }

  /* 거칠게 찌그러진 노이즈 타격(인더스트리얼 클랩 자리) */
  _burst(t) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; f.type = 'bandpass'; f.frequency.value = 1100; f.Q.value = 0.9;
    g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    s.connect(f).connect(g); g.connect(this.drive); g.connect(this.verbIn);
    s.start(t); s.stop(t + 0.24);
  }

  _conga(t, freq, v = 1) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(freq * 1.25, t); o.frequency.exponentialRampToValueAtTime(freq, t + 0.03);
    g.gain.setValueAtTime(0.26 * v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    o.connect(g); g.connect(this.master); g.connect(this.delayIn);
    o.start(t); o.stop(t + 0.22);
  }

  _cowbell(t) {
    const c = this.ctx, f = c.createBiquadFilter(), g = c.createGain();
    f.type = 'bandpass'; f.frequency.value = 800; f.Q.value = 1.5;
    g.gain.setValueAtTime(0.14, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    [540, 800].forEach((fr) => { const o = c.createOscillator(); o.type = 'square'; o.frequency.value = fr; o.connect(f); o.start(t); o.stop(t + 0.2); });
    f.connect(g); g.connect(this.master); g.connect(this.delayIn);
  }

  /* 창고 레이브 킥: 높은 데서 확 떨어지는 몸통 + 짧은 어택, 디스토션 */
  _kickHard(t, crush, tf = 42) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    const end = crush ? 0.3 : 0.26;           // 요즘 하드 테크노 킥: 꼬리는 짧게, 펀치는 중역에서(서브는 럼블이 맡는다)
    o.frequency.setValueAtTime(crush ? 300 : 250, t);
    o.frequency.exponentialRampToValueAtTime(tf, t + (crush ? 0.07 : 0.06));
    g.gain.setValueAtTime(crush ? 1.15 : 1.0, t);
    g.gain.setValueAtTime(0.8, t + 0.07);
    g.gain.exponentialRampToValueAtTime(0.001, t + end);
    o.connect(g).connect(this.drive);
    o.start(t); o.stop(t + end + 0.03);
    const s = c.createBufferSource(), hp = c.createBiquadFilter(), ng = c.createGain();
    s.buffer = this.noise; hp.type = 'highpass'; hp.frequency.value = 2500;
    ng.gain.setValueAtTime(0.35, t); ng.gain.exponentialRampToValueAtTime(0.001, t + 0.012);
    s.connect(hp).connect(ng).connect(this.master);
    s.start(t); s.stop(t + 0.02);
  }

  /* 럼블: 킥 뒤를 채우는 낮은 울림. 곡 키(지금 코드 루트)에 맞춰 울리고, 리버브에 젖은 듯 부드럽게 */
  _rumble(t, vol = 0.24, freq = 44) {
    const c = this.ctx, o = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
    o.type = 'sine'; o.frequency.value = freq; o2.type = 'triangle'; o2.frequency.value = freq * 2;
    const g2 = c.createGain(); g2.gain.value = 0.25;
    f.type = 'lowpass'; f.frequency.value = 220; f.Q.value = 1.5;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.025);
    g.gain.exponentialRampToValueAtTime(0.0001, t + this.interval * 0.24);
    o.connect(f); o2.connect(g2).connect(f); f.connect(g); g.connect(this.bdrive);
    [o, o2].forEach((x) => { x.start(t); x.stop(t + this.interval * 0.26); });
  }

  _hat(t, vol, len, freq = 7500) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise;
    f.type = 'highpass'; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    s.connect(f).connect(g).connect(this.out);
    s.start(t, Math.random() * 0.1); s.stop(t + len + 0.02);
  }

  _ride(t, v = 1) {
    this._noise(t, 'bandpass', 7500, 0.8, 0.05 * v, 0.3);
    const c = this.ctx, g = c.createGain(), f = c.createBiquadFilter();
    f.type = 'highpass'; f.frequency.value = 5000;
    g.gain.setValueAtTime(0.012 * v, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    f.connect(g).connect(this.out);
    [2, 3, 4.16, 5.43, 6.79, 8.21].forEach((r) => {
      const o = c.createOscillator(); o.type = 'square'; o.frequency.value = 400 * r;
      o.connect(f); o.start(t); o.stop(t + 0.36);
    });
  }

  _clap(t) {
    const c = this.ctx, f = c.createBiquadFilter(), g = c.createGain(), s = c.createBufferSource();
    f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 0.8;
    g.gain.setValueAtTime(0.0001, t);
    [0, 0.012, 0.024].forEach((d) => g.gain.setValueAtTime(0.32, t + d));
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    s.buffer = this.noise;
    s.connect(f).connect(g); g.connect(this.out); g.connect(this.verbIn);
    s.start(t); s.stop(t + 0.2);
  }

  /* 림: 나무를 친 듯한 짧은 '톡' (높은 사인 '팅' 대신) */
  _rim(t, freq = 1750, v = 1) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(freq * 0.55, t); o.frequency.exponentialRampToValueAtTime(freq * 0.4, t + 0.02);
    g.gain.setValueAtTime(0.14 * v, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
    o.connect(g); g.connect(this.out); g.connect(this.delayIn);
    o.start(t); o.stop(t + 0.045);
    this._noise(t, 'bandpass', 2200, 2, 0.12 * v, 0.02);
  }

  _tom(t, freq) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(freq * 1.6, t);
    o.frequency.exponentialRampToValueAtTime(freq, t + 0.08);
    g.gain.setValueAtTime(0.32, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    o.connect(g); g.connect(this.out); g.connect(this.verbIn);
    o.start(t); o.stop(t + 0.26);
  }

  /* 인더스트리얼 퍼커션: 철판을 긁은 듯한 노이즈 타격(음정 없는) */
  _metal(t, v = 1) {
    this._noise(t, 'bandpass', 3400, 6, 0.3 * v, 0.06);
    this._noise(t, 'highpass', 6000, 0.7, 0.06 * v, 0.03);
  }

  /* 노이즈가 한 마디 동안 차오르는 빌드업 */
  _riser(t, len) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; s.loop = true;
    f.type = 'bandpass'; f.Q.value = 2;
    f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(9000, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.14, t + len * 0.95);
    g.gain.linearRampToValueAtTime(0.0001, t + len);
    s.connect(f).connect(g); g.connect(this.master); g.connect(this.verbIn);
    s.start(t); s.stop(t + len + 0.02);
  }

  /* 후버: 두껍게 디튠된 톱니파가 아래로 꺾이는 레이브 신스 */
  _hoover(t, freqs, len) {
    const c = this.ctx, g = c.createGain(), f = c.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.setValueAtTime(3600, t); f.frequency.exponentialRampToValueAtTime(900, t + len + 0.1);
    this._env(g, t, 0.05, 0.01, len + 0.1);
    freqs.forEach((fr) => [-28, -9, 9, 28].forEach((dt) => {
      const o = c.createOscillator(); o.type = 'sawtooth'; o.detune.value = dt;
      o.frequency.setValueAtTime(fr * 1.12, t); o.frequency.exponentialRampToValueAtTime(fr, t + 0.07);
      o.connect(f); o.start(t); o.stop(t + len + 0.15);
    }));
    f.connect(g); g.connect(this.mbus); g.connect(this.delayIn); g.connect(this.verbIn);
  }

  /* 베이스: 필터가 곡 밝기(b)를 따라 열린다. slide면 앞 음에서 미끄러져 온다(303 글라이드) */
  _bass(t, freq, len, l, accent, slide, b, vel = 1) {
    const c = this.ctx, g = c.createGain(), f = c.createBiquadFilter();
    f.type = 'lowpass';
    const type = l.type || 'rolling', oscs = [];
    const from = slide && this._lastBass ? this._lastBass : freq;
    this._lastBass = freq;
    const osc = (wave, det = 0, mul = 1) => {
      const o = c.createOscillator(); o.type = wave; o.detune.value = det;
      o.frequency.setValueAtTime(from * mul, t);
      if (from !== freq) o.frequency.exponentialRampToValueAtTime(freq * mul, t + Math.min(0.07, len * 0.7));
      oscs.push(o); return o;
    };
    const cut = (lo, hi) => this._cut(l, b, lo, hi);
    let out = f;
    if (type === 'sub') {
      osc('sine');
      const h = osc('triangle', 0, 2);              // 한 옥타브 위 배음: 휴대폰에서도 베이스 라인이 들리게
      const hg = c.createGain(); hg.gain.value = 0.35; h.connect(hg).connect(f); oscs.pop();
      h.start(t); h.stop(t + len + 0.05);
      f.frequency.value = cut(300, 900); this._env(g, t, 0.42 * vel, 0.01, len);
    } else if (type === 'acid') {
      osc('sawtooth');
      f.Q.value = 15;
      const peak = cut(320, 4800) * (accent ? 1.6 : 1);
      f.frequency.setValueAtTime(Math.min(peak, 9000), t);
      f.frequency.exponentialRampToValueAtTime(Math.max(140, peak * 0.12), t + len * (accent ? 1.8 : 1.3));
      this._env(g, t, (accent ? 0.22 : 0.14) * (l.vol || 1), 0.004, len * (slide ? 1.6 : 1.2));
    } else if (type === 'reese') {
      osc('sawtooth', -12); osc('sawtooth', 12); osc('sine', 0, 0.5);
      f.frequency.value = cut(260, 1300); this._env(g, t, 0.15, 0.01, len);
    } else {   // rolling: 톱니 + 서브, 짧게 튕기는 필터
      osc('sawtooth'); osc('sine');
      const top = cut(350, 2600) * (accent ? 1.4 : 1);
      f.frequency.setValueAtTime(top, t); f.frequency.exponentialRampToValueAtTime(160, t + len);
      f.Q.value = 3;
      this._env(g, t, 0.2 * vel * (l.vol || 1), 0.004, len);
    }
    oscs.forEach((o) => { o.connect(f); o.start(t); o.stop(t + len * 2 + 0.05); });
    out.connect(g).connect(l.drive ? this.drive : this.bdrive);
  }

  _stab(t, freqs, len, cut, thr) {
    const c = this.ctx, g = c.createGain(), f = c.createBiquadFilter();
    f.type = 'lowpass'; f.Q.value = 2;
    f.frequency.setValueAtTime(cut, t); f.frequency.exponentialRampToValueAtTime(Math.max(200, cut * 0.25), t + len + 0.1);
    this._env(g, t, 0.07, 0.005, len + 0.08);
    const fR = c.createBiquadFilter(); fR.type = 'lowpass'; fR.Q.value = 2;
    fR.frequency.setValueAtTime(cut, t); fR.frequency.exponentialRampToValueAtTime(Math.max(200, cut * 0.25), t + len + 0.1);
    freqs.forEach((fr) => [-7, 7].forEach((dt) => {
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr; o.detune.value = dt;
      o.connect(dt < 0 ? f : fR); o.start(t); o.stop(t + len + 0.15);
    }));
    this._sp(f, -0.45, g); this._sp(fR, 0.45, g);
    g.connect(this.mbus); g.connect(this.delayIn); g.connect(this.verbIn);
    if (thr) { const s = this.ctx.createGain(); s.gain.value = 1.4; g.connect(s).connect(this.delayIn); }
  }

  /* 리드·아르프. wave: pluck(톱니+필터가 튕김) / super(디튠 톱니 셋) / saw / square / sine */
  _lead(t, freq, len, l, b, thr, vel = 1) {
    const c = this.ctx, g = c.createGain(), f = c.createBiquadFilter();
    const wave = l.wave || 'pluck', vol = (l.vol || 0.05) * vel;
    f.type = 'lowpass';
    const cut = this._cut(l, b, 700, 4500);
    const dets = wave === 'super' ? [-16, 0, 16] : wave === 'pluck' ? [-5, 5] : [0];
    const type = wave === 'square' ? 'square' : wave === 'sine' ? 'sine' : 'sawtooth';
    if (wave === 'pluck') {
      f.Q.value = 4;
      f.frequency.setValueAtTime(cut * 1.6, t); f.frequency.exponentialRampToValueAtTime(Math.max(250, cut * 0.25), t + Math.min(len, 0.25));
      this._env(g, t, vol, 0.003, Math.max(len, 0.12));
    } else {
      f.frequency.value = cut;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.01);
      g.gain.setValueAtTime(vol, t + Math.max(0.02, len - 0.04));
      g.gain.exponentialRampToValueAtTime(0.0001, t + len + 0.08);
    }
    dets.forEach((d) => { const o = c.createOscillator(); o.type = type; o.frequency.value = freq; o.detune.value = d; o.connect(f); o.start(t); o.stop(t + len + 0.15); });
    f.connect(g);
    if (wave === 'super') { const w = c.createDelay(0.05); w.delayTime.value = 0.012; this._sp(g, -0.5, this.mbus); g.connect(w); this._sp(w, 0.5, this.mbus); }   // 하스 효과로 넓게
    else g.connect(this.mbus);
    g.connect(this.verbIn);
    if (l.echo !== false) g.connect(this.delayIn);
    if (thr) { const s = c.createGain(); s.gain.value = 1.4; g.connect(s).connect(this.delayIn); }
  }

  _blip(t, freq, vol = 0.12, thr) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.value = freq;
    this._env(g, t, vol, 0.002, 0.12);
    o.connect(g); g.connect(this.mbus); g.connect(this.delayIn); g.connect(this.verbIn);
    if (thr) { const s = c.createGain(); s.gain.value = 1.4; g.connect(s).connect(this.delayIn); }
    o.start(t); o.stop(t + 0.15);
  }

  _pad(t, freqs, len, cut = 900) {
    const c = this.ctx, g = c.createGain(), f = c.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.setValueAtTime(cut * 0.6, t); f.frequency.linearRampToValueAtTime(cut, t + len * 0.5);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.032, t + len * 0.3);
    g.gain.linearRampToValueAtTime(0.0001, t + len);
    freqs.forEach((fr) => [-10, 0, 10].forEach((dt) => {
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr; o.detune.value = dt;
      if (dt) this._sp(o, dt / 16, f); else o.connect(f);
      o.start(t); o.stop(t + len + 0.05);
    }));
    f.connect(g); g.connect(this.mbus); g.connect(this.verbIn);
  }

  /* 덥 스네어: 딥레이로 메아리가 남는다 */
  _dubSnare(t) {
    this._snare(t, 0.8);
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 1;
    g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    s.connect(f).connect(g).connect(this.delayIn); s.start(t); s.stop(t + 0.14);
  }

  _clave(t, v = 1) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.value = 2500;
    g.gain.setValueAtTime(0.16 * v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
    o.connect(g); g.connect(this.master); g.connect(this.delayIn);
    o.start(t); o.stop(t + 0.05);
  }

  /* 탬버린: 쨍한 노이즈 + 방울 대역 */
  _tamb(t, v = 1) {
    this._noise(t, 'highpass', 7000, 0.7, 0.05 * v, 0.09);
    this._noise(t, 'bandpass', 9500, 6, 0.12 * v, 0.14, 0.004);
  }

  /* ---------- 새 악기 ---------- */
  _inst(t, freqs, len, l, b, thr, vel = 1) {
    const c = this.ctx, w = l.wave, out = c.createGain();
    const per = (l.vol || 0.06) * vel / Math.sqrt(freqs.length);
    out.connect(this.mbus);
    const pad = w === 'strings' || w === 'choir';
    if (l.echo !== false && !pad) out.connect(this.delayIn);
    const vs = c.createGain(); vs.gain.value = pad || w === 'bell' ? 0.9 : 0.45; out.connect(vs).connect(this.verbIn);
    if (thr) { const s = c.createGain(); s.gain.value = 1.4; out.connect(s).connect(this.delayIn); }
    const cut = this._cut(l, b, 1200, 5000);
    freqs.forEach((f) => this['_' + w](t, f, Math.max(len, 0.05), per, out, cut));
  }

  _vib(o, t, depth = 6, rate = 5.2, delay = 0.12) {           // 비브라토(센트)
    const c = this.ctx, lfo = c.createOscillator(), g = c.createGain();
    lfo.frequency.value = rate; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(depth, t + delay + 0.2);
    lfo.connect(g).connect(o.detune); lfo.start(t); return lfo;
  }

  /* FM 일렉피아노(로즈): 사인 반송파 + 같은 주파수 변조, 타격 순간 밝았다가 둥글어진다 */
  _ep(t, f, len, v, out, cut, idx = 1.4, bright = 0) {
    const c = this.ctx, car = c.createOscillator(), mod = c.createOscillator(), mg = c.createGain(), g = c.createGain();
    car.frequency.value = f; mod.frequency.value = f * (bright ? 2 : 1);
    mg.gain.setValueAtTime(f * idx, t); mg.gain.exponentialRampToValueAtTime(f * 0.12, t + (bright ? 0.25 : 0.5));
    mod.connect(mg).connect(car.frequency);
    const end = len + 0.25;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.004);
    g.gain.exponentialRampToValueAtTime(v * 0.4, t + Math.min(0.5, len));
    g.gain.exponentialRampToValueAtTime(0.0001, t + end);
    car.connect(g).connect(out);
    const tine = c.createOscillator(), tg = c.createGain();          // 금속성 '팅'
    tine.frequency.value = f * (bright ? 4 : 3); tg.gain.setValueAtTime(v * (bright ? 0.18 : 0.05), t); tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
    tine.connect(tg).connect(out);
    [car, mod, tine].forEach((o) => { o.start(t); o.stop(t + end + 0.02); });
  }

  /* 레이브 피아노: 더 밝고 짧은 FM */
  _piano(t, f, len, v, out, cut) { this._ep(t, f, Math.min(len, 0.6), v, out, cut, 3, 1); }

  /* FM 벨: 비정수 배음비라 종소리처럼 길게 울린다 */
  _bell(t, f, len, v, out) {
    const c = this.ctx, car = c.createOscillator(), mod = c.createOscillator(), mg = c.createGain(), g = c.createGain();
    car.frequency.value = f; mod.frequency.value = f * 3.5;
    mg.gain.setValueAtTime(f * 4, t); mg.gain.exponentialRampToValueAtTime(f * 0.1, t + 1.1);
    mod.connect(mg).connect(car.frequency);
    const end = Math.max(len, 1.4);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + end);
    car.connect(g).connect(out);
    [car, mod].forEach((o) => { o.start(t); o.stop(t + end + 0.02); });
  }

  /* 마림바: 기음 + 4배·10배 배음이 빨리 사라지는 나무 소리 */
  _mallet(t, f, len, v, out) {
    const c = this.ctx;
    [[1, 1, 0.4], [4, 0.28, 0.07], [10, 0.08, 0.02]].forEach(([r, a, d]) => {
      const o = c.createOscillator(), g = c.createGain();
      o.frequency.value = f * r; g.gain.setValueAtTime(v * a, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g).connect(out); o.start(t); o.stop(t + d + 0.02);
    });
  }

  /* 90년대 하우스 오르간: 1·2·4배 사인 + 키 클릭 */
  _organ(t, f, len, v, out) {
    const c = this.ctx, g = c.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.004);
    g.gain.setValueAtTime(v * 0.8, t + Math.max(0.01, len - 0.03)); g.gain.exponentialRampToValueAtTime(0.0001, t + len + 0.06);
    g.connect(out);
    [[1, 1], [2, 0.6], [4, 0.28]].forEach(([r, a]) => {
      const o = c.createOscillator(), og = c.createGain(); o.frequency.value = f * r; og.gain.value = a;
      o.connect(og).connect(g); o.start(t); o.stop(t + len + 0.08);
    });
    const k = c.createOscillator(), kg = c.createGain(); k.frequency.value = f * 8; kg.gain.setValueAtTime(v * 0.3, t); kg.gain.exponentialRampToValueAtTime(0.0001, t + 0.015);
    k.connect(kg).connect(out); k.start(t); k.stop(t + 0.03);
  }

  /* 보컬 찹: 톱니파를 모음 포먼트(아·오·에)로 걸러 사람 목소리처럼 */
  _vox(t, f, len, v, out, cut, slow) {
    const c = this.ctx, VOW = [[800, 1150, 2900], [450, 800, 2830], [400, 1600, 2700]];
    const vw = VOW[(this._vow = ((this._vow || 0) + 1) % 3)];
    const g = c.createGain(), att = slow ? Math.min(len * 0.35, 0.6) : 0.015, end = len + (slow ? 0.4 : 0.08);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v * 3.2, t + att);
    g.gain.setValueAtTime(v * 3.2, t + Math.max(att, len - 0.03)); g.gain.exponentialRampToValueAtTime(0.0001, t + end);
    g.connect(out);
    const src = [];
    (slow ? [-8, 8] : [0]).forEach((d) => {
      const o = c.createOscillator(); o.type = 'sawtooth'; o.detune.value = d;
      o.frequency.setValueAtTime(f * (slow ? 1 : 0.96), t); o.frequency.exponentialRampToValueAtTime(f, t + 0.05);
      vw.forEach((fr, i) => { const bp = c.createBiquadFilter(), bg = c.createGain(); bp.type = 'bandpass'; bp.frequency.value = fr; bp.Q.value = 9; bg.gain.value = [1, 0.5, 0.22][i]; o.connect(bp).connect(bg).connect(g); });
      o.start(t);
      src.push(o, this._vib(o, t, slow ? 8 : 4));
    });
    src.forEach((o) => o.stop(t + end + 0.02));
  }
  _choir(t, f, len, v, out, cut) { this._vox(t, f, len, v * 0.7, out, cut, true); }

  /* 스트링: 디튠 톱니 셋 + 비브라토, 천천히 차오른다 */
  _strings(t, f, len, v, out, cut) {
    const c = this.ctx, g = c.createGain(), lp = c.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = Math.min(cut, 2600);
    const att = Math.min(len * 0.3, 0.5), end = len + 0.4;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v * 0.6, t + att);
    g.gain.setValueAtTime(v * 0.6, t + Math.max(att, len - 0.05)); g.gain.exponentialRampToValueAtTime(0.0001, t + end);
    lp.connect(g).connect(out);
    [-12, 0, 12].forEach((d) => {
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d;
      if (d) this._sp(o, d / 18, lp); else o.connect(lp);
      const lfo = this._vib(o, t, 5, 4.8 + d / 30, 0.2);
      o.start(t); o.stop(t + end + 0.02); lfo.stop(t + end + 0.02);
    });
  }

  /* 멜로디카: 사각+톱니를 부드럽게 거르고 살짝 떨리는 리드 */
  _reed(t, f, len, v, out) {
    const c = this.ctx, g = c.createGain(), lp = c.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 1900; lp.Q.value = 1.2;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.025);
    g.gain.setValueAtTime(v, t + Math.max(0.03, len - 0.03)); g.gain.exponentialRampToValueAtTime(0.0001, t + len + 0.07);
    lp.connect(g).connect(out);
    [['square', 0], ['sawtooth', 4]].forEach(([w, d]) => {
      const o = c.createOscillator(); o.type = w; o.frequency.value = f; o.detune.value = d; o.connect(lp);
      const lfo = this._vib(o, t, 7, 5.4, 0.15); o.start(t); o.stop(t + len + 0.1); lfo.stop(t + len + 0.1);
    });
  }

  _makeNoise() {
    const len = this.ctx.sampleRate * 0.4;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  /* 리버브 잔향: 18ms 프리딜레이, 시간이 갈수록 고역이 먼저 사라진다(로우패스가 점점 닫힘) */
  _impulse(sec) {
    const c = this.ctx, sr = c.sampleRate, len = Math.floor(sr * sec), pre = Math.floor(sr * 0.018);
    const buf = c.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let y = 0;
      for (let i = pre; i < len; i++) {
        const k = (i - pre) / (len - pre), a = 0.55 + 0.4 * k;            // 스무딩 계수 ↑ = 어두워짐
        y = a * y + (1 - a) * (Math.random() * 2 - 1);
        d[i] = y * Math.pow(1 - k, 2.4) * (2.2 + 2 * k);
      }
    }
    return buf;
  }

  /* 베뉴 도착 */
  /* 박수: 도착 축하 폭죽과 함께. 짧은 노이즈 '짝'을 여러 사람이 치듯 흩뿌리고(좌우로 퍼짐), 빨리 차올랐다 천천히 잦아든다 */
  applause(dur = 3, vol = 0.2) {
    if (!this.ctx) return;
    const c = this.ctx, t0 = c.currentTime + 0.04, out = c.createGain();
    out.gain.value = vol; out.connect(c.destination);
    const n = Math.round(dur * 80);
    for (let i = 0; i < n; i++) {
      const u = i / n, t = t0 + u * dur + Math.random() * 0.025;
      const env = Math.min(1, u * 7) * Math.pow(1 - u, 1.6);
      if (env < 0.02) continue;
      const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner();
      s.buffer = this.noise; f.type = 'bandpass'; f.frequency.value = 900 + Math.random() * 1900; f.Q.value = 1 + Math.random() * 1.4;
      const a = (0.35 + Math.random() * 0.65) * env, d = 0.025 + Math.random() * 0.045;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(a + 0.0002, t + 0.0025); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      p.pan.value = Math.random() * 1.6 - 0.8;
      s.connect(f).connect(g).connect(p).connect(out);
      s.start(t, Math.random() * 0.3); s.stop(t + d + 0.02);
    }
    // 바닥에 깔리는 박수 덩어리
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; s.loop = true; f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 0.5;
    g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(0.12, t0 + 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f).connect(g).connect(out); s.start(t0); s.stop(t0 + dur + 0.05);
  }

  /* 엔딩 곡을 오디오 버퍼로 튼다: 출발 탭에서 깨운 오디오 컨텍스트를 쓰므로 탭 없이도 휴대폰에서 소리가 난다 */
  async loadSong(url) {
    if (!this.ctx) return null;
    if (!this._song || this._song.url !== url) {
      this._song = { url, p: fetch(url).then((r) => r.arrayBuffer()).then((ab) => new Promise((res, rej) => this.ctx.decodeAudioData(ab, res, rej))).catch(() => null) };
    }
    return this._song.p;
  }
  playSong(buf, vol = 0.75, delay = 0.45) {
    this.stopSong(0);
    if (!buf || !this.ctx) return false;
    const c = this.ctx, s = c.createBufferSource(), g = c.createGain(), t = c.currentTime + delay;
    s.buffer = buf; s.loop = true;
    g.gain.setValueAtTime(0.0001, c.currentTime); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 1.2);
    s.connect(g).connect(c.destination); s.start(t);
    this.song = { s, g };
    return true;
  }
  stopSong(fade = 0.5) {
    if (!this.song || !this.ctx) return;
    const { s, g } = this.song, t = this.ctx.currentTime;
    this.song = null;
    g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0.0001, t + fade);
    try { s.stop(t + fade + 0.05); } catch (e) { /* 이미 멈춤 */ }
  }

  finale() {
    if (!this.ctx) return;
    const t = this.now() + 0.05;
    for (let i = 0; i < 4; i++) this._kick(t + i * 0.12, 'punch');
    this._clap(t + 0.48);
  }
}
