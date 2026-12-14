/* 2D 기술 이펙트 + 트레이너 대사/초상화 */

/* ================= 캔버스 이펙트 엔진 ================= */
const FX = makeFX(document.getElementById('arena'));

/* ================= 위치·보조 애니메이션 ================= */
function center(s) { const el = sprEl(s); return { x:el.offsetLeft + el.offsetWidth / 2, y:el.offsetTop + el.offsetHeight * .62 }; }
function mouth(s) { const c = center(s), d = s === S.sides[0] || pos(s) === 'player' ? 1 : -1; return { x:c.x + d * 20, y:c.y - 14 }; }
async function dodge(s) {
  const d = pos(s) === 'player' ? -1 : 1;
  await anim(sprEl(s), [{ transform:'translateX(0)', opacity:1 }, { transform:`translateX(${d * 46}px)`, opacity:.5 }, { transform:'translateX(0)', opacity:1 }], { duration:360 / (window.SPEED || 1), easing:'ease-out' });
}
async function dash(s, big) {
  const d = pos(s) === 'player' ? 1 : -1, el = sprEl(s), k = big ? 1.6 : 1;
  await anim(el, [{ transform:'translate(0,0)' }, { transform:`translate(${-d * 14}px,${d * 8}px)`, offset:.25 },
    { transform:`translate(${d * 120 * k}px,${-d * 70 * k}px)`, offset:.6 }, { transform:'translate(0,0)' }], { duration:(big ? 520 : 380) / (window.SPEED || 1), easing:'ease-in-out' });
}
async function clones(s, n = 5) {
  const el = sprEl(s), ghosts = [];
  for (let i = 0; i < n; i++) {
    const g = el.cloneNode(true); g.removeAttribute('id'); g.style.opacity = .55; g.style.pointerEvents = 'none';
    el.parentNode.appendChild(g); ghosts.push(g);
    g.animate([{ transform:'translate(0,0)', opacity:.6 }, { transform:`translate(${(i - n / 2) * 34}px,${(i % 2 ? -1 : 1) * 12}px)`, opacity:.6 }, { transform:'translate(0,0)', opacity:0 }],
              { duration:900 / (window.SPEED || 1), easing:'ease-in-out' });
  }
  await anim(el, [{ opacity:1 }, { opacity:.2 }, { opacity:1 }, { opacity:.2 }, { opacity:1 }], { duration:900 / (window.SPEED || 1) });
  ghosts.forEach(g => g.remove());
}
async function glow(s, color, ms = 500) {
  await anim(sprEl(s), [{ filter:'none' }, { filter:`drop-shadow(0 0 10px ${color}) brightness(1.6)` }, { filter:'none' }], { duration:ms / (window.SPEED || 1) });
}

/* ================= 기술별 연출 =================
   as/ts: 사용·대상 진영, B: 맞는 지점(맞부딪침이면 중간 지점) */
