(function (root) {
  "use strict";
  const TAU = Math.PI * 2;
  const arsenal=root.CrewArsenal;
  const secretRoster=arsenal.hidden, sigs=["sigNear","sigMid","sigFar"], bands=["近距離","中距離","遠距離"];
  const enhancements=new Set(["tempo","medkit","magnet","force","armor","battery","shove"]);
  const heroSpecs = {
    gantetsu: { hp: 125, speed: 139, cooldown: 1.06, skill: 8, tint: "#ffc779", move: "打設槌", active: "地脈打ち", evolve: "連杭・震線" },
    shigure: { hp: 100, speed: 165, cooldown: .79, skill: 7, tint: "#9be6ff", move: "鋼傘払い", active: "弾雨返し", evolve: "千刃傘" },
    io: { hp: 93, speed: 177, cooldown: .65, skill: 7.5, tint: "#ff627d", move: "赤糸結び", active: "締め糸", evolve: "封鎖網" },
    mikage: {hp:96,speed:159,cooldown:.84,skill:8.6,tint:secretRoster.mikage.tint,move:"接地火花",active:"短絡網",evolve:"連環短絡"},
    akane: {hp:111,speed:168,cooldown:.9,skill:7.8,tint:secretRoster.akane.tint,move:"切断輪",active:"路面割り",evolve:"双輪切断"},
  };
  for(const [id,job] of Object.entries(secretRoster))if(!heroSpecs[id])heroSpecs[id]={...job,move:job.weapon,active:job.weapon+"・全開",evolve:job.weapon+"・突破"};
  const individual = {
    mikage:{ranged:["給電端子","離れた敵の足元で端子が放電。強化で間隔が短くなる。"],extra:["残留火花","狙った敵に時間差で放電が戻る。"]},
    akane:{ranged:["飛び刃","切断輪から離れた敵へ交換刃を飛ばす。強化で間隔が短くなる。"],extra:["折り返し刃","切り込んだあと、刃を返してもう一度切る。"]},
    gantetsu: {
      ranged:["貫き杭","鉄杭が一直線に飛び、前後に並んだ敵を2体まで貫く。"],
      extra:["二度打ち","通常攻撃のあと、敵の足元を時間差で打ち直し、周囲も巻き込む。"],
    },
    shigure: {
      ranged:["三枚刃","鋼の刃を3方向に飛ばし、離れた敵を扇状に狙う。"],
      extra:["傘返し","傘を振り返し、前方の敵をまとめて追い払う。"],
    },
    io: {
      ranged:["引き糸","遠くへ糸を飛ばし、当てた相手を少し引き寄せる。大型には効かない。"],
      extra:["絡め糸","通常攻撃のあとに糸を重ね、狙った敵の足を長めに止める。"],
    },
  };
  const commonSkills = [
    ["tempo", "夜勤の手練れ", "通常攻撃の間隔を短くし、移動も速くなる。"],
    ["medkit", "現場の救急箱", "最大体力 +14。体力を30回復する。"],
    ["magnet", "回収探知機", "経験石の吸い寄せ範囲が広がり、与ダメージ +10%。"],
    ["force", "過負荷工具", "すべての攻撃の与ダメージ +23%。"],
    ["armor", "耐衝撃ベスト", "受けるダメージを軽減する。"],
    ["battery", "予備電源", "右下の固有技を早く再使用できる。"],
    ["shards", "撃破の破片", "倒した敵から破片が飛び、周囲の敵に当たる。"],
    ["ranged", "遠当て", "離れた敵へ自動で遠距離攻撃。追加強化で発射の間隔が短くなる。"],
    ["finish", "追い込み", "残り体力が半分以下の敵へのダメージが増える。"],
    ["extra", "手数増し", "通常攻撃に時間差の追い打ちを足す。強化で追い打ちの回数が増える（最大3回）。"],
    ["trip", "足止め", "どの攻撃でも、当てた敵が少し長く止まる。"],
    ["link", "追撃連鎖", "攻撃が当たると、近くの別の敵にも一撃がつながる。連続発動に間隔あり。"],
    ["echo", "固有技の余波", "固有技を解放したあと、使った地点に遅れてもう一撃が起こる。"],
    ["shove", "押し返し", "攻撃が当たった敵を後ろへ弾く。連続発動に間隔があり、大型の敵には効きにくい。"],
  ];
  const offense = new Set(["sigNear","sigMid","sigFar","impact","steel","lamp","wire","flares","tempo","force","ranged","finish","extra","trip","shards","link","echo","shove"]);
  function drawThree(cards, isLearned, rng = Math.random) {
    const deck = cards.slice();
    const weight = card => offense.has(card.id) && isLearned(card.id) ? 2 : 1;
    let roll = rng() * deck.reduce((sum, card) => sum + weight(card), 0);
    let first = deck.findIndex(card => (roll -= weight(card)) < 0);
    if (first < 0) first = deck.length - 1;
    const picks = [deck.splice(first, 1)[0]];
    while (picks.length < 3) picks.push(deck.splice(Math.floor(rng() * deck.length), 1)[0]);
    return picks;
  }
  const threat = root.CrewThreats, fieldLevels=root.CrewWeaponLevels, salvage=root.CrewSalvage;
  const types = {
    ...threat?.types,
    crawler: { hp: 12, speed: 64, r: 11, damage: 9 },
    shooter: { hp: 22, speed: 47, r: 13, damage: 10 },
    brute: { hp: 48, speed: 43, r: 20, damage: 21 },
  };
  // Tune early progression separately from the endless run's gentler ramp.
  const xpTarget = level => level <= 24 ? 2 + Math.floor(level * 1.19) : 30 + Math.floor((level-24)*.42);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  function segmentDistance(point, a, b) {
    const x = b.x - a.x, y = b.y - a.y;
    const at = clamp(((point.x - a.x) * x + (point.y - a.y) * y) / (x * x + y * y || 1), 0, 1);
    return Math.hypot(point.x - a.x - x * at, point.y - a.y - y * at);
  }
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const keyList = new Set(["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright"," ","spacebar","shift"]);
  function start(opts) {
    let { hero = "gantetsu", restore = null, canvas, onHud = () => {}, onChoices = () => {}, onEnd = () => {}, onSpecial = () => {}, ownedCrew = [], onUnlock = () => false } = opts;
    if (!Object.hasOwn(heroSpecs, hero)) hero = "gantetsu";
    if (!canvas || !canvas.getContext) throw new TypeError("CrewGame requires a canvas");
    const spec = heroSpecs[hero], g = canvas.getContext("2d", { alpha: false });
    const p = { x: 0, y: 0, face: -Math.PI / 2, maxHp: spec.hp, hp: spec.hp, speed: spec.speed, power: 1, haste: 1, magnet: 1, rank: 0, guard: 0, ifr: 0 };
    let mode = "play", t = 0, wave = 1, xp = 0, level = 1, nextXp = 3, kills = 0, w = 600, h = 480, dpr = 1;
    let spawnIn = .2, nextAttack = .18, skillIn = 0, wheelIn = 0, charge = 0, recoup = 0, lastHud = -1, notice = "", noticeUntil = 0, pending = null;
    let lastMs = null, frameId, listeners = [], holding = null, moving = false, ability = "", abilityUntil = 0, diff = 1;
    let enemies = [], shots = [], stones = [], fx = [], anchors = [], keys = new Set();
    const learned = Object.create(null), rankOf = id => learned[id] || 0;
    let linkAt = 0, shoveAt = 0, echo = null, rangeAt = 0;
    const throws=[], followUps=[];
    let boss=null,bossDue=0;
    const formations=["先遣","群襲","包囲","射撃部隊","重装部隊"];
    let moveDir={x:0,y:0}, nextDamageText=0;
    const formation=n=>n<=3?n-1:[2,3,4][(n-4)%3];
    const controls = { pause, resume, choose, skill, stop, snapshot };
    const calmMotion=root.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches??false;
    const impacts=[], fallen=[], reactions=new WeakMap(), rings=[];
    let pose=null, lastPose=-1;
    const known=new Set((Array.isArray(ownedCrew)?ownedCrew:[]).filter(id=>Object.hasOwn(secretRoster,id)));
    const coming=Object.keys(secretRoster).filter(id=>!known.has(id));
    const collection=new Set();
    let fieldPriority=[];
    const weaponDrops=[];
    let hunt=null, monument=null, timers=Object.create(null),delays=[],odd=[];
    const unlockedWeapon=id=>Object.hasOwn(arsenal.field,id);
    const isCommonWeapon=id=>Object.hasOwn(arsenal.kit,id);
    const isFound=id=>collection.has(id)||(isCommonWeapon(id)&&rankOf(id)>0);
    const finds={...arsenal.kit,...arsenal.field};
    function nextHunt(){
      if(!coming.length)return null;
      return {id:coming[Math.floor(Math.random()*coming.length)],at:t+16+Math.random()*61,bearing:Math.random()*TAU,distance:195+Math.random()*345};
    }
    function pickBossWeapon(){
      const reserved=new Set(weaponDrops.map(w=>w.id));
      const pool=Object.keys(finds).filter(id=>!isFound(id)&&!reserved.has(id));
      return pool.length?pool[Math.floor(Math.random()*pool.length)]:null;
    }
    function collectWeapons(){
      for(let i=weaponDrops.length-1;i>=0;i--){
        const piece=weaponDrops[i];if(distance(p,piece)>=35)continue;
        weaponDrops.splice(i,1);
        const id=piece.id;if(isFound(id))continue;
        if(unlockedWeapon(id))collection.add(id);
        fieldPriority.unshift(id);
        learned[id]=1;
        announce("ボス武器入手｜"+finds[id].name+" Lv.1");particles(p,finds[id].color,6);
      }
    }
    const guideId="monumentGuide";
    const guideCard=()=>monument&&!monument.guided?{id:guideId,name:"モニュメントへの案内",tag:"探索｜一度きり",description:"このキャラのモニュメントの方向を10秒だけ矢印で表示。"}:null;
    hunt=nextHunt();
    if(!restore)learned[sigs[Math.floor(Math.random()*3)]]=1;
    function huntStep(){
      if(!monument&&hunt&&t>=hunt.at){
        monument={id:hunt.id,x:p.x+Math.cos(hunt.bearing)*hunt.distance,y:p.y+Math.sin(hunt.bearing)*hunt.distance,guided:false,guideUntil:0};
        hunt=null;
      }
      if(!monument||distance(p,monument)>=30)return;
      const id=monument.id;
      if(!onUnlock(id))return;
      known.add(id);
      const i=coming.indexOf(id);if(i>=0)coming.splice(i,1);
      announce(secretRoster[id].name+"が加入！ 次の出動から選べる");
      particles(p,secretRoster[id].tint,8);
      monument=null;hunt=nextHunt();
    }
    const combos=(()=>{
      const personal={
       gantetsu:[["列杭崩し","sigMid","impact","quake","打点が手前から奥へ5回走る。"],["地下導震","sigFar","wire","cross","杭を通じて4方向へ震線を放つ。"]],
       shigure:[["鋼雨旋陣","sigMid","steel","orbit","近くを5枚の刃が一斉に払う。"],["雨閃乱舞","sigFar","flares","fan","光を反射する刃を7方向へ放つ。"]],
       io:[["赤糸の足場崩し","sigMid","lamp","snare","糸で敵を引き寄せ、作業灯の火花で巻き込む。"],["夜縫い交差","sigFar","wire","grid","交差する糸の網で敵の列を裂く。"]]
      };
      const i=secretRoster[hero]?.i??0, weapon=secretRoster[hero]?.weapon;
      const m=[
       ["火網","sigMid","lamp","chain","火花が近い敵を順に渡る。"],
       ["断輪","sigMid","steel","orbit","周囲に回転刃の列が回る。"],
       ["打設列","sigMid","impact","quake","手前から奥へ衝撃が続く。"],
       ["誘引帯","sigMid","wire","snare","足元を縛り、周囲の敵をまとめる。"],
       ["投光花","sigMid","flares","fan","光る破片が扇状に広がる。"]
      ];
      const f=[
       ["放射輪","sigFar","steel","grid","離れた敵を中心に狙い、放射線を展開。"],
       ["遠隔導線","sigFar","wire","chain","遠くの敵を起点に周囲へ連鎖。"],
       ["灯火分岐","sigFar","lamp","mark","遠くの敵を複数、個別に狙う。"],
       ["狭路強打","sigFar","impact","wall","離れた場所に横一列の打点を残す。"],
       ["横断閃","sigFar","flares","cross","遠くまで届く線が4方向に走る。"]
      ];
      const data=personal[hero]||[m[i%5],f[(Math.floor(i/5)+2*i)%5]].map(([n,...rest])=>[weapon+"・"+n,...rest]);
      return data.map(([name,sig,gear,pattern,desc],i)=>({id:"combo"+i,name,sig,gear,pattern,desc}));
    })();
    const mastered=recipe=>rankOf(recipe.sig)>=3&&rankOf(recipe.gear)>=2;
    function comboList(){
      return combos.map(r=>({id:r.id,name:r.name,desc:r.desc,on:mastered(r),needs:[
        {name:arsenal.signed(hero,sigs.indexOf(r.sig),1).name,have:rankOf(r.sig),want:3},
        {name:arsenal.kit[r.gear].name,have:rankOf(r.gear),want:2}
      ]}));
    }
    const numbers=["t","wave","xp","level","nextXp","kills","spawnIn","nextAttack","skillIn","wheelIn","charge","recoup","noticeUntil","abilityUntil","linkAt","shoveAt","rangeAt","bossDue"];
    function snapshot(){
      if(mode==="ended"||mode==="stopped")return null;
      return {v:1,hero,p:{...p},t,wave,xp,level,nextXp,kills,spawnIn,nextAttack,skillIn,wheelIn,charge,recoup,
        notice,noticeUntil,ability,abilityUntil,linkAt,shoveAt,rangeAt,bossDue,
        hunt,monument,weaponDrops,collection:[...collection],fieldPriority,timers:{...timers},delays,odd,rings,learned:{...learned},echo,enemies,shots,stones,fx,anchors,throws,followUps,
        picks:mode==="choice"&&pending?pending:null};
    }
    function restoreRun(s){
      if(!s||s.v!==1||s.hero!==hero||!s.p||!(s.p.hp>0)||!numbers.every(k=>Number.isFinite(s[k])))return;
      if(!Object.keys(p).every(k=>Number.isFinite(s.p[k])))return;
      if(!["enemies","shots","stones","fx","anchors","throws","followUps"].every(k=>Array.isArray(s[k])))return;
      Object.assign(p,s.p);
      ({t,wave,xp,level,nextXp,kills,spawnIn,nextAttack,skillIn,wheelIn,charge,recoup,
        notice,noticeUntil,ability,abilityUntil,linkAt,shoveAt,rangeAt,bossDue,echo}=s);
      const activeIds=[...commonSkills.map(([id])=>id),...Object.keys(arsenal.kit),...sigs];
      for(const key of activeIds)if(Number.isInteger(s.learned?.[key])&&s.learned[key]>0)learned[key]=s.learned[key];
      if(!sigs.some(key=>rankOf(key)))learned.sigNear=Math.max(1,p.rank+1);
      for(const key of Array.isArray(s.collection)?s.collection:[])if(unlockedWeapon(key)){
        collection.add(key);
        // Carry forward the effective weapon level that old runs already earned.
        learned[key]=Number.isSafeInteger(s.learned?.[key])&&s.learned[key]>0?s.learned[key]:Math.max(1,1+Math.floor((level-1)/9));
      }
      const order=Array.isArray(s.fieldPriority)?s.fieldPriority:Object.keys(finds).filter(isFound).reverse();
      fieldPriority=[...new Set(order.filter(isFound))];
      for(const key of [...activeIds,...Object.keys(arsenal.field),...combos.map(x=>x.id)])if(Number.isFinite(s.timers?.[key]))timers[key]=s.timers[key];
      if(Array.isArray(s.delays))delays=s.delays.filter(o=>o&&["at","x","y","r","damage"].every(k=>Number.isFinite(o[k]))&&typeof o.color==="string").slice(0,55);
      if(Array.isArray(s.odd))odd=s.odd.filter(o=>o&&unlockedWeapon(o.id)&&["x","y","ox","oy","start","force","r","angle","span","last"].every(k=>Number.isFinite(o[k]))).slice(0,90);
      if(Array.isArray(s.rings))rings.push(...s.rings.filter(o=>o&&typeof o.id==="string"&&typeof o.color==="string"&&["r","vol","n","angle"].every(k=>Number.isFinite(o[k]))&&o.n>=2&&o.n<=8).slice(0,2));
      enemies=s.enemies;shots=s.shots;stones=s.stones;fx=s.fx;anchors=s.anchors;
      if(Array.isArray(s.weaponDrops)){
        const seen=new Set();
        for(const o of s.weaponDrops)if(o&&Object.hasOwn(finds,o.id)&&!isFound(o.id)&&!seen.has(o.id)&&Number.isFinite(o.x)&&Number.isFinite(o.y)){
          weaponDrops.push({id:o.id,x:o.x,y:o.y});seen.add(o.id);
        }
      }
      if(s.monument&&coming.includes(s.monument.id)&&Number.isFinite(s.monument.x)&&Number.isFinite(s.monument.y)){
        monument={id:s.monument.id,x:s.monument.x,y:s.monument.y,guided:!!s.monument.guided,
          guideUntil:Number.isFinite(s.monument.guideUntil)?s.monument.guideUntil:0};
        hunt=null;
      }
      else if(s.hunt&&coming.includes(s.hunt.id)&&["at","distance","bearing"].every(k=>Number.isFinite(s.hunt[k])))hunt={...s.hunt};
      else hunt=nextHunt();
      throws.push(...s.throws);followUps.push(...s.followUps);
      boss=enemies.find(e=>e.boss&&e.hp>0)||null;
      if(boss&&(!Object.hasOwn(boss,"loot")||boss.loot&&(isFound(boss.loot)||!Object.hasOwn(finds,boss.loot)||weaponDrops.some(w=>w.id===boss.loot))))boss.loot=pickBossWeapon();
      if(Array.isArray(s.picks)&&s.picks.length===3){
        const cards=buildCards(), picks=s.picks.map(c=>cards.find(x=>x.id===c?.id)||(c?.id===guideId?guideCard():legacyCard(c)));
        const kept=picks.filter((c,i)=>c&&picks.findIndex(p=>p?.id===c.id)===i);
        if(kept.length<3){
          const slots=kept.length;
          const pool=cards.filter(c=>!kept.some(k=>k.id===c.id)&&!isFound(c.id));
          kept.push(...drawThree(pool,id=>rankOf(id)>0).slice(0,3-slots));
        }
        if(kept.length===3){pending=kept;mode="choice";}
      }
    }
    const origin = () => ({ x: p.x, y: p.y });
    function bind(o, name, fn, config) { o.addEventListener(name, fn, config); listeners.push(() => o.removeEventListener(name, fn, config)); }
    function hud() { return { hp: Math.ceil(p.hp), maxHp: p.maxHp, xp, nextXp, level, wave, time: t, kills, unlocked: p.rank > 0, ready: p.rank > 0 && skillIn <= 0, formation: formations[formation(wave)], kit:sigs.flatMap((id,i)=>rankOf(id)?[bands[i]+" "+arsenal.signed(hero,i,rankOf(id)).name+" Lv."+rankOf(id)]:[]), fieldWeapons:Object.keys(finds).filter(isFound).map(id=>finds[id].name+" Lv."+rankOf(id)), combos:comboList(), boss: boss?.hp>0?{hp:boss.hp,maxHp:boss.maxHp}:null, notice: t < noticeUntil ? notice : "" }; }
    function announce(s) { notice = s; noticeUntil = t + 2.8; }
    function moveInput() {
      let x = ((keys.has("d") || keys.has("arrowright")) ? 1 : 0) - ((keys.has("a") || keys.has("arrowleft")) ? 1 : 0);
      let y = ((keys.has("s") || keys.has("arrowdown")) ? 1 : 0) - ((keys.has("w") || keys.has("arrowup")) ? 1 : 0);
      if (holding) { x += holding.x; y += holding.y; }
      const size = Math.max(1, Math.hypot(x, y));
      return { x: x / size, y: y / size };
    }
    function escapeInput() { keys.clear(); holding = null; }
    function pause() { if (mode === "play") { mode = "pause"; escapeInput(); } }
    function resume() { if (mode === "pause") { mode = "play"; lastMs = null; } }
    function stop() {
      if (mode === "stopped") return;
      mode = "stopped"; cancelAnimationFrame(frameId);
      for (const fn of listeners) fn(); listeners = []; escapeInput();
    }
    function size() {
      const r = canvas.getBoundingClientRect(), layoutW = Math.max(1, Math.round(r.width)), layoutH = Math.max(1, Math.round(r.height));
      if (layoutW === 1 || layoutH === 1) return;
      const wanted = clamp(root.devicePixelRatio || 1, 1, 2);
      w = layoutW; h = layoutH; dpr = wanted;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    }
    bind(root, "keydown", e => {
      const k = e.key.toLowerCase();
      if (mode !== "play" || !keyList.has(k) || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      if (k === " " || k === "spacebar" || k === "shift") { if (!e.repeat) skill(); return; }
      keys.add(k);
    });
    bind(root, "keyup", e => keys.delete(e.key.toLowerCase()));
    bind(root, "blur", escapeInput);
    canvas.style.touchAction = "none";
    bind(canvas, "pointerdown", e => {
      if (mode !== "play" || holding || (e.pointerType === "mouse" && e.button !== 0)) return;
      holding = { id: e.pointerId, startX: e.clientX, startY: e.clientY, x: 0, y: 0 };
      try { canvas.setPointerCapture(e.pointerId); } catch {}
      e.preventDefault();
    });
    bind(canvas, "pointermove", e => {
      if (!holding || holding.id !== e.pointerId) return;
      const x = e.clientX - holding.startX, y = e.clientY - holding.startY, d = Math.hypot(x, y);
      if (d <= 6) { holding.x = 0; holding.y = 0; return; }
      if (d > 58) { holding.startX = e.clientX - x * 58 / d; holding.startY = e.clientY - y * 58 / d; }
      const strength = Math.min(1, (d - 6) / 27);
      holding.x = strength * x / d; holding.y = strength * y / d;
    });
    const endPointer = e => { if (holding?.id === e.pointerId) holding = null; };
    for (const event of ["pointerup","pointercancel","lostpointercapture"]) bind(canvas, event, endPointer);
    function eff(o) { if (fx.length >= 150) fx.shift(); fx.push({ ...o, until: t + o.life }); }
    function ring(a, r, color = spec.tint, life = .35) { eff({ kind: "ring", x: a.x, y: a.y, r, color, life }); }
    function bolt(a, b, color = spec.tint, width = 3, life = .25) { eff({ kind: "line", x: a.x, y: a.y, tx: b.x, ty: b.y, color, width, life }); }
    function slash(a, angle, r, arc, color = spec.tint) { eff({ kind: "slash", x: a.x, y: a.y, angle, r, arc, color, life: .24 }); }
    function particles(a, color, n) {
      for (let i = 0; i < n; i++) {
        const ang = Math.random() * TAU, v = 13 + 35 * Math.random();
        eff({ kind: "spark", x: a.x, y: a.y, dx: Math.cos(ang) * v, dy: Math.sin(ang) * v, color, life: .26 + Math.random() * .25 });
      }
    }
    function drop(e) {
      const value = e.boss ? 10+Math.floor(e.wave/3)*2 : e.kind === "brute" ? 3 : e.kind === "shooter" ? 2 : (types[e.kind]?.xp||1);
      if (stones.length >= 100) {
        // Consolidate the oldest stone into its nearest neighbour. The kill always
        // gets a fresh local drop even when the bounded stone list is full.
        const old = stones.shift(); let closest = stones[0], best = distance(old, closest);
        for (const s of stones) { const d = distance(old, s); if (d < best) { closest = s; best = d; } }
        closest.value += old.value;
      }
      stones.push({ x: e.x, y: e.y, value, age: 0 });
    }
    function hit(e, value, stagger = 0, primary = true) {
      if (e.hp <= 0) return;
      const bonus = 1 + (e.hp<=e.maxHp*.5 ? .22*rankOf("finish") : 0);
      const damage = Math.max(1, Math.round(value * p.power * bonus)); e.hp -= damage; e.flash = .085;
      const a=Math.atan2(e.y-p.y,e.x-p.x);
      const tier=damage>=35?2:damage>=18?1:0, reaction={at:t,a,tier,killed:e.hp<=0,x:e.x,y:e.y};
      reactions.set(e,reaction);
      if(impacts.length<7&&primary&&tier>0)impacts.push({...reaction,color:spec.tint,r:e.r||11,life:.17});
      if(e.hp<=0&&!threat?.types[e.kind]&&fallen.length<8)fallen.push({e:{...e},...reaction,life:.42});
      const hold = stagger + .40*rankOf("trip")/(3+rankOf("trip"));
      if (hold) e.stun = Math.max(e.stun, hold);
      if(e.boss&&t>=nextDamageText){eff({kind:"text",x:e.x,y:e.y-e.r-4,text:damage,color:"#eee1c2",life:.28});nextDamageText=t+.23;}
      if (e.hp <= 0) {
        kills++; drop(e);
        if(e.boss){
          if(e.loot&&Object.hasOwn(finds,e.loot)&&!isFound(e.loot))weaponDrops.push({id:e.loot,x:e.x,y:e.y});
          announce(e.loot?"断層の巨塊 撃破｜武器が落ちた":"断層の巨塊 撃破");particles(e,"#e9aa76",7);
        }
        if (primary && rankOf("shards")) {
          const rank=rankOf("shards"), r=42+Math.min(30,rank*3);
          for(let i=0;i<8;i++) {
            const a=i*TAU/8, v=r*(.67+(i%3)*.10);
            eff({kind:"chip",x:e.x,y:e.y,dx:Math.cos(a)*v,dy:Math.sin(a)*v,spin:a,life:.36});
          }
          blast(e,r,4+3*rank,.12,false);
        }
      }
      if (primary && e.hp > 0 && rankOf("shove") && t >= shoveAt) {
        const rank = rankOf("shove"), dx=e.x-p.x, dy=e.y-p.y;
        const angle=Math.hypot(dx,dy)>.01?Math.atan2(dy,dx):p.face;
        const speed=(300+Math.min(150,(rank-1)*38))*(e.boss?.15:e.kind==="brute"?.48:1);
        e.kx=Math.cos(angle)*speed; e.ky=Math.sin(angle)*speed; e.knock=.24;
        e.stun=Math.max(e.stun,.24);
        shoveAt=t+.94/(1+Math.min(.65,(rank-1)*.09));
        for(let i=-2;i<=2;i++){
          const a=angle+i*.23, v=(15+(2-Math.abs(i))*6)*(e.kind==="brute"?.64:1);
          eff({kind:"chip",x:e.x,y:e.y+e.r*.55,dx:Math.cos(a)*v,dy:Math.sin(a)*v,spin:a,life:.29});
        }
      }
      if (primary && rankOf("link") && t>=linkAt) {
        let next, best=85;
        for (const foe of enemies) {
          if (foe===e||foe.hp<=0) continue;
          const d=distance(e,foe);if(d<best){best=d;next=foe;}
        }
        if (next) {
          const rank=rankOf("link");
          linkAt=t+Math.max(.4,1.02/(1+.12*(rank-1)));
          bolt(e,next,spec.tint,1.7,.24);
          hit(next,5+3*rank,.18,false);
        }
      }
    }
    function cone(where, face, r, arc, value, stagger, primary = true) {
      for (const e of enemies) {
        const dx = e.x - where.x, dy = e.y - where.y;
        if (Math.hypot(dx, dy) <= r + e.r && Math.abs(wrap(Math.atan2(dy, dx) - face)) <= arc / 2) hit(e, value, stagger, primary);
      }
    }
    function blast(where, r, value, stagger, primary = true) { for (const e of enemies) if (distance(e, where) <= r + e.r) hit(e, value, stagger, primary); }
    function beam(a, b, width, dmg, stagger, color = spec.tint) {
      bolt(a, b, color, width / 5, .32);
      for (const e of enemies) if (segmentDistance(e, a, b) <= width / 2 + e.r) hit(e, dmg, stagger);
    }
    function nearest(max = Infinity) {
      let match, d = max; for (const e of enemies) { const r = distance(p, e); if (e.hp > 0 && r < d) { d = r; match = e; } }
      return match;
    }
    function addAnchor(anchor, duration, limit) {
      anchors.push({ ...anchor, born: t, until: t + duration }); if (anchors.length > limit) anchors.shift();
    }
    const secret=Object.hasOwn(secretRoster,hero), specialNear=hero==="mikage"||hero==="akane";
    const styleStage=()=>Math.min(5,p.rank+Math.ceil((level-1)/4)+Math.floor((rankOf("force")+rankOf("ranged")+rankOf("extra"))/2));
    function playPose(shape,x,y,weight=1){
      if(t-lastPose<.095&&weight<2)return;
      lastPose=t;pose={at:t,angle:Math.atan2(y-p.y,x-p.x),shape,weight};
    }
    function stamp(shape,a,values={}){
      const stage=values.stage??styleStage();
      const life=Math.max(values.life||0,["stake","umbrella","fusion","saw"].includes(shape)?.49+stage*.034:.39+stage*.026);
      eff({kind:"crewShape",shape,x:a.x,y:a.y,stage,rank:p.rank,...values,life});
    }
    function discharge(a,b,width,life=.31){
      stamp("arc",a,{tx:b.x,ty:b.y,width,life});
    }
    function secretAuto(a,e,rank){
      if(!e)return;
      const angle=Math.atan2(e.y-a.y,e.x-a.x);
      if(hero==="mikage"){
        const max=rank>=3?4:rank>0?2:1,visited=new Set();
        let from=a,target=e;
        for(let j=0;j<max&&target;j++){
          discharge(from,target,3+rank*.7);hit(target,15+rank*3-j*2,.16+rank*.03,j===0);
          visited.add(target);from=target;
          target=enemies.filter(n=>n.hp>0&&!visited.has(n)&&distance(n,from)<88+rank*6).sort((x,y)=>distance(x,from)-distance(y,from))[0];
        }
      }else{
        if(distance(a,e)>98+rank*5)return;
        const angles=rank>=3?[angle-.27,angle+.27]:[angle];
        for(const theta of angles){
          const r=96+rank*5,tip={x:a.x+Math.cos(theta)*r,y:a.y+Math.sin(theta)*r};
          stamp("saw",a,{tx:tip.x,ty:tip.y,life:.42,width:16+rank*2});
          for(const foe of enemies)if(foe.hp>0&&segmentDistance(foe,a,tip)<=9+rank+foe.r)hit(foe,angles.length===2?12+rank*2:17+rank*3,.21);
        }
      }
    }
    function auto() {
      const a = origin(), e = nearest(102), rank=Math.max(0,rankOf("sigNear")-1);
      if(specialNear){if(e)playPose(hero==="mikage"?"arc":"saw",e.x,e.y);secretAuto(a,e,rank);return;}
      if(secret){const w=arsenal.signed(hero,0,rank+1);if(e)fire(w,e,rank+1);return;}
      const look=(shape,point,extra)=>{playPose(shape,e?.x??point.x,e?.y??point.y,1);stamp(shape,point,extra);};
      if (rank===0) {
        if(!e && hero!=="gantetsu")return;
        const angle=e?Math.atan2(e.y-a.y,e.x-a.x):p.face,d=e?distance(a,e):0;
        if(hero==="gantetsu"&&(d<91||moving)){
          const impact={x:a.x+Math.cos(angle)*43,y:a.y+Math.sin(angle)*43};
          blast(impact,33,16,.13);
          eff({kind:"plainStake",x:impact.x,y:impact.y,life:1.25});
          look("stake",impact,{r:33,angle});
        }else if(hero==="shigure"&&d<83){
          cone(a,angle,70,Math.PI*.94,13,.12);
          look("umbrella",a,{r:70,angle,arc:Math.PI*.94});
        }else if(hero==="io"){
          const point={x:e.x,y:e.y};
          hit(e,13,.12);
          look("stitch",a,{tx:point.x,ty:point.y});
        }
        return;
      }
      if (hero === "gantetsu") {
        const angle = e ? Math.atan2(e.y - p.y, e.x - p.x) : p.face;
        const r = 55 + 7 * rank;
        const point = { x: p.x + Math.cos(angle) * (r - 22), y: p.y + Math.sin(angle) * (r - 22) };
        blast(point, r, 13 + 4 * rank, .14);
        addAnchor(point, 7 + rank, rank >= 3 ? 6 : 4);
        look("stake",point,{r,angle});
        if (rank >= 3 && anchors.length >= 2) beam(anchors.at(-2), anchors.at(-1), 33, 14 + 2 * rank, .31);
      } else if (hero === "shigure") {
        const angle = e ? Math.atan2(e.y - p.y, e.x - p.x) : p.face, r = 66 + rank * 9;
        const arc = rank >= 3 ? Math.PI * 1.36 : Math.PI * 1.1;
        cone(a, angle, r, arc, 11 + 3 * rank, .12);
        look("umbrella",a,{r,angle,arc});
        if (rank >= 3 && charge) {
          const shotsOut = 2 + Math.min(4, charge);
          for (let i = 0; i < shotsOut; i++) {
            const ang = angle + (i - (shotsOut - 1) / 2) * .36;
            beam(a, { x: a.x + Math.cos(ang) * 149, y: a.y + Math.sin(ang) * 149 }, 14, 8 + rank * 2, .12);
          }
          charge = 0;
        }
      } else {
        const angle = e ? Math.atan2(e.y - p.y, e.x - p.x) : p.face;
        const point = e ? { x: e.x, y: e.y } : { x: p.x + Math.cos(angle) * 75, y: p.y + Math.sin(angle) * 75 };
        const prior = anchors.at(-1);
        addAnchor(point, 5.5 + rank, rank >= 3 ? 6 : 3);
        playPose("stitch",point.x,point.y);beam(a, point, 14 + rank * 2, 13 + 2 * rank, .21);
        if (prior) beam(prior, point, 15 + rank * 2, 8 + 2 * rank, .26);
        if (rank >= 3 && anchors.length >= 3) beam(anchors.at(-3), point, 19, 12 + 3 * rank, .35);
      }
    }
    function fire(w,target,rank=1){
      const a=origin(), gain=Math.floor(Math.log2(Math.max(1,rank))), count=Math.min(7,(w.count||1)+(w.id==="flares"?Math.min(4,Math.floor((rank-1)/2)):w.id==="lamp"||w.id==="steel"?Math.min(2,Math.floor((rank-1)/2)):0)),
        dmg=w.damage*(1+.20*(rank-1)), reach=w.reach+Math.min(31,gain*9),rad=w.radius,
        angle=Math.atan2(target.y-a.y,target.x-a.x), color=w.color;
      const point=(dist,theta=angle,from=a)=>({x:from.x+Math.cos(theta)*dist,y:from.y+Math.sin(theta)*dist});
      const at={x:target.x,y:target.y};
      if(!w.id)playPose(hero==="gantetsu"?"stake":hero==="shigure"?"umbrella":hero==="io"?"stitch":w.pattern,target.x,target.y,1);
      const visual=(shape,where,opts={})=>{
        if(shape==="line"&&!w.id)shape=hero==="gantetsu"?"crack":hero==="shigure"?"blade":hero==="io"?"stitch":"line";
        stamp(shape,where,{source:w.id,stage:Math.min(5,Math.max(styleStage(),rank-1)),...opts});
      };
      function stripe(from,to,width,shape="line",base=dmg){
        visual(shape,from,{tx:to.x,ty:to.y,width,color});
        for(const e of enemies)if(e.hp>0&&segmentDistance(e,from,to)<=e.r+width)hit(e,base,.18,false);
      }
      function impact(where,r,force=dmg){
        visual("burst",where,{r,color,angle});blast(where,r,force,.23,false);
      }
      function delay(where,r,time,force){
        if(delays.length<55)delays.push({...where,r,at:t+time,damage:force,color,source:w.id});
      }
      switch(w.pattern){
       case "arc":discharge(a,at,3+gain*.55);hit(target,dmg,.22,false);break;
       case "saw":stripe(a,point(reach),rad,"saw");break;
       case "line":
        stripe(a,point(reach),rad);
        if(w.id==="wire"&&rank>=3)for(const off of [-.28,.28]){
          const side=point(reach*.76,angle+off);stripe(a,side,Math.max(4,rad*.57),"line",dmg*.43);
        }
        break;
       case "cone":visual("fan",a,{angle,arc:rad,r:reach,color});cone(a,angle,reach,rad,dmg,.28,false);break;
       case "cross":case "grid":{
        const n=w.pattern==="grid"?Math.max(3,count):count;
        const tagged=new Set();
        for(let i=0;i<n;i++){
          const to=point(reach,angle+TAU*i/n);
          visual("line",a,{tx:to.x,ty:to.y,width:Math.min(rad,15),color});
          for(const e of enemies)if(e.hp>0&&!tagged.has(e)&&segmentDistance(e,a,to)<=e.r+Math.min(rad,15)){tagged.add(e);hit(e,dmg,.2,false);}
        }
        break;}
       case "fan":{
        const tagged=new Set();
        for(let i=0;i<count;i++){
          const to=point(reach,angle+(i-(count-1)/2)*.31);
          visual("line",a,{tx:to.x,ty:to.y,width:rad,color});
          for(const e of enemies)if(e.hp>0&&!tagged.has(e)&&segmentDistance(e,a,to)<=e.r+rad){tagged.add(e);hit(e,dmg,.13,false);}
        }
        break;}
       case "wall":{
        const mid=point(Math.min(reach,distance(a,at)));
        stripe(point(Math.max(34,rad),angle+Math.PI/2,mid),point(Math.max(34,rad),angle-Math.PI/2,mid),10,"line");
        if(count>1)for(let i=0;i<count;i++)delay(point((i-(count-1)/2)*29,angle+Math.PI/2,mid),19,.10+i*.13,dmg*.55);
        break;}
       case "chain":{
        const marked=new Set();let from=a,e=target;
        for(let i=0;i<count&&e;i++){
          const to={x:e.x,y:e.y};visual("arc",from,{tx:to.x,ty:to.y,width:3+gain*.6,color,life:.34});
          marked.add(e);hit(e,dmg*(1-.075*i),.29,false);from=to;
          e=enemies.filter(f=>f.hp>0&&!marked.has(f)&&distance(f,from)<=rad).sort((j,k)=>distance(j,from)-distance(k,from))[0];
        }
        break;}
       case "snare":{
        impact(at,rad);
        for(const e of enemies)if(e.hp>0&&!e.boss&&distance(e,at)<=rad&&e.kind!=="brute"){
          const d=distance(e,at)||1;
          e.kx=(at.x-e.x)/d*175;e.ky=(at.y-e.y)/d*175;e.knock=.24;e.stun=Math.max(e.stun,.38);
        }
        break;}
       case "push":{
        impact(at,rad);
        for(const e of enemies)if(e.hp>0&&!e.boss&&distance(e,at)<=rad){const d=distance(a,e)||1;e.kx=(e.x-a.x)/d*195;e.ky=(e.y-a.y)/d*195;e.knock=.24;}
        break;}
       case "orbit":{
        const rr=Math.min(108,reach)*.78;
        visual("orbit",a,{r:Math.min(108,reach),count,color,life:.55});
        for(const e of enemies)if(e.hp>0&&Math.abs(distance(a,e)-rr)<=rad+e.r)hit(e,dmg,.18,false);
        break;}
       case "pulse":impact(at,rad,dmg*.78);for(let i=1;i<count;i++)delay(at,rad+i*4,i*.28,dmg*.70);break;
       case "quake":for(let i=0;i<count;i++)delay(point(reach*(i+1)/count),rad,i*.115,dmg);break;
       case "mark":{
        const targets=enemies.filter(e=>e.hp>0&&distance(e,a)<=reach).sort((j,k)=>distance(j,at)-distance(k,at)).slice(0,count);
        targets.forEach((e,i)=>delay(e,Math.min(31,rad),i*.115,dmg));break;}
       default:
        impact(at,rad);
        if(w.id==="impact"&&rank>=3){
          delay(point(rad*.91,angle+Math.PI/2,at),rad*.72,.19,dmg*.56);
          if(rank>=5)delay(point(rad*.91,angle-Math.PI/2,at),rad*.72,.32,dmg*.56);
        }
        break;
      }
    }
    function fireField(w,target,rank){
      const base=origin(),theta=Math.atan2(target.y-base.y,target.x-base.x),idn=Number(w.id.slice(1));
      const s=fieldLevels?.stats(w,rank)||{count:w.count,reach:w.reach,radius:w.radius,damage:w.damage*(1+.20*(rank-1)),growth:0,jump:84+(idn%3)*13};
      for(let i=0;i<s.count&&odd.length<90;i++){
        const spread=w.pattern==="trail"?.56:w.pattern==="return"?.46:1.10;
        const twist=(i-(s.count-1)*.5)*Math.min(spread,2.85/Math.max(1,s.count-1));
        let x=base.x,y=base.y,angle=theta+(w.pattern==="mine"?(i%2?1:-1)*Math.ceil(i/2)*Math.min(.42,1.23/Math.max(1,Math.floor(s.count/2))):twist);
        if(w.pattern==="trail"){angle=p.face+Math.PI+twist;x+=Math.cos(angle)*28;y+=Math.sin(angle)*28;}
        if(w.pattern==="mine"){
          const reach=Math.min(distance(base,target)+(i%2&&s.growth?12*s.growth:0),s.reach);
          x+=Math.cos(angle)*reach;y+=Math.sin(angle)*reach;
        }
        if(w.pattern==="guard"){
          angle=theta+i*TAU/s.count;
          const orbit=30+s.growth*4;
          x+=Math.cos(angle)*orbit;y+=Math.sin(angle)*orbit;
        }
        if(idn===4&&i%2===0)angle+=Math.PI;
        odd.push({id:w.id,x,y,ox:x,oy:y,angle,start:t+(idn===5?i*.115:i*.035),last:0,span:s.reach,r:s.radius,growth:s.growth,jump:s.jump,
          force:s.damage,targets:[],seed:idn,remaining:w.pattern==="bounce"?s.count:0,hops:0,phase:0});
        if(w.pattern==="bounce")break;
      }
    }
    function oddTick(){
      for(let i=odd.length-1;i>=0;i--){
        const o=odd[i],w=arsenal.field[o.id],dt=t-o.start;if(dt<0)continue;
        const id=o.seed, a=o.angle, damage=o.force, co=w.color;
        const was={x:o.x,y:o.y};
        const drawHit=(point,r,stun=.23,force=damage)=>{
          stamp("relicBurst",point,{r,color:co,seed:id,source:w.id,stage:Math.min(3,o.growth||0),life:.43});
          blast(point,r,force,stun,false);
        };
        if(w.pattern==="return"){
          const dur=id===3?1.60:1.28, rel=Math.min(1,dt/dur),side=Math.sin(Math.PI*2*rel)*(id===3?1:id===5?38:23);
          o.x=o.ox+Math.cos(a)*o.span*Math.sin(Math.PI*rel)-Math.sin(a)*side;
          o.y=o.oy+Math.sin(a)*o.span*Math.sin(Math.PI*rel)+Math.cos(a)*side;
          const returning=Math.max(0,rel*2-1);o.x+=(p.x-o.ox)*returning;o.y+=(p.y-o.oy)*returning;
          if(distance(was,o)>.15)o.vangle=Math.atan2(o.y-was.y,o.x-was.x);
          if(rel>=.5&&o.phase===0){o.phase=1;o.targets=[];}
          for(const e of enemies)if(e.hp>0&&(!Number.isFinite(e.relicTimer)||t>=e.relicTimer)&&segmentDistance(e,was,o)<e.r+o.r){
            hit(e,damage,.17,false);e.relicTimer=t+.16;stamp("relicBurst",e,{r:o.r+9,color:co,seed:id,source:w.id,life:.24});
          }
          if(rel>=1)odd.splice(i,1);
        }else if(w.pattern==="bounce"){
          if(!o.remaining||dt>1.9+.19*(o.growth||0)){odd.splice(i,1);continue;}
          const visit=o.id+":"+o.start,hops=o.hops??Math.max(0,w.count-o.remaining);
          const next=enemies.filter(e=>e.hp>0&&e.bounceKey!==visit&&distance(e,o)<(hops===0?o.span:(o.jump??84+(id%3)*13))).sort((a,b)=>distance(a,o)-distance(b,o))[0];
          if(!next){odd.splice(i,1);continue;}
          const theta=Math.atan2(next.y-o.y,next.x-o.x), d=distance(next,o),step=Math.min(d,Math.max(0,t-(o.last||o.start))*(id===7?286:445));
          o.angle=theta;o.x+=Math.cos(theta)*step;o.y+=Math.sin(theta)*step;
          if(d-step<=next.r+o.r){
            next.bounceKey=visit;
            hit(next,damage*(id===10?1+hops*.30:1),id===9?.38:.18,false);
            drawHit(o,o.r+6,.1,damage*.25);o.remaining--;o.hops=hops+1;
          }o.last=t;
        }else if(w.pattern==="trail"){
          if(dt>2.3){odd.splice(i,1);continue;}
          if(t-o.last>=.30){
            o.last=t;const tail={x:o.x+Math.cos(a)*o.span*.56,y:o.y+Math.sin(a)*o.span*.56};
            for(const e of enemies)if(e.hp>0&&segmentDistance(e,o,tail)<=o.r+e.r)hit(e,damage*.55,id===12?.4:.10,false);
          }
        }else{
          const mine=w.pattern==="mine", trigger=mine?o.r*.74:o.r;
          const close=enemies.find(e=>e.hp>0&&distance(e,o)<=trigger+e.r);
          if((dt>.37&&close)||(mine&&dt>=(id===18?2.9:3.9))){
            drawHit(o,o.r,id===19?.79:.26);
            if(id===24)for(const e of enemies)if(e.hp>0&&!e.boss&&distance(e,o)<=o.r+e.r){
              const d=distance(e,o)||1;e.kx=(e.x-o.x)/d*190;e.ky=(e.y-o.y)/d*190;e.knock=.24;
            }
            odd.splice(i,1);
          }else if(!mine&&dt>=2.5)odd.splice(i,1);
        }
      }
    }
    function armory(){
      for(let i=1;i<=2;i++){
        const id=sigs[i],rank=rankOf(id);
        if(!rank||t<(timers[id]||0))continue;
        const w=arsenal.signed(hero,i,rank);
        const e=enemies.filter(e=>e.hp>0&&distance(p,e)<=w.reach).sort((a,b)=>Math.abs(distance(p,a)-w.reach*.68)-Math.abs(distance(p,b)-w.reach*.68))[0];
        if(e){fire(w,e,rank);timers[id]=t+Math.max(.45,w.cool/(1+.08*(rank-1)));}
      }
      for(const id of [...Object.keys(arsenal.kit),...collection]){
        const field=arsenal.field[id],rank=rankOf(id)||(field?1:0);
        if(!rank||id==="steel"||t<(timers[id]||0))continue;
        const w=field||arsenal.kit[id], stats=field&&fieldLevels?.stats(w,rank);
        const e=nearest(stats?stats.reach:w.reach+Math.min(31,Math.floor(Math.log2(rank))*9));
        if(e){if(field)fireField(w,e,rank);else fire(w,e,rank);timers[id]=t+(stats?stats.cooldown:Math.max(.66,w.cool/(1+.06*(rank-1)))+(field?.24:0));}
      }
      for(const [i,r] of combos.entries()){
        if(!mastered(r)||t<(timers[r.id]||0))continue;
        const reach=i===0?175:249,e=nearest(reach);if(!e)continue;
        const count=r.pattern==="fan"?7:r.pattern==="quake"||r.pattern==="orbit"||r.pattern==="chain"?5:r.pattern==="mark"||r.pattern==="wall"?3:4;
        const radius=r.pattern==="chain"?112:r.pattern==="orbit"?19:r.pattern==="fan"||r.pattern==="cross"||r.pattern==="grid"?14:r.pattern==="snare"?57:39;
        stamp("fusion",p,{r:i===0?79:92,color:spec.tint,seed:i+4,stage:Math.max(3,styleStage()),life:.58});
        fire({pattern:r.pattern,reach,radius,count,damage:23+i*3,color:spec.tint},e,Math.min(12,1+Math.floor((rankOf(r.sig)+rankOf(r.gear)-5)/2)));
        timers[r.id]=t+6.1+i*.8;
      }
      for(let i=delays.length-1;i>=0;i--){
        const o=delays[i];if(t<o.at)continue;
        delays.splice(i,1);stamp("burst",o,{r:o.r,color:o.color,angle:0,source:o.source});blast(o,o.r,o.damage,.29,false);
      }
    }
    function stepRings(dt){
      const rank=rankOf("steel");
      if(!rank){rings.length=0;return;}
      for(let i=0;i<(rank>=5?2:1);i++){
        const outer=i===1,n=outer?Math.min(4,2+Math.floor((rank-5)/3)):Math.min(7,3+Math.floor((rank-1)/2));
        const rad=outer?91+Math.min(20,(rank-5)*2):61+Math.min(15,(rank-1)*2);
        const speed=(outer?-1:1)*(TAU/(outer?1.81:1.39)),vol=(outer?6.5:7.5)*(1+.20*(rank-1));
        let o=rings[i];
        if(!o)rings[i]=o={id:"steel"+i,angle:p.face+i*.45,px:p.x,py:p.y,color:outer?"#aed8f0":"#dceef4"};
        const before=o.angle,advance=speed*dt;o.r=rad;o.n=n;o.vol=vol;o.tier=Math.min(5,rank-1);o.speed=speed;
        for(let blade=0;blade<n;blade++){
          const a=before+blade*TAU/n,b=a+advance;
          const from={x:(o.px??p.x)+Math.cos(a)*rad,y:(o.py??p.y)+Math.sin(a)*rad};
          const to={x:p.x+Math.cos(b)*rad,y:p.y+Math.sin(b)*rad};
          for(const e of enemies)if(e.hp>0&&t>=(e.steelAt?.[i]||0)&&segmentDistance(e,from,to)<(e.r||10)+8+o.tier*.5){
            (e.steelAt??=[])[i]=t+(outer?.62:.55);hit(e,vol,.12,false);
          }
        }
        o.angle=(before+advance)%TAU;o.px=p.x;o.py=p.y;
      }
    }
    function extraAttacks() {
      const rank=rankOf("extra"), cap=hero==="io"?170:hero==="gantetsu"?103:80, target=nearest(cap);
      if(!rank||!target)return;
      for(let i=0;i<Math.min(3,rank);i++)followUps.push({at:t+.11*(i+1),power:6+2*rank,cap});
    }
    function stepNewAttacks(dt) {
      const rank=rankOf("ranged");
      if(rank&&t>=rangeAt){
        const aim=nearest(290);
        if(aim){
          const a=Math.atan2(aim.y-p.y,aim.x-p.x);
          if(hero==="mikage"){
            const point={x:aim.x,y:aim.y};discharge({x:point.x-24,y:point.y+17},point,4);
            blast(point,19+Math.min(14,rank*3),9+rank*3,.22,false);
            rangeAt=t+Math.max(.7,2.4/(1+.14*(rank-1)));
          }else{
          const spread=hero==="shigure"?[-.31,0,.31]:[0];
          for(const offset of spread){
            const angle=a+offset;
            throws.push({x:p.x,y:p.y,vx:Math.cos(angle)*510,vy:Math.sin(angle)*510,life:.575,
              id:t, pierce:hero==="gantetsu"?1:0,force:hero==="shigure"?10+3*rank:12+4*rank});
          }
          rangeAt=t+Math.max(.7,2.4/(1+.14*(rank-1)));
          }
        }
      }
      for(let i=throws.length-1;i>=0;i--){
        const f=throws[i],prev={x:f.x,y:f.y},advance=Math.min(dt,f.life);
        f.x+=f.vx*advance;f.y+=f.vy*advance;f.life-=dt;
        let near,best=Infinity;
        for(const e of enemies)if(e.hp>0&&(f.id==null||e.rangedMark!==f.id)&&segmentDistance(e,prev,f)<=e.r+4){
          const d=distance(prev,e);if(d<best){near=e;best=d;}
        }
        if(near){
          if(f.id!=null)near.rangedMark=f.id;
          hit(near,f.force,.16,false);particles(near,spec.tint,4);
          if(hero==="io"&&near.hp>0&&near.kind!=="brute"){
            const dx=p.x-near.x,dy=p.y-near.y,d=Math.hypot(dx,dy)||1;
            near.kx=dx/d*210;near.ky=dy/d*210;near.knock=.21;near.stun=Math.max(near.stun,.23);
          }
        }
        if(f.life<=0||(near&&!(f.pierce>0)))throws.splice(i,1);
        else if(near)f.pierce--;
      }
      for(let i=followUps.length-1;i>=0;i--){
        const f=followUps[i];if(t<f.at)continue;followUps.splice(i,1);
        const e=nearest(f.cap);if(!e)continue;
        const a=origin(), angle=Math.atan2(e.y-a.y,e.x-a.x);
        if(hero==="gantetsu"){ring(e,26,spec.tint,.29);blast(e,26,f.power,.12,false);}
        else if(hero==="shigure"){
          slash(a,angle,Math.min(85,distance(a,e)+7),Math.PI*.72);cone(a,angle,79,Math.PI*.72,f.power,.12,false);
        }else if(hero==="mikage"){discharge(a,e,2.2);hit(e,f.power,.18,false);}
        else if(hero==="akane"){stamp("saw",a,{tx:e.x,ty:e.y,width:12});hit(e,f.power,.24,false);}
        else{bolt(a,e,spec.tint,1.6,.24);hit(e,f.power,.49,false);}
      }
    }
    function skill() {
      if (mode !== "play" || skillIn > 0 || p.rank===0) return false;
      skillIn = spec.skill / (1 + .13*rankOf("battery")); ability = "skill"; abilityUntil = t + .6;
      onSpecial({hero, title:p.rank >= 3 ? spec.evolve : spec.active, tint:spec.tint});
      stamp("fusion",p,{r:hero==="shigure"?63:89,color:spec.tint,stage:Math.max(2,styleStage()),life:.53});
      const a = origin(), col = spec.tint;
      if(hero==="mikage"){
        const r=112+9*p.rank, targets=enemies.filter(e=>e.hp>0&&distance(e,a)<=r).sort((x,y)=>distance(a,x)-distance(a,y)).slice(0,p.rank>=3?9:5);
        stamp("grid",a,{r,life:.54});
        let from=a;for(const foe of targets){discharge(from,foe,5+p.rank,.49);hit(foe,16+5*p.rank,.7);from=foe;}
      }else if(hero==="akane"){
        const n=p.rank>=3?6:3;
        for(let i=0;i<n;i++){
          const angle=p.face+TAU*i/n,d=120+9*p.rank,tip={x:a.x+Math.cos(angle)*d,y:a.y+Math.sin(angle)*d};
          stamp("saw",a,{tx:tip.x,ty:tip.y,width:23,life:.61});
        }
        for(const foe of enemies){
          if(foe.hp<=0)continue;
          for(let i=0;i<n;i++){
            const angle=p.face+TAU*i/n,d=120+9*p.rank,tip={x:a.x+Math.cos(angle)*d,y:a.y+Math.sin(angle)*d};
            if(segmentDistance(foe,a,tip)<=14+foe.r){hit(foe,24+5*p.rank,.45);break;}
          }
        }
      }else if (hero === "gantetsu") {
        const r = 91 + p.rank * 11; blast(a, r, 23 + 5 * p.rank, .65); ring(a, r, col, .58);
        const chain = [a, ...anchors];
        for (let j = 1; j < chain.length; j++) beam(chain[j - 1], chain[j], p.rank >= 3 ? 65 : 48, 19 + 5 * p.rank, .68);
        for (const marker of anchors) ring(marker, 37 + p.rank * 5, col, .53);
        anchors = [];
      } else if (hero === "shigure") {
        p.guard = 1.35 + p.rank * .12; recoup = .27;
        ring(a, 63, col, .61); ring(a, 45, "#effbff", .38);
        for (const s of shots) if (distance(a, s) <= 74) { s.dead = true; charge = Math.min(8, charge + 1); particles(s, col, 3); }
      } else if(secret){
        const rank=p.rank+1,w=arsenal.signed(hero,2,rank);
        const target=nearest(w.reach)||{x:a.x+Math.cos(p.face)*75,y:a.y+Math.sin(p.face)*75};
        fire({...w,damage:w.damage*1.6},target,rank);
      }else{
        ring(a, 91, col, .44);
        if (anchors.length < 2) {
          for (let i = 0; i < 3; i++) { const angle = p.face + i * TAU / 3; addAnchor({ x: a.x + Math.cos(angle) * 77, y: a.y + Math.sin(angle) * 77 }, 6, 6); }
        }
        for (let i = 0; i < anchors.length; i++) {
          const vertex = anchors[i], next = anchors[(i + 1) % anchors.length];
          beam(a, vertex, 41 + 6 * p.rank, 13 + 6 * p.rank, .98);
          if (i < anchors.length - 1 || anchors.length > 2) beam(vertex, next, 37 + p.rank * 5, 15 + 6 * p.rank, 1.1);
        }
        anchors = [];
      }
      if (rankOf("echo")) {
        const rank=rankOf("echo");echo={...a,at:t+.48,r:63+Math.min(30,rank*4),damage:12+5*rank};
      }
      onHud(hud()); return true;
    }
    function openUmbrella() {
      const a = origin(), count = (p.rank >= 3 ? 14 : 8) + Math.min(8, charge), range = 119 + p.rank * 14;
      blast(a, 72 + p.rank * 7, 14 + p.rank * 4 + charge * 2, .36); ring(a, range, spec.tint, .46);
      for (let i = 0; i < count; i++) {
        const ang = p.face + i * TAU / count;
        beam(a, { x: a.x + Math.cos(ang) * range, y: a.y + Math.sin(ang) * range }, 17, 11 + p.rank * 4 + Math.floor(charge / 2), .23);
      }
      charge = 0;
    }
    function hurt(dmg) {
      if (p.ifr > 0) return;
      p.hp = Math.max(0, p.hp - Math.max(1, Math.round((dmg - p.rank)/(1 + .13*rankOf("armor"))))); p.ifr = .75;
      ring(p, 41, "#ff5d76", .28);
      if (p.hp <= 0) { mode = "ended"; escapeInput(); onHud(hud()); onEnd(hud()); }
    }
    function spawn(kind, angle, extra = 0) {
      const max = 130; if (enemies.length >= max) return;
      const off = .58 * Math.min(w, h) + 36 + extra;
      const a = angle ?? Math.random() * TAU;
      const c = types[kind], scale = 1 + Math.min(30, Math.max(0, wave - 1)) * .13 + Math.max(0, wave - 31) * .034;
      const hp = Math.round(c.hp * scale);
      enemies.push({ kind, x: p.x + Math.cos(a) * (off + .23 * Math.max(0, w - h)), y: p.y + Math.sin(a) * (off + .23 * Math.max(0, h - w)), r: c.r, hp, maxHp: hp, speed: c.speed + Math.min(35, wave * 2.3), shot: .4 + Math.random() * 1.2, side: Math.sin(a)>0?1:-1, flash: 0, stun: 0, face: 0, damage: c.damage + Math.floor(wave / 3) });
    }
    function recruit() {
      const a=Math.random()*TAU,r=Math.random();
      if(threat){
        for(const entry of threat.pack(wave,a,r)){
          // At most two simultaneous lane- or ground-warning specialists each.
          const k=entry[0];
          if((k==="ram"||k==="thrower")&&enemies.filter(e=>e.kind===k&&e.hp>0).length>=2)entry[0]="crawler";
          spawn(...entry);
        }
        return;
      }
      switch(formation(wave)){
        case 0: spawn("crawler",a);break;
        case 1: spawn("crawler",a);if(r<.62)spawn("crawler",a+.24,18);break;
        case 2: spawn(r<.65?"crawler":r<.88?"shooter":"brute",a);if(r<.32)spawn("crawler",a+Math.PI);break;
        case 3: spawn(r<.65?"shooter":"crawler",a);if(r<.28)spawn("crawler",a+Math.PI);break;
        case 4: spawn(r<.60?"brute":"crawler",a);if(r<.24)spawn("crawler",a+.25,20);break;
      }
    }
    function spawnBoss(n) {
      const a=Math.random()*TAU,d=Math.min(w,h)*.35,tier=n/3,hp=Math.round(133+49*tier+12*tier*tier);
      boss={boss:true,loot:pickBossWeapon(),wave:n,kind:"brute",x:p.x+Math.cos(a)*d,y:p.y+Math.sin(a)*d,r:32,
        hp,maxHp:hp,damage:18+3*tier,speed:54+Math.min(18,2*tier),face:0,flash:0,stun:0,next:t+1.4,target:null,frenzy:false};
      enemies.push(boss);announce("大型個体 接近｜断層の巨塊");
    }
    function bossStep(e,dt,dist,nx,ny) {
      if(e.hp<=e.maxHp*.5&&!e.frenzy){e.frenzy=true;announce("断層の巨塊｜暴走");}
      const a=e.target;
      if(a){
        if(t<a.at)return;
        e.target=null;e.next=t+(e.frenzy?1.35:2.0);
        if(a.kind==="slam"){
          eff({kind:"bossBurst",x:a.x,y:a.y,r:a.r,life:.44});particles(a,"#dd9769",12);
          if(distance(p,a)<=a.r+11)hurt(e.damage+5);
        }else{
          for(let i=-2;i<=2&&shots.length<100;i++){
            const angle=a.angle+i*.23;
            shots.push({x:e.x,y:e.y,vx:Math.cos(angle)*216,vy:Math.sin(angle)*216,r:6,life:2.2,damage:e.damage-6});
          }
        }
        return;
      }
      if(t>=e.next&&dist<(e.frenzy?235:153)){
        const angle=Math.atan2(ny,nx),r=e.frenzy?70:60;
        if(e.frenzy&&dist>92)e.target={kind:"fan",angle,at:t+.78,life:.78};
        else e.target={kind:"slam",x:e.x+nx*Math.min(74,dist*.68),y:e.y+ny*Math.min(74,dist*.68),r,at:t+1,life:1};
        return;
      }
      const speed=e.speed*(e.frenzy?1.26:1)*(e.stun>0?.74:1);
      if(dist>e.r+9){e.x+=nx*speed*dt;e.y+=ny*speed*dt;}
    }
    function stepEnemies(dt) {
      for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        if (e.hp <= 0) continue;
        if (e.knock > 0) {
          const advance=Math.min(e.knock,dt), drag=Math.exp(-7.5*advance), travel=(1-drag)/7.5;
          e.x+=e.kx*travel;e.y+=e.ky*travel;e.kx*=drag;e.ky*=drag;e.knock-=advance;
        }
        const dx = p.x - e.x, dy = p.y - e.y, dist = Math.hypot(dx, dy);
        if (!e.boss && dist > Math.max(1000, Math.max(w,h) * 1.7)) { e.hp = 0; continue; }
        const inv = 1 / (dist || 1), nx = dx * inv, ny = dy * inv;
        e.face = Math.atan2(dy, dx); e.flash = Math.max(0, e.flash - dt); e.stun = Math.max(0, e.stun - dt);
        if (e.boss) bossStep(e,dt,dist,nx,ny);
        else if(threat?.types[e.kind]){
          if(e.stun<=0||e.threat){
            const [vx,vy]=threat.motion(e,p,moveDir,dt,t,hurt);
            if(e.stun<=0&&dist>e.r+8){e.x+=vx*e.speed*dt;e.y+=vy*e.speed*dt;}
          }
        } else if (e.stun <= 0) {
          let vx = nx, vy = ny;
          if (e.kind === "shooter" && dist < 158) { vx = -nx * .66 - ny * .26; vy = -ny * .66 + nx * .26; }
          else if (e.kind === "shooter" && dist < 214) { vx = -.46 * ny; vy = .46 * nx; }
          if (e.kind === "shooter") {
            e.shot -= dt;
            if (e.shot <= 0 && dist < 308 && shots.length < 100) {
              shots.push({ x: e.x, y: e.y, vx: nx * 145, vy: ny * 145, r: 4.5, life: 3, damage: e.damage });
              e.shot = Math.max(.92, 2.3 - wave * .057);
            }
          }
          if (dist > e.r + 9 || e.kind === "shooter") { e.x += vx * e.speed * dt; e.y += vy * e.speed * dt; }
        }
        if (distance(p,e) < e.r + 10 && (!e.boss || !e.target) && !(e.kind==="ram"&&e.threat&&t<e.threat.at)) hurt(e.damage);
        if (mode === "ended") break;
        for (let j = Math.max(0, i - 18); j < i; j++) {
          const other = enemies[j]; if (other.hp <= 0) continue;
          const sx = e.x - other.x, sy = e.y - other.y, r = Math.hypot(sx, sy), limit = .69 * (e.r + other.r);
          if (!e.boss && !e.threat && r > .01 && r < limit) { const nudge = (limit - r) * Math.min(1, dt * 10) / r; e.x += sx * nudge; e.y += sy * nudge; }
        }
      }
      enemies = enemies.filter(e => e.hp > 0);
    }
    function stepShots(dt) {
      for (const s of shots) {
        if (s.dead) continue;
        s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
        const r = distance(p, s);
        if (hero === "shigure" && p.guard > 0 && r < 43 + p.rank * 4) {
          s.dead = true; charge = Math.min(8, charge + 1); particles(s, spec.tint, 4);
          continue;
        }
        if (r < 14 + s.r) { s.dead = true; hurt(s.damage); }
        if (mode === "ended") break;
      }
      shots = shots.filter(s => !s.dead && s.life > 0);
    }
    function stepStones(dt) {
      let received = 0;
      for (const s of stones) {
        s.age += dt;
        const d = distance(p, s);
        if (d <= 72 * p.magnet || s.collect) {
          s.collect = true;
          if (d <= 12) { received += s.value; s.dead = true; continue; }
          const speed = (196 + 154 * (1 - Math.min(1, d / 120))) * dt;
          s.x += (p.x - s.x) * speed / d; s.y += (p.y - s.y) * speed / d;
        }
      }
      if (received) {
        stones = stones.filter(s => !s.dead);
        xp += received; particles(p, "#abf8d7", 2);
        if (xp >= nextXp) levelUp();
      }
    }
    function sharedCard([id,title,description]){
      if(id==="extra")description="時間差の追い打ち。回数は最大3、そこからは威力が伸びる。";
      const variant=individual[hero]?.[id];if(variant)[title,description]=variant;
      return {id,name:rankOf(id)?title+" +"+(rankOf(id)+1):title,description,tag:"強化"};
    }
    function legacyCard(c){
      if(c?.id==="signature"){const w=arsenal.signed(hero,0,rankOf("sigNear")+1);return {id:"sigNear",name:w.name+" Lv."+Math.max(1,rankOf("sigNear")+1),description:w.desc,tag:"専用｜近距離"};}
      const old=commonSkills.find(([id])=>id===c?.id);
      if(isCommonWeapon(c?.id)&&!rankOf(c.id))return null;
      return old?sharedCard(old):null;
    }
    function buildCards(){
      return [
        ...sigs.map((id,i)=>{
          const rank=rankOf(id)+1,w=arsenal.signed(hero,i,rank);
          return {id,name:w.name+(rank===1?"を習得":" Lv."+rank),description:w.desc+(rank>1?" 強化で演出と威力が伸びる。":""),tag:"専用｜"+bands[i]};
        }),
        ...Object.values(arsenal.kit).filter(w=>isFound(w.id)).map(w=>({id:w.id,name:w.name+" Lv."+(rankOf(w.id)+1),description:w.desc+({
          steel:"刃は消えずに回り続ける。Lv.3で4枚、Lv.5で逆回りの外周が加わる。",
          impact:"Lv.3で周囲に追い打ち、Lv.5でさらに1発。",
          lamp:"Lv.3・5で時間差の火花が増える。",
          wire:"Lv.3で左右にもワイヤが分かれる。",
          flares:"強化を重ねると扇状の弾が増える。"
        })[w.id],tag:"共通武器"})),
        ...commonSkills.filter(([id])=>enhancements.has(id)).map(sharedCard),
        ...(fieldLevels?[...collection].map(id=>{
          const w=arsenal.field[id],rank=Math.max(1,rankOf(id));
          return {id,name:w.name+" Lv."+rank+" → "+(rank+1),description:fieldLevels.describe(w,rank),tag:"ボス武器"};
        }):[])
      ];
    }
    function levelUp() {
      if (mode !== "play") return;
      xp -= nextXp; level++;
      nextXp = xpTarget(level);
      mode = "choice"; escapeInput();
      const deck=buildCards(), fieldCards=deck.filter(c=>isFound(c.id));
      const base=deck.filter(c=>!isFound(c.id)), fresh=base.filter(c=>sigs.includes(c.id)&&!rankOf(c.id));
      if(fresh.length&&Math.random()<.67){
        const desired=fresh[Math.floor(Math.random()*fresh.length)];
        const others=drawThree(base.filter(c=>c.id!==desired.id),id=>rankOf(id)>0).slice(0,2);
        others.splice(Math.floor(Math.random()*3),0,desired);pending=others;
      }else pending=drawThree(base,id=>rankOf(id)>0);
      if(fieldCards.length){
        const picked=fieldPriority.shift();
        const offer=fieldCards.find(c=>c.id===picked)||fieldCards[Math.floor(Math.random()*fieldCards.length)];
        const index=pending.map((c,i)=>fresh.some(f=>f.id===c.id)?-1:i).filter(i=>i>=0);
        pending[index[Math.floor(Math.random()*index.length)]]=offer;
      }
      const guide=guideCard();
      if(guide&&Math.random()<.35){
        const slots=pending.map((c,i)=>!isFound(c.id)&&!fresh.some(f=>f.id===c.id)?i:-1).filter(i=>i>=0);
        if(slots.length)pending[slots[Math.floor(Math.random()*slots.length)]]=guide;
      }
      onHud(hud()); onChoices(pending.map(x => ({ ...x })));
    }
    function choose(value) {
      if (mode !== "choice") return false;
      const id = typeof value === "object" ? value?.id : typeof value === "number" ? pending[value]?.id : value;
      const option = pending.find(c => c.id === id); if (!option) return false;
      if(id===guideId){
        if(monument&&!monument.guided){monument.guided=true;monument.guideUntil=t+10;}
        pending=null;mode="play";lastMs=null;onHud(hud());
        if(xp>=nextXp)levelUp();
        return true;
      }
      const before=new Set(combos.filter(mastered).map(r=>r.id));
      learned[id] = rankOf(id)+1;
      if(sigs.includes(id))p.rank=Math.max(p.rank,...sigs.map(k=>rankOf(k)-1));
      if (id === "tempo") { p.haste = Math.min(3.9, p.haste * 1.13); p.speed *= p.speed < 280 ? 1.06 : 1; }
      if (id === "medkit") { p.maxHp += 14; p.hp = Math.min(p.maxHp, p.hp + 30); }
      if (id === "magnet") { p.magnet = Math.min(3.4, p.magnet * 1.22); p.power *= 1.10; }
      if (id === "force") p.power *= 1.23;
      const unlocked=combos.filter(r=>mastered(r)&&!before.has(r.id));
      pending = null; mode = "play"; lastMs = null; announce(unlocked.length?"合体技を習得｜"+unlocked.map(r=>r.name).join(" ／ "):option.name); onHud(hud());
      if (xp >= nextXp) levelUp();
      return true;
    }
    function step(dt) {
      t += dt; diff = Math.floor(t / 22) + 1;
      if (diff !== wave) {
        wave=diff;announce("第"+wave+"波｜"+formations[formation(wave)]);
        if(wave%3===0)bossDue=wave;
      }
      if(bossDue&&!(boss?.hp>0)){spawnBoss(bossDue);bossDue=0;}
      skillIn = Math.max(0, skillIn - dt); p.ifr = Math.max(0, p.ifr - dt); p.guard = Math.max(0, p.guard - dt);
      if (recoup > 0) { recoup -= dt; if (recoup <= 0) openUmbrella(); }
      if (p.guard > 0 && hero === "shigure" && charge >= 3 && recoup <= 0 && t >= wheelIn) { wheelIn = t + .23; openUmbrella(); }
      const v = moveInput(); moveDir=v; moving = Math.hypot(v.x, v.y) > .02;
      if (moving) { p.face=Math.atan2(v.y,v.x);p.x+=v.x*p.speed*dt;p.y+=v.y*p.speed*dt; }
      if (echo && t>=echo.at) {
        blast(echo,echo.r,echo.damage,.27,false);
        if(hero==="mikage")stamp("grid",echo,{r:echo.r,life:.43});
        else if(hero==="akane")for(let i=0;i<4;i++){
          const angle=i*TAU/4;
          stamp("saw",echo,{tx:echo.x+Math.cos(angle)*echo.r,ty:echo.y+Math.sin(angle)*echo.r,width:15,life:.43});
        }else ring(echo,echo.r,spec.tint,.43);
        echo=null;
      }
      spawnIn -= dt;
      if (spawnIn <= 0) { recruit(); spawnIn = Math.max(.18, .99 - .054 * wave - Math.min(.35, t * .003)); }
      nextAttack -= dt;
      if (nextAttack <= 0) {
        if(rankOf("sigNear")&&(nearest(103)||(hero==="gantetsu"&&moving)))auto();
        if(nearest(185))extraAttacks();
        nextAttack = Math.max(.23, spec.cooldown / p.haste);
      }
      huntStep();
      collectWeapons();
      armory();
      stepRings(dt);
      oddTick();
      stepNewAttacks(dt);
      anchors = anchors.filter(a => a.until > t);
      stepEnemies(dt);
      if (mode !== "play") return;
      stepShots(dt);
      if (mode !== "play") return;
      stepStones(dt);
      fx = fx.filter(f => f.until > t);
      while(impacts.length&&t-impacts[0].at>.48)impacts.shift();
      while(fallen.length&&t-fallen[0].at>.45)fallen.shift();
      if (t - lastHud >= .1) { lastHud = t; onHud(hud()); }
    }
    function circle(x, y, r, color, stroke = 0) {
      g.beginPath(); g.arc(x, y, Math.max(.01, r), 0, TAU);
      if (stroke) { g.strokeStyle = color; g.lineWidth = stroke; g.stroke(); }
      else { g.fillStyle = color; g.fill(); }
    }
    function draw() {
      const art = root.CrewArt, visuals = root.CrewFX, combat=root.CrewCombatFX,motion=root.CrewMotion,punch=root.CrewPunch;
      const cx = w / 2 - p.x, cy = h / 2 - p.y;
      const groundShape=f=>motion?.ground(f.source)||["stake","burst","relicBurst","fusion","grid","orbit","crack"].includes(f.shape);
      const lost=(f,x,y)=>{
        const reach=(f.r||0)+55;
        if(f.tx!=null&&f.ty!=null){
          const a=f.tx+cx,b=f.ty+cy;
          return Math.max(x,a)<-65||Math.min(x,a)>w+65||Math.max(y,b)<-65||Math.min(y,b)>h+65;
        }
        return x < -reach || x>w+reach || y< -reach || y>h+reach;
      };
      function paintCombat(f,x,y,age){
        if(lost(f,x,y))return;
        if(f.kind==="crewShape"){
          g.save();g.globalAlpha*=groundShape(f)?.63:.76;
          if(!motion?.attack(g,f,x,y,age))combat.draw(g,f,x,y,age);
          g.restore();return;
        }
        const shape=f.kind==="slash"?"umbrella":f.kind==="ring"?(hero==="gantetsu"?"stake":"burst"):hero==="io"?"stitch":hero==="mikage"?"arc":hero==="gantetsu"?"crack":hero==="shigure"?"blade":"line";
        g.save();g.globalAlpha*=.55;combat.draw(g,{...f,shape,stage:styleStage()},x,y,age);g.restore();
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.fillStyle = "#101923"; g.fillRect(0, 0, w, h);
      if (art?.street) {
        g.save(); art.street(g, w, h, p.x, p.y, t); g.restore();
      } else {
        const sx = ((cx % 48) + 48) % 48, sy = ((cy % 48) + 48) % 48;
        g.strokeStyle = "#263544"; g.lineWidth = 1; g.beginPath();
        for (let x = sx; x < w; x += 48) { g.moveTo(x, 0); g.lineTo(x, h); }
        for (let y = sy; y < h; y += 48) { g.moveTo(0, y); g.lineTo(w, y); }
        g.stroke();
      }
      if(monument&&root.CrewLooks){
        const x=monument.x+cx,y=monument.y+cy;
        if(x>=-42&&x<=w+42&&y>=-50&&y<=h+50)root.CrewLooks.monument(g,monument.id,x,y,t,secretRoster[monument.id]);
      }
      if(salvage)for(const o of weaponDrops){
        const x=o.x+cx,y=o.y+cy;if(x>=-22&&x<=w+22&&y>=-22&&y<=h+22)salvage.crate(g,x,y,finds[o.id]);
      }
      if(root.CrewLooks)for(const o of odd){
        if(t<o.start)continue;
        const w=arsenal.field[o.id];
        const x=o.x+cx,y=o.y+cy;
        if(x < -155||x>w+155||y< -155||y>h+155)continue;
        g.save();g.globalAlpha*=.72;
        if(motion)motion.relic(g,o,w,x,y,t-o.start);
        else if(combat)combat.relic(g,o,w,x,y,t-o.start);
        else root.CrewLooks.relic(g,o,w,x,y,t-o.start);
        g.restore();
      }
      if(combat)for(const f of fx){
        if(f.kind==="ring"||f.kind==="crewShape"&&groundShape(f))paintCombat(f,f.x+cx,f.y+cy,1-clamp((f.until-t)/f.life,0,1));
      }
      if (!combat && visuals) for (const f of fx) {
        if (!visuals.onGround(hero, f)) continue;
        const age = 1 - clamp((f.until - t) / f.life, 0, 1);
        visuals.effect(g, hero, f, f.x + cx, f.y + cy, (f.tx ?? f.x) - f.x, (f.ty ?? f.y) - f.y, age);
      }
      for (const f of fx) if(f.kind==="plainStake"){
        const age=clamp(t+f.life-f.until,0,f.life),x=f.x+cx,y=f.y+cy;
        const travel=Math.max(0,1-age/.105),top=-24-32*travel*travel;
        const shade=g.createLinearGradient(x-4,y,x+5,y);
        shade.addColorStop(0,"#282b31");shade.addColorStop(.4,"#b2a190");shade.addColorStop(.67,"#5a5352");shade.addColorStop(1,"#2d2b2c");
        g.save();g.translate(x,y);g.globalAlpha=clamp((f.life-age)/.23,0,1);
        g.beginPath();g.ellipse(0,1,9,3.8,0,0,TAU);g.fillStyle="#080b10b9";g.fill();
        g.restore();
        g.save();g.globalAlpha=clamp((f.life-age)/.23,0,1);
        g.beginPath();g.moveTo(x-3,y+top);g.lineTo(x+3.5,y+top+1);g.lineTo(x+3,y-2);g.lineTo(x,y+1);g.lineTo(x-2,y-1);g.closePath();
        g.fillStyle=shade;g.fill();g.lineWidth=.8;g.strokeStyle="#d9c8b083";g.stroke();
        g.beginPath();g.ellipse(x,y+top,5.1,2.3,-.14,0,TAU);g.fillStyle="#a19585";g.fill();g.strokeStyle="#f4d3a8";g.stroke();
        g.restore();
      }
      for (const s of stones) {
        const x = s.x + cx, y = s.y + cy + Math.sin(s.age * 6) * 2;
        if (x < -12 || x > w+12 || y < -12 || y > h+12) continue;
        const r = 4 + Math.min(7, Math.sqrt(s.value));
        circle(x, y, r * 1.9, "#72dfc638");
        g.beginPath(); g.moveTo(x, y-r); g.lineTo(x+r*.75, y); g.lineTo(x, y+r); g.lineTo(x-r*.75, y); g.closePath();
        g.fillStyle = "#94ffcb"; g.fill(); g.strokeStyle = "#225e53"; g.lineWidth = 1; g.stroke();
      }
      if (hero === "io" && anchors.length > 1) {
        if (visuals) visuals.link(g, anchors, cx, cy, p.rank >= 3 && anchors.length > 2);
        else {
          g.save(); g.globalAlpha = .43; g.lineWidth = 1.5; g.strokeStyle = spec.tint; g.beginPath();
          anchors.forEach((a, i) => i ? g.lineTo(a.x + cx, a.y + cy) : g.moveTo(a.x + cx, a.y + cy));
          if (p.rank >= 3 && anchors.length > 2) g.closePath(); g.stroke(); g.restore();
        }
      }
      for (const o of anchors) {
        const x = o.x + cx, y = o.y + cy;
        if (visuals) visuals.anchor(g, hero, x, y, t, o.born, o.until);
        else if (hero === "gantetsu") { circle(x, y, 12, "#66412688"); circle(x, y, 9, spec.tint, 1.5); g.fillStyle = "#fff0b7"; g.fillRect(x - 2, y - 8, 4, 10); }
        else { circle(x, y, 10, "#df314f43"); circle(x, y, 4, spec.tint); circle(x, y, 2, "#fff1e4"); }
      }
      if(threat)for(const e of enemies)if(e.hp>0&&e.threat)threat.warning(g,e,cx,cy,t);
      if (boss?.hp>0 && boss.target) {
        const a=boss.target, progress=clamp(1-(a.at-t)/a.life,0,1);
        if(a.kind==="slam"){
          const x=a.x+cx,y=a.y+cy;
          circle(x,y,a.r,"#df472640");circle(x,y,a.r,"#ff9e77",2);
          circle(x,y,a.r*progress,"#ffb486",1.6);
        }else{
          const x=boss.x+cx,y=boss.y+cy;
          g.beginPath();g.moveTo(x,y);g.arc(x,y,245,a.angle-.49,a.angle+.49);g.closePath();
          g.fillStyle="#e0523345";g.fill();g.strokeStyle="#fa9a76";g.lineWidth=1+progress;g.stroke();
        }
      }
      if(punch)for(const ghost of fallen){
        const x=ghost.x+cx,y=ghost.y+cy,age=(t-ghost.at)/ghost.life;
        if(age<1&&x>-35&&x<w+35&&y>-35&&y<h+35)punch.fall(g,art,ghost,x,y,age,t);
      }
      const actors = enemies.concat({ player: true, ...p }).sort((a, b) => a.y - b.y);
      for (const e of actors) {
        if (e.hp <= 0 && !e.player) continue;
        const kick=!calmMotion&&!e.player?reactions.get(e):null;
        const dist=kick?Math.max(0,1-(t-kick.at)/.145)*(kick.tier+2)*1.75:0;
        const x=e.x+cx+(kick?Math.cos(kick.a)*dist:0), y=e.y+cy+(kick?Math.sin(kick.a)*dist:0);
        if (x < -35 || x > w+35 || y < -35 || y > h+35) continue;
        g.save();
        if (e.player) {
          if(pose&&!calmMotion&&t-pose.at<.33){
            const motion= (t-pose.at)/.33, curl=motion<.20?-2*(1-motion/.20):Math.sin((motion-.20)/.80*Math.PI)*4;
            const along=pose.angle, strain=pose.shape==="stake"?1.26:1;
            g.translate(x+Math.cos(along)*curl*strain,y+Math.sin(along)*curl*strain);
            g.rotate(Math.cos(along)*curl*.023*strain);
            g.translate(-x,-y);
          }
          
          if (p.ifr > 0 && Math.floor(p.ifr * 15) % 2 === 1) g.globalAlpha = .58;
          if(secret&&root.CrewLooks){
            if(!root.CrewLooks.sprite(g,hero,x,y,p.face,t,moving,t<abilityUntil))root.CrewLooks.actor(g,hero,x,y,p.face,t,moving);
          }
          else if (art?.hero) art.hero(g, hero, x, y, p.face, t, moving, t < abilityUntil ? ability : "");
          else { circle(x, y, 15, "#0f1822"); circle(x, y, 12, spec.tint); circle(x+Math.cos(p.face)*8, y+Math.sin(p.face)*8, 4, "#fdf6dd"); }
        } else if(threat?.draw(g,e,x,y,t)) {
          // New silhouettes use their own facing and attack pose.
        } else if (art?.enemy) {
          if(e.boss){
            g.translate(x,y);g.scale(1.38,1.38);
            circle(0,6,31,e.frenzy?"#be393a64":"#cc783b58");
            art.enemy(g,e.kind,0,0,e.r,e.face,t,e.flash);
            if(e.loot&&finds[e.loot])salvage?.crate(g,15,9,finds[e.loot],true);
          }else art.enemy(g,e.kind,x,y,e.r,e.face,t,e.flash);
        }
        else { circle(x, y, e.r, e.flash ? "#fff2b4" : e.kind === "brute" ? "#a782e0" : e.kind === "shooter" ? "#fb9158" : "#a7375a"); }
        g.restore();
        if (!e.player && !e.boss && e.maxHp > 18 && e.hp < e.maxHp) {
          g.fillStyle = "#09101d"; g.fillRect(x - e.r, y + e.r + 4, e.r * 2, 3);
          g.fillStyle = "#ff728d"; g.fillRect(x - e.r, y + e.r + 4, e.r * 2 * (e.hp / e.maxHp), 2);
        }
      }
      for (const f of throws) {
        g.save();g.translate(f.x+cx,f.y+cy);g.rotate(Math.atan2(f.vy,f.vx));
        const tone=hero==="gantetsu"?"#ffd3a0":hero==="shigure"?"#dceaf1":spec.tint;
        const trail=g.createLinearGradient(-27,0,0,0);trail.addColorStop(0,"#0000");trail.addColorStop(1,tone);
        g.fillStyle=trail;g.fillRect(-27,-1,25,2);
        g.beginPath();g.moveTo(4,0);g.lineTo(-6,-2);g.lineTo(-3,2);g.closePath();g.fillStyle=tone;g.fill();
        g.restore();
      }
      for (const s of shots) {
        const x = s.x + cx, y = s.y + cy;
        g.strokeStyle="#f269a1a8"; g.lineWidth=4; g.beginPath(); g.moveTo(x, y); g.lineTo(x - s.vx * .075, y - s.vy * .075); g.stroke();
        circle(x, y, 6, "#ff639555"); circle(x, y, 3.5, "#ffd0ec");
      }
      if (hero === "shigure" && p.guard > 0) {
        if (visuals) visuals.guard(g, w / 2, h / 2, 43 + p.rank * 4, 1.35 + p.rank * .12 - p.guard, t, p.face);
        else { circle(w / 2, h / 2, 41 + p.rank * 4, "#6fdaff29"); circle(w / 2, h / 2, 43 + p.rank * 4, "#b6edff", 1.6); }
      }
      for (const f of fx) {
        const ratio = clamp((f.until - t) / f.life, 0, 1), age = 1 - ratio, x = f.x + cx, y = f.y + cy;
        if(combat&&(f.kind==="ring"||f.kind==="crewShape"&&groundShape(f)))continue;
        if(combat&&["crewShape","line","slash"].includes(f.kind)){paintCombat(f,x,y,age);continue;}
        if(f.kind==="crewShape"){root.CrewLooks?.effect(g,f,x,y,age);continue;}
        if (f.kind==="plainStake" || visuals?.onGround(hero, f)) continue;
        if (visuals?.effect(g, hero, f, x, y, (f.tx ?? f.x) - f.x, (f.ty ?? f.y) - f.y, age)) continue;
        g.save(); g.globalAlpha = Math.sqrt(ratio);
        if (f.kind === "ring") {
          circle(x, y, f.r * (.27 + age * .73), f.color, 1 + ratio * 3);
          g.globalAlpha *= .26; circle(x, y, f.r * (.27 + age * .73), f.color, 6);
        }
        if (f.kind === "slash") {
          g.beginPath(); g.arc(x, y, f.r * (.72 + age * .22), f.angle - f.arc/2, f.angle + f.arc/2);
          g.lineWidth = 3 + ratio * 10; g.strokeStyle = f.color; g.stroke();
          g.lineWidth = 1 + ratio * 2; g.strokeStyle = "#fff5d6"; g.stroke();
        }
        if (f.kind === "line") {
          g.beginPath(); g.moveTo(x, y); g.lineTo(f.tx + cx, f.ty + cy);
          g.lineWidth = f.width * 2.6; g.globalAlpha *= .22; g.strokeStyle = f.color; g.stroke();
          g.globalAlpha = Math.sqrt(ratio); g.lineWidth = f.width; g.stroke();
          g.lineWidth = Math.max(1, f.width * .28); g.strokeStyle = "#fff5dd"; g.stroke();
        }
        if (f.kind === "bossBurst") {
          const rr=f.r*(.35+.65*Math.sqrt(age));
          circle(x,y,rr,"#d46a463d");circle(x,y,rr,"#ffbc85cc",1.3+ratio*3);
          circle(x,y,rr*.78,"#e57346",1);
        }
        if (f.kind === "chip") {
          const go=1-(1-age)**2;g.translate(x+f.dx*go,y+f.dy*go-Math.sin(Math.PI*age)*10);g.rotate(f.spin+go*5);
          g.beginPath();g.moveTo(-3,-1);g.lineTo(1,-2.6);g.lineTo(3.5,.6);g.lineTo(-1,2.3);g.closePath();
          g.fillStyle="#a69380";g.fill();g.strokeStyle="#e2cba8";g.lineWidth=.66;g.stroke();
        }
        if (f.kind === "spark") circle(x + f.dx * age, y + f.dy * age, 1.2 + ratio*.5, f.color);
        if (f.kind === "text") {
          g.textAlign = "center"; g.font = "800 13px system-ui"; g.lineWidth = 3; g.strokeStyle = "#151727";
          g.strokeText(f.text, x, y - age * 19); g.fillStyle = f.color; g.fillText(f.text, x, y - age * 19);
        }
        g.restore();
      }
      if(punch){
        g.save();g.globalAlpha*=.82;
        for(const o of rings)punch.orbit(g,o,p.x+cx,p.y+cy,t);
        g.restore();
        for(const fx of impacts){
          const x=fx.x+cx,y=fx.y+cy,age=(t-fx.at)/fx.life;
          if(age<1&&x>-38&&x<w+38&&y>-38&&y<h+38)circle(x+Math.cos(fx.a)*fx.r*.38,y+Math.sin(fx.a)*fx.r*.38,Math.max(.3,2.9*(1-age)),"#f2d5a9bc");
        }
      }
      if(monument&&monument.guideUntil>t)salvage?.guide(g,monument.x+cx,monument.y+cy,w/2,h/2,w,h,t);
      if (holding) {
        const bounds = canvas.getBoundingClientRect(), x = holding.startX - bounds.left, y = holding.startY - bounds.top;
        circle(x, y, 30, "#c9ddf342"); circle(x, y, 30, "#eef6ff68", 1);
        circle(x + holding.x * 21, y + holding.y * 21, 9, "#e7f5ff8a");
      }
    }
    function tick(ms) {
      if (mode === "stopped") return;
      const dt = lastMs === null ? 0 : Math.min(.042, Math.max(0, (ms - lastMs) / 1000));
      lastMs = ms; size();
      if (mode === "play" && dt > 0) step(dt);
      if (mode !== "stopped") { draw(); frameId = requestAnimationFrame(tick); }
    }
    if(restore)restoreRun(restore);
    if(!sigs.some(key=>rankOf(key)))learned[sigs[Math.floor(Math.random()*3)]]=1;
    size(); draw();
    onHud(hud());
    if(mode==="choice")onChoices(pending.map(x=>({...x})));
    frameId = requestAnimationFrame(tick);
    return controls;
  }
  root.CrewGame = { start,secretRoster:Object.freeze(secretRoster) };
})(window);
