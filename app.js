/* AI 아케이드 게임 생성기 — Google AI Studio(Gemini API)로 질문 4개 → 픽셀 게임 설계 → 3D 오락기에서 플레이
 * 서버 없이 브라우저에서 Gemini REST API를 직접 호출합니다. */
const $ = (s) => document.querySelector(s);
const API = "https://generativelanguage.googleapis.com/v1beta/models/";
const GENRES = ["runner", "shooter", "collector"], WORLD_KEYS = ["space", "forest", "ocean", "city", "lava", "snow"];
const qs = new URLSearchParams(location.search);

const state = {
  lang: qs.get("lang") || localStorage.getItem("aag.lang") || "ko",
  key: localStorage.getItem("aag.key") || "",
  model: localStorage.getItem("aag.model") || "gemini-2.5-flash",
  library: JSON.parse(localStorage.getItem("aag.library") || "[]"),
  scores: JSON.parse(localStorage.getItem("aag.scores") || "{}"),
  spec: null, last: null, flat: false, busy: false,
};
const t = (k) => I18N[state.lang][k] ?? k;
const tx = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v[state.lang] ?? v.ko : v);
const esc = (s = "") => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const saveLib = () => localStorage.setItem("aag.library", JSON.stringify(state.library.slice(0, 12)));
function toast(msg) { const el = $("#toast"); el.textContent = msg; el.classList.add("on"); clearTimeout(toast.h); toast.h = setTimeout(() => el.classList.remove("on"), 2800); }

/* ---------- Gemini 호출 ---------- */
const SPRITE = {
  type: "OBJECT",
  properties: {
    colors: { type: "ARRAY", items: { type: "STRING" }, description: "3 hex colors: [main, dark outline, highlight]" },
    rows: { type: "ARRAY", items: { type: "STRING" }, description: "exactly 12 strings of exactly 12 chars from . 1 2 3" },
  },
  required: ["colors", "rows"],
};
const GAME_SCHEMA = {
  type: "OBJECT",
  properties: {
    title: { type: "STRING" }, tagline: { type: "STRING" },
    heroName: { type: "STRING" }, enemyName: { type: "STRING" }, itemName: { type: "STRING" },
    genre: { type: "STRING", enum: GENRES }, world: { type: "STRING", enum: WORLD_KEYS },
    sky: { type: "ARRAY", items: { type: "STRING" }, description: "2 hex colors, top→bottom" },
    layer: { type: "STRING" }, ground: { type: "STRING" }, accent: { type: "STRING" },
    hero: SPRITE, enemy: SPRITE, item: SPRITE,
    intro: { type: "ARRAY", items: { type: "STRING" } }, stages: { type: "ARRAY", items: { type: "STRING" } },
    winLine: { type: "STRING" }, loseLines: { type: "ARRAY", items: { type: "STRING" } },
    speed: { type: "INTEGER" }, goal: { type: "INTEGER" },
  },
  required: ["title", "tagline", "heroName", "enemyName", "itemName", "genre", "world", "sky", "layer", "ground", "accent", "hero", "enemy", "item", "intro", "stages", "winLine", "loseLines", "speed", "goal"],
};

async function gemini(parts, schema, temperature = 0.9) {
  if (!state.key) throw new Error("no key");
  const body = { contents: [{ role: "user", parts }], generationConfig: { temperature } };
  if (schema) Object.assign(body.generationConfig, { responseMimeType: "application/json", responseSchema: schema });
  const r = await fetch(API + encodeURIComponent(state.model) + ":generateContent", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": state.key },
    body: JSON.stringify(body),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error?.message || r.statusText);
  const text = j.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "";
  return schema ? JSON.parse(text) : text;
}

