# 02. 분석·설계 — 정성원 포트폴리오 "타자기 원고"

작성일 2026-12-15 · 작성: ecc:architect 에이전트 (컨트롤러가 리스크 조치 결과를 덧붙임) · 근거: `01-prd.md`(승인), `01-tech-stack.md`, `01-plan.md`

## 1. 아키텍처 개요

### 1.1 빌드 타임과 런타임
| 구분 | 하는 일 | 주체 |
|---|---|---|
| 1회성 준비 | PDF에서 스크린샷 11장과 구조도 7장을 추출하고 개인정보를 가린 뒤 PNG를 커밋 | `scripts/extract-assets.py` (pymupdf, `python -I`) |
| 빌드 타임 | zod로 콘텐츠 검증, `getStaticPaths`로 상세 7장과 404 생성, `<Picture>`로 AVIF/WebP 변환, 폰트 번들 | `astro check && astro build` → `dist/` |
| 배포 | main에 push하면 빌드하고, 개인정보 검사를 통과한 뒤 GitHub Pages에 배포 | GitHub Actions → `https://dyj02056.github.io/` |
| 런타임 | 펼침, 등장, 타자, 카운트업, 목차, 확대 보기, 움직임 끄기, 페이지 전환 | `src/lib/*.ts`(프레임워크 없음) + `<ClientRouter />` |

원칙: **내용은 전부 빌드된 HTML에 있다.** JS는 꾸미기만 하고 내용을 만들지 않는다. JS가 실패해도 모든 텍스트와 링크를 읽고 누를 수 있어야 한다.

### 1.2 디렉터리 책임
| 경로 | 책임 | 사용처 |
|---|---|---|
| `src/content.config.ts`, `src/content/projects/*.md` | 프로젝트 7개의 원천과 스키마 | pages |
| `src/data/resume.ts` | 메인 01~06 섹션, skills, studyNotes 데이터와 타입 | pages, components |
| `src/assets/projects/<slug>/` | 원본 PNG (빌드 때 최적화) | content frontmatter의 `image()` |
| `src/styles/` | tokens, base(타이포), paper(종이·펜), motion(키프레임·전환·끄기 규칙) | 전역 |
| `src/layouts/` | Base(head, ClientRouter, 폰트, motion 초기값, Lightbox), Sheet(종이 틀) | pages |
| `src/components/` | 표현 전용 `.astro`. 상태 없이 `data-*` 훅만 노출 | layouts, pages |
| `src/lib/` | 런타임 동작. `init*(): () => void` 규약(해제 함수 반환) | 진입점은 `init.ts` 하나 |
| `src/pages/` | `/`, `/projects/[slug]/`, 404 | 최상위 |
| `tests/` | unit(jsdom), e2e(Playwright), privacy(dist 스캔) | - |

## 2. 데이터 모델

### 2.1 `projects` 컬렉션
| 필드 | 타입 | 용도 |
|---|---|---|
| `order` | 1..7 | 정렬, 이전/다음, `0N / 07` |
| `title`, `subtitle` | string | 제목, 한 줄 요약 |
| `period`, `team`, `role` | string | 메모지 한 줄 |
| `version?` | string | 상세 메타 |
| `tags` | string[] | 타자기 라벨 |
| `highlight`, `stamp` | string | 메모지 형광펜 수치, 도장 |
| `links` | `{label, href}[]` | GitHub, 배포 주소 |
| `metrics` | `{label, value, ratio?: 0..1}[]` | ratio가 있으면 막대, 없으면 카운트업 |
| `shots` | `{src: image(), caption}[]` (최소 1개) | `shots[0]`은 대표 사진 |
| `structure`, `structureAlt` | `image()`, string | 구조도 7개 |

본문 h2 순서는 `WHY → STRUCTURE → FEATURES → RESULT → MY ROLE?(선택) → TROUBLESHOOT → LIMIT`로 고정한다. 구조도는 STRUCTURE 뒤에, MetricBar는 RESULT 뒤에 넣는다.