const T_ = t => G.types[t].color;
const MOVE_FX = {
  thunderbolt:  (as, ts, A, B) => Promise.all([glow(as, '#ffe23a', 300), FX.bolt(A, B, '#ffe23a'), FX.flash('#fff6a0', .35)]),
  electroball:  (as, ts, A, B) => FX.orb(A, B, '#ffe23a', 14, 520, 50),
  irontail:     async (as, ts, A, B) => { await glow(as, '#e8e8ff', 250); await Promise.all([dash(as), FX.slash(B, '#e8e8ff', 1, 60, 320, -.5)]); },
  quickattack:  async (as, ts, A, B) => { FX.stream(A, B, ['#ffffff', '#d8f0ff'], 250, .1, 14); await dash(as); },
  boomburst:    (as, ts, A, B) => Promise.all([FX.rings(A, '#7fe0e0', 260, 5, 800, 7), FX.flash('#d0ffff', .3)]),
  dragonclaw:   async (as, ts, A, B) => { await dash(as); await FX.slash(B, '#9b6bff', 3); },
  dragonpulse:  (as, ts, A, B) => FX.beam(A, B, '#7038f8', 700, 18, '#c8a8ff', 10),
  airslash:     (as, ts, A, B) => Promise.all([0, 1, 2].map(i => new Promise(r => setTimeout(r, i * 110 / (window.SPEED || 1))).then(() => FX.proj(A, B, FX.shapes.crescent('#cfe8ff'), 380)))).then(() => FX.spray(B.x, B.y, 14, '#cfe8ff')),
  razorwind:    (as, ts, A, B) => Promise.all([0, 1, 2, 3].map(i => new Promise(r => setTimeout(r, i * 90 / (window.SPEED || 1))).then(() => FX.proj(A, { x:B.x, y:B.y + (i - 1.5) * 16 }, FX.shapes.crescent('#ffffff'), 360)))),
  leechlife:    async (as, ts, A, B) => { await dash(as); FX.stream(B, A, ['#a8ff60', '#e0ff90'], 500, .3, 6); },
  highjumpkick: async (as, ts, A, B) => { await dash(as, true); FX.spray(B.x, B.y, 30, ['#ff6040', '#fff'], { speed:7, size:7 }); await FX.rings(B, '#ff8060', 60, 2, 300); },
  flyingpress:  async (as, ts, A, B) => { await dash(as, true); FX.spray(B.x, B.y, 26, ['#c03028', '#a890f0', '#fff'], { speed:7, size:7 }); await FX.rings(B, '#a890f0', 70, 2, 320); },
  xscissor:     async (as, ts, A, B) => { await dash(as); await Promise.all([FX.slash(B, '#c8e020', 1, 50, 300, -.8), FX.slash(B, '#c8e020', 1, 50, 300, .8)]); },
  karatechop:   async (as, ts, A, B) => { await dash(as); await FX.slash(B, '#ffffff', 1, 50, 260, 1.4); },
  bravebird:    async (as, ts, A, B) => { await Promise.all([FX.aura(A, '#6ab0ff', 400), glow(as, '#4aa0ff', 400)]); await dash(as, true); FX.spray(B.x, B.y, 34, ['#6ab0ff', '#fff'], { speed:8, size:8 }); },
  skyattack:    async (as, ts, A, B) => { await Promise.all([FX.aura(A, '#fff2a0', 400), glow(as, '#fff2a0', 400)]); await dash(as, true); FX.spray(B.x, B.y, 30, ['#ffe080', '#fff'], { speed:8, size:8 }); },
  flamecharge:  async (as, ts, A, B) => { await FX.aura(A, '#ff7a20', 350); await dash(as); FX.spray(B.x, B.y, 22, ['#ff7a20', '#ffd040'], { speed:6, size:7 }); },
  steelwing:    async (as, ts, A, B) => { await glow(as, '#ffffff', 250); await dash(as); await FX.slash(B, '#e0e0f0', 2, 44, 260, -.3); },
  wingattack:   async (as, ts, A, B) => { await dash(as); await FX.slash(B, '#c0b0ff', 2, 40, 260, -.3); },
  aerialace:    async (as, ts, A, B) => { await dash(as); await FX.slash(B, '#ffffff', 1, 70, 240, -.6); },
  cut:          async (as, ts, A, B) => { await dash(as); await FX.slash(B, '#ffffff', 1, 56, 240, .6); },
  aquatail:     async (as, ts, A, B) => { await dash(as); FX.spray(B.x, B.y, 30, ['#6890f0', '#c8e0ff'], { speed:6, size:7, g:.2 }); },
  dracometeor:  (as, ts, A, B) => Promise.all([FX.fall(B, '#ff8a40', 6, 900, 16, '#ffd070'), FX.flash('#ffb070', .3, 900)]),
  watershuriken:(as, ts, A, B) => {
    const big = act(as).form === 'greninja-ash';
    return FX.proj(A, B, FX.shapes.shuriken(big ? '#4aa8ff' : '#7ec8ff', big ? 34 : 14), big ? 600 : 380, big ? 30 : 10)
      .then(() => FX.spray(B.x, B.y, big ? 50 : 20, ['#6890f0', '#c8e0ff', '#fff'], { speed:big ? 9 : 6, size:big ? 10 : 6 }));
  },
  doubleteam:   (as) => clones(as),
  nightslash:   async (as, ts, A, B) => { await dash(as); await FX.slash(B, '#2a1a3a', 1, 70, 260, -.7); FX.spray(B.x, B.y, 12, '#9a60ff'); },
  stoneedge:    (as, ts, A, B) => FX.spikes(B, '#c8a860'),
  crunch:       async (as, ts, A, B) => { await dash(as); await FX.jaws(B, '#4a3048'); },
  darkpulse:    (as, ts, A, B) => Promise.all([FX.travelRings(A, B, '#6a3a9a'), FX.beam(A, B, '#3a2050', 600, 10, '#9a60ff', 6)]),
  earthquake:   async (as, ts, A, B) => { arenaShake(); await Promise.all([FX.cracks(B), FX.spray(B.x, B.y + 30, 30, ['#8b6b3a', '#c8a860'], { speed:5, size:7, g:.3, dir:-Math.PI / 2, spread:2 }), arenaShake()]); },
  hyperbeam:    (as, ts, A, B) => Promise.all([FX.beam(A, B, '#ffd080', 900, 26), FX.flash('#fff', .5, 900)]),
  iceshard:     (as, ts, A, B) => FX.proj(A, B, FX.shapes.shard('#a8f0ff'), 260).then(() => FX.spray(B.x, B.y, 16, ['#a8f0ff', '#fff'])),
  icepunch:     async (as, ts, A, B) => { await dash(as); FX.spray(B.x, B.y, 26, ['#a8f0ff', '#fff'], { speed:6, size:7 }); },
  thunderpunch: async (as, ts, A, B) => { await glow(as, '#ffe23a', 250); await dash(as); FX.bolt({ x:B.x, y:B.y - 70 }, B, '#ffe23a', 260); FX.spray(B.x, B.y, 26, ['#ffe23a', '#fff'], { speed:7, size:7 }); },
  metalclaw:    async (as, ts, A, B) => { await dash(as); await FX.slash(B, '#d8d8f0', 3); },
  ironhead:     async (as, ts, A, B) => { await glow(as, '#e0e0ff', 250); await dash(as, true); FX.spray(B.x, B.y, 26, ['#e0e0ff', '#fff'], { speed:7, size:7 }); },
  swordsdance:  (as, ts, A) => Promise.all([FX.rings(A, '#ffffff', 70, 4, 600, 3), glow(as, '#ff6060', 600)]),
  meteormash:   async (as, ts, A, B) => { await Promise.all([FX.aura(A, '#b0d0ff', 300), glow(as, '#b0d0ff', 300)]); await dash(as, true); FX.spray(B.x, B.y, 34, ['#b0d0ff', '#ffffff', '#ffe080'], { speed:8, size:8 }); },
  psychic:      (as, ts, A, B) => FX.rings(B, '#f85888', 70, 5, 700, 4),
  hammerarm:    async (as, ts, A, B) => { await dash(as, true); FX.spray(B.x, B.y, 26, ['#c03028', '#fff'], { speed:7, size:8 }); },
  agility:      (as, ts, A) => Promise.all([FX.aura(A, '#ff8ad8', 600), clones(as, 2)]),
  blastburn:    (as, ts, A, B) => Promise.all([FX.stream(A, B, ['#ff5a10', '#ffb020', '#ffe080'], 500, .2, 11), new Promise(r => setTimeout(r, 380 / (window.SPEED || 1))).then(() => Promise.all([FX.eruption(B, ['#ff5a10', '#ff8a20', '#ffb020']), FX.flash('#ffb060', .45, 700), arenaShake()]))]),
  flamethrower: (as, ts, A, B) => FX.stream(A, B, ['#ff5a10', '#ff9a20', '#ffd040'], 750),
  flareblitz:   async (as, ts, A, B) => { await FX.aura(A, '#ff5a10', 350); await dash(as, true); FX.spray(B.x, B.y, 36, ['#ff5a10', '#ffd040'], { speed:8, size:8 }); },
  supersonic:   (as, ts, A, B) => FX.travelRings(A, B, '#e0e0ff', 600),
  protect:      (as, ts, A) => FX.barrier(A, '#60ff90'),
  icebeam:      (as, ts, A, B) => FX.beam(A, B, '#78d0ff', 700, 14, '#ffffff', 4).then(() => FX.spray(B.x, B.y, 24, ['#a8f0ff', '#fff'], { speed:4, size:6 })),
  raindance:    (as, ts, A) => FX.aura(A, '#6aa8ff', 700),
  bide:         (as) => glow(as, '#ff4040', 700),
  guillotine:   async (as, ts, A, B) => { await dash(as); await Promise.all([FX.slash(B, '#ffffff', 1, 90, 300, -.8), FX.slash(B, '#ffffff', 1, 90, 300, .8), FX.flash('#fff', .7, 400)]); },
  focusblast:   (as, ts, A, B) => FX.orb(A, B, '#ff8a20', 22, 650, 30),
  thunderwave:  (as, ts, A, B) => FX.travelRings(A, B, '#ffe23a', 500).then(() => FX.rings(B, '#ffe23a', 50, 3, 400, 3)),
  rockslide:    (as, ts, A, B) => FX.fall(B, '#a88850', 6, 750, 18),
  struggle:     (as) => dash(as),
};
async function moveFx(as, ts, id, B) {
  const A = mouth(as); B = B || center(ts);
  const f = MOVE_FX[id];
  if (f) await f(as, ts, A, B); else await lunge(as);
}

