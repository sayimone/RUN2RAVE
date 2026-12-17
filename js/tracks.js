/* RUN2RAVE 오리지널 테크노 13곡 — 브라우저에서 실시간 합성 (js/beat.js)
 *
 * 패턴: 한 마디 16스텝. 문자열은 x = 연주, . = 쉼. 16의 배수면 여러 마디 패턴(2·4마디 변주),
 *       3·5·7처럼 16과 안 맞는 길이면 폴리리듬(4/4 위를 엇갈려 돌며 몇 마디마다 다른 모양이 된다).
 * prog: 코드 진행 { len: 코드 하나가 몇 마디, roots: 루트 이동(반음), chords: 구성음 }. 베이스·코드·아르프가 따라간다.
 * 레이어(kit 항목·layers)마다
 *   tier  — 콤보로 쌓이는 층. 0 = 처음부터, 1 = 콤보 8, 2 = 콤보 16(FEVER)
 *   enter — 인트로에서 들어오는 마디
 *   sec   — 이 구간에서만 (예: ['break'] = 브레이크 멜로디)
 *   wave  — 악기. pluck·super·saw(신스) / ep(일렉피아노)·piano(레이브 피아노)·organ·vox(보컬 찹)·
 *           strings·choir·reed(멜로디카). 종·방울처럼 들리는 음색(벨·마림바·탬버린·카우벨·클라베)은 쓰지 않는다
 * 곡마다: swing(뒤 16분을 늦추는 정도) · pump(사이드체인 깊이)
 *
 * 드럼은 곡마다 킥과 백비트(2·4박) 소리가 모두 다르다. 퍼커션은 처음 2~3개, 티어마다 하나씩 더한다.
 */
const _ = null;
const cat = (...a) => [].concat(...a);
const R = (p, n) => p.repeat(n);
const BB = '....x.......x...';            // 2·4박
const OFF = '..x...x...x...x.';           // 뒷박
const S16 = 'xxxxxxxxxxxxxxxx';

// 팝 테크노 훅(8마디 = 코드 한 바퀴): 같은 리듬을 코드마다 살짝 바꿔 부른다
const SUGAR_HOOK = cat(
  [16, _, 16, _, 14, _, 12, _, _, _, 12, _, 14, _, 16, _], [19, _, _, _, 16, _, _, _, 14, _, _, _, _, _, _, _],   // Db
  [16, _, 16, _, 14, _, 12, _, _, _, 11, _, 12, _, 14, _], [19, _, _, _, 14, _, _, _, 11, _, _, _, _, _, _, _],   // Ab
  [16, _, 16, _, 14, _, 12, _, _, _, 12, _, 14, _, 16, _], [21, _, _, _, 16, _, _, _, 12, _, _, _, _, _, _, _],   // Bbm
  [17, _, 17, _, 16, _, 14, _, _, _, 14, _, 16, _, 17, _], [19, _, _, _, 17, _, _, _, 16, _, _, _, 14, _, 12, _]    // Gb
);