function designPrompt(a) {
  return `You are a retro arcade game designer. Design a tiny pixel-art arcade game from the player's 4 answers.
Answers — hero: "${a.hero}", world: "${a.world}", play style: "${a.genre}", villain/obstacle: "${a.villain}".
Rules:
- Write every text field in ${t("lang")}. title: catchy, max 18 characters. tagline: one line mission. intro: 3 short story lines (max 28 chars each). stages: 3 stage names. winLine: 1 line. loseLines: 3 witty game-over lines.
- genre must be "${a.genre}". world: the closest background of space, forest, ocean, city, lava, snow.
- Colors are #rrggbb. sky = [top, bottom] gradient; layer = far silhouettes; ground = floor; accent = bright HUD/bullet color. Keep sprites readable on the sky.
- hero, enemy, item are 12x12 pixel sprites: rows = exactly 12 strings, each exactly 12 characters, using only "." transparent, "1" main color, "2" dark outline, "3" highlight/eyes. colors = [main, outline, highlight]. Front-facing, bold silhouette outlined with "2", centered, cute, clearly recognizable as the hero / villain / collectible item.
  Example (a cat):
  "............",".2........2.",".22......22.",".212....212.",".2122222212.",".2111111112.",
  ".2131111312.",".2111221112.","..21111112..","..21111112..","..2112.112..","..222..222.."
- speed: 1 (easy) to 5 (hard). goal: 6-16 (${a.genre === "shooter" ? "enemies to defeat" : "items to collect"} per stage).`;
}

const HEXRE = /^#[0-9a-f]{6}$/i;
function normSprite(sp, fallbackKey) {
  const fb = SPRITES[fallbackKey];
  if (!sp || !Array.isArray(sp.rows)) return { colors: fb.colors.slice(), rows: fb.rows.slice() };
  const rows = Array.from({ length: 12 }, (_, i) => {
    const r = String(sp.rows[i] || "").replace(/[^.123]/g, ".");
    return (r + "............").slice(0, 12);
  });
  const filled = rows.join("").replace(/\./g, "").length;
  const colors = [0, 1, 2].map((i) => (HEXRE.test(sp.colors?.[i]) ? sp.colors[i] : fb.colors[i]));
  return filled < 14 ? { colors, rows: fb.rows.slice() } : { colors, rows };
}
function normalize(raw, a) {
  const W = WORLDS[WORLD_KEYS.includes(raw.world) ? raw.world : "forest"];
  const str = (v, d, n = 40) => String(v || d).trim().slice(0, n);
  const arr = (v, n, d) => { const x = (Array.isArray(v) ? v : []).map((s) => str(s, "", 60)).filter(Boolean); while (x.length < n) x.push(d[x.length] || d[0]); return x.slice(0, n); };
  const hex = (v, d) => (HEXRE.test(v) ? v : d);
  const fbHero = a.genre === "shooter" ? "ship" : "cat";
  return {
    id: crypto.randomUUID(), source: "gemini", created: Date.now(), answers: a,
    genre: GENRES.includes(a.genre) ? a.genre : "runner", world: WORLD_KEYS.includes(raw.world) ? raw.world : "forest",
    title: str(raw.title, a.hero, 24), tagline: str(raw.tagline, "", 80),
    heroName: str(raw.heroName, a.hero), enemyName: str(raw.enemyName, a.villain), itemName: str(raw.itemName, "★"),
    intro: arr(raw.intro, 3, ["…"]), stages: arr(raw.stages, 3, ["1", "2", "3"]), winLine: str(raw.winLine, "", 80), loseLines: arr(raw.loseLines, 3, ["GAME OVER"]),
    speed: Math.max(1, Math.min(5, Math.round(raw.speed) || 3)), goal: Math.max(5, Math.min(18, Math.round(raw.goal) || 10)),
    sky: [hex(raw.sky?.[0], W.sky[0]), hex(raw.sky?.[1], W.sky[1])], layer: hex(raw.layer, W.layer), ground: hex(raw.ground, W.ground), accent: hex(raw.accent, W.accent),
    hero: normSprite(raw.hero, fbHero), enemy: normSprite(raw.enemy, W.enemy), item: normSprite(raw.item, W.item),
  };
}

function answers() {
  return { hero: $("#aHero").value.trim(), world: $("#aWorld").value.trim(), villain: $("#aVillain").value.trim(), genre: document.querySelector("input[name=genre]:checked").value };
}

async function generate() {
  const a = answers();
  if (!a.hero || !a.world || !a.villain) return toast(t("needAns"));
  if (state.busy) return;
  let spec;
  if (state.key) {
    state.busy = true; $("#genBtn").disabled = true; $("#status").className = "status busy"; $("#status").textContent = t("generating");
    try { spec = normalize(await gemini([{ text: designPrompt(a) }], GAME_SCHEMA), a); $("#status").textContent = ""; }
    catch (e) { $("#status").className = "status err"; $("#status").textContent = `${t("fail")}: ${e.message}`; return; }
    finally { state.busy = false; $("#genBtn").disabled = false; }
  } else {
    spec = { ...localGenerate(a, state.lang), id: crypto.randomUUID(), created: Date.now(), answers: a };
    $("#status").className = "status note"; $("#status").textContent = t("localNote");
  }
  state.library.unshift(spec); saveLib();
  loadSpec(spec); toast(t("made"));
  if (innerWidth < 900) $("#stage").scrollIntoView({ behavior: "smooth", block: "start" });
}

