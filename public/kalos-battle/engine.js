/* 칼로스리그 결승 배틀 엔진 — 6vs6, 교체, 가방, 메가진화, 유대변화 */
const G = window.GAME;
const $ = s => document.querySelector(s);
const sleep = ms => new Promise(r => setTimeout(r, ms / (window.SPEED || 1)));
const rnd = Math.random;
const POKEAPI = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/';

/* ================= 사운드 ================= */
let AC;
function beep(f = 440, d = .08, type = 'square', v = .05) {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.value = f; g.gain.value = v; o.connect(g); g.connect(AC.destination);
    o.start(); g.gain.exponentialRampToValueAtTime(1e-4, AC.currentTime + d); o.stop(AC.currentTime + d);
  } catch (e) {}
}

/* ================= 스프라이트 불러오기 =================
   우선순위: sprites/<키>.png (직접 넣은 파일) → PokeAPI → 대체 그림 */
function spriteList(m, back) {
  const key = m.form || m.key, dex = m.dex;
  return back
    ? [{ src:`sprites/${key}_back.png` }, { src:`${POKEAPI}back/${dex}.png` }, { src:`${POKEAPI}${dex}.png`, flip:true }]
    : [{ src:`sprites/${key}.png` }, { src:`${POKEAPI}${dex}.png` }];
}
function placeholder(m) {
  const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d');
  x.fillStyle = G.types[m.types[0]].color; x.beginPath(); x.arc(16, 18, 12, 0, 7); x.fill();
  x.fillStyle = '#fff'; x.fillRect(10, 14, 4, 4); x.fillRect(18, 14, 4, 4);
  return c.toDataURL();
}
function setSprite(img, m, back) {
  const list = spriteList(m, back); let i = 0;
  const next = () => {
    if (i >= list.length) { img.onerror = null; img.style.transform = ''; img.src = placeholder(m); return; }
    const c = list[i++]; img.style.transform = c.flip ? 'scaleX(-1)' : ''; img.src = c.src;
  };
  img.onerror = next; next();
}

/* ================= 데이터 → 전투 객체 ================= */
const calcStats = b => ({ hp:b[0] + 75, atk:b[1] + 20, def:b[2] + 20, spa:b[3] + 20, spd:b[4] + 20, spe:b[5] + 20 });
const freshStages = () => ({ atk:0, def:0, spa:0, spd:0, spe:0, acc:0, eva:0 });
function makeMon(key) {
  const d = G.pokemon[key], st = calcStats(d.base);
  return { key, data:d, form:null, name:d.name, types:[...d.types], dex:d.dex, stats:st, maxHp:st.hp, hp:st.hp,
           status:null, fainted:false, stages:freshStages(), recharge:false, flinch:false, confused:0, protect:false, protectChain:0, taken:0,
           slots:d.moves.map(id => ({ id, pp:G.moves[id].pp })) };
}
function applyForm(m, fk) {
  const f = G.forms[fk], st = calcStats(f.base); st.hp = m.maxHp;
  Object.assign(m, { form:fk, name:f.name, types:[...f.types], dex:f.dex, stats:st });
}
function makeSide(tk, ai) {
  const t = G.trainers[tk];
  return { key:tk, t, ai, team:t.team.map(makeMon), active:0, bag:{ ...G.bag }, megaUsed:false };
}

const S = { sides:[], busy:true, over:false, megaOn:false, koBy:null, weather:null, showAllHp:false };
const P = () => S.sides[0], E = () => S.sides[1];
const act = s => s.team[s.active];
const foe = s => s === P() ? E() : P();
const sideOf = m => P().team.includes(m) ? P() : E();
const pos = s => s === P() ? 'player' : 'enemy';
const alive = s => s.team.filter(m => m.hp > 0);

