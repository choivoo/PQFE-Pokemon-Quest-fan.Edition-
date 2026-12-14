/* 스타디움 라이브 모드 — 위에서 내려다본 경기장에서 포켓몬이 실시간으로 자유롭게 움직이며 script.js 의 결승전을 재현 */
const G = window.GAME;
const $ = s => document.querySelector(s);
window.SPEED = 1; let PAUSED = false;
// 0.5초 단위 영상 분석으로 잰 구간별 원본 길이 ÷ 재현 길이 (구간 시작 시각 → 보정 배속)
const SEG = {0:4.4,29:3.4,50.5:2.17,75.5:2.02,94:3.4,130:1.75,163:2.41,183:4.5,209.5:4.5,225:2.55,307:1}; let CATCH = 1; const SP = () => window.SPEED * CATCH;
const rnd = Math.random;
const wait = ms => new Promise(r => {
  let left = ms, last = performance.now();
  const tick = now => { if (!PAUSED) left -= (now - last) * SP(); last = now; left <= 0 ? r() : requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
});
function tween(dur, fn) {
  return new Promise(res => {
    let t = 0, last = performance.now();
    const step = now => { if (!PAUSED) t += (now - last) * SP() / dur; last = now; fn(Math.min(1, t)); t >= 1 ? res() : requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
}
const easeIO = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
const easeOut = t => 1 - Math.pow(1 - t, 3);

/* ---------- 사운드 ---------- */
let AC;
function beep(f = 440, d = .08, type = 'square', v = .04) {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f; g.gain.value = v;
    o.connect(g); g.connect(AC.destination); o.start(); g.gain.exponentialRampToValueAtTime(1e-4, AC.currentTime + d); o.stop(AC.currentTime + d);
  } catch (e) {}
}

/* ---------- 화면 맞추기 ---------- */
function fit() { $('#stage').style.transform = `scale(${$('#wrap').clientWidth / 960})`; }
addEventListener('resize', fit); fit();

/* ================= 경기장 그리기 (반해상도 픽셀) ================= */
const F = { cx:600, cy:400, rx:470, ry:255 };            // 월드 좌표의 필드 타원
function seeded(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }
function drawField(kind) {
  const c = $('#bg').getContext('2d'), r = seeded(kind === 'rock' ? 7 : 11);
  const cx = F.cx / 2, cy = F.cy / 2, rx = F.rx / 2, ry = F.ry / 2;
  const inE = (x, y, ax, ay) => ((x - cx) / ax) ** 2 + ((y - cy) / ay) ** 2 <= 1;
  c.fillStyle = '#20263a'; c.fillRect(0, 0, 600, 380);
  // 관중석: 계단식 좌석 줄마다 사람 도트(머리+몸)를 앉히고, 지우(빨강)/알랭(파랑) 응원 구역과 깃발·조명탑
  const shirt = ['#e8c070', '#d85050', '#5080d0', '#f0f0f0', '#70c070', '#c070c0', '#f09040', '#3a4560', '#f0e060'];
  const skin = ['#f2c9a0', '#e0a878', '#c08858', '#f8dcc0'];
  const hair = ['#3a2a20', '#202020', '#8a5a30', '#e0c060', '#b04030', '#606878'];
  for (let k = 0; k < 9; k++) {
    const ax = rx + 30 + k * 16, ay = ry + 28 + k * 13;
    c.fillStyle = k % 2 ? '#3a4058' : '#323850'; c.beginPath(); c.ellipse(cx, cy, ax + 16, ay + 13, 0, 0, 7); c.ellipse(cx, cy, ax, ay, 0, 0, 7); c.fill('evenodd');
    const n = Math.floor((ax + ay) * 1.6);
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + r() * .01, px = cx + Math.cos(a) * (ax + 7), py = cy + Math.sin(a) * (ay + 6);
      if (px < -4 || px > 604 || py < -4 || py > 384 || r() < .12) continue;
      const side = Math.cos(a) < -.25 ? 0 : Math.cos(a) > .25 ? 1 : -1;
      let sc = shirt[Math.floor(r() * shirt.length)]; if (side >= 0 && r() < .45) sc = side ? '#3a7ad8' : '#d8322a';
      c.fillStyle = sc; c.fillRect(px - 1.5, py, 3, 3);
      c.fillStyle = skin[Math.floor(r() * skin.length)]; c.fillRect(px - 1, py - 2, 2, 2);
      c.fillStyle = hair[Math.floor(r() * hair.length)]; c.fillRect(px - 1, py - 3, 2, 1);
    }
  }
  // 응원 깃발
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * Math.PI * 2 + .2, px = cx + Math.cos(a) * (rx + 70), py = cy + Math.sin(a) * (ry + 58);
    c.fillStyle = '#ddd'; c.fillRect(px, py - 8, 1, 9); c.fillStyle = Math.cos(a) < 0 ? '#d8322a' : '#3a7ad8'; c.fillRect(px + 1, py - 8, 6, 4);
  }
  // 조명탑
  for (const [px, py] of [[24, 24], [576, 24], [24, 356], [576, 356]]) {
    c.fillStyle = '#596480'; c.fillRect(px - 2, py - 2, 4, 14); c.fillStyle = '#20263a'; c.fillRect(px - 9, py - 8, 18, 8);
    c.fillStyle = '#fff8d0'; for (let j = 0; j < 4; j++) c.fillRect(px - 8 + j * 4, py - 7, 3, 3);
  }
  // 전광판
  c.fillStyle = '#141a2c'; c.fillRect(cx - 50, 2, 100, 22); c.fillStyle = '#2a9ad8'; c.fillRect(cx - 48, 4, 47, 18); c.fillStyle = '#d8322a'; c.fillRect(cx + 1, 4, 47, 18);
  c.fillStyle = '#fff'; c.font = 'bold 9px sans-serif'; c.textAlign = 'center'; c.fillText('ASH', cx - 25, 16); c.fillText('ALAIN', cx + 25, 16);
  // 벽·트랙
  const ring = (ax, ay, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(cx, cy, ax, ay, 0, 0, 7); c.fill(); };
  ring(rx + 24, ry + 24, '#46546f'); ring(rx + 19, ry + 19, '#2a9ad8'); ring(rx + 15, ry + 15, '#d8322a');
  c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.setLineDash([6, 5]); c.beginPath(); c.ellipse(cx, cy, rx + 9, ry + 9, 0, 0, 7); c.stroke(); c.setLineDash([]);
  ring(rx + 4, ry + 4, '#e8eef8'); ring(rx + 2, ry + 2, '#5ab8e8');
  // 트레이너 박스
  for (const x of [cx - rx - 4, cx + rx + 4]) { c.fillStyle = '#5ab8e8'; c.fillRect(x - 16, cy - 10, 32, 20); c.fillStyle = '#e8eef8'; c.fillRect(x - 13, cy - 7, 26, 14); }
  // 필드
  c.save(); c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, 7); c.clip();
  if (kind === 'grid') {   // 필드 전환 중: 바닥이 내려가며 드러나는 홀로그램 격자판
    c.fillStyle = '#0c3a38'; c.fillRect(0, 0, 600, 380);
    c.strokeStyle = '#1fa59a'; c.lineWidth = 1;
    for (let x = 0; x <= 600; x += 6) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 380); c.stroke(); }
    for (let y = 0; y <= 380; y += 6) { c.beginPath(); c.moveTo(0, y); c.lineTo(600, y); c.stroke(); }
    c.fillStyle = 'rgba(80,255,220,.15)'; c.fillRect(0, 0, 600, 380);
  } else if (kind === 'rock') {
    c.fillStyle = '#c9a66a'; c.fillRect(0, 0, 600, 380);
    for (let i = 0; i < 2600; i++) { c.fillStyle = r() < .5 ? '#b8935a' : '#d8b87e'; c.fillRect(r() * 600 | 0, r() * 380 | 0, 2, 2); }
    // 절벽 지층
    for (let k = 0; k < 4; k++) {
      const y0 = 92 + k * 15;
      c.fillStyle = k % 2 ? '#a17a46' : '#8f6a3c'; c.beginPath(); c.moveTo(0, y0);
      for (let x = 0; x <= 600; x += 10) c.lineTo(x, y0 + Math.sin(x / 37 + k) * 5 + Math.sin(x / 13) * 2);
      c.lineTo(600, y0 + 14); for (let x = 600; x >= 0; x -= 10) c.lineTo(x, y0 + 14 + Math.sin(x / 41 + k) * 4); c.closePath(); c.fill();
      c.strokeStyle = '#e0c088'; c.lineWidth = 1; c.beginPath();
      for (let x = 0; x <= 600; x += 10) c.lineTo(x, y0 + Math.sin(x / 37 + k) * 5 + Math.sin(x / 13) * 2); c.stroke();
    }
    c.fillStyle = 'rgba(60,40,20,.25)'; c.fillRect(0, 152, 600, 6);
    // 강
    const river = (w, col) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(cx - 20, 60); c.bezierCurveTo(cx - 60, 150, cx + 10, 200, cx - 30, 250); c.bezierCurveTo(cx - 60, 300, cx + 20, 330, cx + 10, 340); c.stroke(); };
    river(18, '#9ad8ff'); river(13, '#2f86d8'); river(5, '#62b4f0');
    c.fillStyle = '#62b4f0'; c.beginPath(); c.ellipse(cx - 14, 150, 18, 9, 0, 0, 7); c.fill();
    for (let i = 0; i < 26; i++) {
      const x = r() * 600, y = 160 + r() * 200; if (!inE(x, y, rx - 10, ry - 10)) continue;
      c.fillStyle = '#7a6848'; c.beginPath(); c.arc(x, y, 3 + r() * 3, 0, 7); c.fill(); c.fillStyle = '#a89470'; c.fillRect(x - 2, y - 3, 2, 2);
    }
  } else {
    c.fillStyle = '#58a646'; c.fillRect(0, 0, 600, 380);
    for (let y = 0; y < 380; y += 4) for (let x = 0; x < 600; x += 4) { const v = r(); if (v < .25) { c.fillStyle = v < .12 ? '#4c963c' : '#66b654'; c.fillRect(x, y, 4, 4); } }
    const path = (pts, w) => { c.strokeStyle = '#c8b07a'; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(...pts[0]); c.bezierCurveTo(...pts[1], ...pts[2], ...pts[3]); c.stroke(); };
    path([[60, 170], [200, 120], [380, 230], [560, 170]], 6); path([[150, 330], [230, 220], [300, 200], [330, 60]], 5); path([[420, 340], [430, 260], [520, 250], [580, 230]], 4);
    for (let i = 0; i < 70; i++) {
      const x = r() * 600, y = r() * 380; if (!inE(x, y, rx - 6, ry - 6) || inE(x, y, rx * .55, ry * .5)) continue;
      const s = 4 + r() * 5; c.fillStyle = '#2c6628'; c.beginPath(); c.arc(x, y, s, 0, 7); c.fill(); c.fillStyle = '#3f8a35'; c.beginPath(); c.arc(x - 1, y - 2, s * .6, 0, 7); c.fill();
    }
  }
  c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2; c.beginPath(); c.ellipse(cx, cy, 34, 22, 0, 0, 7); c.stroke();
  c.restore();
  c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(cx, cy + 6, rx, ry, 0, 0, 7); c.lineWidth = 6; c.strokeStyle = 'rgba(0,0,0,.25)'; c.stroke();
}