/* ---------- AI 해설 ---------- */
async function commentary() {
  const r = state.last, S = state.spec, box = $("#comment");
  if (!r || !S) { box.textContent = t("commentEmpty"); return; }
  const lose = tx(S.loseLines) || [];
  if (!state.key) {
    const L = state.lang === "ko";
    const tip = { runner: L ? "장애물이 가까워질 때 한 박자 늦게 점프하고, 공중에서 한 번 더 점프(2단 점프)로 높은 아이템을 노리세요." : "Jump half a beat later than you think and use the double jump for high items.",
      shooter: L ? "별 조각(아이템)을 먹으면 6초간 3연발! 적 바로 밑에 오래 머물지 마세요." : "Items give 6 seconds of triple shot. Don't linger right under enemies.",
      collector: L ? "화면 구석은 함정입니다. 가운데를 넓게 돌며 아이템을 모으세요." : "Corners are traps. Circle through the middle while collecting." }[S.genre];
    const line = r.win ? tx(S.winLine) : lose[r.score % lose.length];
    box.classList.remove("muted");
    box.innerHTML = esc(L
      ? `“${tx(S.title)}”! ${tx(S.heroName)}, 스테이지 ${r.stage}까지 진출해 ${r.score.toLocaleString()}점을 기록합니다! ${line} 공략 팁 — ${tip}`
      : `“${tx(S.title)}”! ${tx(S.heroName)} reaches stage ${r.stage} with ${r.score.toLocaleString()} points! ${line} Pro tip — ${tip}`) + `<br><small class="muted">${t("offlineNote")}</small>`;
    return;
  }
  box.classList.add("muted"); box.textContent = t("commentThinking");
  try {
    const text = await gemini([{ text: `You are a hyped 1980s arcade announcer. Call this run in ${t("lang")}, plain text, no markdown, 3 short sentences: a dramatic highlight, what decided the run, and one concrete tip for this game type.
Game: ${JSON.stringify({ title: tx(S.title), hero: tx(S.heroName), villain: tx(S.enemyName), item: tx(S.itemName), genre: S.genre, stages: tx(S.stages) })}
Result: ${JSON.stringify({ ...r, cause: r.win ? "cleared all 3 stages" : "ran out of lives" })}` }], null, 1);
    box.classList.remove("muted"); box.innerHTML = esc(text).replace(/\n/g, "<br>");
  } catch (e) { box.textContent = `${t("fail")}: ${e.message}`; }
}

/* ---------- 오락기 ---------- */
const arcade = new Arcade($("#game"), {
  onState: (s, d) => overlay(s, d),
  onEnd: (r) => { state.last = r; recordScore(r.score); renderScores(); $("#commentBtn").classList.add("pulse"); },
});
arcade.auto = qs.has("auto");

function overlay(s, d) {
  const S = state.spec, ov = $("#ov");
  ov.className = "ov " + s;
  const hi = (state.scores[S?.id] || [])[0]?.s || 0;
  if (s === "attract") ov.innerHTML = `<div class="ovTop"><h2>${esc(tx(S.title))}</h2><p>${esc(tx(S.tagline))}</p></div><div class="ovBot"><span class="blink">${t("pressStart")}</span><small>HI ${String(hi).padStart(6, "0")}</small></div>`;
  else if (s === "intro") ov.innerHTML = `<div class="ovMid">${tx(S.intro).map((l, i) => `<p style="--d:${i * 0.9}s">${esc(l)}</p>`).join("")}<b style="--d:2.9s">STAGE 1 · ${esc(tx(S.stages)[0])}</b></div><div class="ovBot"><small>${t("skip")}</small></div>`;
  else if (s === "clear") ov.innerHTML = `<div class="ovMid"><h2>${t("stageClear")}</h2><p>${t("next")} · STAGE ${d.stage + 1} · ${esc(tx(S.stages)[d.stage] || "")}</p></div>`;
  else if (s === "over" || s === "win") {
    const lose = tx(S.loseLines); const line = s === "win" ? tx(S.winLine) : lose[d.score % lose.length];
    const rec = d.score > 0 && d.score >= hi;
    ov.innerHTML = `<div class="ovMid"><h2>${s === "win" ? t("allClear") : t("gameOver")}</h2><p class="big">${t("score")} ${d.score.toLocaleString()}${rec ? ` · <em>${t("newHi")}</em>` : ""}</p><p>${esc(line)}</p></div><div class="ovBot"><span class="blink">${t("again")}</span></div>`;
  } else ov.innerHTML = "";
}