/* ================= 계산식 ================= */
const stg = s => s >= 0 ? (2 + s) / 2 : 2 / (2 - s);
const stgAcc = s => s >= 0 ? (3 + s) / 3 : 3 / (3 - s);
function stat(m, k) {
  let v = m.stats[k] * stg(m.stages[k]);
  if (m.data.item === 'lightball' && (k === 'atk' || k === 'spa')) v *= 2;
  if (k === 'spe' && m.status === 'par') v *= .5;
  return v;
}
const eff = (type, m) => m.types.reduce((a, t) => a * ((G.chart[type] || {})[t] ?? 1), 1);
function mv(m, id) {
  const base = G.moves[id], mod = m.form && G.forms[m.form].moveMods && G.forms[m.form].moveMods[id];
  return mod ? { ...base, ...mod } : base;
}
function totalEff(m, def) { let e = eff(m.type, def); if (m.dual) e *= eff(m.dual, def); return e; }
function power(att, def, m) {
  if (!m.speedPower) return m.power;
  const r = stat(att, 'spe') / Math.max(1, stat(def, 'spe'));
  return r >= 4 ? 150 : r >= 3 ? 120 : r >= 2 ? 80 : r >= 1 ? 60 : 40;
}
function damage(att, def, m, crit, avg) {
  const phys = m.cat === 'phys';
  let A = stat(att, phys ? 'atk' : 'spa'); const D = stat(def, phys ? 'def' : 'spd');
  if (phys && att.status === 'brn') A *= .5;
  const e = totalEff(m, def);
  const stab = att.types.includes(m.type) ? 1.5 : 1;
  const base = Math.floor(Math.floor(22 * power(att, def, m) * A / D) / 50) + 2;
  const r = avg ? .925 : .85 + rnd() * .15;
  const w = S.weather && S.weather.type === 'rain' ? (m.type === 'water' ? 1.5 : m.type === 'fire' ? .5 : 1) : 1;
  return { dmg: e === 0 ? 0 : Math.max(1, Math.floor(base * stab * e * w * (crit ? 1.5 : 1) * r)), e };
}
const critChance = c => [1 / 24, 1 / 8, 1 / 2, 1][Math.min(3, c || 0)];
function hitCount(m) {
  if (!m.hits) return 1;
  if (typeof m.hits === 'number') return m.hits;
  const r = rnd(); return r < .35 ? 2 : r < .7 ? 3 : r < .85 ? 4 : 5;
}

/* ================= 화면 ================= */
let skip = false;
async function say(text, wait = 650) {
  const el = $('#msg'); el.textContent = ''; skip = false;
  for (const ch of text) { if (skip) { el.textContent = text; break; } el.textContent += ch; await sleep(16); }
  await sleep(skip ? 150 : wait);
}
$('#msg').onclick = () => skip = true;
const hpColor = p => p > 50 ? '#3ecf5a' : p > 20 ? '#f0c020' : '#e03a3a';
const typeTag = t => `<span class="t" style="background:${G.types[t].color}">${G.types[t].label}</span>`;

