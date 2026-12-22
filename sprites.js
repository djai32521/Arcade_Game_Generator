/* 12×12 픽셀 스프라이트 라이브러리 + 샘플 게임기 + 오프라인(키 없는) 생성기
 * 문자: "." 투명, "1" 본색, "2" 외곽선/어두운색, "3" 포인트색 */
window.SPRITES = {
  cat: { colors: ["#f59e0b", "#3b2410", "#fef3c7"], rows: [
    "............", ".2........2.", ".22......22.", ".212....212.", ".2122222212.", ".2111111112.",
    ".2131111312.", ".2111221112.", "..21111112..", "..21111112..", "..2112.112..", "..222..222.."] },
  penguin: { colors: ["#f8fafc", "#1e293b", "#f97316"], rows: [
    "....2222....", "...222222...", "..22122122..", "..22233222..", "..21111112..", ".2211111122.",
    ".2211111122.", ".2211111122.", "..21111112..", "..21111112..", "...222222...", "...33..33..."] },
  octopus: { colors: ["#f472b6", "#701a45", "#ffffff"], rows: [
    "....2222....", "..22111122..", ".2111111112.", ".2113113112.", ".2113113112.", ".2111111112.",
    ".2111111112.", "..21111112..", ".2121111212.", ".21.2112.12.", ".2..2..2..2.", "2..2....2..2"] },
  robot: { colors: ["#cbd5e1", "#334155", "#22d3ee"], rows: [
    ".....33.....", ".....22.....", "..22222222..", "..21111112..", "..21311312..", "..21111112..",
    "..21222212..", "..22222222..", ".2211111122.", ".2.211112.2.", "...211112...", "...22..22..."] },
  wizard: { colors: ["#8b5cf6", "#2e1065", "#fde68a"], rows: [
    ".....2......", "....212.....", "....2112....", "...213112...", "..22111122..", "....3333....",
    "....3232....", "...213312...", "..21111112..", "..21131112..", "..21111112..", "..22222222.."] },
  frog: { colors: ["#4ade80", "#14532d", "#ffffff"], rows: [
    "............", "..33....33..", ".3223..3223.", ".2112222112.", ".2111111112.", "211111111112",
    "212111111212", ".2122222212.", ".2111111112.", "..21111112..", ".221.22.122.", ".22......22."] },
  ship: { colors: ["#e2e8f0", "#1e3a8a", "#ef4444"], rows: [
    ".....22.....", "....2112....", "....2112....", "...211112...", "...213312...", "...211112...",
    "..22111122..", ".2212112122.", "221211112122", "22.211112.22", "....3333....", ".....33....."] },
  slime: { colors: ["#22c55e", "#14532d", "#ffffff"], rows: [
    "............", "............", "............", ".....22.....", "....2112....", "...211112...",
    "..21311312..", "..21111112..", ".2111111112.", ".2112222112.", ".2111111112.", "..22222222.."] },
  bat: { colors: ["#7c3aed", "#1e1b4b", "#f43f5e"], rows: [
    "............", "............", "...2....2...", "...22..22...", "2..211112..2", "22.231132.22",
    "212211112212", "211121121112", "2111.22.1112", "21.2....2.12", "2..........2", "............"] },
  ghost: { colors: ["#e0e7ff", "#3730a3", "#1d4ed8"], rows: [
    "....2222....", "..22111122..", ".2111111112.", ".2113113112.", ".2113113112.", ".2111111112.",
    ".2111221112.", ".2111111112.", ".2111111112.", ".2111111112.", ".2121121212.", ".2.22..22.2."] },
  jelly: { colors: ["#f0abfc", "#86198f", "#ffffff"], rows: [
    "....2222....", "..22111122..", ".2131111112.", ".2311111112.", ".2111111112.", ".2222222222.",
    "..2.2..2.2..", "..2.2..2.2..", "...2.2..2.2.", "..2.2..2.2..", "...2..2..2..", "............"] },
  asteroid: { colors: ["#a8a29e", "#44403c", "#e7e5e4"], rows: [
    "....22222...", "..221131122.", ".21111111112", ".21221111312", "211221111112", "211111112112",
    "213111122112", "211111122112", ".21111111112", ".22113111122", "..222111122.", "....22222..."] },
  vacuum: { colors: ["#94a3b8", "#1e293b", "#ef4444"], rows: [
    "............", "............", "............", "............", "....3333....", "..22222222..",
    ".2111111112.", "211113311112", "211111111112", "222222222222", ".22......22.", "............"] },
  fish: { colors: ["#fb923c", "#7c2d12", "#ffffff"], rows: [
    "............", "............", "............", "...22222..2.", "..2111112.22", ".23111111212",
    ".21111111112", ".21111111212", "..2111112.22", "...22222..2.", "............", "............"] },
  star: { colors: ["#facc15", "#a16207", "#ffffff"], rows: [
    ".....22.....", ".....22.....", "....2112....", "....2112....", "222221122222", "211111111112",
    ".2113113112.", "..21111112..", "..21122112..", ".2112..2112.", ".212....212.", ".22......22."] },
  gem: { colors: ["#22d3ee", "#164e63", "#ffffff"], rows: [
    "............", "............", "...222222...", "..21311112..", ".2131111112.", "222222222222",
    ".2111111112.", "..21111112..", "...211112...", "....2112....", ".....22.....", "............"] },
  coin: { colors: ["#fbbf24", "#92400e", "#fffbeb"], rows: [
    "............", "....2222....", "..22111122..", ".2131111112.", ".2311221112.", ".2311221112.",
    ".2111221112.", ".2111221112.", ".2111111112.", "..22111122..", "....2222....", "............"] },
  heart: { colors: ["#ef4444", "#7f1d1d", "#ffffff"], rows: [
    "............", ".222....222.", "21312..21112", "213112211112", "211111111112", "211111111112",
    ".2111111112.", "..21111112..", "...211112...", "....2112....", ".....22.....", "............"] },
};

