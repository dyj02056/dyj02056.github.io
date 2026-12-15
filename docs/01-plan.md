# 정성원 포트폴리오 "타자기 원고" Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 이력서 v4.5를 "종이 위 타자기 원고" 콘셉트의 정적 포트폴리오(메인 1장 + 프로젝트 상세 7장)로 만든다. 클릭·스크롤에 반응하는 손맛 연출이 많고 글자가 크며 이력서 이미지를 적극 사용한다.

**Architecture:** Astro 7 정적 출력. 콘텐츠는 콘텐츠 컬렉션(`src/content/projects/*.md`)과 타입 데이터(`src/data/resume.ts`)에 두고, 화면은 작은 `.astro` 컴포넌트로 조립한다. 브라우저 동작(펼침·등장·타자·확대·움직임 끄기)은 프레임워크 없는 TS 모듈(`src/lib/*.ts`)로, 페이지 전환은 Astro `<ClientRouter />`(View Transitions)로 한다.

**Tech Stack:** Astro 7.5 · TypeScript · CSS · GSAP 3.15(필요한 곳만) · Vitest 5 + jsdom + @vitest/coverage-v8 · Playwright 1.66 · @fontsource(courier-prime, nanum-gothic-coding, nanum-myeongjo, nanum-pen-script, 모두 OFL-1.1) · Python pymupdf(에셋 추출 스크립트, 1회성)

**Spec:** `docs/01-prd.md` (승인 2026-12-15), `docs/01-tech-stack.md`. 원문 텍스트: `C:\Users\dyj02\AppData\Local\Temp\claude\s\974800251139\scratchpad\resume.txt`, 원본 PDF: `C:\Users\dyj02\OneDrive\바탕 화면\개인\취업\개발자_이력서_정성원_v4.5.pdf`.

## Global Constraints

- 사이트 주소 `https://dyj02056.github.io/` → `astro.config.mjs`의 `site: "https://dyj02056.github.io"`, `base: "/"`, `trailingSlash: "always"`.
- 공개 연락처는 `dyj02056@gmail.com`, `https://github.com/dyj02056` 만.
- 금지 문자열(전화번호·생년월일·주소·병역·팀원 실명·판매 가격·판매 플랫폼·현장 동네 이름)은 **원문을 저장소에 커밋하지 않는다.** 목록은 gitignore된 `.privacy-blocklist`(UTF-8, 한 줄에 하나)나 환경변수 `PRIVACY_BLOCKLIST`(줄바꿈 구분)에서만 읽는다. 워크트리에는 이미 `.privacy-blocklist`가 있다. 테스트·스크립트·문서에 원문을 적지 말 것.
- 일반화 규칙: wifi_traffic 화면 담당 팀원 실명 → "팀원", 크몽 등록·가격 → "외부 플랫폼에 서비스로 등록"(링크·가격 없음), 현장 확인 장소 → "대전 시내 정류장 4곳". 생년월일·전화·주소·병역은 어디에도 쓰지 않음. 증명사진(PDF 1쪽 이미지)은 사용 금지.
- 사실·수치는 원문 그대로. 지어내지 않는다.
- 색은 토큰 6개만: `--desk:#3a332c` `--paper:#f4ecd8` `--ink:#2b2622` `--red:#b23a2a` `--hl:#f2c94c` `--mute:#8a7d6b` (+ 종이 경계선 `--line:#d6c8ac`).
- 글자: 데스크톱 본문 20px·line-height 1.85, 이름(h1) 72px, 섹션 제목 26px 이상, 메모지 제목 22px, 메모지 본문 18px, 어떤 글자도 16px 미만 금지. 모바일(≤640px) 본문 18px, h1 48px. 종이 최대 폭 1000px.
- 글꼴 스택: 본문·명령어 `"Courier Prime","Nanum Gothic Coding",monospace`, 제목 `"Nanum Myeongjo",serif`, 손글씨 `"Nanum Pen Script",cursive`. CDN 금지(@fontsource는 번들 포함이므로 허용).
- 반목표: 보라/파랑 그라데이션, 유리 효과, 이모지 아이콘, 가운데 정렬 "Hi, I'm" 히어로, 검은 배경 초록 글씨 금지. 스크롤 납치 금지. 타이핑 연출은 첫 화면 `whoami`와 이름에만.
- `prefers-reduced-motion: reduce` 또는 움직임 끄기(`localStorage["motion"]="off"` → `<html data-motion="off">`)이면 모든 애니메이션·트랜지션 없이 최종 상태.
- 섹션 토글은 `<button aria-expanded aria-controls>`, 키보드 Enter/Space로 동작.
- 메모지 회전각은 `tiltFor(index)` 결정적 값(−2°~+2°).