function renderBox(s) {
  const m = act(s), box = $('#box-' + pos(s)), p = Math.max(0, m.hp / m.maxHp * 100);
  box.style.setProperty('--c', s.t.color);
  const st = Object.entries(m.stages).filter(([, v]) => v).map(([k, v]) => `${k.toUpperCase()}${v > 0 ? '+' : ''}${v}`).join(' ');
  const balls = s.team.map(x => x.hp > 0 ? '●' : '<span class="x">●</span>').join('');
  const stName = { brn:'화상', par:'마비', frz:'얼음' }[m.status];
  box.innerHTML = `<div class="row"><span>${m.name}${stName ? `<span class="badge ${m.status}">${stName}</span>` : ''}</span><span>Lv${G.level}</span></div>
    <div class="hpbar"><div class="hpfill" style="width:${p}%;background:${hpColor(p)}"></div></div>
    <div class="row"><span class="balls">${balls}</span><span class="tname">${s.t.name}</span></div>
    <div class="hpnum">${s === P() || S.showAllHp ? `<span class="n">${Math.ceil(m.hp)}/${m.maxHp}</span> ` : ''}<span class="stg">${st}</span></div>`;
}
const renderAll = () => { renderBox(P()); renderBox(E()); };
async function animHp(s, from) {
  const m = act(s), box = $('#box-' + pos(s)), p = Math.max(0, m.hp / m.maxHp * 100);
  const fill = box.querySelector('.hpfill'); fill.style.width = p + '%'; fill.style.background = hpColor(p);
  const n = box.querySelector('.n'), t0 = performance.now();
  await new Promise(res => {
    const step = now => {
      const k = Math.min(1, (now - t0) / 700);
      if (n) n.textContent = `${Math.round(from + (m.hp - from) * k)}/${m.maxHp}`;
      k < 1 ? requestAnimationFrame(step) : res();
    };
    requestAnimationFrame(step);
  });
  renderBox(s);
}
function sprEl(s) { return $('#spr-' + pos(s)); }
function showSprite(s) {
  const el = sprEl(s); el.getAnimations().forEach(a => a.cancel()); el.style.opacity = 1;
  setSprite(el.querySelector('img'), act(s), s === P());
}
function floatTxt(s, text, cls = '') {
  const r = sprEl(s), d = document.createElement('div');
  d.className = 'dmg ' + cls; d.textContent = text;
  d.style.left = (r.offsetLeft + r.offsetWidth * .35) + 'px'; d.style.top = (r.offsetTop + r.offsetHeight * .2) + 'px';
  $('#arena').appendChild(d); setTimeout(() => d.remove(), 900);
}
function burst(s, color, n = 12) {
  const r = sprEl(s), cx = r.offsetLeft + r.offsetWidth / 2, cy = r.offsetTop + r.offsetHeight * .6;
  for (let i = 0; i < n; i++) {
    const p = document.createElement('div'); p.className = 'particle'; p.style.background = color;
    p.style.left = cx + 'px'; p.style.top = cy + 'px'; $('#arena').appendChild(p);
    const a = rnd() * Math.PI * 2, dist = 30 + rnd() * 50;
    p.animate([{ transform:'translate(0,0) scale(1)', opacity:1 },
               { transform:`translate(${Math.cos(a) * dist}px,${Math.sin(a) * dist}px) scale(.2)`, opacity:0 }],
              { duration:500 + rnd() * 200, easing:'ease-out' }).finished.then(() => p.remove());
  }
}
const anim = (el, kf, o) => el.animate(kf, { fill:'none', ...o }).finished;
async function lunge(s) {
  const d = s === P() ? 1 : -1;
  await anim(sprEl(s), [{ transform:'translate(0,0)' }, { transform:`translate(${d * 60}px,${-d * 30}px)` }, { transform:'translate(0,0)' }], { duration:300, easing:'ease-in-out' });
}
async function shake(s, big) {
  const a = big ? 14 : 8;
  await anim(sprEl(s), [0, -a, a, -a, a, -a / 2, a / 2, 0].map(x => ({ transform:`translateX(${x}px)`, filter:x ? 'brightness(2.4)' : 'none' })), { duration:420 });
}
const arenaShake = () => anim($('#arena'), [{ transform:'translate(0)' }, { transform:'translate(-7px,4px)' }, { transform:'translate(7px,-4px)' }, { transform:'translate(-4px,-3px)' }, { transform:'translate(0)' }], { duration:320 });
const faintAnim = s => anim(sprEl(s), [{ transform:'translateY(0)', opacity:1 }, { transform:'translateY(80px)', opacity:0 }], { duration:700, fill:'forwards', easing:'ease-in' });
const sendOut = s => anim(sprEl(s), [{ transform:'scale(0)', opacity:0, filter:'brightness(4)' }, { transform:'scale(1.15)', opacity:1, filter:'brightness(2)' }, { transform:'scale(1)', filter:'brightness(1)' }], { duration:450, easing:'ease-out' });
const withdraw = s => anim(sprEl(s), [{ transform:'scale(1)', opacity:1, filter:'brightness(1)' }, { transform:'scale(0)', opacity:0, filter:'brightness(4)' }], { duration:350, fill:'forwards' });
const aura = (s, up) => anim(sprEl(s), [{ filter:'brightness(1)' }, { filter:`brightness(1.9) drop-shadow(0 0 8px ${up ? '#f55' : '#55f'})` }, { filter:'brightness(1)' }], { duration:500 });
async function transformFx(s, colors) {
  for (let i = 0; i < 3; i++) { colors.forEach(c => burst(s, c, 8)); beep(500 + i * 200, .15, 'triangle', .07); await sleep(250); }
  await anim(sprEl(s), [{ filter:'brightness(1) hue-rotate(0)' }, { filter:'brightness(5) hue-rotate(180deg)' }, { filter:'brightness(1) hue-rotate(360deg)' }], { duration:900 });
}