function recordScore(sc) {
  const id = state.spec.id, list = state.scores[id] || [];
  list.push({ s: sc, d: new Date().toISOString().slice(0, 10) }); list.sort((a, b) => b.s - a.s);
  state.scores[id] = list.slice(0, 5); localStorage.setItem("aag.scores", JSON.stringify(state.scores));
}
function renderScores() {
  const list = state.scores[state.spec?.id] || [];
  $("#scores").innerHTML = list.length ? list.map((x, i) => `<li><b>${["🥇", "🥈", "🥉", "4", "5"][i]}</b><span>${x.s.toLocaleString()}</span><small>${x.d}</small></li>`).join("") : `<li class="muted">${t("noScore")}</li>`;
}

function loadSpec(spec) {
  state.spec = spec; state.last = null;
  arcade.load(spec);
  $("#marquee").textContent = tx(spec.title);
  document.documentElement.style.setProperty("--acc2", spec.accent);
  $("#cab").style.setProperty("--art", spec.accent); $("#cab").style.setProperty("--art2", spec.sky[1]);
  localStorage.setItem("aag.current", spec.id);
  $("#comment").classList.add("muted"); $("#comment").textContent = t("commentEmpty"); $("#commentBtn").classList.remove("pulse");
  renderInfo(); renderScores(); renderShelves();
}

function spriteCard(sp, label, name) {
  const c = Arcade.bakePreview(sp, 72);
  const d = document.createElement("figure"); d.className = "sprite";
  d.append(c); d.insertAdjacentHTML("beforeend", `<figcaption><small>${label}</small><b>${esc(name)}</b></figcaption>`);
  return d;
}
function renderInfo() {
  const S = state.spec;
  const src = { gemini: t("srcGemini"), local: t("srcLocal"), preset: t("srcPreset") }[S.source] || "";
  $("#info").innerHTML = `<div class="infoHead"><div><span class="badge ${S.source}">${src}</span><span class="badge">${t("genres")[S.genre]}</span><span class="badge">${S.world}</span>
    <h2>${esc(tx(S.title))}</h2><p class="muted">${esc(tx(S.tagline))}</p></div><div class="sprites" id="spr"></div></div>
    <div class="grid3"><div><h4>${t("story")}</h4><ol class="story">${tx(S.intro).map((l) => `<li>${esc(l)}</li>`).join("")}</ol></div>
    <div><h4>${t("stagesH")}</h4><ol class="stagelist">${tx(S.stages).map((l, i) => `<li><b>ST${i + 1}</b> ${esc(l)}</li>`).join("")}</ol></div>
    <div><h4>Palette</h4><div class="pal">${[...S.sky, S.layer, S.ground, S.accent, ...S.hero.colors].map((c) => `<i style="background:${c}" title="${c}"></i>`).join("")}</div>
    <p class="muted small">speed ${S.speed}/5 · goal ${S.goal}</p></div></div>`;
  const spr = $("#spr");
  spr.append(spriteCard(S.hero, t("hero"), tx(S.heroName)), spriteCard(S.enemy, t("enemy"), tx(S.enemyName)), spriteCard(S.item, t("item"), tx(S.itemName)));
}