/* ================= 트레이너 초상화 + 말풍선 ================= */
/* side: 진영 객체, 대사 표시 (wait=false면 기다리지 않음) */
function talk(s, text, ms = 1600, wait = true) {
  const box = document.createElement('div'); box.className = 'talk ' + pos(s);
  box.style.setProperty('--c', s.t.color);
  box.appendChild(portrait(s.key));
  const t = document.createElement('div'); t.innerHTML = `<b>${s.t.name}</b>${text}`; box.appendChild(t);
  const old = $('#arena').querySelector('.talk.' + pos(s)); if (old) old.remove();
  $('#arena').appendChild(box); beep(s.key === 'ash' ? 760 : 520, .05, 'square', .04);
  const p = sleep(ms).then(() => box.remove());
  return wait ? p : Promise.resolve();
}
const shortName = m => m.name;
function command(s, moveId) {
  const m = act(s), name = mv(m, moveId).name;
  const pre = s.key === 'ash' ? ['', '', '지금이야! ', '가자! '] : ['', '', '', '놓치지 마라. '];
  return talk(s, `${pre[Math.floor(Math.random() * pre.length)]}${shortName(m)}, ${name}!`, 1200, false);
}

/* ================= 대사 사전 + 컷인 ================= */
const LINES = {
  ash:   { intro:'좋아, 최고의 배틀을 하자! {p}, 너로 정했다!', send:'{p}, 너로 정했다!', faint:'{p}, 수고했어. 푹 쉬어.',
           win:'해냈어...! 모두 정말 고마워!', lose:'졌지만... 다음엔 꼭 이길 거야!', mega:'메가진화!', bond:'개굴닌자! 우리 함께 더 강해지자!' },
  alain: { intro:'최강을 증명하는 건 나와 리자몽이다. 가라, {p}.', send:'가라, {p}.', faint:'...돌아와라, {p}.',
           win:'이것이... 나와 리자몽의 강함이다.', lose:'...졌군. 훌륭한 배틀이었다, 지우.', mega:'리자몽, 진화를 넘어서라! 메가진화!', bond:'유대의 힘이다!' }
};
function line(s, key, m) { return LINES[s.key][key].replace('{p}', (m || act(s)).name); }

function cutin(side, text, ms = 1300, trainer = false) {
  const c = $('#cutin'); c.innerHTML = '';
  c.style.background = side ? `linear-gradient(100deg, transparent 0 6%, ${side.t.color} 6% 94%, transparent 94%)` : 'linear-gradient(100deg, transparent 0 6%, #1a1c2c 6% 94%, transparent 94%)';
  if (side && trainer) { const pc = portrait(side.key); pc.className = 'cport'; c.appendChild(pc); }
  else if (side) { const img = document.createElement('img'); setSprite(img, act(side), false); c.appendChild(img); }
  const d = document.createElement('div'); d.innerHTML = side ? `<small>${side.t.en}</small>${text}` : text; c.appendChild(d);
  if (side && trainer) { const img = document.createElement('img'); setSprite(img, act(side), false); c.appendChild(img); }
  c.classList.add('show'); beep(side ? 700 : 300, .2, 'triangle', .08);
  return sleep(ms).then(() => c.classList.remove('show'));
}