/* ================= 행동 ================= */
async function doMove(s, a) {
  const me = act(s), ts = foe(s), tg = act(ts);
  if (me.recharge) { me.recharge = false; await say(`${me.name}은(는) 공격의 반동으로 움직일 수 없다!`); return; }
  if (me.flinch) { await say(`${me.name}은(는) 풀이 죽어 움직일 수 없다!`); return; }
  if (me.confused > 0) {
    me.confused--;
    if (!me.confused) await say(`${me.name}의 혼란이 풀렸다!`);
    else {
      await say(`${me.name}은(는) 혼란에 빠져 있다!`, 300);
      if (rnd() < 1 / 3) {
        const d = Math.max(1, Math.floor((Math.floor(22 * 40 * stat(me, 'atk') / stat(me, 'def')) / 50 + 2) * (.85 + rnd() * .15)));
        const from = me.hp; me.hp = Math.max(0, me.hp - d);
        await Promise.all([shake(s), animHp(s, from)]); await say('영문도 모른 채 자신을 공격했다!'); return;
      }
    }
  }
  if (me.status === 'frz') {
    if (rnd() < .2) { me.status = null; renderBox(s); await say(`${me.name}의 얼음이 녹았다!`); }
    else { await say(`${me.name}은(는) 얼어 버려서 움직일 수 없다!`); return; }
  }
  if (me.status === 'par' && rnd() < .25) { await say(`${me.name}은(는) 몸이 저려서 움직일 수 없다!`); return; }

  const m = mv(me, a.slot.id);
  if (a.slot.pp !== Infinity) a.slot.pp--;
  command(s, a.slot.id);
  await say(`${me.name}의 ${m.name}!`, 250); beep(330, .1);

  if (m.cat === 'status' && m.target !== 'foe') { await moveFx(s, ts, a.slot.id); await applyFx(s, m, 0); return; }
  if (tg.protect) { await say(`${tg.name}은(는) 공격으로부터 몸을 지켰다!`); return; }
  if (m.cat === 'status') {
    await moveFx(s, ts, a.slot.id);
    if (m.acc != null && rnd() * 100 >= m.acc) { await dodge(ts); await say(`${tg.name}에게는 맞지 않았다!`); return; }
    await applyFx(s, m, 0, true); return;
  }
  if (m.ohko) {
    await moveFx(s, ts, a.slot.id);
    if (rnd() * 100 >= m.acc) { await dodge(ts); await say(`${tg.name}에게는 맞지 않았다!`); return; }
    const from = tg.hp; tg.hp = 0; burst(ts, '#fff', 20); arenaShake();
    await Promise.all([shake(ts, true), animHp(ts, from)]); await say('일격필살!'); S.koBy = me; return;
  }
  if (m.bide) {
    if (!me.taken) { await say('그러나 실패했다!'); return; }
    await say(`${me.name}의 참았던 힘이 풀려났다!`, 300);
    await moveFx(s, ts, 'guillotine'); const d = me.taken * 2; me.taken = 0; const from = tg.hp; tg.hp = Math.max(0, tg.hp - d);
    burst(ts, '#fff', 16); floatTxt(ts, `-${from - tg.hp}`); await Promise.all([shake(ts, true), animHp(ts, from)]);
    if (tg.hp <= 0) S.koBy = me; return;
  }
  if (tg.hp <= 0) { await say('그러나 상대가 없다!'); return; }

  if (m.acc != null && rnd() * 100 >= m.acc * stgAcc(me.stages.acc - tg.stages.eva)) {
    await moveFx(s, ts, a.slot.id); await dodge(ts);
    await say(`${tg.name}에게는 맞지 않았다!`);
    if (m.crash) {
      const from = me.hp; me.hp = Math.max(0, me.hp - Math.floor(me.maxHp / 2));
      await Promise.all([shake(s), animHp(s, from)]); await say(`${me.name}은(는) 의욕이 넘쳐서 땅에 부딪쳤다!`);
    }
    return;
  }
  if (totalEff(m, tg) === 0) { await say(`${tg.name}에게는 효과가 없는 것 같다...`); return; }

  await moveFx(s, ts, a.slot.id);
  const n = hitCount(m); let total = 0, e = 1, hits = 0;
  for (let i = 0; i < n && tg.hp > 0; i++) {
    const crit = rnd() < critChance(m.crit);
    const r = damage(me, tg, m, crit); e = r.e;
    const from = tg.hp; tg.hp = Math.max(0, tg.hp - r.dmg); total += from - tg.hp; tg.taken += from - tg.hp; hits++;
    burst(ts, G.types[m.type].color); floatTxt(ts, `-${r.dmg}`, crit ? 'crit' : '');
    beep(e > 1 ? 150 : 220, .15, 'sawtooth', .08); if (crit) arenaShake();
    await Promise.all([shake(ts, crit || e > 1), animHp(ts, from)]);
    if (crit) await say('급소에 맞았다!', 350);
  }
  if (n > 1) await say(`${hits}번 맞았다!`, 350);
  if (e > 1) await say('효과가 굉장했다!', 400);
  else if (e < 1) await say('효과가 별로인 듯하다...', 400);
  if (tg.hp <= 0) S.koBy = me;
  await applyFx(s, m, total);
}