### 2.2 `src/data/resume.ts`
```ts
type SectionId = '01'|'02'|'03'|'04'|'05'|'06';
type Item = { heading: string; meta?: string; lines: string[]; emphasis?: string[] };
type Section = { id: SectionId; key: string; title: string; summary: string; items: Item[] };
export const profile: { name; tagline; marginNote; intro; email; github };   // 모두 string
export const sections: Section[];
export const skills: { area; tech; evidence; strength: '강'|'중'|'중~약' }[];
export const studyNotes: { title; href; desc }[];                             // 8개
```
- 01 personal에는 email과 github만 둔다. 타입에 전화·생일·주소 필드를 **만들지 않아** 구조적으로 막는다.

### 2.3 에셋 경로 규칙
`src/assets/projects/<slug>/shot-<n>.png`, `structure.png`. 원본을 교체할 때는 같은 파일명으로 덮어쓰기만 한다. PDF 1쪽 증명사진은 추출 단계에서 제외한다.

## 3. 런타임 동작 설계

### 3.1 init 라이프사이클 (`src/lib/init.ts`)
```
[첫 로드] Base 인라인 스크립트: motion 초기값 → <html data-motion> (첫 페인트 전)
astro:page-load       → cleanups = [motionToggle, reveal, folds(+inert 부여), toc, lightbox,
                          (메인) 타자 시퀀스(AbortController), (상세) [data-count] 관찰]
astro:before-preparation → 뒤로 가기면 html[data-back] (M12)
astro:before-swap     → cleanups 실행, abort, 열린 dialog 닫기
astro:after-swap      → data-motion 재적용 (새 문서의 <html>이 덮어쓰므로)
```
init은 멱등이어야 하고, 리스너는 해제 함수로만 정리한다.

### 3.2 움직임 상태
| 상태 | 진입 | `html[data-motion]` | 효과 |
|---|---|---|---|
| on | 기본 | on | 모든 연출 |
| off | 토글 → `localStorage.motion="off"` | off | 애니메이션·트랜지션 없음, 최종 상태 |
| reduced | OS 설정 `prefers-reduced-motion` | off(실효) | off와 같다. 토글로 다시 켤 수 없음 |

- 페이지 안에서 on→off로 바뀌면 남은 등장 연출은 즉시 `.is-on`, 타자는 abort 후 전체 텍스트, 카운트업은 최종값으로 바로 간다.
- 끄기 규칙은 `motion.css` 한 곳에만 둔다(View Transitions 의사요소 포함).

### 3.3 섹션 펼침 접근성
| 상태 | 버튼 | 본문 |
|---|---|---|
| 닫힘 | `aria-expanded="false"`, `aria-controls` | `0fr`, JS가 `inert` 부여 |
| 열림 | `aria-expanded="true"` | `1fr`, `inert` 제거, 줄마다 `--i` |
| JS 없음 | - | `<noscript>` 스타일로 `1fr`, inert 없음 → 링크도 누를 수 있음 |

`hidden`과 `<details>`는 쓰지 않는다. 07 projects는 항상 펼쳐 둔다.

### 3.4 확대 보기 포커스 흐름
```
.photo-zoom 클릭 → 누른 버튼 기억 → img src/alt 설정 → dialog.showModal() → 닫기 버튼에 포커스
닫기 | Esc | 배경 클릭 → close() → 'close' 이벤트에서 누른 버튼으로 포커스 복귀
```

## 4. 성능·접근성 예산
| 항목 | 규칙 |
|---|---|
| 폰트 | @fontsource 4종, 한글은 unicode-range로 나뉜 woff2. 굵기는 종류마다 1~2개 |
| 이미지 | AVIF 우선, WebP 대체, 반응형 widths, 원본 폭 이하로 표시, 대표 사진 외에는 lazy, alt 필수 |
| 애니메이션 | transform, opacity, clip-path, stroke-dashoffset만. 예외는 펼침의 grid-template-rows 하나 |
| JS | 프레임워크 런타임 0. GSAP는 CSS로 안 되는 곳에만 동적 import |
| 타이포 | 본문 20px(모바일 18px), 최소 16px, 375px에서 가로 스크롤 0 |
| 목표 | Lighthouse 성능 90+, 접근성 95+, `src/lib` 커버리지 80%+ |

