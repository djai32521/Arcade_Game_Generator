/* 픽셀아트 아케이드 엔진 — runner(달리기·점프) / shooter(슈팅) / collector(수집·탈출)
 * 내부 해상도 256×224, 12×12 스프라이트를 2배로 그립니다. 의존성 없음. */
(function () {
  const W = 256, H = 224, PX = 2, SZ = 24, HUD = 14;

  // 3×5 픽셀 폰트 (HUD용)
  const FONT = {};
  ("0:111101101101111 1:010110010010111 2:111001111100111 3:111001011001111 4:101101111001001 5:111100111001111 " +
   "6:111100111101111 7:111001010010010 8:111101111101111 9:111101111001111 A:010101111101101 B:110101110101110 " +
   "C:011100100100011 D:110101101101110 E:111100110100111 F:111100110100100 G:011100101101011 H:101101111101101 " +
   "I:111010010010111 J:001001001101010 K:101101110101101 L:100100100100111 M:101111111101101 N:110101101101101 " +
   "O:010101101101010 P:110101110100100 Q:010101101110011 R:110101110101101 S:011100010001110 T:111010010010010 " +
   "U:101101101101111 V:101101101101010 W:101101111111101 X:101101010101101 Y:101101010010010 Z:111001010100111 " +
   "-:000000111000000 /:001001010100100 !:010010010000010 .:000000000000010 *:000101010101000 _:000000000000000")
    .split(" ").forEach((g) => { FONT[g[0] === "_" ? " " : g[0]] = g.slice(2); });

  function text(ctx, s, x, y, color, scale = 1) {
    ctx.fillStyle = color;
    for (const ch of String(s).toUpperCase()) {
      const g = FONT[ch] || FONT[" "];
      for (let i = 0; i < 15; i++) if (g[i] === "1") ctx.fillRect(x + (i % 3) * scale, y + Math.floor(i / 3) * scale, scale, scale);
      x += 4 * scale;
    }
  }

  const HEX = /^#[0-9a-f]{6}$/i;
  function bake(sp) {
    const c = document.createElement("canvas"); c.width = c.height = 12;
    const g = c.getContext("2d");
    const col = { 1: sp.colors[0], 2: sp.colors[1], 3: sp.colors[2] };
    sp.rows.forEach((r, y) => [...r].forEach((ch, x) => { if (col[ch]) { g.fillStyle = col[ch]; g.fillRect(x, y, 1, 1); } }));
    const white = document.createElement("canvas"); white.width = white.height = 12;
    const w = white.getContext("2d"); w.drawImage(c, 0, 0); w.globalCompositeOperation = "source-in"; w.fillStyle = "#fff"; w.fillRect(0, 0, 12, 12);
    return { img: c, flash: white };
  }

  const rand = (a, b) => a + Math.random() * (b - a);
  const hit = (a, b, m = 5) => a.x + m < b.x + SZ - m && a.x + SZ - m > b.x + m && a.y + m < b.y + SZ - m && a.y + SZ - m > b.y + m;

  /* ---------- 효과음 (WebAudio로 직접 합성) ---------- */
  class Sfx {
    constructor() { this.on = true; this.ac = null; }
    beep(f, d = 0.08, type = "square", slide = 0, vol = 0.05) {
      if (!this.on) return;
      try {
        this.ac = this.ac || new (window.AudioContext || window.webkitAudioContext)();
        const t = this.ac.currentTime, o = this.ac.createOscillator(), g = this.ac.createGain();
        o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, f + slide), t + d);
        g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
        o.connect(g).connect(this.ac.destination); o.start(t); o.stop(t + d + 0.02);
      } catch (e) { /* 오디오 미지원 환경 무시 */ }
    }
    jump() { this.beep(330, 0.12, "square", 300); }
    coin() { this.beep(880, 0.06); setTimeout(() => this.beep(1320, 0.09), 60); }
    shoot() { this.beep(660, 0.05, "square", -300, 0.03); }
    boom() { this.beep(160, 0.25, "sawtooth", -120, 0.06); }
    hurt() { this.beep(220, 0.3, "square", -180, 0.07); }
    clear() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.beep(f, 0.12), i * 110)); }
    over() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => this.beep(f, 0.18, "triangle", 0, 0.08), i * 160)); }
  }

  class Arcade {
    constructor(canvas, hooks = {}) {
      this.cv = canvas; canvas.width = W; canvas.height = H;
      this.ctx = canvas.getContext("2d"); this.ctx.imageSmoothingEnabled = false;
      this.hooks = hooks; this.sfx = new Sfx(); this.input = { l: 0, r: 0, u: 0, d: 0, a: 0 };
      this.auto = false; this.state = "idle"; this.t = 0; this.last = 0;
      this.stars = Array.from({ length: 70 }, () => ({ x: rand(0, W), y: rand(0, H), z: rand(0.2, 1) }));
      requestAnimationFrame((ts) => this.loop(ts));
    }

    load(spec) {
      this.spec = spec;
      this.spr = { hero: bake(spec.hero), enemy: bake(spec.enemy), item: bake(spec.item) };
      const g = this.ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, spec.sky[0]); g.addColorStop(1, spec.sky[1]); this.skyG = g;
      this.city = Array.from({ length: 24 }, (_, i) => ({ x: i * 22, h: rand(30, 90), w: rand(14, 22) }));
      this.newRun(); this.setState("attract");
    }

    newRun() { this.score = 0; this.lives = 3; this.stage = 1; this.items = 0; this.kills = 0; this.cause = ""; this.resetStage(); }
    resetStage() {
      const g = this.spec.genre;
      this.ents = []; this.shots = []; this.fx = []; this.count = 0; this.spawnE = 1; this.spawnI = 0.6; this.inv = 0; this.power = 0; this.cool = 0; this.scroll = 0; this.shake = 0;
      this.hero = { x: g === "runner" ? 44 : W / 2 - SZ / 2, y: g === "runner" ? this.groundY() - SZ : g === "shooter" ? H - 40 : H / 2, vy: 0, jumps: 0 };
      if (g === "collector") { for (let i = 0; i < 1 + this.stage; i++) this.spawnFoe(); for (let i = 0; i < 3; i++) this.spawnItem(); }
    }
    groundY() { return H - 30; }
    goal() { return Math.max(3, Math.min(30, Math.round(this.spec.goal || 10))) + (this.stage - 1) * 2; }
    speed() { return 80 + (this.spec.speed || 3) * 14 + this.stage * 18; }

    setState(s, data) { this.state = s; this.stT = 0; this.hooks.onState?.(s, data || this.stats()); }
    stats() { return { score: Math.floor(this.score), stage: this.stage, items: this.items, kills: this.kills, lives: this.lives, cause: this.cause }; }
    start() { if (!this.spec) return; this.sfx.beep(523, 0.1); this.newRun(); this.setState("intro"); }
    press(btn, down) {
      this.input[btn] = down ? 1 : 0;
      if (down && btn === "a" && this.hero && this.state === "play" && this.spec.genre === "runner") this.jump();
      if (down && btn === "a" && this.state === "intro" && this.stT > 0.4) this.setState("play");
    }
    startOrSkip() {
      if (["attract", "over", "win", "idle"].includes(this.state)) this.start();
      else if (this.state === "intro") this.setState("play");
    }

    loop(ts) {
      const dt = Math.min(0.033, (ts - this.last) / 1000 || 0.016); this.last = ts; this.t += dt;
      if (this.spec) { this.update(dt); this.draw(); }
      requestAnimationFrame((t) => this.loop(t));
    }

    /* ---------- 업데이트 ---------- */
    update(dt) {
      this.stT += dt;
      const s = this.state, playing = s === "play" || s === "attract";
      if (s === "intro" && this.stT > 4.2) this.setState("play");
      if (s === "clear" && this.stT > 2.4) { this.stage++; this.resetStage(); this.setState("play"); }
      this.fx = this.fx.filter((p) => (p.t -= dt) > 0);
      this.fx.forEach((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 120 * dt; });
      this.shake = Math.max(0, this.shake - dt * 20);
      this.stars.forEach((st) => {
        if (this.spec.genre === "shooter") { st.y += st.z * 40 * dt * (playing ? 1 : 0.3); if (st.y > H) { st.y = 0; st.x = rand(0, W); } }
      });
      if (!playing) return;
      const inp = s === "attract" || this.auto ? this.pilot() : this.input;
      this.inv = Math.max(0, this.inv - dt); this.power = Math.max(0, this.power - dt); this.cool -= dt;
      this[this.spec.genre](dt, inp);
      for (const e of this.ents) {
        if (e.dead) continue;
        if (e.kind === "item" && hit(this.hero, e, 3)) { e.dead = true; this.collect(e); }
        else if (e.kind === "foe" && this.inv <= 0 && hit(this.hero, e)) { this.hurt(); }
      }
      this.ents = this.ents.filter((e) => !e.dead && e.x > -40 && e.x < W + 40 && e.y > -40 && e.y < H + 40);
    }

    runner(dt, inp) {
      const sp = this.speed(), gy = this.groundY(), h = this.hero;
      this.scroll += sp * dt; this.score += sp * dt * 0.05;
      if (inp.a && !this._aWas && (this.state === "attract" || this.auto)) this.jump();
      this._aWas = inp.a;
      h.vy += 900 * dt; h.y += h.vy * dt;
      if (h.y >= gy - SZ) { h.y = gy - SZ; h.vy = 0; h.jumps = 0; }
      if ((this.spawnE -= dt) <= 0) {
        const fly = this.stage > 1 && Math.random() < 0.3;
        this.ents.push({ kind: "foe", x: W + 10, y: fly ? gy - SZ - 46 : gy - SZ, vx: -sp * (fly ? 1.15 : 1), fly, ph: rand(0, 6) });
        this.spawnE = rand(0.9, 1.8) / (1 + this.stage * 0.12);
      }
      if ((this.spawnI -= dt) <= 0) { this.ents.push({ kind: "item", x: W + 10, y: rand(gy - SZ - 70, gy - SZ - 8), vx: -sp }); this.spawnI = rand(0.6, 1.3); }
      for (const e of this.ents) { e.x += e.vx * dt; if (e.fly) e.y += Math.sin(this.t * 5 + e.ph) * 0.6; }
    }
    jump() {
      const h = this.hero; if (h.jumps >= 2) return;
      h.vy = h.jumps ? -260 : -320; h.jumps++; this.sfx.jump();
    }

    shooter(dt, inp) {
      const h = this.hero, sp = 130;
      h.x = Math.max(0, Math.min(W - SZ, h.x + (inp.r - inp.l) * sp * dt));
      h.y = Math.max(H * 0.45, Math.min(H - SZ - 4, h.y + (inp.d - inp.u) * sp * dt));
      if (inp.a && this.cool <= 0) {
        const xs = this.power > 0 ? [-8, 0, 8] : [0];
        xs.forEach((dx) => this.shots.push({ x: h.x + SZ / 2 - 1 + dx, y: h.y, vx: dx * 6, vy: -280, me: true }));
        this.cool = this.power > 0 ? 0.13 : 0.2; this.sfx.shoot();
      }
      if ((this.spawnE -= dt) <= 0) {
        this.ents.push({ kind: "foe", x: rand(8, W - SZ - 8), y: HUD - SZ, vy: 28 + (this.spec.speed || 3) * 7 + this.stage * 12, ph: rand(0, 6), amp: rand(10, 40) });
        this.spawnE = rand(0.5, 1.2) / (1 + this.stage * 0.15);
      }
      for (const e of this.ents) {
        e.y += (e.vy || 40) * dt;
        if (e.kind === "foe") {
          e.bx = e.bx ?? e.x; e.x = e.bx + Math.sin(this.t * 2 + e.ph) * e.amp * 0.4;
          if (this.stage > 1 && Math.random() < dt * 0.35 * this.stage) this.shots.push({ x: e.x + SZ / 2, y: e.y + SZ, vx: 0, vy: 110 + this.stage * 15 });
        }
      }
      for (const b of this.shots) {
        b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.me) {
          for (const e of this.ents) if (!e.dead && e.kind === "foe" && b.x > e.x + 2 && b.x < e.x + SZ - 2 && b.y > e.y && b.y < e.y + SZ) {
            e.dead = b.dead = true; this.kills++; this.count++; this.score += 100; this.burst(e.x + 12, e.y + 12, this.spec.enemy.colors[0]); this.sfx.boom();
            if (Math.random() < 0.28) this.ents.push({ kind: "item", x: e.x, y: e.y, vy: 50 });
            if (this.count >= this.goal()) this.stageClear();
          }
        } else if (this.inv <= 0 && b.x > this.hero.x + 6 && b.x < this.hero.x + SZ - 6 && b.y > this.hero.y + 6 && b.y < this.hero.y + SZ - 4) { b.dead = true; this.hurt(); }
      }
      this.shots = this.shots.filter((b) => !b.dead && b.y > 0 && b.y < H);
    }

    collector(dt, inp) {
      const h = this.hero, sp = 95;
      h.x = Math.max(0, Math.min(W - SZ, h.x + (inp.r - inp.l) * sp * dt));
      h.y = Math.max(HUD, Math.min(H - SZ, h.y + (inp.d - inp.u) * sp * dt));
      const fs = 1 + (this.spec.speed || 3) * 0.08 + this.stage * 0.1;
      this.ents.forEach((e, i) => {
        if (e.kind !== "foe") { e.bob = Math.sin(this.t * 4 + i); return; }
        if (e.chase) { const dx = h.x - e.x, dy = h.y - e.y, d = Math.hypot(dx, dy) || 1; e.vx = (dx / d) * 34 * fs; e.vy = (dy / d) * 34 * fs; }
        e.x += e.vx * dt * (e.chase ? 1 : fs); e.y += e.vy * dt * (e.chase ? 1 : fs);
        if (e.x < 0 || e.x > W - SZ) { e.vx *= -1; e.x = Math.max(0, Math.min(W - SZ, e.x)); }
        if (e.y < HUD || e.y > H - SZ) { e.vy *= -1; e.y = Math.max(HUD, Math.min(H - SZ, e.y)); }
      });
      this.score += dt * 2;
    }
    spawnFoe() {
      const h = this.hero; let x, y;
      do { x = rand(0, W - SZ); y = rand(HUD, H - SZ); } while (h && Math.hypot(x - h.x, y - h.y) < 80);
      const a = rand(0, Math.PI * 2), n = this.ents.filter((e) => e.kind === "foe").length;
      this.ents.push({ kind: "foe", x, y, vx: Math.cos(a) * 55, vy: Math.sin(a) * 55, chase: this.stage > 1 && n === 0 });
    }
    spawnItem() {
      const h = this.hero; let x, y;
      do { x = rand(6, W - SZ - 6); y = rand(HUD + 4, H - SZ - 4); } while (h && Math.hypot(x - h.x, y - h.y) < 50);
      this.ents.push({ kind: "item", x, y, vx: 0, vy: 0 });
    }

    collect(e) {
      this.items++; this.sfx.coin(); this.burst(e.x + 12, e.y + 12, this.spec.item.colors[0]);
      if (this.spec.genre === "shooter") { this.power = 6; this.score += 50; return; }
      this.count++; this.score += this.spec.genre === "collector" ? 100 : 50;
      if (this.spec.genre === "collector") { this.spawnItem(); if (this.count % 3 === 0) this.spawnFoe(); }
      if (this.count >= this.goal()) this.stageClear();
    }
    stageClear() {
      if (this.state === "attract") { this.count = 0; return; }
      this.score += 500 * this.stage + this.lives * 100; this.sfx.clear();
      if (this.stage >= 3) { this.setState("win"); this.hooks.onEnd?.({ ...this.stats(), win: true }); }
      else this.setState("clear");
    }
    hurt() {
      this.burst(this.hero.x + 12, this.hero.y + 12, "#ffffff"); this.shake = 6;
      if (this.state === "attract") { this.inv = 1.2; return; }
      this.lives--; this.inv = 1.6; this.sfx.hurt(); this.cause = this.spec.genre === "shooter" ? "shot" : "touched";
      this.hooks.onHud?.(this.stats());
      if (this.lives <= 0) { this.sfx.over(); this.setState("over"); this.hooks.onEnd?.({ ...this.stats(), win: false }); }
    }
    burst(x, y, c) { for (let i = 0; i < 12; i++) this.fx.push({ x, y, vx: rand(-90, 90), vy: rand(-110, 30), t: rand(0.3, 0.7), c }); }

    // 자동 조종: 대기 화면(어트랙트 모드)과 ?auto 데모용
    pilot() {
      const h = this.hero, g = this.spec.genre, o = { l: 0, r: 0, u: 0, d: 0, a: 0 };
      if (g === "runner") {
        const foe = this.ents.find((e) => e.kind === "foe" && e.x > h.x + 6 && e.x - h.x < 64);
        if (foe && !foe.fly && h.jumps === 0 && foe.x - h.x < 40 + this.speed() * 0.08) o.a = 1;
        return o;
      }
      const foes = this.ents.filter((e) => e.kind === "foe");
      if (g === "shooter") {
        const tgt = foes.sort((a, b) => b.y - a.y)[0];
        if (tgt) { if (tgt.x + 12 < h.x + 10) o.l = 1; else if (tgt.x + 12 > h.x + 14) o.r = 1; }
        const near = foes.find((e) => Math.abs(e.x - h.x) < 22 && h.y - e.y < 50 && h.y - e.y > -10);
        if (near) { o.d = 1; if (near.x < h.x) { o.r = 1; o.l = 0; } else { o.l = 1; o.r = 0; } }
        o.a = 1; return o;
      }
      const item = this.ents.filter((e) => e.kind === "item").sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y))[0];
      let vx = item ? item.x - h.x : 0, vy = item ? item.y - h.y : 0;
      for (const e of foes) { const dx = h.x - e.x, dy = h.y - e.y, d = Math.hypot(dx, dy); if (d < 56) { vx += (dx / d) * 160; vy += (dy / d) * 160; } }
      if (vx < -3) o.l = 1; if (vx > 3) o.r = 1; if (vy < -3) o.u = 1; if (vy > 3) o.d = 1;
      return o;
    }

    /* ---------- 그리기 ---------- */
    draw() {
      const c = this.ctx, S = this.spec;
      c.save();
      if (this.shake) c.translate(Math.round(rand(-this.shake, this.shake)), Math.round(rand(-this.shake, this.shake)));
      c.fillStyle = this.skyG; c.fillRect(-8, -8, W + 16, H + 16);
      this.drawWorld(c);
      for (const e of this.ents) {
        const sp = e.kind === "foe" ? this.spr.enemy : this.spr.item;
        const y = e.y + (e.kind === "item" ? Math.round(Math.sin(this.t * 5 + e.x * 0.1) * 2) : 0);
        c.drawImage(sp.img, Math.round(e.x), Math.round(y), SZ, SZ);
      }
      for (const b of this.shots) { c.fillStyle = b.me ? S.accent : "#fff"; c.fillRect(Math.round(b.x) - 1, Math.round(b.y), b.me ? 2 : 3, b.me ? 6 : 3); }
      const h = this.hero;
      if (!(this.inv > 0 && Math.floor(this.t * 14) % 2)) {
        c.drawImage(this.spr.hero.img, Math.round(h.x), Math.round(h.y), SZ, SZ);
        if (this.power > 0 && Math.floor(this.t * 8) % 2) { c.globalAlpha = 0.5; c.drawImage(this.spr.hero.flash, Math.round(h.x), Math.round(h.y), SZ, SZ); c.globalAlpha = 1; }
      }
      for (const p of this.fx) { c.fillStyle = p.c; c.fillRect(Math.round(p.x), Math.round(p.y), 2, 2); }
      c.restore();
      this.drawHud(c);
    }

    drawWorld(c) {
      const S = this.spec, g = S.genre, w = S.world, t = this.t, sc = this.scroll;
      const px = (x, y, ww, hh, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), ww, hh); };
      // 원경 파티클(별·거품·눈·불티)
      const pcol = { space: "#ffffff", ocean: "#a5f3fc", snow: "#ffffff", lava: "#fdba74", city: "#f9a8d4", forest: "#fef08a" }[w] || "#fff";
      this.stars.forEach((st, i) => {
        let x = st.x, y = st.y;
        if (g !== "shooter") {
          if (w === "space" || w === "city") x = (st.x - sc * st.z * 0.2 + W * 10) % W;
          else if (w === "ocean" || w === "lava") { y = (st.y - t * 16 * st.z + H * 10) % H; x = (st.x - sc * 0.1 * st.z + W * 10) % W; }
          else if (w === "snow") { y = (st.y + t * 18 * st.z) % H; x = (st.x - sc * 0.15 * st.z + Math.sin(t + i) * 4 + W * 10) % W; }
          else { x = (st.x - sc * 0.1 + W * 10) % W; if (i % 3) return; }
          if (w === "city" && y > H * 0.5) return;
        }
        c.globalAlpha = 0.35 + st.z * 0.6 * (0.6 + 0.4 * Math.sin(t * 3 + i));
        px(x, y, st.z > 0.7 ? 2 : 1, st.z > 0.7 ? 2 : 1, pcol);
      });
      c.globalAlpha = 1;
      if (g === "shooter") {
        if (w === "space") { c.fillStyle = S.layer; c.beginPath(); c.arc(200, 60 + ((t * 4) % 300), 28, 0, 7); c.fill(); }
        return;
      }
      if (g === "collector") {
        c.globalAlpha = 0.18;
        for (let y = HUD; y < H; y += 16) for (let x = ((y / 16) % 2) * 16; x < W; x += 32) px(x, y, 16, 16, S.layer);
        c.globalAlpha = 1;
        if (w === "ocean") for (let i = 0; i < 8; i++) { const x = i * 34 + 8; for (let k = 0; k < 5; k++) px(x + Math.sin(t * 2 + i + k) * 2, H - 8 - k * 6, 3, 6, "#15803d"); }
        return;
      }
      // runner: 시차 스크롤 원경
      const gy = this.groundY();
      if (w === "city") {
        this.city.forEach((b, i) => {
          const x = ((b.x - sc * 0.35) % (24 * 22) + 24 * 22) % (24 * 22) - 22;
          px(x, gy - b.h, b.w, b.h, S.layer);
          for (let wy = gy - b.h + 4; wy < gy - 6; wy += 7) for (let wx = 3; wx < b.w - 3; wx += 5) if ((i * 7 + wy + wx) % 5 < 2) px(x + wx, wy, 2, 3, "#fde047");
        });
      } else if (w === "space") {
        c.fillStyle = S.layer; c.beginPath(); c.arc(190 - (sc * 0.05) % 400, 70, 30, 0, 7); c.fill();
        for (let x = 0; x < W; x += 4) { const hh = 12 + Math.sin((x + sc * 0.3) * 0.05) * 8; px(x, gy - hh, 4, hh, "#1e1b4b"); }
      } else {
        const far = w === "snow" ? "#94a3b8" : S.layer, near = w === "snow" ? "#e2e8f0" : w === "lava" ? "#7f1d1d" : w === "ocean" ? "#0e7490" : "#14532d";
        for (let x = 0; x < W; x += 4) { const hh = 50 + Math.sin((x + sc * 0.15) * 0.025) * 22 + Math.sin((x + sc * 0.15) * 0.07) * 8; px(x, gy - hh, 4, hh, far); if (w === "snow") px(x, gy - hh, 4, 4, "#fff"); }
        for (let x = 0; x < W; x += 4) { const hh = 22 + Math.sin((x + sc * 0.4) * 0.06) * 10; px(x, gy - hh, 4, hh, near); }
        if (w === "forest") for (let i = 0; i < 7; i++) { const x = ((i * 48 - sc * 0.6) % 336 + 336) % 336 - 30; for (let k = 0; k < 5; k++) px(x + 8 - k * 2, gy - 44 + k * 7, 4 + k * 4, 7, "#166534"); px(x + 10, gy - 10, 4, 10, "#78350f"); }
        if (w === "lava") { c.globalAlpha = 0.6 + 0.3 * Math.sin(t * 4); px(0, gy - 3, W, 3, "#f97316"); c.globalAlpha = 1; }
      }
      // 땅
      px(0, gy, W, H - gy, S.ground);
      for (let x = -(sc % 16); x < W; x += 16) { px(x, gy, 8, 2, S.accent); px(x + 4, gy + 9, 4, 2, "rgba(0,0,0,.25)"); }
    }

    drawHud(c) {
      const S = this.spec;
      c.fillStyle = "rgba(0,0,0,.45)"; c.fillRect(0, 0, W, HUD);
      text(c, String(Math.floor(this.score)).padStart(6, "0"), 4, 4, "#fff");
      text(c, "ST" + this.stage, 64, 4, S.accent);
      const goalTxt = (this.spec.genre === "shooter" ? "KO " : "") + `${this.count}/${this.goal()}`;
      text(c, goalTxt, 100, 4, "#fde047");
      c.drawImage(this.spr.item.img, 88, 1, 12, 12);
      for (let i = 0; i < 3; i++) { c.globalAlpha = i < this.lives ? 1 : 0.25; c.drawImage(this.spr.hero.img, W - 16 - i * 14, 1, 12, 12); }
      c.globalAlpha = 1;
      if (this.power > 0) text(c, "x3", 160, 4, S.accent);
      if (this.auto && this.state === "play") text(c, "AUTO", 180, 4, "#f472b6");
    }
  }

  Arcade.bakePreview = function (sp, size = 48) {
    const b = bake(sp), c = document.createElement("canvas"); c.width = c.height = size;
    const g = c.getContext("2d"); g.imageSmoothingEnabled = false; g.drawImage(b.img, 0, 0, size, size); return c;
  };
  Arcade.validHex = (s) => HEX.test(s || "");
  window.Arcade = Arcade;
})();