## Review Focus

1. **JS가 늦게 오거나 실패할 때** — 접힌 섹션 내용은 HTML에 존재해야 하고(`hidden` 아님, 높이 0 + `inert`), JS 실패 시에도 `<noscript>` 스타일로 전부 펼쳐 보인다. → Task 4 E2E `javaScriptEnabled:false`에서 섹션 본문 텍스트 보임.
2. **View Transitions로 상세↔메인 왕복 후 스크립트 재초기화** — ClientRouter 전환 후 섹션 토글·등장 연출이 다시 붙어야 한다(`astro:page-load`에서 init). → Task 6 E2E: 상세 → 뒤로 → 섹션 클릭이 여전히 열림.
3. **상세 페이지 직접 진입/새로고침** — `/projects/wifi-traffic/`로 바로 들어와도 정상, 없는 slug는 404 페이지(종이 스타일). → Task 6 E2E.
4. **모바일 375px** — 긴 영문 토큰(URL, `ai-input-protection-gateway`)이 가로 스크롤을 만들지 않는다(`overflow-wrap:anywhere`). → Task 8 E2E `scrollWidth <= clientWidth`.
5. **확대 보기(라이트박스) 포커스** — 열면 닫기 버튼에 포커스, Esc·바깥 클릭으로 닫히고 포커스가 원래 사진으로 돌아간다. → Task 7 E2E.

---

## File Structure

```
astro.config.mjs · package.json · tsconfig.json · vitest.config.ts · playwright.config.ts
.github/workflows/deploy.yml
scripts/extract-assets.py            # PDF → src/assets/projects/<slug>/*.png (1회 실행, 결과 커밋)
src/
  content.config.ts                  # projects 컬렉션 스키마
  content/projects/<slug>.md         # 7개
  data/resume.ts                     # 01~06 섹션 데이터 + 타입
  assets/projects/<slug>/            # shot-1.png…, structure.png
  styles/tokens.css · base.css · paper.css · motion.css
  lib/tilt.ts · motion-pref.ts · reveal.ts · fold.ts · typewriter.ts · countup.ts · lightbox.ts · toc.ts · init.ts
  layouts/Base.astro · Sheet.astro
  components/ Fold.astro · Mark.astro · Underline.astro · MarginNote.astro · ProjectCard.astro ·
              Photo.astro · Gallery.astro · MetricBar.astro · Toc.astro · MotionToggle.astro · Lightbox.astro
  pages/index.astro · projects/[slug].astro · 404.astro
tests/unit/*.test.ts · tests/e2e/*.spec.ts · tests/privacy.test.ts
```

프로젝트 slug(순서 = 이력서 01~07): `ai-input-protection-gateway`, `login-watchdog`, `wifi-traffic`, `multitude-llm`, `local-llm-build`, `ai-chatbot-widget`, `doc-chatbot`.

## 메모지 대표 수치·도장 (빌더 선택, PRD 8절)

| slug | 대표 수치(형광펜) | 도장 | 스크린샷(PDF 쪽_순번) |
|---|---|---|---|
| ai-input-protection-gateway | 테스트 vitest 964개 통과 | `DOM 65/65` | p07_1, p07_2 |
| login-watchdog | 차단 중앙값 2.7초 | `PASS 1,492` | p09_1, p09_2 (+구조도 p08_1) |
| wifi-traffic | 전국 94,166행 채점 | `DEPLOYED` | p11_1, p11_2 |
| multitude-llm | 16일, 커밋 72개 | `v0.18.0` | p13_1 |
| local-llm-build | Spider 61.8% → 73.4% | `+11.6%p` | p14_1 |
| ai-chatbot-widget | `<script>` 한 줄 삽입 | `E2E OK` | p15_1, p15_2 |
| doc-chatbot | 문서 유출 0 · API 비용 0원 | `LOCAL` | p16_1 |

