/* 애니 재현 모드 — 참고 영상(ASH vs ALAIN - The Kalos League Final)의 전개·기술·HP를 그대로 자동 재생
   이벤트: A(지우 기술) / L(알랭 기술) / X(맞부딪침) / T(연출)
   hp = 기술을 맞은 쪽의 남은 HP, null = 빗나감·변화기
   플래그: se 효과굉장, nve 별로, crit 급소, miss, comboN, '!문장' 추가 대사, ':문장' 사용자 대사 대신 */
const REPLAY_HP = { pikachu:990, noivern:1440, hawlucha:1377, talonflame:1377, goodra:1485, greninja:1323,
                    tyranitar:1575, weavile:1305, bisharp:1260, unfezant:1395, metagross:1395, charizard:1377 };
const EV = [];
const A = (move, hp, ...f) => EV.push({ t:'mv', by:0, move, hp, f });
const L = (move, hp, ...f) => EV.push({ t:'mv', by:1, move, hp, f });
const X = (ma, ml, ha, hl, ...f) => EV.push({ t:'clash', ma, ml, ha, hl, f });
const T = (t, o = {}) => EV.push({ t, ...o });

/* ───────── 1. 바위 필드 ───────── */
T('say', { text:'포켓몬리그 칼로스대회 결승전!' });
T('say', { text:'지우 VS 알랭! 6대6 풀배틀 개시!' });
T('out', { side:1, key:'tyranitar' }); T('out', { side:0, key:'pikachu' });
T('weather', { w:'sand', text:'마기라스의 모래날림!' });
// 피카츄 VS 마기라스
A('electroball', 1442);
L('earthquake', 588, 'se');
A('thunderbolt', 1318);
T('chip', { side:0, hp:464, text:'모래바람이 피카츄를 덮쳤다!' });
L('darkpulse', null, 'miss', '!피카츄는 재빠르게 피했다!');
T('chip', { side:0, hp:402, text:'모래바람이 피카츄를 덮쳤다!' });
A('irontail', 1115, 'se', '!아이언테일이 강물을 내리쳐 거대한 물보라가 일었다!');
T('weather', { w:null, text:'모래바람이 씻겨나갔다! 마기라스는 흠뻑 젖었다!' });
A('thunderbolt', 963);
L('earthquake', 340, 'se');
A('thunderbolt', 934);
L('earthquake', 278, 'se', '!피카츄는 바위를 박차고 뛰어올랐다!');
L('stoneedge', null, 'miss');
A('irontail', 724, 'se');
L('stoneedge', 277, '!피카츄는 스톤에지 사이를 빠져나갔다!');
A('thunderbolt', 555, 'crit');
L('earthquake', 276);
A('irontail', 533, 'se');
L('crunch', null, 'miss');
L('darkpulse', null, 'miss');
A('thunderbolt', 426);
A('irontail', 216, 'se');
L('crunch', null, 'miss');
A('irontail', 92, 'se');
A('electroball', 0);
T('faint', { side:1 });

/* 음번 VS 포푸니라 */
T('back', { side:0 }); T('out', { side:1, key:'weavile' }); T('out', { side:0, key:'noivern' });
L('nightslash', 1203);
A('dragonclaw', 1202);
A('dragonclaw', 1146);
L('icebeam', 957, 'se');
A('boomburst', 996);
L('protect', null, ':포푸니라는 방어 태세에 들어갔다!');
A('supersonic', null, '!포푸니라는 공격으로부터 몸을 지켰다!');
A('boomburst', 924);
A('boomburst', 887);
L('doubleteam', null, '!포푸니라의 회피율이 올랐다!');
A('supersonic', null, 'miss', '!분신이었다!');
A('dragonclaw', null, 'miss', '!진짜는 이쪽이었다!');
L('icebeam', 409, 'se');
L('icebeam', 360, 'se');
A('boomburst', 766);
L('icebeam', 127, 'se');
L('nightslash', 0);
T('faint', { side:0 });

/* 루차불 VS 포푸니라 */
T('out', { side:0, key:'hawlucha' });
L('doubleteam', null, '!포푸니라의 회피율이 올랐다!');
A('highjumpkick', 76, 'se', '!분신을 꿰뚫고 진짜에게 명중했다!');
L('nightslash', 1274);
A('karatechop', null, 'miss');
L('icebeam', 1241, 'se');
A('flyingpress', null, 'miss');
L('icebeam', 1069, 'se', '!강물이 얼어붙었다!');
L('icebeam', 854, 'se');
L('icebeam', 810, 'se');
T('say', { text:'루차불은 기합이 들어갔다!' });
L('nightslash', 709);
A('karatechop', 69);
L('nightslash', 666);
A('highjumpkick', 58);
L('nightslash', 567);
A('xscissor', 50);
L('icebeam', 500, 'se');
L('nightslash', 487, 'nve');
A('flyingpress', 0, 'se');
T('faint', { side:1 });

