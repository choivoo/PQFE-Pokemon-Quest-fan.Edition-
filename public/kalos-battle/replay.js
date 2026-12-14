/* 애니 재현 실행기 (게임 화면 모드) — 스크립트는 script.js */
/* ───────── 실행기 ───────── */
function txtFlags(f) { return f.filter(x => typeof x === 'string' && x[0] === '!').map(x => x.slice(1)); }
function moveName(m, id) { return mv(m, id).name; }
async function hitTo(ts, hp, type, f) {
  const tg = act(ts), from = tg.hp; tg.hp = Math.max(0, hp);
  const crit = f.includes('crit'), big = crit || f.includes('se');
  const combo = f.find(x => /^combo\d$/.test(x)), n = combo ? +combo.slice(5) : 1;
  for (let i = 0; i < n; i++) burst(ts, G.types[type].color, 12);
  floatTxt(ts, `-${from - tg.hp}`, crit ? 'crit' : '');
  beep(f.includes('se') ? 150 : 220, .15, 'sawtooth', .08); if (crit || tg.hp === 0) arenaShake();
  await Promise.all([shake(ts, big), animHp(ts, from)]);
  if (n > 1) await say(`${n}번 맞았다!`, 300);
  if (crit) await say('급소에 맞았다!', 300);
  if (f.includes('se')) await say('효과가 굉장했다!', 300);
  if (f.includes('nve')) await say('효과가 별로인 듯하다...', 300);
}
async function runEvent(e) {
  if (e.t === 'at') return;
  if (e.t === 'say') return say(e.text, 700);
  if (e.t === 'out') {
    const s = S.sides[e.side]; s.active = s.team.findIndex(m => m.key === e.key);
    showSprite(s); renderBox(s); beep(660, .08); await sendOut(s);
    return say(e.side ? `알랭은 ${act(s).name}을(를) 내보냈다!` : `가랏! ${act(s).name}!`, 400);
  }
  if (e.t === 'back') { const s = S.sides[e.side]; await say(e.side ? `알랭은 ${act(s).name}을(를) 불러들였다!` : `${act(s).name}, 돌아와!`, 300); return withdraw(s); }
  if (e.t === 'faint') {
    const s = S.sides[e.side], m = act(s); m.hp = 0; m.fainted = true; m.status = null;
    beep(120, .5, 'triangle', .1); await faintAnim(s); renderBox(s); return say(`${m.name}은(는) 쓰러졌다!`, 700);
  }
  if (e.t === 'weather') { S.weather = e.w ? { type:e.w, turns:99 } : null; drawWeather(); return say(e.text, 600); }
  if (e.t === 'chip') { const s = S.sides[e.side], m = act(s), from = m.hp; m.hp = e.hp; await Promise.all([shake(s), animHp(s, from)]); return say(e.text, 400); }
  if (e.t === 'field') { await cutin(null, e.text); S.weather = null; drawWeather(); return setField(e.f); }
  if (e.t === 'cutin') return cutin(S.sides[e.side], e.text, 1500, true);
  if (e.t === 'talk') return talk(S.sides[e.side], e.text, e.ms || 1900);
  if (e.t === 'mega') return megaEvolve(S.sides[1]);
  if (e.t === 'bond') { const m = act(S.sides[0]); return battleBond(m); }
  if (e.t === 'end') return endBattle(S.sides[0]);
  if (e.t === 'mv') {
    const s = S.sides[e.by], ts = foe(s), me = act(s), tg = act(ts), m = mv(me, e.move), f = e.f;
    const custom = f.find(x => typeof x === 'string' && x[0] === ':');
    if (!f.includes('nohit')) command(s, e.move);
    await say(custom ? custom.slice(1) : `${me.name}의 ${m.name}!`, 250); beep(330, .1);
    const par = f.find(x => /^par\d$/.test(x));
    if (par) { const ps = S.sides[1 - e.by]; act(ps).status = 'par'; renderBox(ps); }
    if (f.includes('nohit')) { await Promise.all([FX.aura(center(s), G.types[m.type].color, 900), glow(s, G.types[m.type].color, 900)]); return; }
    await moveFx(s, ts, e.move);
    if (f.includes('miss')) { await dodge(ts); await say(`${tg.name}에게는 맞지 않았다!`, 350); }
    else if (e.hp != null) await hitTo(ts, e.hp, m.type, f);
    const crash = f.find(x => /^crash\d:/.test(x));
    for (const t of txtFlags(f)) await say(t, 500);
    if (crash) { const from = me.hp; me.hp = +crash.split(':')[1]; await Promise.all([shake(s), animHp(s, from)]); }
    return;
  }
  if (e.t === 'clash') {
    const [a, l] = S.sides, ma = mv(act(a), e.ma), ml = mv(act(l), e.ml);
    await say(`${act(a).name}의 ${ma.name}!\n${act(l).name}의 ${ml.name}!`, 300);
    command(a, e.ma); command(l, e.ml);
    const ca = center(a), cl = center(l), mid = { x:(ca.x + cl.x) / 2, y:(ca.y + cl.y) / 2 };
    await Promise.all([moveFx(a, l, e.ma, mid), moveFx(l, a, e.ml, mid)]);
    FX.spray(mid.x, mid.y, 50, [G.types[ma.type].color, G.types[ml.type].color, '#fff'], { speed:9, size:9, life:30 });
    FX.flash('#fff', .7, 400); arenaShake(); beep(90, .4, 'sawtooth', .1);
    await cutin(null, 'CLASH!', 700);
    const fa = act(a).hp, fl = act(l).hp; act(a).hp = e.ha; act(l).hp = e.hl;
    if (fa !== e.ha) floatTxt(a, `-${fa - e.ha}`); if (fl !== e.hl) floatTxt(l, `-${fl - e.hl}`);
    await Promise.all([shake(a, true), shake(l, true), animHp(a, fa), animHp(l, fl)]);
    const combo = e.f.find(x => /^combo\d$/.test(x)); if (combo) await say(`${combo.slice(5)}번 맞았다!`, 300);
    for (const t of txtFlags(e.f)) await say(t, 500);
  }
}

async function startReplay() {
  if (AC && AC.resume) AC.resume();
  S.sides = [makeSide('ash', true), makeSide('alain', true)];
  for (const s of S.sides) for (const m of s.team) m.maxHp = m.hp = REPLAY_HP[m.key];
  Object.assign(S, { over:false, busy:true, koBy:null, weather:null, showAllHp:true, replay:true });
  drawWeather(); setField('rock');
  $('#overlay').classList.add('hide'); hideMenu(); $('#speed').style.display = 'block';
  for (const s of S.sides) { sprEl(s).style.opacity = 0; $('#box-' + pos(s)).innerHTML = ''; }
  for (const e of EV) { if (S.over && e.t !== 'end') break; await runEvent(e); }
  $('#speed').style.display = 'none';
}
window.SPEED = 1;
$('#speed').onclick = () => { window.SPEED = window.SPEED >= 4 ? 1 : window.SPEED * 2; $('#speed').textContent = `▶ x${window.SPEED}`; };
$('#replayBtn').onclick = startReplay;