function shelfItem(spec, removable) {
  const el = document.createElement("div");
  el.className = "slot" + (state.spec?.id === spec.id ? " on" : "");
  el.style.setProperty("--a", spec.accent); el.style.setProperty("--s1", spec.sky[0]); el.style.setProperty("--s2", spec.sky[1]);
  const th = document.createElement("div"); th.className = "thumb";
  th.append(Arcade.bakePreview(spec.hero, 40), Arcade.bakePreview(spec.enemy, 28), Arcade.bakePreview(spec.item, 22));
  el.append(th);
  el.insertAdjacentHTML("beforeend", `<div class="meta"><b>${esc(tx(spec.title))}</b><small>${t("genres")[spec.genre]} · ${{ gemini: "Gemini", local: t("srcLocal"), preset: t("srcPreset") }[spec.source]}</small></div>${removable ? `<button class="x" title="${t("del")}">✕</button>` : ""}`);
  el.onclick = (e) => {
    if (e.target.classList.contains("x")) { state.library = state.library.filter((x) => x.id !== spec.id); saveLib(); renderShelves(); return; }
    loadSpec(spec); $("#stage").scrollIntoView({ behavior: "smooth", block: "center" });
  };
  return el;
}
function renderShelves() {
  $("#presets").replaceChildren(...PRESETS.map((p) => shelfItem(p, false)));
  $("#library").replaceChildren(...(state.library.length ? state.library.map((p) => shelfItem(p, true)) : []));
  if (!state.library.length) $("#library").innerHTML = `<p class="muted">${t("libraryEmpty")}</p>`;
}

/* ---------- 렌더링 / i18n ---------- */
function render() {
  document.documentElement.lang = state.lang;
  document.querySelectorAll("[data-i18n]").forEach((el) => { el.innerHTML = t(el.dataset.i18n); });
  $("#langBtn").textContent = state.lang === "ko" ? "EN" : "한국어";
  $("#aHero").placeholder = t("phHero"); $("#aWorld").placeholder = t("phWorld"); $("#aVillain").placeholder = t("phVillain");
  document.querySelectorAll(".chips").forEach((box) => {
    box.innerHTML = t(box.dataset.set).map((c) => `<button type="button" class="chip">${esc(c)}</button>`).join("");
  });
  $("#viewBtn").textContent = state.flat ? t("tilt") : t("flat");
  $("#soundBtn").textContent = (arcade.sfx.on ? "🔊 " : "🔇 ") + t("sound");
  $("#autoBtn").classList.toggle("on", arcade.auto);
  if (state.spec) { $("#marquee").textContent = tx(state.spec.title); renderInfo(); renderScores(); renderShelves(); overlay(arcade.state, arcade.stats()); }
}

function fitCab() {
  const w = $("#stage").clientWidth;
  const short = matchMedia("(orientation:landscape) and (max-height:500px)").matches; // 휴대폰 가로: 화면 부분이 한눈에 들어오게
  const k = Math.min(1, w / 440, short ? (innerHeight - 16) / 490 : 1);
  $("#stage").style.setProperty("--k", k);
  $("#stage").style.height = Math.round(700 * k) + "px";
}