---

### Task 1: 스켈레톤 + 스모크 (빌드·단위·E2E 1회 통과)

**Files:** Create `package.json`, `astro.config.mjs`, `tsconfig.json`, `vitest.config.ts`, `playwright.config.ts`, `src/pages/index.astro`(임시 "정성원" 한 줄), `tests/unit/smoke.test.ts`, `tests/e2e/smoke.spec.ts`, `README.md`(실행 명령) · Modify `.gitignore`(+ `test-results/`, `playwright-report/`, `coverage/`)

**Interfaces:** Produces npm scripts: `dev`, `build`(= `astro check && astro build`), `preview`, `test`(= `vitest run`), `test:cov`(= `vitest run --coverage`), `e2e`(= `playwright test`).

- [ ] **Step 1:** `npm create astro@latest`(minimal, TS strict) 대신 수동으로 `astro@^7.5`, `typescript`, `@astrojs/check`, `vitest@^5`, `jsdom`, `@vitest/coverage-v8`, `@playwright/test@^1.66`, `gsap@^3.15`, 네 @fontsource 패키지 설치. `npx playwright install chromium`.
- [ ] **Step 2:** `astro.config.mjs`에 Global Constraints의 site/base/trailingSlash. `vitest.config.ts`: environment `jsdom`, include `tests/unit/**`, `tests/privacy.test.ts`, coverage include `src/lib/**`, thresholds lines/functions/branches/statements 80. `playwright.config.ts`: webServer `npm run build && npm run preview -- --port 4321`, baseURL `http://localhost:4321`, projects chromium desktop(1280×800) + mobile(375×812).
- [ ] **Step 3:** 테스트 작성 — `smoke.test.ts`: `expect(1+1).toBe(2)`; `smoke.spec.ts`: `page.goto('/')` 후 `getByText('정성원')` 보임.
- [ ] **Step 4:** Run `npm run build && npm test && npm run e2e` → 모두 PASS.
- [ ] **Step 5:** Commit `chore: Astro 스켈레톤과 테스트 스모크`.

### Task 2: 에셋 추출 스크립트 + 이미지 커밋

**Files:** Create `scripts/extract-assets.py`, `src/assets/projects/<slug>/shot-N.png`, `src/assets/projects/<slug>/structure.png`

**Interfaces:** Produces 파일 경로 규칙 `src/assets/projects/<slug>/shot-<n>.png`(n은 위 표의 순서), `structure.png`(7개 모두).

- [ ] **Step 1:** 스크립트: `python -I scripts/extract-assets.py <pdf경로>`. 임베드 이미지는 위 표의 쪽_순번 매핑대로 저장(1쪽 증명사진은 건너뜀). login-watchdog `structure.png` = p08_1. 나머지 6개 구조도는 PDF 해당 쪽(6,10,12,14,15,16)의 STRUCTURE 도식 영역을 `page.get_pixmap(matrix=3x, clip=Rect)`로 렌더링. 영역 Rect는 쪽을 렌더링해 눈으로 확인한 뒤 상수 dict `STRUCTURE_CLIPS`에 기록.
- [ ] **Step 2:** **렌더링 전에 `.privacy-blocklist`의 모든 항목을 각 쪽에서 `page.search_for`로 찾아 그 영역을 `add_redact_annot(..., text="팀원")` + `apply_redactions()`로 가린다(실명 항목은 대체 문자 "팀원", 그 외는 빈칸).** 양성 대조: 10쪽에서 팀원 실명 항목이 1건 이상 찾아져야 하며 0건이면 스크립트 실패(한글 텍스트 레이어 확인). 스크린샷 11장은 추출 후 육안으로 개인정보가 없는지 확인해 보고서에 적는다. 스크립트 끝에서 렌더링한 영역 안에 금지 문자열이 남지 않았는지 `page.get_text(clip=Rect)`로 assert(원문은 출력하지 말 것).
- [ ] **Step 3:** 실행 후 18개 PNG(스크린샷 11 + 구조도 7) 존재 확인: `ls src/assets/projects/*/ | wc -l`, 각 구조도를 열어 잘림 없이 도식 전체가 들어갔는지 육안 확인.
- [ ] **Step 4:** Commit `feat: 이력서 PDF에서 스크린샷·구조도 추출`.