window.WORLDS = {
  space:  { sky: ["#050816", "#1e1b4b"], layer: "#312e81", ground: "#475569", accent: "#a78bfa", enemy: "asteroid", item: "star" },
  forest: { sky: ["#0c4a6e", "#a7f3d0"], layer: "#166534", ground: "#78350f", accent: "#4ade80", enemy: "slime", item: "coin" },
  ocean:  { sky: ["#082f49", "#0e7490"], layer: "#155e75", ground: "#a16207", accent: "#22d3ee", enemy: "jelly", item: "gem" },
  city:   { sky: ["#1e0b3a", "#db2777"], layer: "#3b0764", ground: "#1f2937", accent: "#f472b6", enemy: "vacuum", item: "fish" },
  lava:   { sky: ["#1c0a00", "#b91c1c"], layer: "#450a0a", ground: "#292524", accent: "#fb923c", enemy: "bat", item: "gem" },
  snow:   { sky: ["#1e3a8a", "#bfdbfe"], layer: "#e0f2fe", ground: "#f8fafc", accent: "#93c5fd", enemy: "ghost", item: "heart" },
};

// 키워드 → 스프라이트/월드 (한국어·영어)
window.KEYWORDS = {
  hero: [["cat", /고양이|냥|cat|kitty/i], ["penguin", /펭귄|새|penguin|bird/i], ["octopus", /문어|오징어|octopus|squid/i],
    ["robot", /로봇|기계|안드로이드|robot|android|mech/i], ["wizard", /마법|마녀|위저드|wizard|witch|mage/i],
    ["frog", /개구리|두꺼비|frog|toad/i], ["ship", /우주선|로켓|비행기|전투기|ship|rocket|plane|jet/i]],
  enemy: [["vacuum", /청소기|vacuum|드론|drone/i], ["slime", /슬라임|젤리|slime|goo/i], ["ghost", /유령|귀신|ghost|spirit/i],
    ["jelly", /해파리|jelly/i], ["asteroid", /운석|돌|바위|소행성|asteroid|rock|meteor/i], ["bat", /박쥐|bat|vampire/i]],
  world: [["space", /우주|은하|별|행성|space|galaxy|planet|star/i], ["ocean", /바다|해저|물|ocean|sea|underwater/i],
    ["city", /도시|네온|거리|city|neon|street/i], ["lava", /용암|화산|불|lava|volcano|fire/i],
    ["snow", /눈|얼음|겨울|빙하|snow|ice|winter/i], ["forest", /숲|정글|나무|forest|jungle|wood/i]],
};

