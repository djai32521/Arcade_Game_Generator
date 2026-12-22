# 🕹️ AI 아케이드 게임 생성기 (Arcade Game Generator)

> **Google AI Studio · Gemini API**로 만든 무료 픽셀아트 게임 생성기
> 질문 4개(주인공·세계·플레이 방식·악당)에 답하면 Gemini가 제목·스토리·12×12 픽셀 스프라이트·색 팔레트·난이도를 설계하고, 3D 오락기 화면에서 바로 플레이합니다.

**🔗 바로 플레이:** https://djai32521.github.io/Arcade_Game_Generator/
**🧪 데모 모드(API 키 불필요):** https://djai32521.github.io/Arcade_Game_Generator/?demo

![AI 아케이드 게임 생성기 화면](docs/demo_ko.png)

## 주요 기능

| 기능 | 설명 |
|---|---|
| ❓ 질문 4개 | 주인공 · 세계 · 플레이 방식(달리기·점프 / 슈팅 / 수집·탈출) · 악당. 추천 칩과 🎲 랜덤 제공 |
| 🎨 Gemini 게임 설계 | 구조화 출력(JSON 스키마)으로 제목, 스토리 3줄, 스테이지 3개, 승패 대사, 팔레트, 스프라이트 3종(주인공·악당·아이템), 속도·목표치 생성 |
| 👾 픽셀 엔진 | 256×224 캔버스, 3가지 장르, 3스테이지, 목숨 3개, 2단 점프·3연발 파워업, 6종 배경(우주·숲·바다·도시·용암·설산), WebAudio 효과음 |
| 🕹️ 3D 오락기 | CSS 3D로 만든 오락기(마키 네온, CRT 스캔라인, 조이스틱·A·START 버튼). 마우스를 따라 기울고 ‘정면 보기’ 전환 |
| 🎙️ AI 해설 | 한 판이 끝나면 Gemini가 80년대 오락실 해설자처럼 이번 판을 중계하고 공략 팁 제공 |
| 💾 게임기 보관함 | 만든 게임과 최고 점수(Top 5)를 브라우저에 저장, 공유 링크(#g=…)로 친구에게 전달 |
| 🔑 키 없이도 | 샘플 게임기 3대 + 내장 생성기(키워드 → 스프라이트 라이브러리 조합) + 오프라인 해설 |
| 🌐 한국어 / English | 기본 한국어, 상단 버튼으로 전환 (`?lang=en`) |

## 사용 방법

1. [Google AI Studio](https://aistudio.google.com/apikey)에서 **Get API key** → 무료 API 키를 발급합니다.
2. 앱 오른쪽 위 **API 키** 버튼을 눌러 키를 붙여넣고 저장합니다. (기본 모델: `gemini-2.5-flash`)
3. 질문 4개에 답하고 **🎮 게임 만들기**를 누릅니다. (10~30초)
4. 오락기의 **START**(또는 Enter)를 누르고 플레이! ← → ↑ ↓ / WASD 이동, Space·Z 점프/발사.
5. 게임이 끝나면 **해설 듣기**로 AI 중계를, **공유 링크**로 친구에게 내 게임을 보냅니다.

## 핵심 코드 — 스프라이트까지 JSON으로 받기

```js
const SPRITE = {
  type: "OBJECT",
  properties: {
    colors: { type: "ARRAY", items: { type: "STRING" } },          // [본색, 외곽선, 포인트]
    rows:   { type: "ARRAY", items: { type: "STRING" } }           // 12줄 × 12글자, ". 1 2 3"만 사용
  },
  required: ["colors", "rows"]
};
const body = {
  contents: [{ role: "user", parts: [{ text: designPrompt(answers) }] }],
  generationConfig: {
    temperature: 0.9,
    responseMimeType: "application/json",
    responseSchema: {
      type: "OBJECT",
      properties: {
        title: { type: "STRING" }, genre: { type: "STRING", enum: ["runner", "shooter", "collector"] },
        world: { type: "STRING", enum: ["space", "forest", "ocean", "city", "lava", "snow"] },
        sky: { type: "ARRAY", items: { type: "STRING" } }, accent: { type: "STRING" },
        hero: SPRITE, enemy: SPRITE, item: SPRITE,
        intro: { type: "ARRAY", items: { type: "STRING" } }, speed: { type: "INTEGER" }, goal: { type: "INTEGER" }
        // … stages, winLine, loseLines 등
      }
    }
  }
};
await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent", {
  method: "POST",
  headers: { "Content-Type": "application/json", "x-goog-api-key": API_KEY },
  body: JSON.stringify(body)
});
```

받은 스프라이트는 `normalize()`에서 12×12로 자르고, 허용 문자 외에는 투명 처리하며, 색이 잘못되었거나 픽셀이 너무 적으면 내장 라이브러리로 대체합니다. **AI 출력은 항상 검증 후 사용**하는 것이 포인트입니다.

## 로컬 실행

빌드 과정이 없는 순수 HTML/CSS/JS 앱입니다.

```bash
git clone https://github.com/djai32521/Arcade_Game_Generator.git
cd Arcade_Game_Generator
npx serve .        # 또는 python -m http.server 8080
```

## 파일 구조

```
index.html   화면 구조(질문 폼, CSS 3D 오락기) + SEO 메타태그 + JSON-LD
app.js       Gemini 호출(게임 설계·AI 해설), 검증, 보관함, 공유 링크, 입력 처리
game.js      픽셀 게임 엔진(runner/shooter/collector), 배경, HUD 픽셀 폰트, 효과음, 자동 조종
sprites.js   12×12 스프라이트 라이브러리, 월드 팔레트, 샘플 게임기 3대, 오프라인 생성기
i18n.js      한국어/영어 문구
styles.css   스타일 (반응형, CSS 3D 오락기)
```

URL 옵션: `?demo` 데모 데이터, `?lang=en` 영어, `?game=preset-penguin-patrol` 특정 샘플 열기, `?auto` 자동 플레이(시연용).

## 시리즈: Google AI Studio로 만드는 AI 앱 17선

8번째 앱입니다. 1. AI 영수증 분석기 · 2. AI 재무 리포트 탐색기 · 3. AI 낭독 동화책 메이커 · 4. CSV와 대화하기 · 5. 마법사 체스 3D · 6. 데스크 레이서 · 7. 3D 털 시뮬레이션 · **8. AI 아케이드 게임 생성기** · 9. 웹사이트 접근성·성능 점검기 · 10~17 계속 공개 예정

## 라이선스

MIT

---

### English

**AI Arcade Game Generator** — a serverless web app built with Google AI Studio (Gemini API). Answer four questions (hero, world, play style, villain) and Gemini designs a tiny pixel-art game as structured JSON — title, story, stages, palette and three 12×12 sprites — which you play right away on a CSS 3D arcade cabinet (runner, shooter or collector). After each run Gemini commentates like an 80s arcade announcer. Works without a key via three sample cabinets and a built-in keyword generator. Korean by default, English via the top-right toggle. Your API key and games stay in your browser.