### Task 3: 콘텐츠 — 스키마, 이력서 데이터, 프로젝트 7개

**Files:** Create `src/content.config.ts`, `src/data/resume.ts`, `src/content/projects/*.md`(7), `tests/privacy/blocklist.ts`, `tests/unit/content.test.ts`

**Interfaces:**
- `projects` 컬렉션 frontmatter(zod): `order: number(1..7)`, `title: string`, `subtitle: string`(한 줄 요약), `period: string`, `team: string`, `role: string`, `version?: string`, `tags: string[]`, `highlight: string`, `stamp: string`, `links: {label:string; href:string}[]`, `metrics: {label:string; value:string; ratio?: number(0..1)}[]`, `shots: {src: image(); caption: string}[]`(1개 이상), `structure: image()`, `structureAlt: string`. 본문 마크다운 h2 순서: `## WHY`, `## STRUCTURE`(구조도 설명 1~2문장), `## FEATURES`, `## RESULT`, `## MY ROLE`(있을 때만), `## TROUBLESHOOT`, `## LIMIT`.
- `src/data/resume.ts`: `export const profile: {name:string; tagline:string; marginNote:string; intro:string; email:string; github:string}`, `export const sections: Section[]` where `type Section = {id: '01'|'02'|'03'|'04'|'05'|'06'; key: string; title: string; summary: string; items: Item[]}`, `type Item = {heading: string; meta?: string; lines: string[]; emphasis?: string[]}`; `export const skills: {area:string; tech:string; evidence:string; strength:'강'|'중'|'중~약'}[]`; `export const studyNotes: {title:string; href:string; desc:string}[]`(8개, PDF 4~5쪽 링크 그대로).
- `tests/privacy/blocklist.ts`: `loadBlocklist(): string[]`(env `PRIVACY_BLOCKLIST` 우선, 없으면 저장소 루트 `.privacy-blocklist`; 둘 다 없거나 비면 `Error('privacy blocklist missing: create .privacy-blocklist')`), `findBlocked(text: string, list: string[]): string[]`(NFC 정규화 후 포함된 항목 반환). 테스트 실패 메시지에는 원문 대신 `#<index>`만 출력.
- 05 self-introduction는 Q1~Q5 각각 `Item`(heading `Q1 진로를 바꾼 계기와 가치관` 등, 첫 `lines[0]`은 원문 굵은 요약문).

- [ ] **Step 1: 실패 테스트** `tests/unit/content.test.ts`:
  - `sections.map(s=>s.id)`가 `['01','02','03','04','05','06']`.
  - `sections.find(s=>s.id==='01')!.items` 직렬화 문자열에 `dyj02056@gmail.com`, `github.com/dyj02056` 포함, `findBlocked(..., loadBlocklist())`가 빈 배열.
  - `studyNotes.length === 8`, 모두 `https://app.notion.com/p/`로 시작.
  - `skills.length >= 14`.
  - 프로젝트 md 7개를 `import.meta.glob('/src/content/projects/*.md', {query:'?raw', import:'default', eager:true})`로 읽어: 파일 7개, 각 본문에 `## WHY`, `## RESULT`, `## LIMIT` 포함, 전체에 `findBlocked` 빈 배열, `wifi-traffic.md`에 "팀원" 포함.
- [ ] **Step 2:** Run `npx vitest run tests/unit/content.test.ts` → FAIL(모듈 없음).
- [ ] **Step 3:** 원문 텍스트에서 내용을 옮겨 작성. 표현은 원문 유지, 일반화 규칙 적용. 링크: 각 프로젝트 GitHub(원문 표기 그대로), 배포 주소(login-watchdog.vercel.app, wifi-traffic.vercel.app, dyj02056.github.io/ai-input-protection-gateway). `metrics`에 ratio는 비율 의미가 있는 것만(2.7초/목표5초 → 0.54, S4–S9 7/7 → 1, DOM 65/65 → 1, 정책 대조 40/40 → 1, Spider 0.734).
- [ ] **Step 4:** Run 테스트 PASS + `npm run build`(스키마 검증) PASS.
- [ ] **Step 5:** Commit `feat: 이력서 콘텐츠와 프로젝트 7개 작성`.

### Task 4: 종이 레이아웃·타이포·펜 표시 + 메인 정적 화면