/* 필드 교체: 이전 바닥을 복사해 덮어두고, 새 바닥 위로 걷어내며 드러낸다 */
async function fieldWipe(kind, ms, fade) {
  const bg = $('#bg'), ov = document.createElement('canvas'); ov.width = 600; ov.height = 380; ov.getContext('2d').drawImage(bg, 0, 0);
  ov.style.cssText = 'position:absolute;inset:0;width:1200px;height:760px;image-rendering:pixelated;z-index:0'; bg.after(ov);
  drawField(kind);
  await tween(ms, t => { if (fade) ov.style.opacity = 1 - t; else ov.style.clipPath = `inset(${t * 100}% 0 0 0)`; });
  ov.remove();
}
/* 관중 카메라 플래시·환호 (배경 위 오버레이 캔버스) */
let CHEER = 0;
function cheer(ms = 1800) { CHEER = Math.max(CHEER, ms / 1000); }
const crowdC = document.createElement('canvas'); crowdC.width = 600; crowdC.height = 380;
crowdC.style.cssText = 'position:absolute;inset:0;width:1200px;height:760px;pointer-events:none;image-rendering:pixelated';
$('#bg').after(crowdC);
function crowdFrame(dt) {
  const c = crowdC.getContext('2d'); c.clearRect(0, 0, 600, 380);
  if (CHEER > 0) CHEER -= dt;
  const n = CHEER > 0 ? 14 : 3;
  for (let i = 0; i < n; i++) {
    const a = rnd() * 7, k = rnd(), px = F.cx / 2 + Math.cos(a) * (F.rx / 2 + 34 + k * 140), py = F.cy / 2 + Math.sin(a) * (F.ry / 2 + 30 + k * 115);
    c.fillStyle = rnd() < .5 ? '#ffffff' : '#fff6b0'; c.fillRect(px, py, 2, 2);
    if (CHEER > 0 && rnd() < .5) { c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(px - 1, py - 1, 4, 4); }
  }
}