/* 루차불 VS 절각참 */
T('out', { side:1, key:'bisharp' });
A('flyingpress', 936);
L('focusblast', null, 'miss');
A('highjumpkick', 814, 'se');
L('focusblast', 370);
A('karatechop', null, 'miss');
L('thunderwave', null, ':루차불은 마비되어 기술이 나오기 어려워졌다!', 'par0');
L('ironhead', 97);
T('say', { text:'루차불은 몸이 저려서 움직일 수 없다!' });
A('xscissor', null, 'miss');
L('guillotine', null, 'miss');
L('focusblast', 80, 'crit');
A('highjumpkick', null, 'miss', '!루차불은 의욕이 넘쳐서 땅에 부딪쳤다!', 'crash0:45');
L('guillotine', 0, '!일격필살!');
T('faint', { side:0 });

/* 파이어로 VS 켄호로우 */
T('back', { side:1 }); T('out', { side:1, key:'unfezant' }); T('out', { side:0, key:'talonflame' });
A('razorwind', 1254);
L('wingattack', 1351);
A('flamecharge', 1251, '!파이어로의 스피드가 올랐다!');
L('steelwing', 1291);
L('steelwing', 1268);
A('steelwing', 1223);
L('steelwing', 1250);
A('steelwing', 1201);
L('steelwing', 1240);
A('steelwing', 1187);
L('wingattack', null, 'miss');
A('flamecharge', 1037, '!파이어로의 스피드가 올랐다!');
X('flamecharge', 'skyattack', 336, 887, '!파이어로의 스피드가 올랐다!');
A('steelwing', 732);
L('airslash', 316);
L('steelwing', 289);
A('razorwind', 509, 'combo2');
A('flamecharge', 384, '!파이어로의 스피드가 올랐다!');
L('airslash', 272);
L('steelwing', 196, 'combo3');
A('razorwind', 301);
L('wingattack', 193);
A('razorwind', 210);
A('razorwind', 180);
L('steelwing', 80);
A('steelwing', 86);
L('steelwing', 69);
X('bravebird', 'skyattack', 0, 0, '!온 힘을 다한 정면충돌!');
T('faint', { side:0 }); T('faint', { side:1 });
T('say', { text:'양쪽 모두 전투불능!' });

/* ───────── 2. 풀 필드 ───────── */
T('field', { f:'grass', text:'FIELD CHANGE!  ASH 3 - 3 ALAIN' });
T('out', { side:1, key:'metagross' }); T('out', { side:0, key:'pikachu' });
// 피카츄 VS 메타그로스
L('agility', null, '!메타그로스의 스피드가 크게 올랐다! 빠르다!');
A('thunderbolt', null, 'miss');
A('irontail', 1363, 'nve');
L('metalclaw', 236);
L('metalclaw', 207);
A('electroball', 1152, 'combo2');
A('thunderbolt', 1094, 'nve');
A('quickattack', 1072, 'nve');
L('rockslide', null, 'miss');
A('electroball', 1006, 'nve');
A('electroball', 932, 'nve');
L('meteormash', 185, '!메타그로스의 공격이 올랐다!');
A('electroball', 781, 'nve');
L('meteormash', null, 'miss');
A('electroball', 361, 'crit', '!일렉트릭볼이 메타그로스의 다리 사이를 노렸다!');
A('thunderbolt', 177, 'nve');
L('meteormash', 180);
A('thunderbolt', 154, 'nve');
A('thunderbolt', 66, 'nve');
L('meteormash', 169);
A('thunderbolt', 21, 'nve');
A('irontail', 0, 'nve');
T('faint', { side:1 });