**Files:** Create `src/styles/{tokens,base,paper,motion}.css`, `src/layouts/Base.astro`, `src/layouts/Sheet.astro`, `src/components/{Fold,Mark,Underline,MarginNote,ProjectCard,Toc,MotionToggle}.astro`, `src/lib/tilt.ts`, `tests/unit/tilt.test.ts`, `tests/e2e/main.spec.ts` · Modify `src/pages/index.astro`

**Interfaces:**
- `tiltFor(index: number): number` — 결과 −2..2, 같은 index면 같은 값, 인접 index끼리 부호가 다르게(손으로 붙인 느낌).
- `Base.astro` props `{title: string; description: string}`; `<ClientRouter />`, 폰트 import, `<html lang="ko">`, `<script>`로 `motion-pref` 초기값을 첫 페인트 전에 적용(인라인 is:inline).
- `Fold.astro` props `{id: string; label: string; count?: string; open?: boolean}`; 마크업 `<section class="fold" data-fold id={id}><button aria-expanded aria-controls={id+'-body'}>▸ <span>{label}</span><span>{count}</span></button><div id={id+'-body'} class="fold-body" inert?><div class="flap"><slot/></div></div></section>`. 닫힌 상태는 `grid-template-rows:0fr`, `hidden` 사용 금지. **서버 HTML에는 `inert`를 넣지 않는다**(JS 없을 때 링크가 동작해야 함). `inert`는 Task 5의 `initFolds`가 부여.
- `Mark.astro`(형광펜 span), `Underline.astro`(SVG 비뚤 밑줄), `MarginNote.astro` props `{side:'left'|'right'}`(손글씨 + 화살표 SVG). 모두 `data-reveal` 속성을 가지며 `.is-on` 클래스가 붙으면 그려짐.
- `ProjectCard.astro` props `{project: CollectionEntry<'projects'>; index: number}` → `<a href="/projects/<slug>/" class="card" style="--r:{tiltFor(index)}deg" data-reveal>` 안에 Photo(첫 shot), 번호·제목, `period · team · role`, highlight(Mark), 도장. 메모지 사진 요소에 `transition:name={'shot-'+slug}`, 제목에 `transition:name={'title-'+slug}`.

- [ ] **Step 1: 실패 테스트** — `tilt.test.ts`: index 0..20 모두 `-2<=v<=2`, `tiltFor(3)===tiltFor(3)`, `Math.sign(tiltFor(0))!==Math.sign(tiltFor(1))`. `main.spec.ts`: (a) h1 텍스트 "정성원", (b) `// 01`~`// 06` 버튼 6개와 `aria-expanded="false"`, (c) 메모지 링크 7개가 `/projects/<slug>/`로, (d) 본문 `p`의 computed `font-size` ≥ 20px(desktop)·≥ 18px(mobile), (e) `javaScriptEnabled:false` 컨텍스트에서 `05` 섹션 본문의 "Q1" 텍스트가 보임, (f) 페이지 텍스트에 `findBlocked` 결과 없음, (g) `javaScriptEnabled:false`에서 01 personal의 GitHub 링크가 클릭 가능(`toBeEnabled` + href).
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** 구현. 화면 순서·문구는 PRD 7.2. 06 skills는 표(`<table>`), "강"은 Mark, evidence 중 GitHub 공개 7개 저장소 이름은 링크. 06-2 학습노트 8개 링크. 끝에 `$ _` + 연락처. Toc는 오른쪽 고정(모바일 하단 가로) 01~07 앵커. MotionToggle 버튼 `aria-pressed`. `<noscript><style>.fold-body{grid-template-rows:1fr!important}</style></noscript>`.
- [ ] **Step 4:** Run `npm test && npm run e2e` → PASS. 브라우저로 데스크톱·모바일 스크린샷을 찍어 시안 `motion-a-v4.html`과 결이 같은지 확인.
- [ ] **Step 5:** Commit `feat: 종이 원고 레이아웃과 메인 화면`.

### Task 5: 움직임 엔진 — 등장·펼침·타자·움직임 끄기

**Files:** Create `src/lib/{motion-pref,reveal,fold,typewriter,toc,init}.ts`, `tests/unit/{motion-pref,reveal,fold,typewriter}.test.ts`, `tests/e2e/motion.spec.ts` · Modify `src/styles/motion.css`, `src/layouts/Base.astro`(init 스크립트)