async function applyFx(s, m, dealt, direct) {
  const me = act(s), ts = foe(s), tg = act(ts);
  for (const f of m.fx || []) {
    if (f.ch != null && rnd() >= f.ch) continue;
    if (f.k === 'protect') {
      if (rnd() < 1 / Math.pow(3, me.protectChain)) { me.protect = true; me.protectChain++; await say(`${me.name}은(는) 방어 태세에 들어갔다!`); }
      else { me.protectChain = 0; await say('그러나 실패했다!'); }
      continue;
    }
    if (f.k === 'confuse') {
      if (tg.confused) { await say(`${tg.name}은(는) 이미 혼란 상태다!`); continue; }
      tg.confused = 2 + Math.floor(rnd() * 4); await say(`${tg.name}은(는) 혼란에 빠졌다!`); continue;
    }
    if (f.k === 'weather') { await setWeather(f.w); continue; }
    if (f.k === 'status' && direct && (tg.status || tg.types.includes({ brn:'fire', par:'electric', frz:'ice' }[f.s]))) { await say('그러나 실패했다!'); continue; }
    if (f.k === 'status' && tg.hp > 0 && !tg.status) {
      const immune = { brn:'fire', par:'electric', frz:'ice' }[f.s];
      if (tg.types.includes(immune)) continue;
      tg.status = f.s; renderBox(ts);
      await say(`${tg.name}은(는) ${{ brn:'화상을 입었다', par:'마비되어 기술이 나오기 어려워졌다', frz:'얼어붙었다' }[f.s]}!`);
    } else if (f.k === 'flinch' && tg.hp > 0) {
      tg.flinch = true;
    } else if (f.k === 'stat') {
      const who = f.who === 'self' ? s : ts, t = act(who);
      if (t.hp <= 0) continue;
      const old = t.stages[f.stat]; t.stages[f.stat] = Math.max(-6, Math.min(6, old + f.n));
      const label = { atk:'공격', def:'방어', spa:'특수공격', spd:'특수방어', spe:'스피드', acc:'명중률', eva:'회피율' }[f.stat];
      if (old === t.stages[f.stat]) { await say(`${t.name}의 ${label}은(는) 더 이상 변하지 않는다!`); continue; }
      await aura(who, f.n > 0); renderBox(who);
      await say(`${t.name}의 ${label}이(가) ${Math.abs(f.n) > 1 ? '크게 ' : ''}${f.n > 0 ? '올랐다' : '떨어졌다'}!`);
    } else if (f.k === 'drain' && dealt > 0 && me.hp > 0) {
      const from = me.hp; me.hp = Math.min(me.maxHp, me.hp + Math.max(1, Math.floor(dealt * f.r)));
      floatTxt(s, `+${me.hp - from}`, 'heal'); await animHp(s, from); await say(`${tg.name}의 체력을 흡수했다!`);
    } else if (f.k === 'recoil' && dealt > 0 && me.hp > 0) {
      const from = me.hp; me.hp = Math.max(0, me.hp - Math.max(1, Math.floor(m === G.moves.struggle ? me.maxHp * f.r : dealt * f.r)));
      await Promise.all([shake(s), animHp(s, from)]); await say(`${me.name}은(는) 반동으로 데미지를 입었다!`);
    } else if (f.k === 'recharge' && me.hp > 0) {
      me.recharge = true;
    }
  }
}

const WEATHER = { rain:{ start:'비가 내리기 시작했다!', end:'비가 그쳤다!' }, sand:{ start:'모래바람이 불기 시작했다!', end:'모래바람이 가라앉았다!' } };
function drawWeather() {
  const a = $('#arena'); a.classList.toggle('rain', S.weather?.type === 'rain'); a.classList.toggle('sand', S.weather?.type === 'sand');
}
async function setWeather(type, turns = 5) {
  S.weather = type ? { type, turns } : null; drawWeather();
  if (type) await say(WEATHER[type].start);
}
async function onEntry(s) {
  const m = act(s);
  if (m.data.ability === 'sandstream' && S.weather?.type !== 'sand') { await say(`${m.name}의 모래날림!`, 250); await setWeather('sand'); }
}
async function doSwitch(s, idx) {
  const old = act(s);
  if (old.hp > 0) { await say(s.ai ? `${s.t.name}은(는) ${old.name}을(를) 불러들였다!` : `${old.name}, 돌아와!`, 300); await withdraw(s); }
  Object.assign(old, { stages:freshStages(), flinch:false, recharge:false, confused:0, protect:false, protectChain:0, taken:0 });
  s.active = idx; showSprite(s); renderBox(s);
  beep(660, .08); await sendOut(s);
  talk(s, line(s, 'send'), 1400, false);
  await say(s.ai ? `${s.t.name}은(는) ${act(s).name}을(를) 내보냈다!` : `가랏! ${act(s).name}!`, 400);
  await onEntry(s);
}

async function megaEvolve(s) {
  const m = act(s); s.megaUsed = true;
  await cutin(s, line(s, 'mega'), 1500, true);
  await say(`${m.name}의 메가스톤과\n${s.t.name}의 키스톤이 반응했다!`, 400);
  await transformFx(s, ['#ff6ad5', '#ffe45a', '#6ae1ff', '#b98aff']);
  applyForm(m, m.data.mega); showSprite(s); renderBox(s); arenaShake();
  await say(`${m.name}(으)로 메가진화했다!`, 800);
}
async function battleBond(m) {
  const s = sideOf(m);
  await cutin(s, line(s, 'bond'), 1500, true);
  await say(`${s.t.name}와(과) ${m.name}의 마음이 하나가 되었다!`, 400);
  await transformFx(s, ['#3a86e0', '#9fe0ff', '#ffffff', '#d8322a']);
  applyForm(m, m.data.battleBond); showSprite(s); renderBox(s); arenaShake();
  await say(`${m.name}(으)로 변신했다!!`, 900);
}