/* ================= 월드 / 카메라 ================= */
const world = $('#world');
const LFX = makeFX(world);
const cam = { x:F.cx, y:F.cy, z:1.2, tz:1.2, focus:null };
function camUpdate(dt) {
  const ms = mons.filter(m => m && m.alive);
  let fx = F.cx, fy = F.cy;
  if (cam.focus) { fx = cam.focus.x; fy = cam.focus.y; }
  else if (ms.length) { fx = ms.reduce((a, m) => a + m.x, 0) / ms.length; fy = ms.reduce((a, m) => a + m.y, 0) / ms.length - 40; }
  const k = Math.min(1, dt * 2.5);
  cam.x += (fx - cam.x) * k; cam.y += (fy - cam.y) * k; cam.z += (cam.tz - cam.z) * Math.min(1, dt * 3);
  let tx = 480 - cam.x * cam.z, ty = 270 - cam.y * cam.z;
  tx = Math.min(0, Math.max(960 - 1200 * cam.z, tx)); ty = Math.min(0, Math.max(540 - 760 * cam.z, ty));
  world.style.transform = `translate(${tx}px,${ty}px) scale(${cam.z})`;
}
async function camShake(p = 10, ms = 350) {
  await tween(ms, t => { world.style.marginLeft = `${(rnd() - .5) * p * (1 - t)}px`; world.style.marginTop = `${(rnd() - .5) * p * (1 - t)}px`; });
  world.style.marginLeft = world.style.marginTop = '0';
}
async function flashScreen(a = .8, ms = 300) { const f = $('#flashL'); await tween(ms, t => f.style.opacity = a * (1 - t)); f.style.opacity = 0; }

/* ================= 포켓몬 ================= */
const SD = 'https://play.pokemonshowdown.com/sprites/';
const POKEAPI = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/';
const FLY = ['noivern', 'talonflame', 'unfezant', 'charizard'];
const team = [[], []], mons = [null, null];
const TRAINER = [{ x:F.cx - F.rx - 8, y:F.cy + 12 }, { x:F.cx + F.rx + 8, y:F.cy + 12 }];
const HOME = [{ x0:310, x1:560, y0:250, y1:575 }, { x0:640, x1:890, y0:250, y1:575 }];

function makeMon(side, key) {
  const d = G.pokemon[key];
  return { side, key, d, form:null, name:d.name, types:[...d.types], dex:d.dex, hp:REPLAY_HP[key], max:REPLAY_HP[key],
           alive:false, x:0, y:0, tx:0, ty:0, retarget:0, busy:0, hover:FLY.includes(key) ? 26 : 0, t:rnd() * 9, el:null, flip:1 };
}
function sprites(m) {
  const k = m.form || m.key;
  const E = window.EMBED_SPRITES || {};
  return [...(E[k] ? [{ src:E[k], s:.62 }] : []), { src:`sprites/${k}.gif`, s:1.3 }, { src:`sprites/${k}.png`, s:1.1 }, { src:`${SD}ani/${k}.gif`, s:1.3 },
          { src:`${SD}gen5/${k}.png`, s:1.05 }, { src:`${POKEAPI}${m.dex}.png`, s:1.05 }];
}
function loadImg(img, list, onok) {
  let i = 0;
  const next = () => { if (i >= list.length) { img.onerror = null; return; } const c = list[i++]; img.dataset.s = c.s; img.src = c.src; };
  img.onerror = next; img.onload = () => onok && onok(img); next();
}
function sizeImg(img) { img.style.width = Math.round(img.naturalWidth * +img.dataset.s) + 'px'; }
function spawnEl(m) {
  const el = document.createElement('div'); el.className = 'mon';
  el.innerHTML = '<div class="shadow"></div><div class="body"><img alt=""></div>';
  world.appendChild(el); m.el = el; m.img = el.querySelector('img'); m.body = el.querySelector('.body');
  loadImg(m.img, sprites(m), sizeImg);
}
function setSprite(m) { loadImg(m.img, sprites(m), sizeImg); }
const head = m => ({ x:m.x, y:m.y - m.hover - 34 });     // 몸 중심 (이펙트 기준점)
const foeOf = m => mons[1 - m.side];