**Interfaces:**
- `motion-pref.ts`: `isMotionOff(): boolean`(localStorage `"motion"==="off"` 또는 reduced-motion), `setMotionOff(off: boolean): void`(localStorage 저장 + `document.documentElement.dataset.motion = off?'off':'on'`), `onMotionToggle(button: HTMLButtonElement): () => void`(해제 함수 반환).
- `reveal.ts`: `initReveal(root: ParentNode = document): () => void` — `[data-reveal]`에 IntersectionObserver(threshold 0.3), 보이면 `.is-on`, 같은 배치에서 90ms 간격 순차. motion off면 즉시 전부 `.is-on`.
- `fold.ts`: `initFolds(root: ParentNode = document): () => void` — `[data-fold]` 버튼 클릭 시 `aria-expanded` 토글, 본문 `inert` 토글, 섹션에 `.is-open`. 열 때 `.flap .line`에 `--i` 인덱스 부여(줄 순차 등장).
- `typewriter.ts`: `typeText(el: HTMLElement, text: string, opts?: {base?: number; rand?: () => number; signal?: AbortSignal}): Promise<void>` — 글자마다 `<span class="ink">`, 지연 = `base + rand()*base*0.9 + (공백이면 base*1.5)`, base 기본 55ms. motion off면 즉시 전체 텍스트.
- `toc.ts`: `initToc(): () => void` — 현재 보이는 섹션의 Toc 링크에 `aria-current="true"`.
- `init.ts`: `astro:page-load`마다 위 init들을 호출하고 `astro:before-swap`에서 해제 함수 실행, `astro:after-swap`에서 `data-motion` 재적용. `initFolds`는 닫힌 fold 본문에 `inert`를 부여. h1·명령어는 HTML에 완성 텍스트로 두고 타자 시작 직전에만 비운다(motion off면 손대지 않음). 메인에서만 `typeText(#cmd,'whoami')` → `typeText(#name,'정성원',{base:140})` → 커서 → tagline Mark `.is-on` → MarginNote `.is-on`(PRD M1~M5).
- CSS(motion.css): M1 종이 진입, M3 형광펜 `background-size`, M4 SVG `stroke-dashoffset`, M5 `translateY+opacity`, M6 `.fold-body` grid-rows + `.flap` `rotateX(-75deg)→0` + `.line` clip-path 순차, M7 카드 호버/포커스 회전 0·들림·도장 `scale(2)→1`, M11 Toc 표시 이동. `html[data-motion="off"] *, @media (prefers-reduced-motion:reduce) *` → `animation:none!important; transition:none!important`.

- [ ] **Step 1: 실패 테스트**(jsdom, fake timers) —
  - `motion-pref`: `setMotionOff(true)` 후 `isMotionOff()===true`, `localStorage.motion==='off'`, `documentElement.dataset.motion==='off'`; 토글 버튼 클릭 시 `aria-pressed` 반전.
  - `reveal`: IntersectionObserver 목을 주입해 교차 콜백 → `.is-on`; motion off면 init 직후 전부 `.is-on`; 해제 함수가 `disconnect` 호출.
  - `fold`: 클릭 → `aria-expanded="true"`, 본문 `inert===false`, `.is-open`; 다시 클릭 → 원복; Enter 키(버튼 기본 동작) 동일.
  - `typewriter`: `rand=()=>0`, base 10 → 'abc' 완료까지 30ms 진행 후 `el.textContent==='abc'`, span 3개; motion off → 즉시 완료; `signal.abort()` 시 중단.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** 구현. GSAP는 이 태스크에선 쓰지 않는다(CSS로 충분).
- [ ] **Step 4:** `motion.spec.ts`: 섹션 클릭 후 `aria-expanded="true"`이고 본문 텍스트 visible; 같은 버튼 Space 키로 닫힘; `page.emulateMedia({reducedMotion:'reduce'})` 로드 직후 h1 "정성원" 즉시 보임 + `.mark`에 `is-on`; 움직임 끄기 버튼 → 새로고침 후에도 `html[data-motion=off]`; 끄기 → 상세 이동 → 여전히 `data-motion=off`; 메인↔상세 3회 왕복 후 토글 1회 클릭에 `aria-pressed`가 정확히 1번 반전. Run `npm run test:cov && npm run e2e` → PASS, `src/lib` 커버리지 ≥ 80%.
- [ ] **Step 5:** Commit `feat: 등장·펼침·타자 연출과 움직임 끄기`.

