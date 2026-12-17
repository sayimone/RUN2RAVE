/* 리스트밴드형 입장권을 캔버스에 그린다 (1200 x 480). 로고는 js/brand.js의 패스
 * 서체: 숫자·라틴은 Unbounded, 한글은 Pretendard(없으면 Noto Sans KR)
 * 색: 스텁과 기록 숫자는 코스 난이도 색(쉬움 라임 · 보통 블루 · 어려움 핑크), 스텁에는 등급(S~D) */
const DISPLAY = 'Unbounded, "Noto Sans KR", sans-serif';
const KR = '"Pretendard Variable", Pretendard, "Noto Sans KR", sans-serif';
const TICKET_FONTS = ['800 92px Unbounded', '700 20px Unbounded', '600 20px "Pretendard Variable"', '700 20px "Noto Sans KR"'];

function drawLogo(c, key, x, y, h, color) {
  const b = BRAND[key], [vx, vy, vw, vh] = b.viewBox.split(' ').map(Number);
  const k = h / vh;
  c.save(); c.translate(x - vx * k, y - vy * k); c.scale(k, k);
  c.fillStyle = color; b.d.forEach((d) => c.fill(new Path2D(d))); c.restore();
  return vw * k;
}

/* 자간을 준 라벨(캔버스 letterSpacing이 없는 브라우저도 같게) */
function tracked(c, text, x, y, em, align = 'left') {
  const size = parseFloat(c.font.match(/(\d+)px/)[1]), sp = size * em;
  const w = [...text].reduce((s, ch) => s + c.measureText(ch).width + sp, -sp);
  let cx = align === 'right' ? x - w : x;
  for (const ch of text) { c.fillText(ch, cx, y); cx += c.measureText(ch).width + sp; }
  return w;
}

/* 글자가 maxW를 넘으면 줄인다 */
function fitFont(c, text, weight, size, family, maxW) {
  c.font = `${weight} ${size}px ${family}`;
  while (size > 28 && c.measureText(text).width > maxW) { size -= 2; c.font = `${weight} ${size}px ${family}`; }
  return size;
}

function drawTicket(canvas, d) {
  const c = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const accent = d.course.color, ink = '#0A0A0A', paper = '#EEEEEE', mute = '#7A7A7A';
  const STUB = 300, L = 350, R = W - 44;
  c.clearRect(0, 0, W, H);
  c.textAlign = 'left'; c.textBaseline = 'alphabetic';

  // 바탕
  roundRect(c, 0, 0, W, H, 36); c.fillStyle = ink; c.fill();

  // 왼쪽 스텁: 심볼과 등급
  c.save(); roundRect(c, 0, 0, W, H, 36); c.clip();
  c.fillStyle = accent; c.fillRect(0, 0, STUB, H); c.restore();
  drawLogo(c, 'r2r-symbol', 40, 44, 112, ink);
  c.fillStyle = ink; c.font = `700 22px ${DISPLAY}`;
  tracked(c, 'GRADE', 42, 250, 0.2);
  c.font = `800 210px ${DISPLAY}`;
  if (/[SA]/.test(d.grade)) c.fillText(d.grade, 30, 446);
  else { c.lineWidth = 5; c.strokeStyle = ink; c.lineJoin = 'round'; c.strokeText(d.grade, 32, 444); }
  // 절취선
  c.strokeStyle = ink; c.setLineDash([10, 10]); c.lineWidth = 3;
  c.beginPath(); c.moveTo(STUB, 20); c.lineTo(STUB, H - 20); c.stroke();
  c.setLineDash([]);

  // 머리줄: ADMIT ONE · 날짜
  c.fillStyle = mute; c.font = `700 22px ${DISPLAY}`;
  tracked(c, 'ADMIT ONE', L, 70, 0.18);
  tracked(c, d.date, R, 70, 0.08, 'right');
  c.fillStyle = '#262626'; c.fillRect(L, 92, R - L, 2);

  // 이름 + 코스(한글)
  c.fillStyle = paper;
  fitFont(c, d.name.toUpperCase(), 800, 64, DISPLAY, 560);
  c.fillText(d.name.toUpperCase(), L, 172);
  c.fillStyle = '#A8A8A8'; c.font = `600 30px ${KR}`;
  c.fillText(`${d.course.name} → ${d.course.to}`, L, 218, 580);

  // 기록: 라벨 위, 숫자 아래
  const stats = [['AVG SPEED', d.avgKmh.toFixed(1), 'KM/H'], ['ACCURACY', `${d.acc}`, '%']];
  let x = L;
  stats.forEach(([label, v, unit]) => {
    c.fillStyle = mute; c.font = `700 19px ${DISPLAY}`;
    tracked(c, label, x, 276, 0.14);
    c.fillStyle = accent; c.font = `800 80px ${DISPLAY}`;
    c.fillText(v, x - 4, 356);
    let w = c.measureText(v).width + 8;
    c.font = `700 22px ${DISPLAY}`;
    c.fillText(unit, x + w, 356);
    w += c.measureText(unit).width;
    x += Math.max(w, 160) + 52;
  });

  // 아랫줄: 시그니처 · 곡
  drawLogo(c, 'r2r-sig', L, 398, 34, paper);
  c.fillStyle = mute; c.font = `700 19px ${DISPLAY}`;
  tracked(c, `${d.track.toUpperCase()} · ${d.bpm} BPM`, R, 428, 0.1, 'right');

  // 베뉴 도장
  drawStamp(c, d.course.venue, 1062, 214, accent);
}

function drawStamp(c, venue, x, y, color) {
  const id = venue.style, label = venue.id;
  c.save(); c.translate(x, y);
  c.strokeStyle = color; c.lineWidth = 6; c.lineCap = 'round'; c.lineJoin = 'round';
  if (id === 'loop') {
    [22, 44, 66].forEach((r, i) => { c.globalAlpha = 1 - i * 0.3; c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.stroke(); });
  } else if (id === 'ripple') {
    for (let k = 0; k < 3; k++) {
      c.globalAlpha = 1 - k * 0.3; c.beginPath();
      for (let i = -72; i <= 72; i += 4) c.lineTo(i, -28 + k * 28 + Math.sin(i / 13) * 9);
      c.stroke();
    }
  } else {
    c.beginPath();
    const pts = [-72, 18, -50, -28, -27, 18, -4, -46, 18, 18, 40, -28, 72, 9];
    for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.stroke();
  }
  c.globalAlpha = 1;
  c.fillStyle = color; c.font = `700 22px ${DISPLAY}`; c.textAlign = 'center';
  c.fillText(label.toUpperCase(), 0, 106);
  c.restore();
  c.textAlign = 'left';
}

function roundRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
