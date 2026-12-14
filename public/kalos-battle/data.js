// 칼로스리그 결승: 지우 VS 알랭 — 게임 데이터 (개인 감상용 팬메이드)
// Pokémon © Nintendo / Creatures Inc. / GAME FREAK inc. / The Pokémon Company
window.GAME = {
  level: 50,

  types: {
    normal:{label:'노말',color:'#9a9a7a'}, fire:{label:'불꽃',color:'#f08030'}, water:{label:'물',color:'#6890f0'},
    electric:{label:'전기',color:'#e8c000'}, grass:{label:'풀',color:'#78c850'}, ice:{label:'얼음',color:'#78d0d0'},
    fighting:{label:'격투',color:'#c03028'}, poison:{label:'독',color:'#a040a0'}, ground:{label:'땅',color:'#d8b058'},
    flying:{label:'비행',color:'#a890f0'}, psychic:{label:'에스퍼',color:'#f85888'}, bug:{label:'벌레',color:'#a8b820'},
    rock:{label:'바위',color:'#b8a038'}, ghost:{label:'고스트',color:'#705898'}, dragon:{label:'드래곤',color:'#7038f8'},
    dark:{label:'악',color:'#705848'}, steel:{label:'강철',color:'#b8b8d0'}, fairy:{label:'페어리',color:'#ee99ac'}
  },

  // 공격 타입 → 방어 타입 배율 (기재 없으면 1)
  chart: {
    normal:{rock:.5,ghost:0,steel:.5},
    fire:{fire:.5,water:.5,grass:2,ice:2,bug:2,rock:.5,dragon:.5,steel:2},
    water:{fire:2,water:.5,grass:.5,ground:2,rock:2,dragon:.5},
    electric:{water:2,electric:.5,grass:.5,ground:0,flying:2,dragon:.5},
    grass:{fire:.5,water:2,grass:.5,poison:.5,ground:2,flying:.5,bug:.5,rock:2,dragon:.5,steel:.5},
    ice:{fire:.5,water:.5,grass:2,ice:.5,ground:2,flying:2,dragon:2,steel:.5},
    fighting:{normal:2,ice:2,poison:.5,flying:.5,psychic:.5,bug:.5,rock:2,ghost:0,dark:2,steel:2,fairy:.5},
    poison:{grass:2,poison:.5,ground:.5,rock:.5,ghost:.5,steel:0,fairy:2},
    ground:{fire:2,electric:2,grass:.5,poison:2,flying:0,bug:.5,rock:2,steel:2},
    flying:{electric:.5,grass:2,fighting:2,bug:2,rock:.5,steel:.5},
    psychic:{fighting:2,poison:2,psychic:.5,dark:0,steel:.5},
    bug:{fire:.5,grass:2,fighting:.5,poison:.5,flying:.5,psychic:2,ghost:.5,dark:2,steel:.5,fairy:.5},
    rock:{fire:2,ice:2,fighting:.5,ground:.5,flying:2,bug:2,steel:.5},
    ghost:{normal:0,psychic:2,ghost:2,dark:.5},
    dragon:{dragon:2,steel:.5,fairy:0},
    dark:{fighting:.5,psychic:2,ghost:2,dark:.5,fairy:.5},
    steel:{fire:.5,water:.5,electric:.5,ice:2,rock:2,steel:.5,fairy:2},
    fairy:{fire:.5,fighting:2,poison:.5,dragon:2,dark:2,steel:.5}
  },

  // cat: phys / spec / status, acc: null = 반드시 명중, crit: 급소 랭크, fx: 부가효과
  moves: {
    thunderbolt:{name:'10만볼트',type:'electric',cat:'spec',power:90,acc:100,pp:15,fx:[{k:'status',s:'par',ch:.1}]},
    irontail:{name:'아이언테일',type:'steel',cat:'phys',power:100,acc:75,pp:15,fx:[{k:'stat',who:'foe',stat:'def',n:-1,ch:.3}]},
    electroball:{name:'일렉트릭볼',type:'electric',cat:'spec',power:60,acc:100,pp:10,speedPower:true},
    quickattack:{name:'전광석화',type:'normal',cat:'phys',power:40,acc:100,pp:30,prio:1},
    boomburst:{name:'폭음파',type:'normal',cat:'spec',power:140,acc:100,pp:10},
    dragonpulse:{name:'용의파동',type:'dragon',cat:'spec',power:85,acc:100,pp:10},
    airslash:{name:'에어슬래시',type:'flying',cat:'spec',power:75,acc:95,pp:15,fx:[{k:'flinch',ch:.3}]},
    leechlife:{name:'흡혈',type:'bug',cat:'phys',power:80,acc:100,pp:10,fx:[{k:'drain',r:.5}]},
    highjumpkick:{name:'하이점프킥',type:'fighting',cat:'phys',power:130,acc:90,pp:10,crash:true},
    flyingpress:{name:'플라잉프레스',type:'fighting',dual:'flying',cat:'phys',power:100,acc:95,pp:10},
    xscissor:{name:'시저크로스',type:'bug',cat:'phys',power:80,acc:100,pp:15},
    karatechop:{name:'당수',type:'fighting',cat:'phys',power:50,acc:100,pp:25,crit:1},
    bravebird:{name:'브레이브버드',type:'flying',cat:'phys',power:120,acc:100,pp:15,fx:[{k:'recoil',r:1/3}]},
    flamecharge:{name:'니트로차지',type:'fire',cat:'phys',power:50,acc:100,pp:20,fx:[{k:'stat',who:'self',stat:'spe',n:1,ch:1}]},
    steelwing:{name:'강철날개',type:'steel',cat:'phys',power:70,acc:90,pp:25,fx:[{k:'stat',who:'self',stat:'def',n:1,ch:.1}]},
    aerialace:{name:'제비반환',type:'flying',cat:'phys',power:60,acc:null,pp:20},
    aquatail:{name:'아쿠아테일',type:'water',cat:'phys',power:90,acc:90,pp:10},
    dracometeor:{name:'용성군',type:'dragon',cat:'spec',power:130,acc:90,pp:5,fx:[{k:'stat',who:'self',stat:'spa',n:-2,ch:1}]},
    watershuriken:{name:'물수리검',type:'water',cat:'spec',power:15,acc:100,pp:20,prio:1,hits:[2,5]},
    cut:{name:'풀베기',type:'normal',cat:'phys',power:50,acc:95,pp:30},
    doubleteam:{name:'그림자분신',type:'normal',cat:'status',acc:null,pp:15,fx:[{k:'stat',who:'self',stat:'eva',n:1,ch:1}]},
    nightslash:{name:'깜짝베기',type:'dark',cat:'phys',power:70,acc:100,pp:15,crit:1},
    stoneedge:{name:'스톤에지',type:'rock',cat:'phys',power:100,acc:80,pp:5,crit:1},
    crunch:{name:'깨물어부수기',type:'dark',cat:'phys',power:80,acc:100,pp:15,fx:[{k:'stat',who:'foe',stat:'def',n:-1,ch:.2}]},
    earthquake:{name:'지진',type:'ground',cat:'phys',power:100,acc:100,pp:10},
    hyperbeam:{name:'파괴광선',type:'normal',cat:'spec',power:150,acc:90,pp:5,fx:[{k:'recharge'}]},
    iceshard:{name:'얼음뭉치',type:'ice',cat:'phys',power:40,acc:100,pp:30,prio:1},
    icepunch:{name:'냉동펀치',type:'ice',cat:'phys',power:75,acc:100,pp:15,fx:[{k:'status',s:'frz',ch:.1}]},
    metalclaw:{name:'메탈크로',type:'steel',cat:'phys',power:50,acc:95,pp:35,fx:[{k:'stat',who:'self',stat:'atk',n:1,ch:.1}]},
    ironhead:{name:'아이언헤드',type:'steel',cat:'phys',power:80,acc:100,pp:15,fx:[{k:'flinch',ch:.3}]},
    swordsdance:{name:'칼춤',type:'normal',cat:'status',acc:null,pp:20,fx:[{k:'stat',who:'self',stat:'atk',n:2,ch:1}]},
    meteormash:{name:'코멧펀치',type:'steel',cat:'phys',power:90,acc:90,pp:10,fx:[{k:'stat',who:'self',stat:'atk',n:1,ch:.2}]},
    psychic:{name:'사이코키네시스',type:'psychic',cat:'spec',power:90,acc:100,pp:10,fx:[{k:'stat',who:'foe',stat:'spd',n:-1,ch:.1}]},
    hammerarm:{name:'암해머',type:'fighting',cat:'phys',power:100,acc:90,pp:10,fx:[{k:'stat',who:'self',stat:'spe',n:-1,ch:1}]},
    agility:{name:'고속이동',type:'psychic',cat:'status',acc:null,pp:30,fx:[{k:'stat',who:'self',stat:'spe',n:2,ch:1}]},
    blastburn:{name:'블래스트번',type:'fire',cat:'spec',power:150,acc:90,pp:5,fx:[{k:'recharge'}]},
    dragonclaw:{name:'드래곤크루',type:'dragon',cat:'phys',power:80,acc:100,pp:15},
    flamethrower:{name:'화염방사',type:'fire',cat:'spec',power:90,acc:100,pp:15,fx:[{k:'status',s:'brn',ch:.1}]},
    flareblitz:{name:'플레어드라이브',type:'fire',cat:'phys',power:120,acc:100,pp:15,fx:[{k:'recoil',r:1/3},{k:'status',s:'brn',ch:.1}]},
    darkpulse:{name:'악의파동',type:'dark',cat:'spec',power:80,acc:100,pp:15,fx:[{k:'flinch',ch:.2}]},
    supersonic:{name:'초음파',type:'normal',cat:'status',target:'foe',acc:55,pp:20,fx:[{k:'confuse'}]},
    protect:{name:'방어',type:'normal',cat:'status',acc:null,pp:10,prio:4,fx:[{k:'protect'}]},
    icebeam:{name:'냉동빔',type:'ice',cat:'spec',power:90,acc:100,pp:10,fx:[{k:'status',s:'frz',ch:.1}]},
    raindance:{name:'비바라기',type:'water',cat:'status',acc:null,pp:5,fx:[{k:'weather',w:'rain'}]},
    bide:{name:'참기',type:'normal',cat:'phys',power:1,acc:null,pp:10,prio:1,bide:true},
    guillotine:{name:'가위자르기',type:'normal',cat:'phys',power:1,acc:30,pp:5,ohko:true},
    focusblast:{name:'기합구슬',type:'fighting',cat:'spec',power:120,acc:70,pp:5,fx:[{k:'stat',who:'foe',stat:'spd',n:-1,ch:.1}]},
    thunderwave:{name:'전기자석파',type:'electric',cat:'status',target:'foe',acc:90,pp:20,fx:[{k:'status',s:'par'}]},
    thunderpunch:{name:'번개펀치',type:'electric',cat:'phys',power:75,acc:100,pp:15,fx:[{k:'status',s:'par',ch:.1}]},
    razorwind:{name:'칼바람',type:'normal',cat:'spec',power:80,acc:100,pp:10,crit:1},
    wingattack:{name:'날개치기',type:'flying',cat:'phys',power:60,acc:100,pp:35},
    skyattack:{name:'불새',type:'flying',cat:'phys',power:140,acc:90,pp:5,crit:1,fx:[{k:'flinch',ch:.3}]},
    rockslide:{name:'스톤샤워',type:'rock',cat:'phys',power:75,acc:90,pp:10,fx:[{k:'flinch',ch:.3}]},
    struggle:{name:'발버둥',type:'normal',cat:'phys',power:50,acc:null,pp:1,fx:[{k:'recoil',r:.25}]}
  },

  // base: [HP, 공격, 방어, 특공, 특방, 스피드]  dex: PokeAPI 스프라이트 번호
  pokemon: {
    pikachu:{name:'피카츄',dex:25,types:['electric'],base:[35,55,40,50,50,90],item:'lightball',moves:['electroball','thunderbolt','irontail','quickattack']},
    noivern:{name:'음번',dex:715,types:['flying','dragon'],base:[85,70,80,97,80,123],moves:['dragonclaw','boomburst','supersonic','airslash']},
    hawlucha:{name:'루차불',dex:701,types:['fighting','flying'],base:[78,92,75,74,63,118],moves:['highjumpkick','flyingpress','xscissor','karatechop']},
    talonflame:{name:'파이어로',dex:663,types:['fire','flying'],base:[78,81,71,74,69,126],moves:['razorwind','flamecharge','steelwing','bravebird']},
    goodra:{name:'미끄래곤',dex:706,types:['dragon'],base:[90,100,70,110,150,80],moves:['raindance','icebeam','bide','dragonpulse']},
    greninja:{name:'개굴닌자',dex:658,types:['water','dark'],base:[72,95,67,103,71,122],moves:['watershuriken','aerialace','cut','doubleteam'],battleBond:'greninja-ash',ace:true},

    tyranitar:{name:'마기라스',dex:248,types:['rock','dark'],base:[100,134,110,95,100,61],moves:['earthquake','darkpulse','stoneedge','crunch'],ability:'sandstream'},
    weavile:{name:'포푸니라',dex:461,types:['dark','ice'],base:[70,120,65,45,85,125],moves:['nightslash','icebeam','protect','doubleteam']},
    bisharp:{name:'절각참',dex:625,types:['dark','steel'],base:[65,125,100,60,70,70],moves:['focusblast','ironhead','thunderwave','guillotine']},
    unfezant:{name:'켄호로우',dex:521,types:['normal','flying'],base:[80,115,80,65,55,93],moves:['wingattack','steelwing','skyattack','airslash']},
    metagross:{name:'메타그로스',dex:376,types:['steel','psychic'],base:[80,135,130,95,90,70],moves:['agility','metalclaw','rockslide','meteormash']},
    charizard:{name:'리자몽',dex:6,types:['fire','flying'],base:[78,84,78,109,85,100],moves:['thunderpunch','flamethrower','dragonclaw','blastburn'],mega:'charizard-megax',ace:true}
  },

  // 폼 체인지 (HP 종족값은 원래 폼과 동일)
  forms: {
    'greninja-ash':{name:'지우개굴닌자',dex:10117,types:['water','dark'],base:[72,145,67,153,71,132],
      moveMods:{watershuriken:{name:'거대 물수리검',power:40,hits:3}}},
    'charizard-megax':{name:'메가리자몽X',dex:10034,types:['fire','dragon'],base:[78,130,111,130,85,100]}
  },

  items: {
    potion:{name:'상처약',heal:20},
    superpotion:{name:'좋은상처약',heal:60},
    hyperpotion:{name:'고급상처약',heal:120},
    fullrestore:{name:'회복약',heal:9999,cure:true},
    fullheal:{name:'만병통치제',cure:true},
    revive:{name:'기력의조각',revive:.5}
  },
  bag: { hyperpotion:2, fullrestore:1, fullheal:1, revive:1 },

  trainers: {
    ash:{name:'지우',en:'ASH',color:'#d8322a',team:['pikachu','noivern','hawlucha','talonflame','goodra','greninja']},
    alain:{name:'알랭',en:'ALAIN',color:'#2a7ad8',team:['tyranitar','weavile','bisharp','unfezant','metagross','charizard']}
  }
};
