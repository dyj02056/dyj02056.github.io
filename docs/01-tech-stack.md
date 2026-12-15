# 01. 기술 스택

계층 분리: 미적용 (정적 사이트, 별도 서버 없음)

조사 날짜: 2026-12-15 (npm registry `npm view` 기준, Node v24.21.0 / npm 12.0.2)

| 항목 | 선택 | 버전(조사일) | 근거 | 지원 등급 |
|---|---|---|---|---|
| 플랫폼 | 정적 웹사이트 | - | 서버·DB 불필요, GitHub Pages로 무료 호스팅 | A |
| 프레임워크 | Astro | 7.5.1 | 기본 출력이 정적 HTML, 콘텐츠 컬렉션으로 프로젝트 7개를 마크다운 관리, 상세 페이지 자동 생성, View Transitions 내장, JS는 필요한 곳에만(island) | A |
| 언어 | TypeScript | 7.0.2 | 콘텐츠 스키마 타입 검증 | A |
| 애니메이션 | CSS 트랜지션 + View Transitions API | - | 기본 펼침은 CSS, 페이지 전환은 브라우저 내장. GSAP 미사용 — CSS·View Transitions로 충분해 제거 | A |
| 단위 테스트 | Vitest | 5.1.2 | 콘텐츠 스키마·유틸·인터랙션 로직 | A |
| E2E | Playwright (@playwright/test) | 1.66.0 | 섹션 펼침·상세 이동·키보드 접근·reduced-motion 확인 | A |
| 폰트 | 저장소에 포함(self-host) | - | CDN 비허용 → woff2 파일을 `public/fonts`에 둠 | - |

## 선택하지 않은 안
- Vite + 바닐라 TS: 가장 가볍지만 라우팅·상세 페이지 생성을 직접 구현해야 함.
- Next.js 16.5.1: 정적 사이트에 비해 무겁고 번들이 큼.
- GSAP 중심 / Motion 15.0.3: 표현력은 높지만 번들 증가, "효과 과잉" 템플릿 느낌 위험.
- 순수 CSS만: 타이핑·순차 등장 연출 표현이 제한적.

## 외부 서비스
| 서비스 | 허용 |
|---|---|
| GitHub push (github.com/dyj02056) | 허용 |
| GitHub Pages 배포 (GitHub Actions) | 허용 — 주소 https://dyj02056.github.io/ (사용자 사이트) |
| Vercel 배포 | 비허용 |
| 웹폰트 CDN | 비허용 (폰트 파일 self-host) |
| 결제·유료 API·계정 생성 | 해당 없음 |