// 미리 만들어 둔 샘플 게임기 3대 (한·영 문구 포함)
window.PRESETS = [
  {
    id: "preset-neon-cat", source: "preset", genre: "runner", world: "city",
    title: { ko: "네온 고양이 기사", en: "NEON CAT KNIGHT" },
    tagline: { ko: "로봇 청소기 군단을 뛰어넘어 생선을 지켜라!", en: "Leap the vacuum legion, save the fish!" },
    heroName: { ko: "냥기사 모모", en: "Sir Momo" }, enemyName: { ko: "로봇 청소기", en: "Robo-Vac" }, itemName: { ko: "황금 생선", en: "Gold Fish" },
    intro: { ko: ["자정의 네온 시티.", "로봇 청소기 군단이 생선 창고를 털었다!", "냥기사 모모, 출동!"], en: ["Midnight in Neon City.", "The Robo-Vac legion raided the fish vault!", "Sir Momo, go!"] },
    stages: { ko: ["골목 시장", "전광판 옥상", "청소기 본부"], en: ["Back Alley", "Billboard Roof", "Vac HQ"] },
    winLine: { ko: "생선 창고 탈환! 오늘 밤 츄르는 무제한!", en: "Vault reclaimed! Unlimited treats tonight!" },
    loseLines: { ko: ["빨려 들어갔다… 먼지 봉투 속에서 다음을 기약한다.", "점프 타이밍이 반 박자 늦었어!", "청소기는 절대 자지 않는다."], en: ["Sucked up... see you from the dust bag.", "Jumped half a beat too late!", "The vacuums never sleep."] },
    speed: 3, goal: 10, sky: ["#1e0b3a", "#db2777"], layer: "#3b0764", ground: "#1f2937", accent: "#f472b6",
    hero: { colors: ["#fbbf24", "#3b2410", "#22d3ee"], rows: window.SPRITES.cat.rows },
    enemy: { colors: ["#94a3b8", "#1e293b", "#f43f5e"], rows: window.SPRITES.vacuum.rows },
    item: { colors: ["#fde047", "#a16207", "#ffffff"], rows: window.SPRITES.fish.rows },
  },
  {
    id: "preset-penguin-patrol", source: "preset", genre: "shooter", world: "space",
    title: { ko: "펭귄 우주 순찰대", en: "PENGUIN SPACE PATROL" },
    tagline: { ko: "얼음 행성을 노리는 운석 떼를 격추하라!", en: "Blast the meteors heading for Ice Planet!" },
    heroName: { ko: "펭 대위", en: "Captain Peng" }, enemyName: { ko: "불꽃 운석", en: "Fire Meteor" }, itemName: { ko: "별 조각", en: "Star Shard" },
    intro: { ko: ["얼음 행성 경보 발령!", "운석 폭풍이 다가온다.", "펭 대위, 순찰선 발진!"], en: ["Ice Planet alert!", "A meteor storm approaches.", "Captain Peng, launch!"] },
    stages: { ko: ["궤도 정거장", "소행성대", "폭풍의 눈"], en: ["Orbit Station", "Asteroid Belt", "Eye of the Storm"] },
    winLine: { ko: "얼음 행성 수호 완료! 생선 통조림 훈장 수여!", en: "Ice Planet saved! Sardine medal awarded!" },
    loseLines: { ko: ["순찰선 대파… 수리비는 월급에서 공제.", "별 조각을 먹으면 3연발이 된다고!", "운석은 정면으로 받지 말 것."], en: ["Ship wrecked... repairs come out of your pay.", "Grab star shards for triple shot!", "Never tank a meteor head-on."] },
    speed: 3, goal: 14, sky: ["#050816", "#1e1b4b"], layer: "#312e81", ground: "#475569", accent: "#a78bfa",
    hero: { colors: ["#f8fafc", "#1e293b", "#f97316"], rows: window.SPRITES.penguin.rows },
    enemy: { colors: ["#fb923c", "#7c2d12", "#fde68a"], rows: window.SPRITES.asteroid.rows },
    item: { colors: ["#facc15", "#a16207", "#ffffff"], rows: window.SPRITES.star.rows },
  },
  {
    id: "preset-octo-courier", source: "preset", genre: "collector", world: "ocean",
    title: { ko: "해저 문어 배달부", en: "DEEP SEA OCTO COURIER" },
    tagline: { ko: "해파리를 피해 진주를 모아 배달하라!", en: "Dodge the jellies, deliver the pearls!" },
    heroName: { ko: "문어 오토", en: "Otto" }, enemyName: { ko: "전기 해파리", en: "Zap Jelly" }, itemName: { ko: "푸른 진주", en: "Blue Pearl" },
    intro: { ko: ["산호초 우체국 개점 시간.", "진주 주문이 밀려 있다.", "오토, 여덟 다리로 달려!"], en: ["Coral post office is open.", "Pearl orders are piling up.", "Otto, run on all eight!"] },
    stages: { ko: ["산호 정원", "난파선 골목", "심해 협곡"], en: ["Coral Garden", "Shipwreck Lane", "Abyss Canyon"] },
    winLine: { ko: "배달 완료! 바다 최고의 배달부 등극!", en: "All delivered! Best courier in the sea!" },
    loseLines: { ko: ["찌릿! 해파리에게 감전됐다.", "구석에 몰리면 끝장이야.", "진주보다 생명이 먼저!"], en: ["Zzzap! Jelly got you.", "Never get cornered.", "Life before pearls!"] },
    speed: 3, goal: 8, sky: ["#082f49", "#0e7490"], layer: "#155e75", ground: "#0c4a6e", accent: "#22d3ee",
    hero: { colors: ["#f472b6", "#701a45", "#ffffff"], rows: window.SPRITES.octopus.rows },
    enemy: { colors: ["#f0abfc", "#86198f", "#ffffff"], rows: window.SPRITES.jelly.rows },
    item: { colors: ["#22d3ee", "#164e63", "#ffffff"], rows: window.SPRITES.gem.rows },
  },
];