async function useItem(s, key, idx) {
  const it = G.items[key], m = s.team[idx]; s.bag[key]--;
  await say(`${s.t.name}은(는) ${it.name}을(를) 사용했다!`, 300);
  const isActive = idx === s.active, from = m.hp;
  if (it.revive) { m.hp = Math.floor(m.maxHp * it.revive); m.fainted = false; m.status = null; renderBox(s); await say(`${m.name}은(는) 기운을 되찾았다!`); return; }
  if (it.heal) m.hp = Math.min(m.maxHp, m.hp + it.heal);
  if (it.cure) m.status = null;
  if (isActive) {
    if (m.hp > from) { floatTxt(s, `+${m.hp - from}`, 'heal'); burst(s, '#7dff8a', 10); }
    await animHp(s, from);
  } else renderBox(s);
  const msgs = [];
  if (m.hp > from) msgs.push(`${m.name}의 체력이 ${m.hp - from} 회복되었다!`);
  if (it.cure) msgs.push(`${m.name}의 상태이상이 나았다!`);
  for (const t of msgs) await say(t);
}

/* ================= 기절 / 종료 판정 ================= */
async function processFaints() {
  for (const s of S.sides) {
    const m = act(s);
    if (m.hp <= 0 && !m.fainted) {
      m.fainted = true; m.status = null; beep(120, .5, 'triangle', .1);
      await faintAnim(s); renderBox(s); await say(`${m.name}은(는) 쓰러졌다!`, 600);
      if (alive(s).length) await talk(s, line(s, 'faint', m), 1300);
    }
  }
  const k = S.koBy; S.koBy = null;
  if (k && k.hp > 0 && k.data.battleBond && !k.form && act(sideOf(k)) === k && alive(foe(sideOf(k))).length) await battleBond(k);
  for (const s of S.sides) if (!alive(s).length) { await endBattle(foe(s)); return true; }
  return false;
}

async function replaceFainted() {
  for (const s of [P(), E()]) {
    if (act(s).hp > 0) continue;
    const idx = s.ai ? aiReplacement(s) : await openParty('forced');
    await doSwitch(s, idx);
  }
}

/* ================= 턴 진행 ================= */
const actionPrio = (s, a) => a.type === 'item' ? 7 : a.type === 'switch' ? 6 : a.slot ? (mv(act(s), a.slot.id).prio || 0) : 0;
async function runTurn(pa) {
  if (S.over) return;
  S.busy = true; hideMenu();
  const acts = [{ s:P(), a:pa }, { s:E(), a:aiAction() }];
  for (const x of acts) if (x.a.type === 'move' && x.a.mega && !x.s.megaUsed) await megaEvolve(x.s);
  acts.sort((x, y) => actionPrio(y.s, y.a) - actionPrio(x.s, x.a) || stat(act(y.s), 'spe') - stat(act(x.s), 'spe') || rnd() - .5);
  for (const x of acts) {
    if (x.a.type === 'switch') await doSwitch(x.s, x.a.idx);
    else if (x.a.type === 'item') await useItem(x.s, x.a.item, x.a.target);
    else if (act(x.s).hp > 0) { await doMove(x.s, x.a); if (await processFaints()) return; }
  }
  for (const s of S.sides) {                      // 턴 종료: 화상
    const m = act(s);
    if (m.hp > 0 && m.status === 'brn') {
      const from = m.hp; m.hp = Math.max(0, m.hp - Math.max(1, Math.floor(m.maxHp / 16)));
      floatTxt(s, `-${from - m.hp}`); await Promise.all([shake(s), animHp(s, from)]);
      await say(`${m.name}은(는) 화상 데미지를 입었다!`, 300);
    }
    m.flinch = false; m.protect = false;
  }
  for (const x of acts) if (!(x.a.slot && mv(act(x.s), x.a.slot.id).fx?.some(f => f.k === 'protect'))) act(x.s).protectChain = 0;
  if (S.weather) {
    if (S.weather.type === 'sand') for (const s of S.sides) {
      const m = act(s);
      if (m.hp > 0 && !m.types.some(t => ['rock', 'ground', 'steel'].includes(t))) {
        const from = m.hp; m.hp = Math.max(0, m.hp - Math.max(1, Math.floor(m.maxHp / 16)));
        await Promise.all([shake(s), animHp(s, from)]); await say(`모래바람이 ${m.name}을(를) 덮쳤다!`, 300);
      }
    }
    if (--S.weather.turns <= 0) { const t = S.weather.type; await setWeather(null); await say(WEATHER[t].end); }
  }
  if (await processFaints()) return;
  await replaceFainted();
  S.busy = false; S.megaOn = false; showMain();
}