// 영상 0.5초 단위 분석에서 뽑은 구간별 움직임 성격 (경기 시계 기준)
//  · 대부분 상대와 150~300px 간격을 두고 필드 전체를 돌며 자리를 서로 바꾼다 (진영 고정 X)
//  · 불화살빈나 vs 켄호로우(94~130s)는 경기장 끝까지 크게 날아다니는 공중전
//  · 지우개굴닌자 vs 메가리자몽X(225s~)는 근접 난타전: 붙었다 떨어졌다를 빠르게 반복
const STYLE = [
  { t0:0,   d0:150, d1:300, v0:70,  v1:130 },
  { t0:94,  d0:220, d1:520, v0:150, v1:240 },
  { t0:130, d0:140, d1:300, v0:70,  v1:140 },
  { t0:225, d0:60,  d1:200, v0:120, v1:220 },
];
function inField(x, y) { const dx = (x - F.cx) / (F.rx - 70), dy = (y - F.cy) / (F.ry - 50), r = Math.hypot(dx, dy); return r <= 1 ? [x, y] : [F.cx + (x - F.cx) / r, F.cy + (y - F.cy) / r]; }
function newTarget(m) {
  const st = STYLE.filter(s => clock >= s.t0).pop(), o = foeOf(m);
  let x, y;
  if (o && o.alive) {
    const cur = Math.atan2(m.y - o.y, m.x - o.x), a = cur + (rnd() - .5) * 2.4, d = st.d0 + rnd() * (st.d1 - st.d0);
    x = o.x + Math.cos(a) * d; y = o.y + Math.sin(a) * d * .7;
  } else { x = F.cx + (rnd() - .5) * F.rx; y = F.cy + (rnd() - .5) * F.ry; }
  [m.tx, m.ty] = inField(x, y);
  m.retarget = .6 + rnd() * 1.2; m.spd = st.v0 + rnd() * (st.v1 - st.v0);
}
let lastT = performance.now(), clock = 0, RIDE = false;
function frame(now) {
  const dt = Math.min(.05, (now - lastT) / 1000) * (PAUSED ? 0 : window.SPEED); lastT = now;
  if (RUNNING) { clock += dt; const s = Math.floor(clock); $('#clock').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
  for (const m of mons) {
    if (!m || !m.el) continue;
    m.t += dt;
    if (m.alive && !m.busy) {
      m.retarget -= dt; const dx = m.tx - m.x, dy = m.ty - m.y, d = Math.hypot(dx, dy);
      if (m.retarget <= 0 || d < 4) newTarget(m);
      else { const v = Math.min(d, m.spd * dt); m.x += dx / d * v; m.y += dy / d * v; }
    }
    const o = foeOf(m);
    if (o && o.alive && !m.lockFace) m.flip = o.x > m.x ? -1 : 1;
    const moving = !m.busy && Math.hypot(m.tx - m.x, m.ty - m.y) > 4;
    const bob = m.hover ? Math.sin(m.t * 4) * 5 : (moving ? -Math.abs(Math.sin(m.t * 10)) * 3 : 0);
    m.el.style.transform = `translate(${m.x}px,${m.y}px)`;
    m.el.style.zIndex = 20 + Math.round(m.y / 10);
    m.body.style.transform = `translate(-50%,-100%) translateY(${-m.hover + bob}px) scaleX(${m.flip})` + (m.squash ? ` scale(${m.squash})` : '');
  }
  camUpdate(dt); crowdFrame(dt);
  if (RIDE) { const r0 = mons[0], r1 = mons[1]; if (r0 && r1) { r0.x = r1.x; r0.y = r1.y + 1; r0.hover = 58 + Math.sin(r0.t * 20) * 3; } }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

async function moveTo(m, x, y, ms, ease = easeIO) { const x0 = m.x, y0 = m.y; await tween(ms, t => { const k = ease(t); m.x = x0 + (x - x0) * k; m.y = y0 + (y - y0) * k; }); }
async function blink(m, n = 3) { for (let i = 0; i < n; i++) { m.img.style.filter = 'brightness(3)'; await wait(60); m.img.style.filter = ''; await wait(60); } }
async function knock(m, from, dist = 30) {
  const a = Math.atan2(m.y - from.y, m.x - from.x); m.busy++;
  await Promise.all([moveTo(m, m.x + Math.cos(a) * dist, m.y + Math.sin(a) * dist * .6, 200, easeOut), blink(m)]); m.busy--;
}
async function dodge(m, from) {
  const a = Math.atan2(m.y - from.y, m.x - from.x) + (rnd() < .5 ? 1.57 : -1.57); m.busy++;
  const g = ghost(m); await moveTo(m, m.x + Math.cos(a) * 70, m.y + Math.sin(a) * 50, 180, easeOut); g.remove(); m.busy--;
}
function ghost(m, op = .45) {
  const g = m.el.cloneNode(true); g.classList.add('ghost'); g.style.opacity = op; world.appendChild(g); return g;
}
/* 돌진 공격: 상대 바로 앞까지 달려가 부딪친 뒤 (기다리지 않고) 되돌아감 */
async function dash(a, d, big) {
  a.busy++; a.lockFace = true;
  const ang = Math.atan2(d.y - a.y, d.x - a.x), back = { x:a.x - Math.cos(ang) * 18, y:a.y - Math.sin(ang) * 12 };
  await moveTo(a, back.x, back.y, 120);
  const gs = [];
  await tween(big ? 260 : 200, t => { if (rnd() < .5 && gs.length < 4) gs.push(ghost(a, .3)); const k = easeIO(t);
    a.x = back.x + (d.x - Math.cos(ang) * 46 - back.x) * k; a.y = back.y + (d.y - Math.sin(ang) * 20 - back.y) * k; });
  gs.forEach(g => g.remove());
  const rx = a.x - Math.cos(ang) * 110, ry = a.y - Math.sin(ang) * 60;
  setTimeout(() => moveTo(a, rx, ry, 380).then(() => { a.busy--; a.lockFace = false; newTarget(a); }), 120 / SP());
  camShake(big ? 12 : 6, 200);
}
async function glowM(m, col, ms = 400) { m.img.style.filter = `drop-shadow(0 0 8px ${col}) brightness(1.5)`; await wait(ms); m.img.style.filter = ''; }
async function cloneFx(m, n = 6) {
  m.busy++; const gs = [];
  for (let i = 0; i < n; i++) { const g = ghost(m, .6); gs.push(g); const a = i / n * Math.PI * 2;
    g.animate([{ transform:g.style.transform }, { transform:`translate(${m.x + Math.cos(a) * 80}px,${m.y + Math.sin(a) * 45}px)` }], { duration:500 / SP(), fill:'forwards', easing:'ease-out' }); }
  await wait(900); gs.forEach(g => g.remove()); m.busy--;
}
async function speedFx(m) { m.busy++; for (let i = 0; i < 5; i++) { const g = ghost(m, .4); await moveTo(m, m.x + (rnd() - .5) * 160, m.y + (rnd() - .5) * 90, 90); g.remove(); } m.busy--; }

/* ================= 기술 연출 (월드 좌표) ================= */
const col = t => G.types[t].color;
function stagger(n, gap, fn) { return Promise.all(Array.from({ length:n }, (_, i) => wait(i * gap).then(() => fn(i)))); }
const LIVE_FX = {
  thunderbolt:  (a, d, A, B) => Promise.all([glowM(a, '#ffe23a', 300), LFX.bolt(A, B, '#ffe23a', 600, 5), flashScreen(.25, 300)]),
  electroball:  (a, d, A, B) => LFX.orb(A, B, '#ffe23a', 15, 560, 70),
  irontail:     async (a, d, A, B) => { await glowM(a, '#e8e8ff', 220); await dash(a, d); await LFX.slash(head(d), '#ffffff', 1, 60, 260, -.5); },
  quickattack:  async (a, d) => { await dash(a, d); LFX.spray(head(d).x, head(d).y, 16, '#fff', { speed:6, size:5 }); },
  boomburst:    (a, d, A, B) => Promise.all([LFX.rings(A, '#9af0f0', 340, 6, 900, 8), camShake(10, 600), flashScreen(.2, 400)]),
  dragonclaw:   async (a, d) => { await dash(a, d); await LFX.slash(head(d), '#a070ff', 3, 50, 280); },
  dragonpulse:  (a, d, A, B) => LFX.beam(A, B, '#7038f8', 750, 20, '#c8a8ff', 12),
  airslash:     (a, d, A, B) => stagger(3, 110, i => LFX.proj(A, { x:B.x, y:B.y + (i - 1) * 14 }, LFX.shapes.crescent('#d8ecff'), 420)),
  razorwind:    (a, d, A, B) => stagger(4, 90, i => LFX.proj(A, { x:B.x, y:B.y + (i - 1.5) * 18 }, LFX.shapes.crescent('#ffffff'), 400)),
  highjumpkick: async (a, d) => { a.hover += 60; await wait(150); a.hover -= 60; await dash(a, d, true); LFX.spray(head(d).x, head(d).y, 34, ['#ff6040', '#fff'], { speed:8, size:7 }); },
  flyingpress:  async (a, d) => { a.hover += 90; await wait(220); a.hover -= 90; await dash(a, d, true); LFX.rings(head(d), '#a890f0', 80, 2, 320); LFX.spray(head(d).x, head(d).y, 30, ['#c03028', '#a890f0', '#fff'], { speed:8, size:7 }); },
  xscissor:     async (a, d) => { await dash(a, d); await Promise.all([LFX.slash(head(d), '#c8e020', 1, 55, 280, -.8), LFX.slash(head(d), '#c8e020', 1, 55, 280, .8)]); },
  karatechop:   async (a, d) => { await dash(a, d); await LFX.slash(head(d), '#ffffff', 1, 55, 240, 1.4); },
  bravebird:    async (a, d, A) => { await Promise.all([LFX.aura(A, '#6ab0ff', 400), glowM(a, '#4aa0ff', 400)]); await dash(a, d, true); LFX.spray(head(d).x, head(d).y, 40, ['#6ab0ff', '#fff'], { speed:9, size:8 }); },
  skyattack:    async (a, d, A) => { await Promise.all([LFX.aura(A, '#fff2a0', 400), glowM(a, '#fff2a0', 400)]); await dash(a, d, true); LFX.spray(head(d).x, head(d).y, 36, ['#ffe080', '#fff'], { speed:9, size:8 }); },
  flamecharge:  async (a, d, A) => { await LFX.aura(A, '#ff7a20', 350); await dash(a, d); LFX.spray(head(d).x, head(d).y, 24, ['#ff7a20', '#ffd040'], { speed:6, size:7 }); },
  steelwing:    async (a, d) => { await glowM(a, '#ffffff', 220); await dash(a, d); await LFX.slash(head(d), '#e0e0f0', 2, 44, 240, -.3); },
  wingattack:   async (a, d) => { await dash(a, d); await LFX.slash(head(d), '#c0b0ff', 2, 40, 240, -.3); },
  aerialace:    async (a, d) => { await dash(a, d); await LFX.slash(head(d), '#ffffff', 1, 75, 220, -.6); },
  cut:          async (a, d) => { await dash(a, d); await LFX.slash(head(d), '#ffffff', 1, 60, 220, .6); },
  aquatail:     async (a, d) => { await dash(a, d); LFX.spray(head(d).x, head(d).y, 30, ['#6890f0', '#c8e0ff'], { speed:6, size:7, g:.2 }); },
  watershuriken:(a, d, A, B) => {
    const big = a.form === 'greninja-ash';
    return LFX.proj(A, B, LFX.shapes.shuriken(big ? '#4aa8ff' : '#7ec8ff', big ? 38 : 15), big ? 650 : 400, big ? 40 : 12)
      .then(() => LFX.spray(B.x, B.y, big ? 60 : 22, ['#6890f0', '#c8e0ff', '#fff'], { speed:big ? 10 : 6, size:big ? 10 : 6 }));
  },
  doubleteam:   a => cloneFx(a),
  nightslash:   async (a, d) => { await dash(a, d); await LFX.slash(head(d), '#2a1a3a', 1, 75, 240, -.7); LFX.spray(head(d).x, head(d).y, 14, '#9a60ff'); },
  stoneedge:    (a, d) => LFX.spikes({ x:d.x, y:d.y - 20 }, '#c8a860'),
  crunch:       async (a, d) => { await dash(a, d); await LFX.jaws(head(d), '#4a3048'); },
  darkpulse:    (a, d, A, B) => Promise.all([LFX.travelRings(A, B, '#7a4aaa', 650), LFX.beam(A, B, '#3a2050', 650, 12, '#9a60ff', 8)]),
  earthquake:   async (a, d) => { await Promise.all([camShake(16, 800), LFX.cracks({ x:d.x, y:d.y - 30 }, 800), LFX.spray(d.x, d.y, 34, ['#8b6b3a', '#c8a860'], { speed:5, size:7, g:.3, dir:-Math.PI / 2, spread:2 })]); },
  icebeam:      (a, d, A, B) => LFX.beam(A, B, '#78d0ff', 750, 16, '#ffffff', 5).then(() => LFX.spray(B.x, B.y, 26, ['#a8f0ff', '#fff'], { speed:4, size:6 })),
  thunderpunch: async (a, d) => { await glowM(a, '#ffe23a', 220); await dash(a, d); LFX.bolt({ x:head(d).x, y:head(d).y - 90 }, head(d), '#ffe23a', 280); LFX.spray(head(d).x, head(d).y, 26, ['#ffe23a', '#fff'], { speed:7, size:7 }); },
  metalclaw:    async (a, d) => { await dash(a, d); await LFX.slash(head(d), '#d8d8f0', 3); },
  ironhead:     async (a, d) => { await glowM(a, '#e0e0ff', 220); await dash(a, d, true); LFX.spray(head(d).x, head(d).y, 28, ['#e0e0ff', '#fff'], { speed:8, size:7 }); },
  meteormash:   async (a, d, A) => { await Promise.all([LFX.aura(A, '#b0d0ff', 300), glowM(a, '#b0d0ff', 300)]); await dash(a, d, true); LFX.spray(head(d).x, head(d).y, 36, ['#b0d0ff', '#fff', '#ffe080'], { speed:9, size:8 }); },
  agility:      a => speedFx(a),
  blastburn:    async (a, d, A, B) => { LFX.stream(A, B, ['#ff5a10', '#ffb020', '#ffe080'], 520, .2, 12); await wait(380); await Promise.all([LFX.eruption({ x:d.x, y:d.y - 30 }, ['#ff5a10', '#ff8a20', '#ffb020']), flashScreen(.4, 700), camShake(16, 700)]); },
  flamethrower: (a, d, A, B) => LFX.stream(A, B, ['#ff5a10', '#ff9a20', '#ffd040'], 800),
  supersonic:   (a, d, A, B) => LFX.travelRings(A, B, '#e0e0ff', 650),
  protect:      (a, d, A) => LFX.barrier(A, '#60ff90', 800),
  raindance:    (a, d, A) => LFX.aura(A, '#6aa8ff', 800),
  bide:         a => glowM(a, '#ff4040', 700),
  guillotine:   async (a, d) => { await dash(a, d, true); await Promise.all([LFX.slash(head(d), '#ffffff', 1, 100, 300, -.8), LFX.slash(head(d), '#ffffff', 1, 100, 300, .8), flashScreen(.9, 450)]); },
  focusblast:   (a, d, A, B) => LFX.orb(A, B, '#ff8a20', 24, 700, 40),
  thunderwave:  (a, d, A, B) => LFX.travelRings(A, B, '#ffe23a', 520).then(() => LFX.rings(B, '#ffe23a', 50, 3, 400, 3)),
  rockslide:    (a, d) => LFX.fall({ x:d.x, y:d.y - 30 }, '#a88850', 7, 800, 20),
};
async function liveFx(a, d, id, B) {
  const A = head(a); B = B || head(d);
  const f = LIVE_FX[id]; if (f) await f(a, d, A, B); else await dash(a, d);
}

/* ================= HUD / 텍스트 ================= */
const TR = [{ key:'ash', name:'지우', en:'ASH', c:'#e8402e' }, { key:'alain', name:'알랭', en:'ALAIN', c:'#2a8ae8' }];
function renderHud(side) {
  const m = mons[side], box = $('#hud' + side), t = TR[side];
  box.style.setProperty('--c', t.c);
  if (!m) { box.innerHTML = ''; return; }
  const p = Math.max(0, m.hp / m.max * 100);
  box.innerHTML = `<div class="top"><div class="icon"><img alt=""></div><div class="info">
      <div class="name">${m.name}</div><div class="types">${m.types.map(x => `<span style="background:${col(x)}">${G.types[x].label}</span>`).join('')}</div>
      <div class="bar"><div class="delay" style="width:${p}%"></div><div class="fill" style="width:${p}%;background:${hpCol(p)}"></div><div class="num">${Math.ceil(m.hp)}</div></div></div></div>
    <div class="row2"><span class="tp"></span><span class="balls">${team[side].map(x => `<span class="${x.hp > 0 ? '' : 'x'}"></span>`).join('')}</span><span class="tn">${t.en}</span></div>`;
  const ic = box.querySelector('.icon img'); loadImg(ic, sprites(m).slice(2), null);
  const pc = portrait(t.key); box.querySelector('.tp').appendChild(pc);
}
const hpCol = p => p > 50 ? '#3ecf5a' : p > 20 ? '#f0c020' : '#e03a3a';
async function setHp(m, hp) {
  const from = m.hp; m.hp = Math.max(0, Math.min(m.max, hp));
  const box = $('#hud' + m.side); if (mons[m.side] !== m) return;
  const p = m.hp / m.max * 100;
  box.querySelector('.fill').style.width = p + '%'; box.querySelector('.fill').style.background = hpCol(p);
  box.querySelector('.delay').style.width = p + '%';
  const n = box.querySelector('.num');
  await tween(500, t => n.textContent = Math.round(from + (m.hp - from) * t));
}
function ftext(x, y, text, cls = '') {
  const d = document.createElement('div'); d.className = 'ftext ' + cls; d.textContent = text;
  d.style.left = x + 'px'; d.style.top = y + 'px'; d.style.animationDuration = 1.1 / SP() + 's';
  world.appendChild(d); setTimeout(() => d.remove(), 1100 / SP());
}
function tag(side, text) {
  document.querySelectorAll('.tag.' + (side ? 'r' : 'l')).forEach(e => e.remove());
  const d = document.createElement('div'); d.className = 'tag ' + (side ? 'r' : 'l'); d.textContent = text + '!';
  $('#stage').appendChild(d); setTimeout(() => d.remove(), 1500 / SP());
}
let capT;
function caption(text, ms = 1500) { const c = $('#caption'); c.textContent = text; c.classList.add('on'); clearTimeout(capT); capT = setTimeout(() => c.classList.remove('on'), ms / SP()); return wait(Math.min(ms, 900)); }
async function talk(side, text, ms = 1900) {
  document.querySelectorAll('.talk.' + (side ? 'r' : 'l')).forEach(e => e.remove());
  const t = TR[side], d = document.createElement('div'); d.className = 'talk ' + (side ? 'r' : 'l'); d.style.setProperty('--c', t.c);
  d.appendChild(portrait(t.key)); const s = document.createElement('div'); s.innerHTML = `<b>${t.name}</b>${text}`; d.appendChild(s);
  $('#stage').appendChild(d); beep(side ? 520 : 760, .05);
  await wait(ms); d.remove();
}
async function banner(html, ms = 1300, band = false) {
  const b = $('#banner'); b.innerHTML = html; b.className = 'show' + (band ? ' band' : ''); beep(260, .2, 'triangle', .07);
  await wait(ms); b.className = '';
}
async function cutin(side, text, ms = 1700, monToo = true) {
  const c = $('#cut'), t = TR[side], m = mons[side];
  c.innerHTML = `<div class="half a" style="background:linear-gradient(135deg,${t.c},#000)"></div><div class="half b" style="background:linear-gradient(225deg,${t.c},#fff)"></div><div class="txt">${text}</div>`;
  const pc = portrait(t.key); c.querySelector('.a').appendChild(pc);
  if (monToo && m) { const img = document.createElement('img'); loadImg(img, sprites(m), null); c.querySelector('.b').appendChild(img); }
  c.classList.add('show'); beep(700, .25, 'triangle', .07);
  await wait(ms); c.classList.remove('show');
}

/* ================= 등장 / 퇴장 / 기절 ================= */
async function sendOut(side, key) {
  const m = team[side].find(x => x.key === key); mons[side] = m;
  const tp = TRAINER[side], dest = { x:side ? 790 : 410, y:F.cy + 20 + (rnd() - .5) * 60 };
  m.x = dest.x; m.y = dest.y; m.alive = true; m.busy = 1;
  if (!m.el) spawnEl(m); else setSprite(m);
  m.el.style.opacity = 0;
  renderHud(side);
  await LFX.proj({ x:tp.x, y:tp.y - 40 }, { x:dest.x, y:dest.y - 20 }, c => { c.fillStyle = '#e33'; c.beginPath(); c.arc(0, 0, 9, Math.PI, 0); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, 9, 0, Math.PI); c.fill(); c.fillStyle = '#000'; c.fillRect(-9, -1, 18, 2); }, 520, 110, 10);
  LFX.spray(dest.x, dest.y - 20, 30, ['#fff', '#ffe080', '#ff8080'], { speed:6, size:6 }); beep(660, .1);
  m.el.style.opacity = 1;
  await tween(260, t => m.squash = .2 + .8 * easeOut(t)); m.squash = 0;
  m.busy = 0; newTarget(m);
}
async function recall(side) {
  const m = mons[side]; if (!m) return; m.busy++;
  await LFX.beam(head(m), { x:TRAINER[side].x, y:TRAINER[side].y - 40 }, '#ff5050', 380, 6);
  await tween(250, t => m.squash = Math.max(.05, 1 - t)); m.squash = 0;
  m.el.remove(); m.el = null; m.alive = false; m.busy = 0; mons[side] = null;
}
async function faint(side) {
  const m = mons[side]; m.alive = false; m.busy++; m.hp = 0;
  m.img.style.filter = 'grayscale(1) brightness(.7)';
  await tween(700, t => { m.hover = m.hover * (1 - t); m.el.style.opacity = 1 - t * .9; });
  beep(120, .5, 'triangle', .09);
  await banner(`${m.name} 전투불능!`, 1300);
  m.el.remove(); m.el = null; renderHud(side);
}

/* ================= 스크립트 실행 ================= */
function mvOf(m, id) { const b = G.moves[id], mod = m.form && G.forms[m.form].moveMods && G.forms[m.form].moveMods[id]; return mod ? { ...b, ...mod } : b; }
const texts = f => f.filter(x => typeof x === 'string' && x[0] === '!').map(x => x.slice(1));
async function hit(def, att, hp, type, f) {
  const from = def.hp, crit = f.includes('crit'), combo = f.find(x => /^combo\d$/.test(x)), n = combo ? +combo.slice(5) : 1;
  const h = head(def);
  for (let i = 0; i < n; i++) LFX.spray(h.x + (rnd() - .5) * 20, h.y, 14, [col(type), '#fff'], { speed:6, size:6 });
  ftext(h.x, h.y - 30, String(from - Math.max(0, hp)), crit ? 'crit' : '');
  if (crit) ftext(h.x, h.y - 64, '급소!', 'crit');
  if (n > 1) ftext(h.x + 60, h.y - 50, `${n} HIT COMBO!`, 'se');
  if (f.includes('se')) ftext(h.x, h.y + 6, '효과가 굉장했다!', 'se');
  if (f.includes('nve')) ftext(h.x, h.y + 6, '효과가 별로인 듯하다...', 'nve');
  beep(f.includes('se') ? 150 : 220, .15, 'sawtooth', .07);
  if (crit || hp <= 0) camShake(14, 350);
  await Promise.all([knock(def, att, f.includes('se') || crit ? 45 : 28), setHp(def, hp)]);
}
async function run(e) {
  if (e.t === 'at') { // 원본 영상의 시각(경기 시계 기준)에 맞춘다
    const late = clock - e.at; (window.SYNC = window.SYNC || []).push([e.at, +clock.toFixed(1)]);
    if (late < 0) { CATCH = window.NOCATCH ? 1 : (SEG[e.at] || 1); while (clock < e.at) await wait(50); }
    else CATCH = window.NOCATCH ? 1 : (SEG[e.at] || 1);
    return;
  }
  if (e.t === 'say') return caption(e.text, 1800);
  if (e.t === 'talk') return talk(e.side, e.text, e.ms || 1900);
  if (e.t === 'out') return sendOut(e.side, e.key);
  if (e.t === 'back') { await caption(`${TR[e.side].name}: ${mons[e.side].name}, 돌아와!`, 1200); return recall(e.side); }
  if (e.t === 'faint') { cheer(2200); return faint(e.side); }
  if (e.t === 'weather') { $('#wx').className = e.w || ''; return caption(e.text, 1800); }
  if (e.t === 'chip') { const m = mons[e.side]; ftext(head(m).x, head(m).y - 30, String(m.hp - e.hp)); await Promise.all([blink(m, 2), setHp(m, e.hp)]); return caption(e.text, 1300); }
  if (e.t === 'ride') {   // 영상 2:35~2:38: 피카츄가 메타그로스 머리 위에 올라타 떨어지지 않고 10만볼트
    const p = mons[0], g = mons[1]; p.busy++; cam.focus = head(g); cam.tz = 1.75;
    await caption(e.text || '피카츄가 메타그로스 위로 뛰어올랐다!', 1400);
    const x0 = p.x, y0 = p.y; await tween(520, t => { p.x = x0 + (g.x - x0) * t; p.y = y0 + (g.y - y0) * t; p.hover = Math.sin(t * Math.PI) * 120 + t * 58; });
    RIDE = true; g.spd = 260; ftext(head(g).x, head(g).y - 70, '올라탔다!'); camShake(8, 300);
    await talk(1, '메타그로스, 떨쳐내!', 1500); cam.focus = null; return;
  }
  if (e.t === 'unride') {
    const p = mons[0], g = mons[1]; RIDE = false;
    await caption('메타그로스가 몸을 흔들어 피카츄를 떨쳐냈다!', 1300);
    const x0 = p.x, tx = g.x - 170, ty = g.y + 40; await tween(520, t => { p.x = x0 + (tx - x0) * t; p.y = g.y + (ty - g.y) * t; p.hover = 58 * (1 - t) + Math.sin(t * Math.PI) * 60; });
    p.hover = 0; p.busy--; cam.tz = 1.2; return;
  }
  if (e.t === 'field') {
    const alive = s => team[s].filter(m => m.hp > 0).length;
    cam.focus = { x:F.cx, y:F.cy }; cam.tz = .8; $('#wx').className = ''; cheer(2500);
    const bn = banner(`FIELD CHANGE!<div id="score"><div class="a">${alive(0)}</div><div class="b">${alive(1)}</div></div><span class="sub">ASH  ·  ALAIN</span>`, 3600);
    await wait(700); await fieldWipe('grid', 900, true); await wait(500); await fieldWipe(e.f, 1300, false);
    await bn; cam.focus = null; cam.tz = 1.2; return wait(300);
  }
  if (e.t === 'cutin') return cutin(e.side, e.text);
  if (e.t === 'mega') {
    const m = mons[1]; cam.focus = head(m); cam.tz = 1.7; m.busy++;
    await cutin(1, '리자몽, 진화를 넘어서라! 메가진화!', 2000);
    await Promise.all([LFX.rings(head(m), '#ff6ad5', 90, 4, 900, 6), LFX.rings(head(m), '#6ae1ff', 120, 4, 900, 4), LFX.aura(head(m), '#ffe45a', 900)]);
    await flashScreen(1, 500);
    m.form = 'charizard-megax'; const f = G.forms[m.form]; m.name = f.name; m.types = [...f.types]; m.dex = f.dex; setSprite(m); renderHud(1);
    camShake(14, 500); await banner('메가리자몽X!', 1300);
    m.busy--; cam.focus = null; cam.tz = 1.2; return;
  }
  if (e.t === 'bond') {
    const m = mons[0]; cam.focus = head(m); cam.tz = 1.7; m.busy++;
    await cutin(0, '개굴닌자! 우리 함께 더 강해지자!', 2000);
    await Promise.all([LFX.rings(head(m), '#3a86e0', 110, 6, 1000, 7), LFX.aura(head(m), '#9fe0ff', 1000), LFX.aura(head(m), '#d8322a', 1000)]);
    await flashScreen(1, 500);
    m.form = 'greninja-ash'; const f = G.forms[m.form]; m.name = f.name; m.types = [...f.types]; m.dex = f.dex; setSprite(m); renderHud(0);
    camShake(14, 500); await banner('지우개굴닌자!', 1300);
    m.busy--; cam.focus = null; cam.tz = 1.2; return;
  }
  if (e.t === 'end') {
    await talk(1, '...졌군. 훌륭한 배틀이었다, 지우.', 2400);
    await talk(0, '알랭, 고마워! 너랑 싸워서 정말 즐거웠어!', 2400);
    cam.focus = head(mons[0]); cam.tz = 1.5;
    await banner('ASH WINS!', 2500, true);
    $('#banner').className = 'show band'; $('#again').style.display = 'block'; RUNNING = false; $('#ctrl').style.display = 'none';
    return;
  }
  if (e.t === 'mv') {
    const a = mons[e.by], d = mons[1 - e.by], m = mvOf(a, e.move), f = e.f;
    const custom = f.find(x => typeof x === 'string' && x[0] === ':');
    tag(e.by, m.name);
    if (custom) caption(custom.slice(1), 1500);
    const par = f.find(x => /^par\d$/.test(x));
    if (f.includes('nohit')) { cam.focus = head(a); cam.tz = 1.6; await Promise.all([LFX.aura(head(a), col(m.type), 1000), glowM(a, col(m.type), 1000)]); cam.focus = null; cam.tz = 1.2; return; }
    a.busy++; d.busy++;
    await liveFx(a, d, e.move);
    a.busy--; d.busy--;
    if (f.includes('miss')) { ftext(head(d).x, head(d).y - 30, 'MISS', 'miss'); await dodge(d, a); }
    else if (e.hp != null) await hit(d, a, e.hp, m.type, f);
    if (par) { d.status = 'par'; ftext(head(d).x, head(d).y - 60, '마비!', 'se'); }
    for (const t of texts(f)) await caption(t, 1500);
    const crash = f.find(x => /^crash\d:/.test(x));
    if (crash) { ftext(head(a).x, head(a).y - 30, String(a.hp - +crash.split(':')[1])); await Promise.all([blink(a), setHp(a, +crash.split(':')[1])]); }
    if (e.hp === 0 && e.move === 'guillotine') await banner('일격필살!', 1100);
    return wait(250);
  }
  if (e.t === 'clash') {
    const a = mons[0], l = mons[1], ma = mvOf(a, e.ma), ml = mvOf(l, e.ml);
    tag(0, ma.name); tag(1, ml.name);
    const mid = { x:(a.x + l.x) / 2, y:(a.y + l.y) / 2 - 40 };
    cam.focus = mid; cam.tz = 1.5;
    a.busy++; l.busy++;
    await Promise.all([liveFx(a, l, e.ma, mid), liveFx(l, a, e.ml, mid)]);
    LFX.spray(mid.x, mid.y, 70, [col(ma.type), col(ml.type), '#fff'], { speed:11, size:9, life:34 });
    LFX.rings(mid, '#fff', 160, 3, 600, 6); flashScreen(.9, 500); camShake(18, 600);
    await banner('CLASH!', 900);
    a.busy--; l.busy--;
    if (a.hp !== e.ha) ftext(head(a).x, head(a).y - 30, String(a.hp - e.ha));
    if (l.hp !== e.hl) ftext(head(l).x, head(l).y - 30, String(l.hp - e.hl));
    await Promise.all([knock(a, mid, 50), knock(l, mid, 50), setHp(a, e.ha), setHp(l, e.hl)]);
    const combo = e.f.find(x => /^combo\d$/.test(x)); if (combo) ftext(mid.x, mid.y - 40, `${combo.slice(5)} HIT COMBO!`, 'se');
    for (const t of texts(e.f)) await caption(t, 1500);
    cam.focus = null; cam.tz = 1.2; return wait(250);
  }
}

/* ================= 시작 ================= */
let RUNNING = false;
function setupTrainers() {
  for (const s of [0, 1]) {
    const d = document.createElement('div'); d.className = 'trainer'; d.style.left = TRAINER[s].x + 'px'; d.style.top = TRAINER[s].y + 'px';
    const pc = portrait(TR[s].key); pc.style.borderColor = TR[s].c; d.appendChild(pc); world.appendChild(d);
  }
}
async function start() {
  if (AC && AC.resume) AC.resume(); beep(520, .1);
  $('#start').style.display = 'none'; $('#again').style.display = 'none'; $('#banner').className = ''; $('#ctrl').style.display = 'flex';
  document.querySelectorAll('.mon,.ftext').forEach(e => e.remove());
  team[0] = G.trainers.ash.team.map(k => makeMon(0, k)); team[1] = G.trainers.alain.team.map(k => makeMon(1, k));
  mons[0] = mons[1] = null; renderHud(0); renderHud(1);
  drawField('rock'); $('#wx').className = ''; RIDE = false; clock = 0; CATCH = window.NOCATCH ? 1 : SEG[0]; RUNNING = true; cam.tz = 1.2;
  for (const e of EV) await run(e);
}
drawField('rock'); setupTrainers();
$('#bStart').onclick = start; $('#again').onclick = start;
$('#bPause').onclick = () => { PAUSED = !PAUSED; $('#bPause').textContent = PAUSED ? '▶' : '❚❚'; };
$('#bSpeed').onclick = () => { window.SPEED = window.SPEED >= 4 ? 1 : window.SPEED * 2; $('#bSpeed').textContent = 'x' + window.SPEED; };
/* 스프라이트 미리 불러오기 (등장할 때 늦게 뜨지 않도록) */
const PRELOAD = [];
for (const k of [...G.trainers.ash.team, ...G.trainers.alain.team, 'greninja-ash', 'charizard-megax']) {
  const form = G.forms[k], m = { key:form ? k.split('-')[0] : k, form:form ? k : null, dex:form ? form.dex : G.pokemon[k].dex };
  const img = new Image(); loadImg(img, sprites(m), null); PRELOAD.push(img);
}