## 5. 개인정보 방어 계층
| 계층 | 위치 | 막는 것 | 한계 |
|---|---|---|---|
| L0 목록 비공개 | 금지 문자열은 gitignore된 `.privacy-blocklist`나 환경변수 `PRIVACY_BLOCKLIST`(CI 시크릿)에만 둔다 | 공개 저장소에 원문이 들어가는 것 | 로컬 파일이 없으면 테스트가 실패하며 알려 줌 |
| L1 콘텐츠 규칙 | resume.ts 타입, md 일반화 규칙 | 애초에 쓰지 않음 | 사람의 실수 |
| L2 추출 시 가리기 | `extract-assets.py`: 찾기 → 가리기 → 확인. 양성 대조 포함 | 구조도 렌더 속 실명 | 텍스트 레이어에 의존. 스크린샷은 육안 확인 |
| L3 단위 테스트 | `tests/unit/content.test.ts` | 소스 데이터와 md | 이미지는 못 봄 |
| L4 dist 스캔 | `tests/privacy.test.ts` (svg, json, webmanifest 포함) + 배포 워크플로 단계 | 최종 산출물 | 이미지 픽셀은 못 봄 |

## 6. 주요 결정과 이유
| 결정 | 이유 | 기각한 대안 |
|---|---|---|
| Astro 7.5 정적 출력 | 상세 자동 생성, 콘텐츠 컬렉션, 내장 View Transitions | Vite+TS, Next.js |
| 프레임워크 없는 TS와 init/cleanup 규약 | 번들 최소화, jsdom 테스트 용이, 페이지 전환 재초기화에 안전 | island 프레임워크 |
| CSS 우선, GSAP는 필요할 때만 | 번들과 효과 과잉 억제, 끄기를 한 번에 적용 | GSAP/Motion 중심 |
| 구조도 전부 이미지 | 문서 이미지 적극 사용 요구, 원본 데이터 없음 | SVG 다시 그리기 |
| 닫힘은 0fr + JS가 부여하는 inert | JS 실패·검색·찾기 대응, JS 없을 때 링크 동작 | hidden, details |
| `<dialog showModal>` | 기본 포커스 가두기와 Esc | 직접 만든 모달 |
| 회전각 `tiltFor(index)` | 새로고침해도 같고 테스트 가능 | Math.random |
| 금지 목록 비공개 파일 | 공개 저장소 전제 | 해시(전화번호처럼 짧은 값은 대입으로 쉽게 되돌릴 수 있음) |

## 7. 리스크와 조치
| # | 리스크 | 조치 (컨트롤러 판정) |
|---|---|---|
| R1 | 금지 문자열 원문이 공개 저장소와 커밋 이력에 들어감 | 목록을 비공개 파일과 시크릿으로 옮기고 문서에서 원문을 지움. **이전 커밋(1932b8e 등)의 이력에는 원문이 남아 있으므로 push 전에 사용자가 이력 정리 여부를 결정해야 함**(최종 보고 맨 위에 질문) |
| R2 | 배포가 개인정보 검사 없이 진행됨 | deploy.yml에 검사 단계 추가(Task 8) |
| R3 | 스캔 확장자 누락, 이미지 픽셀은 검사 불가 | 확장자 확대, 스크린샷 육안 확인 체크 |
| R4 | PDF 한글 텍스트 레이어가 없으면 가리기가 조용히 통과 | 양성 대조 assert(Task 2) |
| R5 | inert가 HTML에 있으면 JS 없을 때 링크를 못 누름 | inert는 JS에서만 부여(Task 4/5), E2E 확인 |
| R6 | 전환 뒤 data-motion이 사라짐 | after-swap에서 재적용, E2E 확인 |
| R7 | 타자 연출 때문에 HTML의 이름이 비어 있음 | HTML에는 완성 텍스트, JS가 시작할 때만 비움 |
| R8 | init 중복 바인딩 | 해제 함수 규약, 3회 왕복 뒤 토글 1회 E2E |
| R9 | 확대 이미지 용량 | 확대용 큰 폭 WebP 1개 |
| R10 | View Transitions 미지원 브라우저 | ClientRouter 폴백(일반 이동) |
| R11 | 한글 폰트 로드로 첫 페인트 지연 | 굵기 최소화, swap, Lighthouse로 확인 |
| R12 | 구조도 잘라 내기 오차 | 육안 확인 뒤 상수로 고정 |
| R13 | GSAP를 설치하고 쓰지 않음 | 실제로 쓸 때만 import, 마감 때 사용 여부 기록 |