/* 피카츄 VS 리자몽 */
T('out', { side:1, key:'charizard' });
A('electroball', 1122, 'se');
L('thunderpunch', null, 'miss');
A('quickattack', 1092);
A('thunderbolt', 1041, 'se', '!리자몽이 무릎을 꿇었다!');
L('flamethrower', 62);
A('thunderbolt', 970, 'se');
T('chip', { side:0, hp:56, text:'피카츄는 지쳐 있다...' });
A('electroball', 900, 'se');
L('dragonclaw', 48);
A('irontail', 881);
L('flamethrower', null, 'miss');
A('irontail', null, 'miss');
A('thunderbolt', null, 'miss');
L('thunderpunch', null, 'miss');
X('irontail', 'dragonclaw', 0, 881, '!피카츄는 마지막까지 버텼다...');
T('faint', { side:0 });

/* 미끄래곤 VS 절각참 */
T('back', { side:1 }); T('out', { side:1, key:'bisharp' }); T('out', { side:0, key:'goodra' });
A('raindance', null);
T('weather', { w:'rain', text:'비가 내리기 시작했다!' });
L('focusblast', 1347);
A('icebeam', 734);
L('ironhead', 1196);
L('focusblast', 1068);
A('icebeam', 700, 'nve');
L('focusblast', null, 'miss');
A('bide', null, ':미끄래곤은 참기 시작했다!');
L('ironhead', 746);
L('focusblast', 578);
L('ironhead', 521);
L('ironhead', 329);
A('bide', 331, ':미끄래곤의 참았던 힘이 풀려났다!', '!절각참이 무릎을 꿇었다!');
A('icebeam', 324, 'nve');
A('icebeam', 310, 'nve');
L('ironhead', 93);
A('dragonpulse', 260, 'nve');
L('ironhead', 87);
A('dragonpulse', 244, 'nve');
L('focusblast', null, 'miss');
A('icebeam', null, 'miss');
L('guillotine', 0, '!일격필살!');
T('faint', { side:0 });

/* 개굴닌자 VS 절각참 */
T('out', { side:0, key:'greninja' });
A('doubleteam', null, '!개굴닌자의 회피율이 올랐다!');
L('ironhead', null, 'miss');
A('watershuriken', 193, 'combo3');
L('focusblast', null, 'miss');
A('aerialace', 74, 'nve');
A('watershuriken', 64);
L('ironhead', 1155);
A('doubleteam', null, '!개굴닌자의 회피율이 올랐다!');
L('focusblast', 1107, 'se');
L('focusblast', 966, 'se');
A('aerialace', 57, 'nve');
L('ironhead', 902);
A('watershuriken', 0, '!비를 맞아 물수리검의 위력이 올랐다!');
T('faint', { side:1 });