const TRACKS = [
  /* ---- 쉬움: 딥·멜로딕·미니멀. 스윙 있는 그루브 ---- */
  {
    id: 'warmup', name: 'Warm Up', bpm: 120, mood: 'DEEP RUN', root: 33,   // A 마이너 — Am9 ↔ Fmaj9
    swing: 0.1, pump: 0.45,
    kick: 'x...x...x...x...', kickType: 'dusty',
    prog: { len: 4, roots: [0, -4], chords: [[0, 3, 7, 10, 14], [0, 4, 7, 11, 14]] },
    kit: {
      snap: { p: BB, enter: 2 },
      shaker: { p: S16, vol: 0.6 },
      conga: { p: '..x..x....x...x.' + '..x..x...x..x.x.', enter: 1, vol: 0.8 },
      ohat: { p: OFF, tier: 1, f: 6500, vol: 0.8 },
      rim: { p: '..x', tier: 2, vol: 0.6 }                         // 3스텝 폴리리듬
    },
    layers: [
      { kind: 'bass', type: 'sub', len: 3, enter: 1,
        notes: cat([0, _, _, _, _, _, 0, _, _, _, 0, _, _, _, _, _], [0, _, _, _, _, _, 0, _, _, _, _, _, 7, _, 10, _]) },
      { kind: 'stab', wave: 'ep', vol: 0.09, p: '......x.......x.' + '...x......x...x.', len: 3, enter: 2 },   // 로즈 코드
      { kind: 'pad', wave: 'strings', vol: 0.05, tier: 1 },
      { kind: 'lead', wave: 'pluck', vol: 0.05, tier: 1, cut: [700, 2600],
        notes: cat([12, _, _, _, _, _, 19, _, _, _, _, 15, _, _, _, _], [_, _, 17, _, _, _, _, _, 15, _, _, _, 12, _, _, _],
                   [12, _, _, _, _, _, 19, _, _, _, _, 22, _, _, _, _], [_, _, 19, _, _, 17, _, _, 15, _, _, _, _, _, _, _]) },
      { kind: 'lead', wave: 'ep', vol: 0.09, sec: ['break'],
        notes: cat([12, _, _, 15, _, _, 19, _, _, _, 17, _, 15, _, _, _], [14, _, _, _, _, _, 12, _, _, _, _, _, _, _, _, _],
                   [15, _, _, 19, _, _, 22, _, _, _, 19, _, 17, _, _, _], [19, _, _, _, _, _, _, _, 24, _, _, _, _, _, _, _]) },
      { kind: 'stab', vol: 0.9, p: '...x......x.....' + '...x.........x..', len: 1, enter: 3, cut: [380, 1900] },   // 덥 코드: 딜레이로 길게 번진다
      { kind: 'stab', wave: 'vox', vol: 0.05, tier: 1, p: '................' + '..........x.....', len: 1 },         // 'hey'
      { kind: 'arp', wave: 'ep', vol: 0.04, tier: 2, oct: 12, deg: [0, _, _, 2, _, _, 1, _, _, 3, _, _, 2, _, _, _] }
    ]
  },
  {
    id: 'limelight', name: 'Lime Light', bpm: 122, mood: 'MELODIC TECHNO', root: 38,   // D 마이너 — Dm · Bb · F · C
    gain: 0.92, swing: 0.04, pump: 0.55,
    kick: 'x...x...x...x...', kickType: 'deep',
    prog: { len: 2, roots: [0, -4, 3, -2], chords: [[0, 3, 7, 10], [0, 4, 7, 11], [0, 4, 7, 9], [0, 4, 7, 10]] },
    kit: {
      hallclap: { p: BB, enter: 2 },
      hat: { p: S16, vol: 0.7, f: 9000, dec: 0.025 },
      ohat: { p: OFF, tier: 1 },
      shaker: { p: S16, tier: 2, vol: 0.5 }
    },
    layers: [
      { kind: 'bass', type: 'sub', len: 2, enter: 1, notes: [_, _, 0, _, _, _, 0, _, _, _, 0, _, _, _, 0, 12] },
      { kind: 'arp', enter: 2, wave: 'pluck', vol: 0.05, cut: [600, 3800],
        deg: [0, _, 2, 1, _, 3, _, 2, 0, _, 2, 1, _, 4, _, 3] },
      { kind: 'pad', wave: 'strings', vol: 0.05, tier: 1 },
      { kind: 'stab', wave: 'vox', vol: 0.05, tier: 1, p: '..........x..x..' + '...x............', len: 2 },   // '아·오' 보컬 찹
      { kind: 'lead', tier: 1, wave: 'saw', vol: 0.042, legato: true, cut: [900, 3200],
        notes: cat([7, _, _, _, _, _, 5, _, 3, _, _, _, 2, _, _, _], [0, _, _, _, _, _, _, _, _, _, 2, _, 3, _, _, _],
                   [5, _, _, _, _, _, 3, _, 0, _, _, _, -2, _, _, _], [-4, _, _, _, _, _, _, _, _, _, -2, _, 0, _, _, _],
                   [3, _, _, _, _, _, 7, _, _, _, _, _, 5, _, 3, _], [0, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _],
                   [-2, _, _, _, _, _, 2, _, _, _, 5, _, _, _, 3, _], [2, _, _, _, _, _, _, _, -2, _, 0, _, 2, _, _, _]) },
      { kind: 'stab', wave: 'ep', vol: 0.08, sec: ['break'], p: 'x.......' + '..x.....', len: 6 },
      { kind: 'lead', wave: 'saw', vol: 0.04, sec: ['break'], legato: true, cut: [700, 2200],
        notes: cat([7, _, _, _, 5, _, _, _, 3, _, _, _, 2, _, _, _], [0, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _]) },
      { kind: 'pad', wave: 'choir', vol: 0.05, tier: 2 },
      { kind: 'riser', every: 16 }
    ]
  },
  {
    id: 'riverside', name: 'Riverside', bpm: 124, mood: 'MINIMAL · ITAEWON', root: 36,   // C 마이너 — 거의 한 코드, 리듬으로 움직인다
    gain: 1.35, swing: 0.12, pump: 0.35,
    kick: R('x...x...x...x...', 3) + 'x...x...x...x.x.', kickType: 'tight',
    prog: { len: 4, roots: [0, 0, 0, -2], chords: [[0, 3, 7, 10]] },
    kit: {
      tclap: { p: BB, enter: 2 },
      tick: 'x.xx..x.x.xx..x.',
      rim: { p: '.x..x', enter: 2, vol: 0.8 },                     // 5스텝 폴리리듬
      conga: { p: '..x.x..', tier: 1, vol: 0.7 },                   // 7스텝
      ohat: { p: OFF, tier: 2, vol: 0.7 }
    },
    layers: [
      { kind: 'bass', type: 'rolling', len: 1, enter: 1, cut: [250, 1700],
        notes: cat([_, _, 0, 0, _, _, 0, _, _, _, 0, 0, _, 3, _, _], [_, _, 0, 0, _, _, 0, _, _, _, 0, 0, _, 3, _, _],
                   [_, _, 0, 0, _, _, 0, _, _, _, 0, 0, _, 3, _, _], [_, _, 0, 0, _, _, 0, _, _, _, 0, _, 7, _, 5, 3]) },
      { kind: 'lead', wave: 'pluck', vol: 0.045, enter: 2, cut: [500, 2400],   // 1.5마디로 돌아 엇갈리는 덥 플럭
        notes: [12, _, _, 15, _, 19, _, _, _, _, 15, _, _, _, _, _, _, _, 22, _, 19, _, _, _] },
      { kind: 'stab', wave: 'ep', vol: 0.07, tier: 1, p: '......x.........' + '...........x....', len: 2 },
      { kind: 'arp', tier: 2, wave: 'ep', vol: 0.05, deg: [0, _, 2, _, 1, _, 3] },
      { kind: 'pad', wave: 'choir', vol: 0.05, sec: ['break'] },
      { kind: 'blip', enter: 3, vol: 0.1, notes: cat([24, _, _, _, _, _, 27, _, _, _, 24, _, _, 31, _, _], [_, _, _, _, 22, _, _, _, _, _, _, _, 19, _, _, _]) },
      { kind: 'stab', wave: 'vox', vol: 0.045, tier: 1, p: '.......x........' + '..............x.', len: 1 }
    ]
  },
  /* Cakeshop 플레이리스트 계열 ①: UK 개러지 2스텝. 깊은 스윙, 오르간 스탭, 잘게 자른 보컬 */
  {
    id: 'frosting', name: 'Frosting', bpm: 126, mood: 'UKG · CAKESHOP', root: 36,   // C 마이너 — Cm9 · Abmaj7 · Bb6 · Gm7
    gain: 1.45, swing: 0.17, pump: 0.35,
    kick: 'x.........x.....' + 'x.........x..x..', kickType: 'garage',          // 2스텝: 1박과 3박 뒤에 킥, 둘째 마디는 한 번 더 튕긴다
    prog: { len: 2, roots: [0, -4, -2, -5], chords: [[0, 3, 7, 10, 14], [0, 4, 7, 11], [0, 4, 7, 9], [0, 3, 7, 10]] },
    kit: {
      ukclap: { p: BB, enter: 1 },
      shaker: { p: S16, vol: 0.55, enter: 2 },
      hat: { p: '..x...x...x...xx', f: 8500, dec: 0.03, vol: 0.8 },
      rim: { p: '...x.....x....x.', tier: 1, vol: 0.7 },
      ohat: { p: OFF, tier: 2, f: 7000, vol: 0.7 }
    },
    layers: [
      { kind: 'bass', type: 'sub', len: 2, enter: 1,
        notes: cat([0, _, _, _, _, _, 0, _, _, 12, _, _, 10, _, 7, _], [0, _, _, _, _, _, 0, _, _, _, 3, _, _, 5, _, _]) },
      { kind: 'stab', wave: 'organ', vol: 0.075, p: '...x..x....x..x.' + '......x..x....x.', len: 2, enter: 2 },   // 개러지 오르간
      { kind: 'lead', wave: 'vox', vol: 0.07, tier: 1,                                                       // 잘게 자른 보컬 훅
        notes: cat([15, _, _, 15, _, _, 12, _, _, _, 10, _, 12, _, _, _], [_, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _],
                   [14, _, _, 14, _, _, 10, _, _, _, 7, _, 10, _, _, _], [_, _, _, _, _, _, _, _, 12, _, _, _, _, _, _, _]) },
      { kind: 'arp', wave: 'pluck', tier: 2, vol: 0.032, oct: 12, cut: [800, 3400], deg: [0, _, 2, _, 1, _, 3, _, _, 2, _, 4, _, 3, _, _] },
      { kind: 'stab', wave: 'piano', vol: 0.07, sec: ['break'], p: 'x.......x.....x.', len: 6 },
      { kind: 'lead', wave: 'ep', vol: 0.085, sec: ['break'],
        notes: cat([15, _, _, 14, _, _, 12, _, _, _, 10, _, _, _, _, _], [7, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _]) }
    ]
  },
  /* ---- 보통: 피크 타임. 몰아치는 베이스와 퍼커션 ---- */
  {
    id: 'nightbus', name: 'Night Bus', bpm: 128, mood: 'DUB TECHNO · 3AM', root: 31,   // G 마이너 — 덥 코드 Gm9 ↔ Fm9
    gain: 0.92, swing: 0.06, pump: 0.55,
    kick: 'x...x...x...x...', kickType: 'muffled',
    prog: { len: 4, roots: [0, -2], chords: [[0, 3, 7, 10, 14]] },
    kit: {
      dubsnare: { p: BB, enter: 2 },
      hat: { p: 'x.xxx.xxx.xxx.xx', vol: 0.6, f: 6000, dec: 0.05 },  // 어둡고 긴 하이햇
      ohat: { p: OFF, f: 5500 },
      ride: { p: 'x.x.x.x.x.x.x.x.', tier: 1, vol: 0.8 },
      shaker: { p: S16, tier: 2, vol: 0.6 }
    },
    layers: [
      { kind: 'bass', type: 'rolling', len: 1, enter: 1, cut: [300, 2000],
        notes: cat([_, 0, 0, _, _, 0, 0, _, _, 0, 0, _, _, 0, 0, _], [_, 0, 0, _, _, 0, 0, _, _, 0, 0, _, 7, _, 10, _]) },
      { kind: 'stab', p: '...x.....x....x.' + '...x.....x......', len: 1, enter: 2, cut: [350, 2600] },   // 덥 코드
      { kind: 'pad', wave: 'choir', vol: 0.05, tier: 1 },
      { kind: 'lead', tier: 1, wave: 'reed', vol: 0.045, len: 3,                                          // 멜로디카 + 딜레이
        notes: cat([_, _, _, _, _, _, 7, _, _, _, 10, _, _, _, _, _], [_, _, _, _, _, _, 12, _, _, _, 10, _, 7, _, _, _]) },
      { kind: 'lead', wave: 'reed', vol: 0.04, sec: ['break'], legato: true,
        notes: cat([7, _, _, _, _, _, 10, _, _, _, 12, _, _, _, _, _], [14, _, _, _, _, _, 12, _, 10, _, _, _, 7, _, _, _],
                   [5, _, _, _, _, _, 7, _, _, _, 10, _, _, _, _, _], [7, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _]) },
      { kind: 'stab', wave: 'vox', vol: 0.045, tier: 2, p: '......x.........' + '......x...x.....', len: 2 },
      { kind: 'blip', enter: 4, vol: 0.06, notes: cat([_, _, _, _, _, _, _, _, _, _, _, _, 19, _, _, _], [_, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _]) }
    ]
  },
  {
    id: 'pulse', name: 'Pulse', bpm: 130, mood: 'PEAK TIME · ITAEWON', root: 33,   // A 마이너 — Am · G · F · E
    swing: 0, pump: 0.6,
    kick: 'x...x...x...x...', kickType: 'punch',
    prog: { len: 2, roots: [0, -2, -4, -5], chords: [[0, 3, 7], [0, 4, 7], [0, 4, 7], [0, 4, 7, 10]] },
    kit: {
      clap: BB,
      hat: S16,
      ohat: { p: OFF, enter: 2 },
      rim: { p: '...x......x..x..' + '...x......x.....', tier: 1 },
      ride: { p: 'x.x.x.x.x.x.x.x.', tier: 2 }
    },
    layers: [
      { kind: 'bass', type: 'rolling', len: 1, enter: 1, cut: [320, 2400],
        notes: cat([_, 0, 0, 0, _, 0, 0, 0, _, 0, 0, 0, _, 0, 0, 12], [_, 0, 0, 0, _, 0, 0, 0, _, 0, 0, 0, _, 0, 0, 12],
                   [_, 0, 0, 0, _, 0, 0, 0, _, 0, 0, 0, _, 0, 0, 12], [_, 0, 0, 0, _, 0, 0, 0, _, 0, 12, 0, _, 12, 10, 7]) },
      { kind: 'stab', wave: 'organ', vol: 0.055, p: 'x.....x.....x...', len: 1, enter: 2 },   // 90년대 하우스 오르간, 3-3-4
      { kind: 'pad', wave: 'strings', vol: 0.05, tier: 1 },
      { kind: 'arp', tier: 2, wave: 'super', vol: 0.04, len: 2, oct: 12, cut: [1200, 5000],
        deg: [3, _, _, 2, _, _, 3, _, _, 2, _, _, 1, _, 0, _] },
      { kind: 'stab', wave: 'vox', vol: 0.05, tier: 2, p: '................' + '..........x.x...', len: 1 },
      { kind: 'lead', wave: 'saw', vol: 0.04, sec: ['break'], legato: true, cut: [800, 2600],
        notes: cat([12, _, _, 15, _, _, 19, _, _, _, _, _, 17, _, _, _], [14, _, _, _, _, _, 12, _, _, _, _, _, 11, _, _, _]) },
      { kind: 'lead', wave: 'vox', vol: 0.07, tier: 1,
        notes: cat([12, _, 12, _, 15, _, 12, _, _, _, 10, _, 12, _, _, _], [_, _, _, _, _, _, _, _, 7, _, _, _, 10, _, _, _]) },
      { kind: 'riser', every: 8 }
    ]
  },
  {
    id: 'acidrun', name: 'Acid Run', bpm: 132, mood: 'ACID · WAREHOUSE', root: 36,   // C 마이너 — 4마디마다 Eb으로 올라간다
    swing: 0.06, pump: 0.4,
    kick: R('x...x...x...x...', 3) + 'x...x...x...x.x.', kickType: 'nine',
    prog: { len: 4, roots: [0, 3], chords: [[0, 3, 7, 10]] },
    kit: {
      snare: { p: BB, enter: 2, vol: 0.7 },
      crispy: S16,
      ohat: { p: OFF, enter: 2 },
      rim: { p: '...x..x', tier: 1 },
      ride: { p: 'x.x.x.x.x.x.x.x.', tier: 2, vol: 0.7 }
    },
    layers: [
      { kind: 'bass', type: 'acid', len: 1, drive: true, vol: 0.7, cut: [260, 5200],
        notes: cat([0, 0, 12, 0, 3, 0, 15, 0, 0, 12, 0, 10, 0, 7, 12, 3], [0, _, 12, 0, 3, _, 15, 12, 0, 12, _, 10, 7, _, 3, 5]),
        accent: 'x.x...x...x..x..' + 'x...x.x..x...x.x',
        slide: '..x.......x...x.' + '...x...x....x...' },
      { kind: 'stab', wave: 'vox', vol: 0.055, tier: 1, p: '...x..x....x..x.', len: 1 },
      { kind: 'hoover', tier: 2, p: 'x...............' + '................', len: 8 },
      { kind: 'pad', wave: 'strings', vol: 0.05, sec: ['break'] },
      { kind: 'lead', wave: 'ep', vol: 0.08, sec: ['break'],
        notes: cat([12, _, _, 15, _, _, 19, _, 22, _, _, _, 19, _, _, _], [15, _, _, _, _, _, 12, _, _, _, 10, _, 12, _, _, _]) },
      { kind: 'stab', wave: 'vox', vol: 0.05, tier: 1, p: 'x...............' + '........x.......', len: 1 },
      { kind: 'hoover', tier: 2, p: 'x...............' + '................', len: 6 }
    ]
  },
  {
    id: 'uphill', name: 'Uphill', bpm: 134, mood: 'TRIBAL HYPNOTIC', root: 33,   // A 마이너 ↔ G 마이너, 8마디씩
    swing: 0.03, pump: 0.45,
    kick: 'x...x...x...x...', kickType: 'hard',
    prog: { len: 8, roots: [0, -2], chords: [[0, 3, 7, 10]] },
    kit: {
      rim: { p: BB, enter: 2, vol: 0.9 },
      hat: { p: S16, f: 10000, dec: 0.02, vol: 0.8 },
      tom: { p: '..x.x', enter: 2, vol: 0.8 },                     // 5스텝 폴리리듬
      conga: { p: '.x..x..', tier: 1 },                            // 7스텝
      ohat: { p: OFF, tier: 2 }
    },
    layers: [
      { kind: 'arp', wave: 'saw', vol: 0.035, cut: [300, 3200], deg: [0, 2, 1] },     // 3음을 16분으로 → 3:4로 도는 최면
      { kind: 'bass', type: 'sub', len: 4, enter: 1, notes: [0, _, _, _, _, _, _, _, _, _, 0, _, _, _, _, _] },
      { kind: 'pad', wave: 'choir', vol: 0.045, enter: 4 },
      { kind: 'arp', tier: 2, wave: 'pluck', vol: 0.035, oct: 12, deg: [4, _, 3, _, 5] },
      { kind: 'lead', wave: 'ep', vol: 0.09, sec: ['break'], notes: [12, _, 15, _, 19, _, 15, _, 12, _, 10, _, 7, _, _, _] },
      { kind: 'lead', wave: 'vox', vol: 0.06, tier: 1, notes: cat([12, _, _, _, _, _, 15, _, _, _, _, _, 12, _, 10, _], [12, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _]) },
      { kind: 'pad', wave: 'strings', vol: 0.05, tier: 2 }
    ]
  },
  /* Cakeshop 플레이리스트 계열 ②: 일렉트로 브레이크. 쪼개진 킥에 808 붐과 808 클랩, 레이저 같은 블립 */
  {
    id: 'backroom', name: 'Back Room', bpm: 133, mood: 'BREAKS · CAKESHOP', root: 35,   // B 마이너 — Bm7 · D · A · Gmaj7
    gain: 0.88, swing: 0.06, pump: 0.3,
    kick: 'x.........x..x..' + 'x.x.......x.....', kickType: 'electro',          // 브레이크비트: 박을 비껴 차는 킥
    prog: { len: 2, roots: [0, 3, -2, -4], chords: [[0, 3, 7, 10], [0, 4, 7], [0, 4, 7], [0, 4, 7, 11]] },
    kit: {
      eclap: { p: BB, enter: 1 },
      snap: { p: '.......x.......x' + '.......x....x...', enter: 2, vol: 0.45 },     // 고스트 노트
      hat: { p: 'x.x.x.x.x.x.x.x.', f: 9000, dec: 0.02, vol: 0.8 },
      tick: { p: '.x.x.x.x.x.x.x.x', tier: 1, vol: 0.6 },
      tom: { p: '..............x.' + '..........x.x...', tier: 2, vol: 0.8 }
    },
    layers: [
      { kind: 'bass', type: 'reese', len: 3, enter: 1, cut: [250, 1600],
        notes: cat([0, _, _, _, _, _, 0, _, _, _, _, _, 3, _, _, _], [0, _, _, _, _, _, _, _, -2, _, _, _, _, _, _, _]) },
      { kind: 'blip', enter: 2, vol: 0.08, notes: cat([24, _, _, _, _, _, _, _, _, _, 19, _, _, _, _, _], [_, _, _, _, 22, _, _, _, _, _, _, _, 17, _, _, _]) },
      { kind: 'arp', tier: 1, wave: 'saw', vol: 0.03, oct: 12, cut: [500, 3200], deg: [0, _, 1, _, 2, _, 1, _, 0, _, 1, _, 3, _, 1, _] },
      { kind: 'pad', tier: 1, vol: 0.045 },
      { kind: 'lead', tier: 2, wave: 'super', vol: 0.035, legato: true, cut: [1100, 4200],
        notes: cat([19, _, _, _, _, _, 17, _, _, _, 15, _, _, _, 14, _], [15, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _],
                   [17, _, _, _, _, _, 15, _, _, _, 14, _, _, _, 12, _], [12, _, _, _, _, _, _, _, 10, _, _, _, _, _, _, _]) },
      { kind: 'pad', wave: 'strings', vol: 0.06, sec: ['break'] },
      { kind: 'lead', wave: 'reed', vol: 0.07, sec: ['break'],
        notes: cat([12, _, _, 15, _, _, 19, _, _, _, 17, _, 15, _, _, _], [14, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _]) }
    ]
  },
  /* ---- 어려움: 요즘 하드 테크노. 키에 맞춘 럼블 킥이 베이스 역할, 그 위로 최면 아르프·애시드·트랜스 리드 ---- */
  {
    id: 'namsan', name: 'Namsan', bpm: 138, mood: 'HYPNOTIC HARD', root: 34,   // Bb 마이너 — Bbm · Bbm · Gb · Ab
    gain: 0.72, swing: 0, pump: 0.55,
    kick: 'x...x...x...x...', kickType: 'industrial',
    prog: { len: 4, roots: [0, 0, -4, -2], chords: [[0, 3, 7, 10], [0, 3, 7, 10], [0, 4, 7, 11], [0, 4, 7, 10]] },
    kit: {
      rumble: '.xxx.xxx.xxx.xxx',
      hat: { p: S16, f: 9500, dec: 0.02, vol: 0.6 },
      hallclap: { p: BB, enter: 2 },
      ohat: { p: OFF, enter: 1 },
      ride: { p: 'x.x.x.x.x.x.x.x.', tier: 1, vol: 0.8 },
      crispy: { p: '.x.x.x.x.x.x.x.x', tier: 2, vol: 0.6 }
    },
    rumbleVol: 0.15,
    layers: [
      { kind: 'riser', every: 8 },
      { kind: 'arp', enter: 2, wave: 'saw', vol: 0.034, oct: 12, cut: [350, 3800],          // 한 마디 최면 리프, 필터가 드롭 따라 열린다
        deg: [0, _, 2, 0, _, 3, 0, _, 2, 0, _, 4, 0, _, 3, _] },
      { kind: 'pad', wave: 'choir', vol: 0.055, tier: 1 },
      { kind: 'lead', tier: 1, wave: 'super', vol: 0.034, legato: true, cut: [1200, 4200],
        notes: cat([19, _, _, _, _, _, _, _, _, _, 17, _, 15, _, _, _], [15, _, _, _, _, _, _, _, _, _, _, _, 17, _, _, _],
                   [15, _, _, _, _, _, _, _, 12, _, _, _, _, _, _, _], [14, _, _, _, _, _, _, _, 17, _, _, _, _, _, _, _]) },
      { kind: 'pad', wave: 'strings', vol: 0.06, sec: ['break'] },
      { kind: 'lead', wave: 'saw', vol: 0.04, sec: ['break'], legato: true, cut: [700, 2400],
        notes: cat([19, _, _, _, _, _, _, _, _, _, 17, _, 15, _, _, _], [15, _, _, _, _, _, _, _, _, _, _, _, 17, _, _, _],
                   [15, _, _, _, _, _, _, _, 12, _, _, _, _, _, _, _], [14, _, _, _, _, _, _, _, 17, _, _, _, _, _, _, _]) },
      { kind: 'stab', wave: 'vox', vol: 0.05, tier: 2, p: '..x.............' + '..x.......x.....', len: 1 }
    ]
  },
  {
    id: 'afterburn', name: 'Afterburn', bpm: 142, mood: 'ACID HARD', root: 33,   // A 마이너 — 애시드가 주인공
    gain: 0.7, swing: 0, pump: 0.5,
    kick: 'x...x...x...x...', kickType: 'crush',
    prog: { len: 4, roots: [0, 0, 0, -2], chords: [[0, 3, 7, 10]] },
    kit: {
      rumble: '.xxx.xxx.xxx.xxx',
      mohat: OFF,
      clap: { p: BB, enter: 1 },
      crispy: { p: S16, enter: 2, vol: 0.5 },
      ride: { p: 'x.x.x.x.x.x.x.x.', tier: 1, vol: 0.8 },
      metal: { p: '.x..x..x..x..x..', tier: 2, vol: 0.8 }
    },
    rumbleVol: 0.14,
    layers: [
      { kind: 'riser', every: 8 },
      { kind: 'bass', type: 'acid', len: 1, drive: true, vol: 0.75, cut: [300, 4800],
        notes: cat([12, 12, 24, 12, 15, 12, 22, 12, 12, 24, 12, 19, 12, 15, 24, 17], [12, _, 24, 12, 15, _, 22, 24, 12, 19, _, 17, 15, _, 12, 10]),
        accent: 'x..x..x.x..x..x.' + 'x...x.x..x...x.x', slide: '..x.......x...x.' + '...x...x....x...' },
      { kind: 'stab', wave: 'vox', vol: 0.055, tier: 1, p: '......x.......x.', len: 1 },
      { kind: 'arp', tier: 2, wave: 'saw', vol: 0.028, oct: 12, cut: [1000, 4500],
        deg: [2, _, 2, 1, _, 2, _, 0, 2, _, 2, 1, _, 3, _, 2] },
      { kind: 'pad', wave: 'strings', vol: 0.06, sec: ['break'] },
      { kind: 'lead', wave: 'saw', vol: 0.04, sec: ['break'], legato: true, cut: [700, 2400],
        notes: cat([12, _, _, _, _, _, 15, _, _, _, 14, _, 12, _, _, _], [10, _, _, _, _, _, _, _, 7, _, _, _, _, _, _, _]) },
      { kind: 'hoover', tier: 2, p: 'x...............' + '........x.......', len: 4 },
      { kind: 'pad', wave: 'choir', vol: 0.05, tier: 2 }
    ]
  },
  {
    id: 'ravefloor', name: 'Rave Floor', bpm: 145, mood: 'HARD TRANCE', root: 38,   // D 마이너 — Dm · Bb · F · C
    gain: 0.78, swing: 0, pump: 0.6,
    kick: 'x...x...x...x...', kickType: 'rave',
    prog: { len: 2, roots: [0, -4, 3, -2], chords: [[0, 3, 7], [0, 4, 7], [0, 4, 7], [0, 4, 7]] },
    kit: {
      rumble: '.xxx.xxx.xxx.xxx',
      hat: { p: S16, f: 9000, dec: 0.022, vol: 0.6 },
      ohat: OFF,
      raveclap: { p: BB, enter: 1 },
      ride: { p: 'x.x.x.x.x.x.x.x.', tier: 1, vol: 0.8 },
      crispy: { p: S16, tier: 2, vol: 0.45 }
    },
    rumbleVol: 0.13,
    layers: [
      { kind: 'riser', every: 8 },
      { kind: 'stab', enter: 2, p: '..x...x...x...x.', len: 1, cut: [700, 4500] },          // 뒷박 트랜스 코드
      { kind: 'arp', tier: 1, wave: 'pluck', vol: 0.034, cut: [700, 4200],
        deg: [0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 4, 3, 2, 1, 2, 3] },
      { kind: 'lead', tier: 1, wave: 'super', vol: 0.036, legato: true, cut: [1400, 5000],
        notes: cat([19, _, _, 17, _, _, 15, _, _, 14, _, _, 15, _, _, _], [12, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _],
                   [17, _, _, 15, _, _, 14, _, _, 12, _, _, 14, _, _, _], [10, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _],
                   [15, _, _, 14, _, _, 12, _, _, 10, _, _, 12, _, _, _], [7, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _],
                   [14, _, _, 12, _, _, 10, _, _, 12, _, _, 14, _, _, _], [10, _, _, _, _, _, _, _, 14, _, _, _, 17, _, _, _]) },
      { kind: 'stab', wave: 'piano', vol: 0.08, sec: ['break'], p: 'x.......x.......', len: 6 },
      { kind: 'pad', wave: 'strings', vol: 0.06, sec: ['break'] },
      { kind: 'lead', wave: 'saw', vol: 0.035, sec: ['break'], legato: true, cut: [700, 2400],
        notes: cat([19, _, _, 17, _, _, 15, _, _, 14, _, _, 15, _, _, _], [12, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _],
                   [17, _, _, 15, _, _, 14, _, _, 12, _, _, 14, _, _, _], [10, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _]) },
      { kind: 'stab', wave: 'vox', vol: 0.05, tier: 2, p: '......x.......x.', len: 1 },
      { kind: 'hoover', tier: 2, p: 'x...............' + '................' + '................' + '........x.......', len: 6 }
    ]
  },
  /* 팝 테크노: 밝은 장조(I–V–vi–IV), 뒷박 베이스, 따라 부르기 좋은 보컬 찹 훅. FEVER에서 슈퍼소 리드가 훅을 겹친다 */
  {
    id: 'sugarhigh', name: 'Sugar High', bpm: 148, mood: 'POP TECHNO', root: 37,   // Db 장조 — Db · Ab · Bbm · Gb
    gain: 0.82, swing: 0, pump: 0.6,
    kick: 'x...x...x...x...', kickType: 'poptek',
    prog: { len: 2, roots: [0, -5, -3, -7], chords: [[0, 4, 7], [0, 4, 7], [0, 3, 7], [0, 4, 7]] },
    kit: {
      popclap: { p: BB, enter: 1 },
      hat: { p: S16, f: 9500, dec: 0.02, vol: 0.55 },
      ohat: { p: OFF, enter: 2 },
      shaker: { p: S16, tier: 1, vol: 0.45 },
      ride: { p: 'x.x.x.x.x.x.x.x.', tier: 2, vol: 0.7 }
    },
    layers: [
      { kind: 'riser', every: 8 },
      { kind: 'bass', len: 1.5, enter: 1, notes: [_, _, 0, _, _, _, 0, _, _, _, 0, _, _, _, 0, _] },          // 뒷박 베이스
      { kind: 'stab', enter: 2, p: '..x...x...x...x.', len: 1, cut: [900, 5200] },                          // 뒷박 코드
      { kind: 'lead', wave: 'vox', vol: 0.07, tier: 1, notes: SUGAR_HOOK },
      { kind: 'pad', tier: 1, vol: 0.045 },
      { kind: 'lead', wave: 'super', vol: 0.03, tier: 2, notes: SUGAR_HOOK, len: 2, cut: [1400, 5200] },     // FEVER: 슈퍼소가 훅을 같이 부른다
      { kind: 'arp', wave: 'pluck', vol: 0.03, tier: 2, oct: 12, cut: [900, 4400], deg: [0, 2, 1, 2, 0, 2, 1, 2, 0, 2, 1, 2, 3, 2, 1, 2] },
      { kind: 'pad', wave: 'strings', vol: 0.06, sec: ['break'] },
      { kind: 'lead', wave: 'piano', vol: 0.09, sec: ['break'], notes: SUGAR_HOOK }
    ]
  }
];

/* 코스별 기본 곡: 13코스 모두 다른 곡, 쉬운 코스일수록 느린 BPM */
const DEFAULT_TRACK = {
  easy: 'limelight',      // 01 경춘선숲길 122
  cheonggye: 'warmup',    // 02 청계천 120
  seokchon: 'riverside',  // 03 석촌호수 124
  normal: 'pulse',        // 04 반포한강공원 130
  yeouido: 'nightbus',    // 05 여의도한강공원 128
  yangjae: 'acidrun',     // 06 양재천 132
  olympic: 'uphill',      // 07 올림픽공원 134
  hard: 'namsan',         // 08 남산 북측순환로 138
  inwang: 'afterburn',    // 09 인왕산 자락길 142
  haneul: 'ravefloor',    // 10 하늘공원·노을공원 145
  anyang: 'frosting',     // 11 안양천 126
  dreamforest: 'backroom',// 12 우이천·북서울꿈의숲 133
  gwanak: 'sugarhigh'     // 13 관악산 둘레길 148
};