### Task 6: 프로젝트 상세 페이지 + 페이지 전환 + 404

**Files:** Create `src/pages/projects/[slug].astro`, `src/pages/404.astro`, `src/components/{MetricBar}.astro`, `src/lib/countup.ts`, `tests/unit/countup.test.ts`, `tests/e2e/detail.spec.ts`

**Interfaces:**
- `getStaticPaths` = `getCollection('projects')` order 정렬, props `{entry, prev?, next?}`(이전/다음은 order 기준, 양 끝은 없음).
- 레이아웃: 머리줄 `~/projects/<slug>.md` · `0N / 07`, `← 원고로 돌아가기`(`/#projects`), 제목(transition:name `title-<slug>`), 메타, 태그, 대표 사진(첫 shot, transition:name `shot-<slug>`), 본문(Content), STRUCTURE h2 바로 뒤에 구조도 Photo, RESULT 뒤에 MetricBar 목록, 하단 Gallery(모든 shots), 링크, 이전/다음.
- `MetricBar.astro` props `{label: string; value: string; ratio?: number}` → ratio 있으면 막대 `--w`, 없으면 카운트업 대상 `data-count`.
- `countup.ts`: `countUp(el: HTMLElement, opts?: {duration?: number; now?: () => number; raf?: (cb: FrameRequestCallback)=>number}): void` — `el.dataset.count`의 첫 숫자(쉼표·소수 허용)를 0→값으로, 앞뒤 문자와 원래 소수 자릿수·쉼표 형식 보존. motion off면 즉시 최종값. `init.ts`에 상세 페이지용 `[data-count]` 관찰 추가(M9).
- 페이지 전환(M8, M12): `::view-transition-new(root)`는 아래에서 올라오며 약간 회전이 펴지는 키프레임, `old(root)`는 살짝 어두워짐. 상세→메인은 반대 방향(`html[data-back]`; `astro:before-preparation`에서 `direction==='back'`이면 설정).
- `404.astro`: 종이 스타일, `$ cat page` → `No such file` + 원고로 돌아가기.

- [ ] **Step 1: 실패 테스트** — `countup.test.ts`: 가짜 now/raf로 `"1,492"`가 끝나면 `textContent==='1,492'`, 중간 프레임은 0~1492 사이 쉼표 포맷; `"2.7초"` → 끝값 `"2.7초"`; motion off 즉시. `detail.spec.ts`: 7개 slug 각각 직접 진입 시 h1이 frontmatter title, 이미지 ≥ 2개(대표+구조도) 모두 `alt` 비어있지 않음, `naturalWidth>0`; 메인에서 login-watchdog 메모지 클릭 → URL `/projects/login-watchdog/`; 뒤로 가기 → 메인에서 `// 05` 클릭 시 열림(Review Focus 2); 첫 프로젝트엔 "이전" 없고 마지막엔 "다음" 없음; `/projects/nope/` → 404 상태 + "No such file".
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** 구현.
- [ ] **Step 4:** Run `npm run test:cov && npm run e2e` → PASS.
- [ ] **Step 5:** Commit `feat: 프로젝트 상세 페이지와 원고 넘김 전환`.

### Task 7: 사진 — 테이프 사진, 갤러리, 확대 보기

**Files:** Create `src/components/{Photo,Gallery,Lightbox}.astro`, `src/lib/lightbox.ts`, `tests/unit/lightbox.test.ts`, `tests/e2e/photo.spec.ts` · Modify `ProjectCard.astro`, `[slug].astro`(Task 4·6의 임시 `<img>`를 Photo로)