/* ───────── 3. 최종전: 개굴닌자 VS 리자몽 ───────── */
T('out', { side:1, key:'charizard' });
A('watershuriken', 752, 'se');
L('thunderpunch', null, 'miss');
L('flamethrower', null, 'miss');
A('watershuriken', 684, 'se');
A('cut', 649);
A('cut', 644);
T('cutin', { side:1, text:'진화를 넘어서라! 메가진화!' });
T('mega');
T('cutin', { side:0, text:'우리 모두 더 강해지자!' });
T('bond');
A('aerialace', 609);
L('dragonclaw', null, 'miss');
A('cut', 527);
L('thunderpunch', null, 'miss');
A('cut', 465);
A('doubleteam', null, '!지우개굴닌자의 회피율이 올랐다!');
L('flamethrower', null, 'miss', '!화염방사가 필드를 휩쓸었다!');
X('aerialace', 'flamethrower', 872, 446);
A('watershuriken', 400, 'nve');
L('dragonclaw', null, 'miss');
X('cut', 'thunderpunch', 872, 348);
A('aerialace', 323);
L('dragonclaw', 495, 'se');
A('aerialace', 310);
L('dragonclaw', null, 'miss');
A('cut', 278);
L('flamethrower', null, 'miss');
A('cut', 267);
X('aerialace', 'dragonclaw', 495, 211, 'combo3');
L('dragonclaw', 436, 'se');
A('aerialace', 190);
L('thunderpunch', 286, 'se');
A('cut', 169);
L('flamethrower', null, 'miss');
A('watershuriken', 154, 'nve');
L('blastburn', null, 'miss');
A('aerialace', 134);
A('cut', 107);
A('aerialace', 80);
L('dragonclaw', 270, 'se');
L('dragonclaw', 188, 'se');
L('flamethrower', null, 'miss');
A('aerialace', 69);
L('flamethrower', 169, 'nve');
A('aerialace', 61);
L('dragonclaw', 148, 'se');
A('cut', 56);
L('thunderpunch', 132, '!초강력 번개펀치!');
A('aerialace', 52);
L('thunderpunch', 129);
A('aerialace', 49);
L('dragonclaw', 121, 'se');
L('dragonclaw', 113, 'se');
A('cut', 47);
A('aerialace', 45);
L('thunderpunch', 107);
L('dragonclaw', 104, 'se');
T('say', { text:'양쪽 모두 한계에 다다랐다...!' });
T('cutin', { side:0, text:'이걸로 끝이다! 물수리검!!' });
A('watershuriken', null, ':지우개굴닌자는 등에 짊어진 거대한 물수리검을 던졌다!', 'nohit');
T('cutin', { side:1, text:'블래스트번!!' });
L('blastburn', null, ':메가리자몽X의 블래스트번!', 'nohit');
X('watershuriken', 'blastburn', 104, 0, '!물수리검이 블래스트번을 꿰뚫었다!');
T('say', { text:'K.O.!' });
T('faint', { side:1 });
T('end');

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
  if (e.t === 'cutin') return cutin(S.sides[e.side], e.text);
  if (e.t === 'mega') return megaEvolve(S.sides[1]);
  if (e.t === 'bond') { const m = act(S.sides[0]); return battleBond(m); }
  if (e.t === 'end') return endBattle(S.sides[0]);
  if (e.t === 'mv') {
    const s = S.sides[e.by], ts = foe(s), me = act(s), tg = act(ts), m = mv(me, e.move), f = e.f;
    const custom = f.find(x => typeof x === 'string' && x[0] === ':');
    await say(custom ? custom.slice(1) : `${me.name}의 ${m.name}!`, 250); beep(330, .1);
    const par = f.find(x => /^par\d$/.test(x));
    if (par) { const ps = S.sides[1 - e.by]; act(ps).status = 'par'; renderBox(ps); }
    if (f.includes('nohit')) { burst(s, G.types[m.type].color, 24); return lunge(s); }
    if (m.cat !== 'status' || e.hp != null) await lunge(s);
    if (f.includes('miss')) await say(`${tg.name}에게는 맞지 않았다!`, 350);
    else if (e.hp != null) await hitTo(ts, e.hp, m.type, f);
    else if (m.cat === 'status' && !custom) { await aura(s, true); }
    const crash = f.find(x => /^crash\d:/.test(x));
    for (const t of txtFlags(f)) await say(t, 500);
    if (crash) { const from = me.hp; me.hp = +crash.split(':')[1]; await Promise.all([shake(s), animHp(s, from)]); }
    return;
  }
  if (e.t === 'clash') {
    const [a, l] = S.sides, ma = mv(act(a), e.ma), ml = mv(act(l), e.ml);
    await say(`${act(a).name}의 ${ma.name}!\n${act(l).name}의 ${ml.name}!`, 300);
    await Promise.all([lunge(a), lunge(l)]);
    burst(a, G.types[ma.type].color, 16); burst(l, G.types[ml.type].color, 16); arenaShake(); beep(90, .4, 'sawtooth', .1);
    await cutin(null, 'CLASH!', 700);
    const fa = act(a).hp, fl = act(l).hp; act(a).hp = e.ha; act(l).hp = e.hl;
    if (fa !== e.ha) floatTxt(a, `-${fa - e.ha}`); if (fl !== e.hl) floatTxt(l, `-${fl - e.hl}`);
    await Promise.all([shake(a, true), shake(l, true), animHp(a, fa), animHp(l, fl)]);
    const combo = e.f.find(x => /^combo\d$/.test(x)); if (combo) await say(`${combo.slice(5)}번 맞았다!`, 300);
    for (const t of txtFlags(e.f)) await say(t, 500);
  }
}

/* 컷인 연출 */
function cutin(side, text, ms = 1300) {
  const c = $('#cutin'); c.innerHTML = '';
  c.style.background = side ? `linear-gradient(100deg, transparent 0 8%, ${side.t.color} 8% 92%, transparent 92%)` : 'linear-gradient(100deg, transparent 0 8%, #1a1c2c 8% 92%, transparent 92%)';
  if (side) { const img = document.createElement('img'); setSprite(img, act(side), false); c.appendChild(img); }
  const d = document.createElement('div'); d.innerHTML = side ? `<small>${side.t.en}</small>${text}` : text; c.appendChild(d);
  c.classList.add('show'); beep(side ? 700 : 300, .2, 'triangle', .08);
  return sleep(ms).then(() => c.classList.remove('show'));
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