/* ================= AI ================= */
function expDmg(att, def, m) {
  if (m.cat === 'status' || totalEff(m, def) === 0) return 0;
  const hits = !m.hits ? 1 : typeof m.hits === 'number' ? m.hits : 3;
  return damage(att, def, m, false, true).dmg * hits * (m.acc == null ? 1 : m.acc / 100);
}
function aiAction() {
  const s = E(), me = act(s), tg = act(P());
  if (me.recharge) return { type:'move', slot:{ id:'struggle', pp:Infinity } };
  if (me.hp / me.maxHp < .25 && rnd() < .4) {
    const it = ['fullrestore', 'hyperpotion', 'superpotion', 'potion'].find(k => s.bag[k] > 0);
    if (it) return { type:'item', item:it, target:s.active };
  }
  const mega = !s.megaUsed && !!me.data.mega && !me.form;
  const usable = me.slots.filter(x => x.pp > 0);
  if (!usable.length) return { type:'move', slot:{ id:'struggle', pp:Infinity }, mega };
  if (rnd() < .15) return { type:'move', slot:usable[Math.floor(rnd() * usable.length)], mega };
  let best = usable[0], bs = -1;
  for (const sl of usable) {
    const m = mv(me, sl.id); let sc;
    if (m.cat === 'status') {
      const f = m.fx[0];
      if (f.k === 'stat') sc = me.hp / me.maxHp > .6 && me.stages[f.stat] < 2 ? 45 : 0;
      else if (f.k === 'protect') sc = me.protectChain ? 0 : 15;
      else if (f.k === 'confuse') sc = tg.confused ? 0 : 30;
      else if (f.k === 'weather') sc = S.weather?.type === f.w ? 0 : 35;
      else if (f.k === 'status') sc = tg.status || tg.types.includes('electric') ? 0 : 40;
      else sc = 10;
    } else if (m.ohko) { sc = tg.hp * .3;
    } else if (m.bide) { sc = me.taken * 2 >= tg.hp ? 1500 : me.taken * 2;
    } else {
      sc = expDmg(me, tg, m);
      if (sc >= tg.hp) sc = 1000 + (m.prio || 0) * 50 + (m.acc ?? 100);
      if ((m.fx || []).some(f => f.k === 'recharge')) sc *= .8;
      if ((m.fx || []).some(f => f.k === 'recoil')) sc *= .9;
    }
    if (sc > bs) { bs = sc; best = sl; }
  }
  return { type:'move', slot:best, mega };
}
function aiReplacement(s) {
  const tg = act(foe(s)); let best = -1, bs = -Infinity;
  s.team.forEach((m, i) => {
    if (m.hp <= 0) return;
    const off = Math.max(...m.slots.map(sl => expDmg(m, tg, mv(m, sl.id)))) / tg.hp;
    const def = Math.max(...tg.slots.map(sl => expDmg(tg, m, mv(tg, sl.id)))) / m.hp;
    let sc = off - def;
    if (m.data.ace && alive(s).length > 1) sc -= 5;   // 에이스는 마지막에
    if (sc > bs) { bs = sc; best = i; }
  });
  return best;
}

/* ================= 메뉴 ================= */
function menu(items) {
  const el = $('#menu'); el.innerHTML = ''; el.className = 'show';
  for (const it of items) {
    const b = document.createElement('button'); b.innerHTML = it.label;
    if (it.cls) b.className = it.cls; if (it.disabled) b.disabled = true;
    b.onclick = () => { beep(880, .04); it.fn(); }; el.appendChild(b);
  }
}
const hideMenu = () => $('#menu').className = '';
function showMain() {
  if (S.over) return;
  const me = act(P());
  if (me.recharge) { runTurn({ type:'move', slot:{ id:'struggle', pp:Infinity } }); return; }
  $('#msg').textContent = `${me.name}은(는)\n무엇을 할까?`;
  menu([
    { label:'⚔ 싸운다', fn:showFight },
    { label:'🎒 가방', fn:showBag },
    { label:'◓ 포켓몬', cls:'wide', fn:async () => { const i = await openParty('switch'); i == null ? showMain() : runTurn({ type:'switch', idx:i }); } }
  ]);
}
function showFight() {
  const me = act(P()), tg = act(E());
  let slots = me.slots; if (slots.every(x => x.pp <= 0)) slots = [{ id:'struggle', pp:Infinity }];
  const items = slots.map(sl => {
    const m = mv(me, sl.id), e = m.cat === 'status' ? null : totalEff(m, tg);
    const hint = e == null ? '' : e === 0 ? ' ✕' : e > 1 ? ' ▲' : e < 1 ? ' ▼' : '';
    return { label:`${m.name}${hint}<span class="pp">${typeTag(m.type)}${sl.pp === Infinity ? '' : `PP ${sl.pp}/${G.moves[sl.id].pp}`}</span>`,
             disabled:sl.pp <= 0, fn:() => runTurn({ type:'move', slot:sl, mega:S.megaOn }) };
  });
  if (me.data.mega && !me.form && !P().megaUsed)
    items.push({ label:`메가진화 ${S.megaOn ? 'ON' : 'OFF'}`, cls:'mega' + (S.megaOn ? ' on' : ''), fn:() => { S.megaOn = !S.megaOn; showFight(); } });
  items.push({ label:'↩ 뒤로', cls:items.length % 2 ? '' : 'wide', fn:showMain });
  menu(items);
}
function showBag() {
  const s = P(), items = Object.keys(s.bag).filter(k => s.bag[k] > 0).map(k => ({
    label:`${G.items[k].name} ×${s.bag[k]}`,
    fn:async () => {
      const i = await openParty('item', k);
      i == null ? showBag() : runTurn({ type:'item', item:k, target:i });
    }
  }));
  items.push({ label:'↩ 뒤로', cls:items.length % 2 ? '' : 'wide', fn:showMain });
  menu(items);
}