**Interfaces:**
- `Photo.astro` props `{src: ImageMetadata; alt: string; tilt?: number; zoomable?: boolean; widths?: number[]}` → astro:assets `<Picture formats={['avif','webp']}>`, 테이프(::after), `data-reveal`(M13: clip-path 왼→오), zoomable이면 `<button class="photo-zoom" data-full={원본 URL} aria-label={alt + ' 크게 보기'}>`로 감쌈.
- `Gallery.astro` props `{shots: {src: ImageMetadata; caption: string}[]}` → 2열(모바일 1열), 캡션 손글씨 `↑ {caption}`.
- `Lightbox.astro`: Base에 한 번, `<dialog id="lightbox">` + 이미지 + 닫기 버튼.
- `lightbox.ts`: `initLightbox(root: ParentNode = document): () => void` — `.photo-zoom` 클릭 → `dialog.showModal()`, img src/alt 설정, 닫기 버튼 포커스; Esc(dialog 기본)·배경 클릭·닫기 → `close()` 후 트리거 버튼으로 포커스 복귀(M14, Review Focus 5).

- [ ] **Step 1: 실패 테스트** — `lightbox.test.ts`(jsdom에서 `showModal/close` 스텁): 클릭 → open, img src=`data-full`; 닫기 → 트리거에 포커스. `photo.spec.ts`: 상세에서 첫 갤러리 사진 클릭 → dialog visible, 닫기 버튼 focused; Esc → 닫히고 트리거 focused; 사이트 전체(메인+7상세)에서 고유 이미지 원본 수 ≥ 18(스크린샷 11 + 구조도 7).
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** 구현.
- [ ] **Step 4:** Run `npm run test:cov && npm run e2e` → PASS.
- [ ] **Step 5:** Commit `feat: 테이프 사진·갤러리·확대 보기`.

### Task 8: 품질 마감 — 개인정보 검사, 모바일, 접근성, 배포 워크플로

**Files:** Create `tests/privacy.test.ts`, `tests/e2e/a11y-mobile.spec.ts`, `.github/workflows/deploy.yml`, `public/favicon.svg`(빨간 펜 `$` 모양), `public/robots.txt` · Modify `README.md`

**Interfaces:** `deploy.yml` — push to `main` → checkout → setup-node 24 → `npm ci` → `npm run build` → 저장소 시크릿 `PRIVACY_BLOCKLIST`가 있으면 `npx vitest run tests/privacy.test.ts`(없으면 경고만 출력) → `actions/upload-pages-artifact`(dist) → `actions/deploy-pages`. README에 시크릿 설정 방법을 적는다. (push·저장소 이름 변경은 이 계획에서 실행하지 않음.)

- [ ] **Step 1: 실패 테스트** — `privacy.test.ts`: `dist/` 아래 모든 `.html/.js/.css/.xml/.txt/.svg/.json/.webmanifest` 파일 내용에 `findBlocked(..., loadBlocklist())`가 빈 배열(dist 없으면 테스트 실패 메시지 "run npm run build first"). `a11y-mobile.spec.ts`(mobile 프로젝트): 메인과 7상세 모두 `document.documentElement.scrollWidth <= clientWidth`; 모든 `img`에 alt; Tab 키로 `// 01` 버튼에 도달해 Enter로 열림; 각 페이지 `<title>`과 `meta[name=description]` 존재.
- [ ] **Step 2:** Run `npm run build && npm test && npm run e2e` → 실패 항목 확인.
- [ ] **Step 3:** 수정(긴 토큰 `overflow-wrap:anywhere`, 표는 모바일에서 카드형 등).
- [ ] **Step 4:** Run `npm run build && npm run test:cov && npm run e2e` → 전부 PASS, 커버리지 ≥ 80%.
- [ ] **Step 5:** Commit `chore: 개인정보 검사·모바일·접근성·배포 워크플로`.

---

## 리스크
- PDF 구조도 영역 좌표 추정 실패 → Task 2에서 렌더링 확인 후 Rect 고정.
- View Transitions 미지원 브라우저(구형 Firefox 등) → Astro ClientRouter 기본 폴백(애니메이션 없는 이동).
- 한글 폰트 용량 → @fontsource 유니코드 범위 분할로 필요한 글자만 로드.
- 스크린샷 해상도(900px 폭) → 상세 대표 사진은 최대 표시 폭을 원본 이하로 제한.

## 승인 기록
- ③ 설계 승인: 2026-12-15, 사용자 "승인할테니 완료되면 결과와 함께 내가 직접 랜딩페이지를 확인할 수 있게 보여줘".
- 실행: subagent-driven-development (project-core-flow 지정).
