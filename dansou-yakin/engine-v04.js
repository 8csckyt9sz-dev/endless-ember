(function (root) {
  "use strict";
  const TAU = Math.PI * 2;
  const heroSpecs = {
    gantetsu: { hp: 125, speed: 139, cooldown: 1.06, skill: 8, tint: "#ffc779", move: "打設槌", active: "地脈打ち", evolve: "連杭・震線" },
    shigure: { hp: 100, speed: 165, cooldown: .79, skill: 7, tint: "#9be6ff", move: "鋼傘払い", active: "弾雨返し", evolve: "千刃傘" },
    io: { hp: 93, speed: 177, cooldown: .65, skill: 7.5, tint: "#ff627d", move: "赤糸結び", active: "締め糸", evolve: "封鎖網" },
  };
  const gearSpecs = {
    stake: { name: "鉄杭打ち出し", base: 2.65, description: "離れた敵を狙い、鉄杭が一直線に貫く。" },
    shovel: { name: "排土スコップ", base: 2.85, description: "目の前を薙ぎ払い、敵を後ろに押し返す。" },
    breaker: { name: "路面ブレーカー", base: 5.1, description: "敵の足元を３回砕き、その場を制圧する。" },
  };
  const types = {
    crawler: { hp: 12, speed: 64, r: 11, damage: 9 },
    shooter: { hp: 22, speed: 47, r: 13, damage: 10 },
    brute: { hp: 48, speed: 43, r: 20, damage: 21 },
  };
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
    let { hero = "gantetsu", canvas, onHud = () => {}, onChoices = () => {}, onEnd = () => {} } = opts;
    if (!Object.hasOwn(heroSpecs, hero)) hero = "gantetsu";
    if (!canvas || !canvas.getContext) throw new TypeError("CrewGame requires a canvas");
    const spec = heroSpecs[hero], g = canvas.getContext("2d", { alpha: false });
    const p = { x: 0, y: 0, face: -Math.PI / 2, maxHp: spec.hp, hp: spec.hp, speed: spec.speed, power: 1, haste: 1, magnet: 1, rank: 0, guard: 0, ifr: 0 };
    let mode = "play", t = 0, wave = 1, xp = 0, level = 1, nextXp = 3, kills = 0, w = 600, h = 480, dpr = 1;
    let spawnIn = .2, nextAttack = .18, skillIn = 0, wheelIn = 0, charge = 0, recoup = 0, lastHud = -1, notice = "", noticeUntil = 0, pending = null;
    let lastMs = null, frameId, listeners = [], holding = null, moving = false, ability = "", abilityUntil = 0, diff = 1;
    let enemies = [], shots = [], stones = [], fx = [], anchors = [], keys = new Set();
    const gear = hero === "gantetsu" ? Object.fromEntries(Object.keys(gearSpecs).map(id => [id, {rank:0, cooldown:0}])) : null;
    const stakes = [], pulses = [];
    const controls = { pause, resume, choose, skill, stop };
    const origin = () => ({ x: p.x, y: p.y });
    function bind(o, name, fn, config) { o.addEventListener(name, fn, config); listeners.push(() => o.removeEventListener(name, fn, config)); }
    function hud() { return { hp: Math.ceil(p.hp), maxHp: p.maxHp, xp, nextXp, level, wave, time: t, kills, ready: skillIn <= 0, notice: t < noticeUntil ? notice : "" }; }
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
      const value = e.kind === "brute" ? 3 : e.kind === "shooter" ? 2 : 1;
      if (stones.length >= 100) {
        // Consolidate the oldest stone into its nearest neighbour. The kill always
        // gets a fresh local drop even when the bounded stone list is full.
        const old = stones.shift(); let closest = stones[0], best = distance(old, closest);
        for (const s of stones) { const d = distance(old, s); if (d < best) { closest = s; best = d; } }
        closest.value += old.value;
      }
      stones.push({ x: e.x, y: e.y, value, age: 0 });
    }
    function hit(e, value, stagger = 0) {
      if (e.hp <= 0) return;
      const damage = Math.max(1, Math.round(value * p.power)); e.hp -= damage; e.flash = .13;
      if (stagger) e.stun = Math.max(e.stun, stagger);
      eff({ kind: "text", x: e.x, y: e.y - e.r - 4, text: damage, color: "#fff1c1", life: .38 });
      if (e.hp <= 0) { kills++; drop(e); particles(e, "#9fe8c8", 3); }
    }
    function cone(where, face, r, arc, value, stagger) {
      for (const e of enemies) {
        const dx = e.x - where.x, dy = e.y - where.y;
        if (Math.hypot(dx, dy) <= r + e.r && Math.abs(wrap(Math.atan2(dy, dx) - face)) <= arc / 2) hit(e, value, stagger);
      }
    }
    function blast(where, r, value, stagger) { for (const e of enemies) if (distance(e, where) <= r + e.r) hit(e, value, stagger); }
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
    function auto() {
      const a = origin(), e = nearest(154);
      if (hero === "gantetsu") {
        const angle = e ? Math.atan2(e.y - p.y, e.x - p.x) : p.face;
        const r = 55 + 7 * p.rank;
        const point = { x: p.x + Math.cos(angle) * (r - 22), y: p.y + Math.sin(angle) * (r - 22) };
        blast(point, r, 13 + 4 * p.rank, .14);
        addAnchor(point, 7 + p.rank, p.rank >= 3 ? 6 : 4);
        ring(point, r, spec.tint); particles(point, spec.tint, 4);
        if (p.rank >= 3 && anchors.length >= 2) beam(anchors.at(-2), anchors.at(-1), 33, 14 + 2 * p.rank, .31);
      } else if (hero === "shigure") {
        const angle = e ? Math.atan2(e.y - p.y, e.x - p.x) : p.face, r = 66 + p.rank * 9;
        const arc = p.rank >= 3 ? Math.PI * 1.36 : Math.PI * 1.1;
        slash(a, angle, r, arc); cone(a, angle, r, arc, 11 + 3 * p.rank, .12);
        if (p.rank >= 3 && charge) {
          const shotsOut = 2 + Math.min(4, charge);
          for (let i = 0; i < shotsOut; i++) {
            const ang = angle + (i - (shotsOut - 1) / 2) * .36;
            beam(a, { x: a.x + Math.cos(ang) * 149, y: a.y + Math.sin(ang) * 149 }, 14, 8 + p.rank * 2, .12);
          }
          charge = 0;
        }
      } else {
        const angle = e ? Math.atan2(e.y - p.y, e.x - p.x) : p.face;
        const point = e ? { x: e.x, y: e.y } : { x: p.x + Math.cos(angle) * 75, y: p.y + Math.sin(angle) * 75 };
        const prior = anchors.at(-1);
        addAnchor(point, 5.5 + p.rank, p.rank >= 3 ? 6 : 3);
        beam(a, point, 14 + p.rank * 2, 13 + 2 * p.rank, .21);
        if (prior) beam(prior, point, 15 + p.rank * 2, 8 + 2 * p.rank, .26);
        if (p.rank >= 3 && anchors.length >= 3) beam(anchors.at(-3), point, 19, 12 + 3 * p.rank, .35);
      }
    }
    function skill() {
      if (mode !== "play" || skillIn > 0) return false;
      skillIn = spec.skill; ability = "skill"; abilityUntil = t + .6;
      announce(p.rank >= 3 ? spec.evolve : spec.active);
      const a = origin(), col = spec.tint;
      if (hero === "gantetsu") {
        const r = 91 + p.rank * 11; blast(a, r, 23 + 5 * p.rank, .65); ring(a, r, col, .58);
        const chain = [a, ...anchors];
        for (let j = 1; j < chain.length; j++) beam(chain[j - 1], chain[j], p.rank >= 3 ? 65 : 48, 19 + 5 * p.rank, .68);
        for (const marker of anchors) ring(marker, 37 + p.rank * 5, col, .53);
        anchors = [];
      } else if (hero === "shigure") {
        p.guard = 1.35 + p.rank * .12; recoup = .27;
        ring(a, 63, col, .61); ring(a, 45, "#effbff", .38);
        for (const s of shots) if (distance(a, s) <= 74) { s.dead = true; charge = Math.min(8, charge + 1); particles(s, col, 3); }
      } else {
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
    function stepGear(dt) {
      if (!gear) return;
      for (const [id, weapon] of Object.entries(gear)) {
        const rank = weapon.rank; if (!rank) continue;
        weapon.cooldown = Math.max(0, weapon.cooldown - dt);
        if (weapon.cooldown > 0) continue;
        const e = nearest(id === "shovel" ? 82 : id === "stake" ? 270 : 164);
        if (!e) continue;
        const a = origin(), angle = Math.atan2(e.y - a.y, e.x - a.x), nx = Math.cos(angle), ny = Math.sin(angle);
        weapon.cooldown = Math.max(.85, gearSpecs[id].base / Math.sqrt(p.haste) / (1 + Math.min(.6, (rank-1)*.06)));
        if (id === "stake") {
          stakes.push({ x:a.x, y:a.y, vx:nx*495, vy:ny*495, life:.57, dmg:18+rank*4, hits:new Set() });
          ring(a, 18, "#e9b17a", .18);
        } else if (id === "shovel") {
          const r = 53 + Math.min(35, rank*4), arc = Math.PI*.9;
          eff({kind:"shovel",x:a.x,y:a.y,r,arc,angle,life:.35});
          for (const foe of enemies) {
            const x=foe.x-a.x,y=foe.y-a.y,d=Math.hypot(x,y);
            if (d > r+foe.r || Math.abs(wrap(Math.atan2(y,x)-angle))>arc*.5 || foe.hp<=0) continue;
            hit(foe,7+rank*3,.28);
            foe.kx=x/(d||1)*(foe.kind==="brute"?164:275); foe.ky=y/(d||1)*(foe.kind==="brute"?164:275);
          }
        } else {
          for (let j=0;j<3;j++) pulses.push({ x:e.x,y:e.y,r:31+Math.min(34,rank*3)+j*4,damage:7+rank*3,at:t+j*.23 });
        }
      }
      for (let j=stakes.length-1;j>=0;j--) {
        const s=stakes[j], prev={x:s.x,y:s.y}, delta=Math.min(s.life,dt);
        s.x+=s.vx*delta; s.y+=s.vy*delta; s.life-=dt;
        for (const e of enemies) {
          if (e.hp<=0 || s.hits.has(e) || segmentDistance(e,prev,s)>e.r+3) continue;
          s.hits.add(e); hit(e,s.dmg,.19);
          eff({kind:"spark",x:e.x,y:e.y,dx:s.vx*.04,dy:s.vy*.04,color:"#ffdba2",life:.21});
        }
        if (s.life<=0) stakes.splice(j,1);
      }
      for (let j=pulses.length-1;j>=0;j--) {
        const pulse=pulses[j]; if (pulse.at>t) continue;
        blast(pulse,pulse.r,pulse.damage,.28);
        ring(pulse,pulse.r,"#d6aa84",.44); particles(pulse,"#ddc3a2",4);
        pulses.splice(j,1);
      }
    }
    function hurt(dmg) {
      if (p.ifr > 0) return;
      p.hp = Math.max(0, p.hp - Math.max(1, dmg - p.rank)); p.ifr = .75;
      ring(p, 41, "#ff5d76", .28);
      if (p.hp <= 0) { mode = "ended"; escapeInput(); onHud(hud()); onEnd(hud()); }
    }
    function spawn(kind, angle, extra = 0) {
      const max = 130; if (enemies.length >= max) return;
      const off = .58 * Math.min(w, h) + 36 + extra;
      const a = angle ?? Math.random() * TAU;
      const c = types[kind], scale = 1 + Math.min(30, Math.max(0, wave - 1)) * .13 + Math.max(0, wave - 31) * .034;
      const hp = Math.round(c.hp * scale);
      enemies.push({ kind, x: p.x + Math.cos(a) * (off + .23 * Math.max(0, w - h)), y: p.y + Math.sin(a) * (off + .23 * Math.max(0, h - w)), r: c.r, hp, maxHp: hp, speed: c.speed + Math.min(35, wave * 2.3), shot: .4 + Math.random() * 1.2, flash: 0, stun: 0, face: 0, damage: c.damage + Math.floor(wave / 3) });
    }
    function recruit() {
      const r = Math.random(), elapsed = t;
      if (elapsed > 28 && r < .16) spawn("brute");
      else if (elapsed > 9 && r < .36) spawn("shooter");
      else spawn("crawler");
      if (elapsed > 19 && Math.random() < .17 + Math.min(.47, wave * .037)) spawn("crawler");
    }
    function stepEnemies(dt) {
      for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        if (e.hp <= 0) continue;
        if (e.kx || e.ky) {
          e.x+=e.kx*dt; e.y+=e.ky*dt;
          const drag=Math.pow(.012,dt); e.kx*=drag; e.ky*=drag;
          if (Math.abs(e.kx)+Math.abs(e.ky)<2) e.kx=e.ky=0;
        }
        const dx = p.x - e.x, dy = p.y - e.y, dist = Math.hypot(dx, dy);
        if (dist > Math.max(1000, Math.max(w,h) * 1.7)) { e.hp = 0; continue; }
        const inv = 1 / (dist || 1), nx = dx * inv, ny = dy * inv;
        e.face = Math.atan2(dy, dx); e.flash = Math.max(0, e.flash - dt); e.stun = Math.max(0, e.stun - dt);
        if (e.stun <= 0) {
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
        if (dist < e.r + 10) hurt(e.damage);
        if (mode === "ended") break;
        for (let j = Math.max(0, i - 18); j < i; j++) {
          const other = enemies[j]; if (other.hp <= 0) continue;
          const sx = e.x - other.x, sy = e.y - other.y, r = Math.hypot(sx, sy), limit = .69 * (e.r + other.r);
          if (r > .01 && r < limit) { const nudge = (limit - r) * Math.min(1, dt * 10) / r; e.x += sx * nudge; e.y += sy * nudge; }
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
    function levelUp() {
      if (mode !== "play") return;
      xp -= nextXp; level++;
      nextXp = Math.min(30, 2 + Math.floor(level * 1.19));
      mode = "choice"; escapeInput();
      pending = [
        { id: "signature", name: p.rank === 2 ? spec.evolve : spec.move + " +" + (p.rank + 1), description: p.rank === 2 ? ({ gantetsu: "並べた杭を、槌の衝撃が次々と走る。", shigure: "受けた弾を蓄え、傘を開いて刃の雨を返す。", io: "糸が一つ先のアンカーにも繋がり、道を封鎖する。" })[hero] : "固有攻撃の威力と範囲が上がる。" },
        { id: "tempo", name: "夜勤の手練れ", description: "自動攻撃が速くなり、移動速度 +6%。" },
        { id: "medkit", name: "現場の救急箱", description: "最大体力 +14。体力を30回復する。" },
      ];
      if (level % 2 === 0 && level > 2) pending[1] = { id: "magnet", name: "回収探知機", description: "経験石の吸い寄せ範囲が広がり、与ダメージ +10%。" };
      if (level % 4 === 0 && p.hp > p.maxHp * .72) pending[2] = { id: "force", name: "過負荷工具", description: "すべての攻撃の与ダメージ +23%。" };
      if (gear) for (const [id,tool] of Object.entries(gearSpecs)) {
        const rank=gear[id].rank;
        pending.push({id, group:"gear", name:rank?tool.name+" +"+(rank+1):tool.name, description:tool.description});
      }
      onHud(hud()); onChoices(pending.map(x => ({ ...x })));
    }
    function choose(value) {
      if (mode !== "choice") return false;
      const id = typeof value === "object" ? value?.id : typeof value === "number" ? pending[value]?.id : value;
      const option = pending.find(c => c.id === id); if (!option) return false;
      if (id === "signature") p.rank++;
      if (option.group === "gear") { gear[id].rank++; gear[id].cooldown=0; }
      if (id === "tempo") { p.haste = Math.min(3.9, p.haste * 1.13); p.speed *= p.speed < 280 ? 1.06 : 1; }
      if (id === "medkit") { p.maxHp += 14; p.hp = Math.min(p.maxHp, p.hp + 30); }
      if (id === "magnet") { p.magnet = Math.min(3.4, p.magnet * 1.22); p.power *= 1.10; }
      if (id === "force") p.power *= 1.23;
      pending = null; mode = "play"; lastMs = null; announce(option.name); onHud(hud());
      if (xp >= nextXp) levelUp();
      return true;
    }
    function step(dt) {
      t += dt; diff = Math.floor(t / 22) + 1;
      if (diff !== wave) { wave = diff; if (t >= noticeUntil) announce("WAVE " + String(wave).padStart(2, "0")); }
      skillIn = Math.max(0, skillIn - dt); p.ifr = Math.max(0, p.ifr - dt); p.guard = Math.max(0, p.guard - dt);
      if (recoup > 0) { recoup -= dt; if (recoup <= 0) openUmbrella(); }
      if (p.guard > 0 && hero === "shigure" && charge >= 3 && recoup <= 0 && t >= wheelIn) { wheelIn = t + .23; openUmbrella(); }
      const v = moveInput(); moving = Math.hypot(v.x, v.y) > .02;
      if (moving) { p.face = Math.atan2(v.y, v.x); p.x += v.x * p.speed * dt; p.y += v.y * p.speed * dt; }
      spawnIn -= dt;
      if (spawnIn <= 0) { recruit(); spawnIn = Math.max(.18, .99 - .054 * wave - Math.min(.35, t * .003)); }
      nextAttack -= dt;
      if (nextAttack <= 0) {
        if (nearest(185) || (hero === "gantetsu" && moving)) auto();
        nextAttack = Math.max(.23, spec.cooldown / p.haste);
      }
      stepGear(dt);
      anchors = anchors.filter(a => a.until > t);
      stepEnemies(dt);
      if (mode !== "play") return;
      stepShots(dt);
      if (mode !== "play") return;
      stepStones(dt);
      fx = fx.filter(f => f.until > t);
      if (t - lastHud >= .1) { lastHud = t; onHud(hud()); }
    }
    function circle(x, y, r, color, stroke = 0) {
      g.beginPath(); g.arc(x, y, Math.max(.01, r), 0, TAU);
      if (stroke) { g.strokeStyle = color; g.lineWidth = stroke; g.stroke(); }
      else { g.fillStyle = color; g.fill(); }
    }
    function draw() {
      const art = root.CrewArt, visuals = root.CrewFX;
      const cx = w / 2 - p.x, cy = h / 2 - p.y;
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
      if (visuals) for (const f of fx) {
        if (!visuals.onGround(hero, f)) continue;
        const age = 1 - clamp((f.until - t) / f.life, 0, 1);
        visuals.effect(g, hero, f, f.x + cx, f.y + cy, (f.tx ?? f.x) - f.x, (f.ty ?? f.y) - f.y, age);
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
      const actors = enemies.concat({ player: true, ...p }).sort((a, b) => a.y - b.y);
      for (const e of actors) {
        if (e.hp <= 0 && !e.player) continue;
        const x = e.x + cx, y = e.y + cy;
        if (x < -35 || x > w+35 || y < -35 || y > h+35) continue;
        g.save();
        if (e.player) {
          if (p.ifr > 0 && Math.floor(p.ifr * 15) % 2 === 1) g.globalAlpha = .58;
          if (art?.hero) art.hero(g, hero, x, y, p.face, t, moving, t < abilityUntil ? ability : "");
          else { circle(x, y, 15, "#0f1822"); circle(x, y, 12, spec.tint); circle(x+Math.cos(p.face)*8, y+Math.sin(p.face)*8, 4, "#fdf6dd"); }
        } else if (art?.enemy) art.enemy(g, e.kind, x, y, e.r, e.face, t, e.flash);
        else { circle(x, y, e.r, e.flash ? "#fff2b4" : e.kind === "brute" ? "#a782e0" : e.kind === "shooter" ? "#fb9158" : "#a7375a"); }
        g.restore();
        if (!e.player && e.maxHp > 18 && e.hp < e.maxHp) {
          g.fillStyle = "#09101d"; g.fillRect(x - e.r, y + e.r + 4, e.r * 2, 3);
          g.fillStyle = "#ff728d"; g.fillRect(x - e.r, y + e.r + 4, e.r * 2 * (e.hp / e.maxHp), 2);
        }
      }
      for (const s of shots) {
        const x = s.x + cx, y = s.y + cy;
        g.strokeStyle="#f269a1a8"; g.lineWidth=4; g.beginPath(); g.moveTo(x, y); g.lineTo(x - s.vx * .075, y - s.vy * .075); g.stroke();
        circle(x, y, 6, "#ff639555"); circle(x, y, 3.5, "#ffd0ec");
      }
      for (const s of stakes) {
        const x=s.x+cx,y=s.y+cy,l=Math.atan2(s.vy,s.vx);
        g.save();g.translate(x,y-6);g.rotate(l);
        const trail=g.createLinearGradient(-30,0,0,0);
        trail.addColorStop(0,"#dba87a00");trail.addColorStop(1,"#ffcf94b0");
        g.fillStyle=trail;g.fillRect(-30,-1,26,2);
        g.fillStyle="#110f0f";g.fillRect(-16,-2,16,4);
        g.fillStyle="#b6a291";g.fillRect(-15,-1.5,12,2);
        g.beginPath();g.moveTo(-5,-2.5);g.lineTo(2,0);g.lineTo(-5,2.5);g.closePath();g.fillStyle="#f2dfbe";g.fill();
        g.restore();
      }
      if (hero === "shigure" && p.guard > 0) {
        if (visuals) visuals.guard(g, w / 2, h / 2, 43 + p.rank * 4, 1.35 + p.rank * .12 - p.guard, t, p.face);
        else { circle(w / 2, h / 2, 41 + p.rank * 4, "#6fdaff29"); circle(w / 2, h / 2, 43 + p.rank * 4, "#b6edff", 1.6); }
      }
      for (const f of fx) {
        const ratio = clamp((f.until - t) / f.life, 0, 1), age = 1 - ratio, x = f.x + cx, y = f.y + cy;
        if (visuals?.onGround(hero, f)) continue;
        if (f.kind === "shovel") {
          g.save(); g.translate(x,y); g.rotate(f.angle);
          const arc=f.arc*.5, r=f.r*(.62+.38*age), end=-arc+f.arc*(.38+.62*age);
          const steel=g.createLinearGradient(0,-r,0,r);
          steel.addColorStop(0,"#ac807d00");steel.addColorStop(.54,"#a28d7ad0");steel.addColorStop(1,"#f6dbb1e6");
          g.globalAlpha=ratio;g.beginPath();g.arc(0,0,r,Math.max(-arc,end-.95),end);
          g.lineWidth=5+age*6;g.strokeStyle=steel;g.stroke();g.lineWidth=1.2;g.strokeStyle="#f4d9b4";g.stroke();
          for(let j=0;j<11;j++){
            const a=end-j*.11,d=r*(.88+(j%3)*.11);
            g.fillStyle=j%2?"#c69d77":"#768088";g.fillRect(Math.cos(a)*d,Math.sin(a)*d,1.8,2.4);
          }
          g.restore();continue;
        }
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
        if (f.kind === "spark") circle(x + f.dx * age, y + f.dy * age, 2 + ratio, f.color);
        if (f.kind === "text") {
          g.textAlign = "center"; g.font = "800 13px system-ui"; g.lineWidth = 3; g.strokeStyle = "#151727";
          g.strokeText(f.text, x, y - age * 19); g.fillStyle = f.color; g.fillText(f.text, x, y - age * 19);
        }
        g.restore();
      }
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
    size(); draw();
    onHud(hud());
    frameId = requestAnimationFrame(tick);
    return controls;
  }
  root.CrewGame = { start };
})(window);