/* ---------- 공유 링크 ---------- */
const b64e = (s) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const b64d = (s) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)));
function shareLink() {
  const S = state.spec; const { answers: _a, created: _c, ...slim } = S;
  const url = location.origin + location.pathname + "#g=" + b64e(JSON.stringify(slim));
  navigator.clipboard?.writeText(url).then(() => toast(t("copied")), () => prompt("URL", url));
}
function fromHash() {
  const m = location.hash.match(/#g=([\w-]+)/); if (!m) return null;
  try {
    const raw = JSON.parse(b64d(m[1]));
    if (raw.source === "preset") return PRESETS.find((p) => p.id === raw.id) || null;
    const spec = normalize({ ...raw, title: tx(raw.title), tagline: tx(raw.tagline), heroName: tx(raw.heroName), enemyName: tx(raw.enemyName), itemName: tx(raw.itemName), intro: tx(raw.intro), stages: tx(raw.stages), winLine: tx(raw.winLine), loseLines: tx(raw.loseLines) }, { genre: raw.genre, hero: "", villain: "" });
    return { ...spec, id: raw.id || spec.id, source: raw.source === "gemini" ? "gemini" : "local" };
  } catch { return null; }
}

/* ---------- 이벤트 ---------- */
function openKey() { $("#keyIn").value = state.key; $("#modelIn").value = state.model; $("#keyDlg").showModal(); }
$("#keyBtn").onclick = openKey;
$("#keySave").onclick = () => {
  state.key = $("#keyIn").value.trim(); state.model = $("#modelIn").value.trim() || "gemini-2.5-flash";
  localStorage.setItem("aag.key", state.key); localStorage.setItem("aag.model", state.model); toast(t("saved"));
};
$("#langBtn").onclick = () => { state.lang = state.lang === "ko" ? "en" : "ko"; localStorage.setItem("aag.lang", state.lang); render(); };
$("#builder").addEventListener("click", (e) => {
  if (!e.target.classList.contains("chip")) return;
  $("#" + e.target.parentElement.dataset.for).value = e.target.textContent;
});
$("#diceBtn").onclick = () => {
  const r = (a) => a[Math.floor(Math.random() * a.length)];
  $("#aHero").value = r(t("chipsHero")); $("#aWorld").value = r(t("chipsWorld")); $("#aVillain").value = r(t("chipsVillain"));
  document.querySelectorAll("input[name=genre]")[Math.floor(Math.random() * 3)].checked = true;
};
$("#genBtn").onclick = generate;
$("#commentBtn").onclick = () => { $("#commentBtn").classList.remove("pulse"); commentary(); };
$("#startBtn").onclick = () => { arcade.startOrSkip(); $("#screen").focus({ preventScroll: true }); };
$("#tStart").onclick = () => $("#startBtn").click();
$("#viewBtn").onclick = () => { state.flat = !state.flat; $("#cab").classList.toggle("flat", state.flat); render(); };
$("#soundBtn").onclick = () => { arcade.sfx.on = !arcade.sfx.on; render(); };
$("#autoBtn").onclick = () => { arcade.auto = !arcade.auto; render(); };
$("#shareBtn").onclick = shareLink;

document.querySelectorAll("[data-btn]").forEach((b) => {
  const k = b.dataset.btn;
  const down = (e) => { e.preventDefault(); b.classList.add("down"); arcade.press(k, true); if (k === "a" && ["attract", "over", "win"].includes(arcade.state)) arcade.startOrSkip(); };
  const up = () => { b.classList.remove("down"); arcade.press(k, false); };
  b.addEventListener("pointerdown", down); ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => b.addEventListener(ev, up));
});
const KEYMAP = { ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r", ArrowUp: "u", KeyW: "u", ArrowDown: "d", KeyS: "d", Space: "a", KeyZ: "a", KeyJ: "a" };
const typing = (e) => /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || $("#keyDlg").open;
addEventListener("keydown", (e) => {
  if (typing(e)) return;
  if (e.code === "Enter") { e.preventDefault(); arcade.startOrSkip(); return; }
  const k = KEYMAP[e.code];
  if (k && ["play", "intro", "clear"].includes(arcade.state)) { e.preventDefault(); if (!e.repeat) arcade.press(k, true); }
});
addEventListener("keyup", (e) => { const k = KEYMAP[e.code]; if (k) arcade.press(k, false); });
addEventListener("blur", () => Object.keys(arcade.input).forEach((k) => arcade.press(k, false)));

// 마우스 위치에 따라 오락기가 살짝 기울어짐
$("#stage").addEventListener("pointermove", (e) => {
  if (state.flat || e.pointerType !== "mouse") return;
  const r = $("#stage").getBoundingClientRect();
  $("#cab").style.setProperty("--ry", ((e.clientX - r.left) / r.width - 0.5) * -16 - 14 + "deg");
  $("#cab").style.setProperty("--rx", ((e.clientY - r.top) / r.height - 0.5) * 6 + 4 + "deg");
});
addEventListener("resize", fitCab);

/* ---------- 시작 ---------- */
render(); fitCab();
const shared = fromHash();
if (qs.has("demo")) {
  $("#aHero").value = t("chipsHero")[0]; $("#aWorld").value = t("chipsWorld")[0]; $("#aVillain").value = t("chipsVillain")[0];
  if (!state.library.length) state.library = [{ ...localGenerate({ hero: t("chipsHero")[4], world: t("chipsWorld")[5], villain: t("chipsVillain")[2], genre: "collector" }, state.lang), id: "demo-local-1", created: Date.now() }];
  toast(t("demoLoaded"));
}
const pick = qs.get("game");
const cur = shared || PRESETS.find((p) => p.id === pick) || [...PRESETS, ...state.library].find((p) => p.id === localStorage.getItem("aag.current")) || PRESETS[0];
loadSpec(cur);
if (shared) toast(t("loadedShared"));