/* 파티 화면: mode = switch | forced | item */
function openParty(mode, itemKey) {
  return new Promise(res => {
    const s = P(), it = itemKey && G.items[itemKey];
    $('#ptitle').textContent = mode === 'forced' ? '다음 포켓몬을 선택하세요' : mode === 'item' ? `${it.name}을(를) 누구에게?` : '교체할 포켓몬을 선택하세요';
    const list = $('#plist'); list.innerHTML = '';
    s.team.forEach((m, i) => {
      let ok;
      if (mode === 'item') ok = it.revive ? m.hp <= 0 : m.hp > 0 && ((it.heal && m.hp < m.maxHp) || (it.cure && m.status));
      else ok = m.hp > 0 && i !== s.active;
      const p = Math.max(0, m.hp / m.maxHp * 100);
      const d = document.createElement('div'); d.className = 'pm' + (ok ? '' : ' dis') + (i === s.active ? ' cur' : '');
      d.innerHTML = `<img alt=""><div class="info">${m.name} ${m.types.map(typeTag).join('')}
        <div class="hpbar"><div class="hpfill" style="width:${p}%;background:${hpColor(p)}"></div></div>
        ${Math.ceil(m.hp)}/${m.maxHp} ${m.status ? `<span class="badge ${m.status}">${{ brn:'화상', par:'마비', frz:'얼음' }[m.status]}</span>` : ''}</div>`;
      setSprite(d.querySelector('img'), m, false);
      if (ok) d.onclick = () => { close(); res(i); };
      list.appendChild(d);
    });
    const c = $('#pcancel'); c.style.display = mode === 'forced' ? 'none' : 'block';
    c.onclick = () => { close(); res(null); };
    const close = () => $('#party').classList.remove('show');
    $('#party').classList.add('show');
  });
}

/* ================= 시작 / 종료 ================= */
async function startBattle(playerKey) {
  if (AC && AC.resume) AC.resume(); beep(520, .1);
  const enemyKey = playerKey === 'ash' ? 'alain' : 'ash';
  S.sides = [makeSide(playerKey, false), makeSide(enemyKey, true)];
  Object.assign(S, { over:false, busy:true, megaOn:false, koBy:null, weather:null, showAllHp:false }); drawWeather(); setField('rock');
  $('#overlay').classList.add('hide');
  $('#msg').textContent = ''; hideMenu();
  sprEl(P()).style.opacity = 0; sprEl(E()).style.opacity = 0;
  $('#box-player').innerHTML = ''; $('#box-enemy').innerHTML = '';
  await say('포켓몬리그 칼로스대회 결승전!', 500);
  await say(`${E().t.name}이(가) 승부를 걸어왔다!`, 400);
  await talk(E(), line(E(), 'intro'), 2200);
  await talk(P(), line(P(), 'intro'), 2200);
  showSprite(E()); renderBox(E()); await sendOut(E());
  await say(`${E().t.name}은(는) ${act(E()).name}을(를) 내보냈다!`, 400);
  showSprite(P()); renderBox(P()); await sendOut(P());
  await say(`가랏! ${act(P()).name}!`, 400);
  await onEntry(E()); await onEntry(P());
  S.busy = false; showMain();
}
async function endBattle(winner) {
  S.over = true; hideMenu();
  await talk(foe(winner), line(foe(winner), 'lose'), 2000);
  await talk(winner, line(winner, 'win'), 2000);
  await say(`${winner.t.name}의 승리!`, 900);
  $('#vs').style.display = 'none'; $('#title').style.display = 'none';
  $('#result').style.display = 'flex'; $('#replayBtn').style.display = 'none';
  const b = $('#banner'); b.textContent = `${winner.t.en} WINS!`; b.style.background = winner.t.color;
  $('#overlay').classList.remove('hide');
}
$('#again').onclick = () => {
  $('#result').style.display = 'none'; $('#vs').style.display = 'flex'; $('#title').style.display = 'block'; $('#replayBtn').style.display = 'block';
};
for (const k of ['ash', 'alain']) {
  const box = $('#ic-' + k);
  for (const pk of G.trainers[k].team) { const img = document.createElement('img'); setSprite(img, makeMon(pk), false); box.appendChild(img); }
}
document.querySelectorAll('.half button').forEach(b => b.onclick = () => startBattle(b.dataset.side));

function setField(f) { const a = $('#arena'); a.classList.remove('field-rock', 'field-grass'); a.classList.add('field-' + f); }