// API 키가 없을 때: 답변 키워드로 라이브러리 스프라이트를 조합하는 오프라인 생성기
window.localGenerate = function (ans, lang) {
  const pick = (list, text, dflt) => (list.find(([, re]) => re.test(text)) || [dflt])[0];
  const world = pick(KEYWORDS.world, ans.world, "forest");
  const W = WORLDS[world];
  const heroK = pick(KEYWORDS.hero, ans.hero, ans.genre === "shooter" ? "ship" : "cat");
  const enemyK = pick(KEYWORDS.enemy, ans.villain, W.enemy);
  const itemK = heroK === "cat" ? "fish" : W.item;
  const H = (s) => (s || "").trim().slice(0, 18);
  const ko = lang === "ko";
  const hero = H(ans.hero) || (ko ? "주인공" : "Hero"), foe = H(ans.villain) || (ko ? "악당" : "Villain"), place = H(ans.world) || (ko ? "미지의 세계" : "Unknown Land");
  const verb = { runner: ko ? "대질주" : "DASH", shooter: ko ? "대작전" : "STRIKE", collector: ko ? "대탈출" : "ESCAPE" }[ans.genre];
  const itemName = { fish: ko ? "생선" : "Fish", star: ko ? "별 조각" : "Star", gem: ko ? "보석" : "Gem", coin: ko ? "금화" : "Coin", heart: ko ? "하트" : "Heart" }[itemK];
  const S = (k) => ({ colors: SPRITES[k].colors.slice(), rows: SPRITES[k].rows.slice() });
  return {
    source: "local", genre: ans.genre, world,
    title: ko ? `${hero}의 ${verb}` : `${hero.toUpperCase()} ${verb}`,
    tagline: ko ? `${place}에서 ${foe}을(를) 피해 ${itemName}을(를) 모아라!` : `Collect ${itemName}s and beat ${foe} in ${place}!`,
    heroName: hero, enemyName: foe, itemName,
    intro: ko ? [`여기는 ${place}.`, `${foe}이(가) 나타났다!`, `${hero}, 출동!`] : [`Welcome to ${place}.`, `${foe} appeared!`, `${hero}, go!`],
    stages: ko ? ["입구", "한가운데", "최종 관문"] : ["Gate", "Heartland", "Final Gate"],
    winLine: ko ? `${place}에 평화가 찾아왔다!` : `Peace returns to ${place}!`,
    loseLines: ko ? [`${foe}에게 당했다…`, "다음엔 더 침착하게!", "동전 하나 더 넣어 볼까?"] : [`${foe} got you...`, "Stay calm next time!", "Insert another coin?"],
    speed: 3, goal: ans.genre === "shooter" ? 14 : ans.genre === "collector" ? 8 : 10,
    sky: W.sky.slice(), layer: W.layer, ground: W.ground, accent: W.accent,
    hero: S(heroK), enemy: S(enemyK), item: S(itemK),
  };
};
