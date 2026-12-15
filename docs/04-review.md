# 04. 검토 (보안·코드 정리)

- 일자: 2026-12-16
- 대상: `main` HEAD `9afde68` (로컬 병합 완료, 푸시 전)
- 사용 체크리스트: `ecc:security-review`, `ecc:code-review`(짧은 정리 점검)

## 1. 범위

정적 Astro 7 포트폴리오 사이트. 백엔드·인증·폼·API·DB 없음. 따라서 SQL 인젝션, CSRF, 인증/인가, 레이트 리밋, 쿠키, 업로드 항목은 해당 없음.

점검한 영역:

- XSS: `src/pages/projects/[slug].astro`의 `set:html`, `src/components/Rich.astro` 출력
- 링크 안전성: `target`/`rel`, `src/lib/segments.ts`가 만드는 `href` 스킴
- 의존성 취약점: `npm audit --omit=dev`, `npm audit`
- 비밀값·개인정보: 저장소·git 이력·`dist/`
- GitHub Actions: `.github/workflows/deploy.yml`
- CSP/메타, `public/robots.txt`, 제3자 요청(CDN) 여부
- 코드 정리: 죽은 코드·미사용 export·디버그 잔재·코드와 어긋난 문서 (태스크별·최종 리뷰에서 본 정확성·생명주기·이스케이프·접근성·개인정보 테스트는 제외)

## 2. 실행한 명령과 결과(요약)

| 명령 | 결과 |
|---|---|
| `npm audit --omit=dev` | moderate 4건 (css-what → css-select → svgo → astro 체인). high/critical 0 |
| `npm audit` (전체) | 동일 4건 moderate. 개발 의존성 추가 취약점 없음 |
| `npm run build` (`astro check && astro build`) | 성공, 9페이지, 이미지 83개 변환 |
| `npx vitest run tests/privacy.test.ts` | 통과 (1 passed, 1 skipped — skipped는 "blocklist 없음" 대체 케이스로, 실제 dist 검사는 실행·통과) |
| `npx vitest run` (전체 단위) | 15 파일, 104 passed / 1 skipped |
| 비밀값 패턴 grep (`sk-`, `AKIA`, `ghp_`, `github_pat_`, `xox?-`, `AIza`, `PRIVATE KEY`, `api_key=`, `secret=`, `password=`) — `dist src public tests scripts docs .github README.md` | 0건 |
| 같은 패턴으로 `git log --all -G` | 0건 |
| `git log --all -- .privacy-blocklist .env` | 이력에 커밋된 적 없음 (`.gitignore`에 포함) |
| `dist/` 외부 리소스 검사 (`script/link/img/source/iframe`의 `src/href/srcset`, CSS `@import`/`url(//...)`) | 0건. 모든 스크립트·스타일·폰트·이미지는 같은 출처(`/_astro/...`) |
| `dist/` 외부 `href` | 일반 앵커만(GitHub 저장소, vercel.app 데모, notion 공개 페이지, mailto 1개). `javascript:`/`data:`/`vbscript:` 0건, `target="_blank"` 0건 |
| `dist/` CSP | 없음 (meta·헤더 모두 없음) |

## 3. 보안 점검 결과

- **XSS**: `set:html`은 저장소 마크다운을 Astro 파이프라인이 렌더링한 `entry.rendered.html`에만 쓰인다. 입력 주체가 저장소 작성자뿐이라 신뢰 경계 안. frontmatter 문자열·`Rich.astro` 조각은 모두 `{}`로 출력되어 이스케이프된다. 문제 없음.
- **링크**: 새 창 링크가 없어 `noopener` 필요성 자체가 없다(외부 링크에는 `rel="noopener"`가 붙어 있음). `segments.ts`의 autolink는 `https?://` 또는 이메일(`mailto:`)만 만들고, `links` 맵은 저장소 데이터에서만 온다. 다만 스키마에서 스킴을 강제하지 않는다(L1).
- **의존성**: css-what 계열 취약점은 빌드 시 SVG 최적화(svgo)에서만 쓰이며 `dist/`에 포함되지 않는다. 공격자가 입력을 넣을 경로도 없음(저장소 SVG만 처리). `npm audit fix --force`는 astro를 5.x로 내리는 파괴적 변경이라 권하지 않는다(L2).
- **비밀값**: 없음. CI는 `PRIVACY_BLOCKLIST`를 시크릿 → `env`로만 넘기고 출력하지 않는다. 시크릿이 비면 `CI=true`로 테스트가 실패해 조용히 통과하지 않는다.
- **워크플로**: `npm ci` 사용, lock 파일 커밋됨, `cancel-in-progress: false`. 권한이 워크플로 최상위에 있어 build 잡에도 `pages: write`·`id-token: write`가 주어지고(L3), 액션이 SHA가 아닌 메이저 태그로 고정되어 있다(L4).
- **CSP**: GitHub Pages는 응답 헤더를 못 바꾸므로 meta CSP만 가능. 현재 없음(L5). 인라인 스크립트(`Base.astro`의 `is:inline`)가 있어 도입하려면 해시가 필요.
- **robots.txt**: 전체 허용. 공개 포트폴리오 의도와 일치. sitemap 줄은 없음(보안 무관).
- **제3자 요청**: 없음. 폰트는 `@fontsource`로 자체 호스팅.

## 4. 발견 사항

| ID | 심각도 | 위치 | 설명 | 조치 제안 |
|---|---|---|---|---|
| M1 | MEDIUM | `astro.config.mjs` (`site`, `base: "/"`), `README.md` 22행 | 원격 저장소 이름이 `-portfolio_jsw`다. README대로 사용자 사이트(`dyj02056.github.io`) 저장소가 아니면 GitHub Pages는 `/-portfolio_jsw/` 아래로 배포되어, 루트 기준 경로(`/_astro/...`, `/favicon.svg`, `/projects/...`, `/#projects`)가 모두 깨진다. 보안 문제는 아니지만 배포 차단 요인. | 푸시 전에 사용자 결정: 저장소 이름을 `dyj02056.github.io`로 바꾸거나, `base`를 `/-portfolio_jsw/`로 바꾸고 하드코딩된 루트 경로를 `import.meta.env.BASE_URL` 기준으로 고침. |
| M2 | MEDIUM | `src/assets/projects/**/*.png`, `tests/privacy.test.ts` | 개인정보 검사는 텍스트 파일(html/js/css/xml/txt/svg/json)만 본다. 스크린샷·구조도 이미지 안의 글자(이름·연락처·내부 화면 등)는 자동 검사 대상이 아니고, 원본 PNG가 저장소에 커밋되어 공개 저장소면 그대로 노출된다. | 푸시 전 사용자가 이미지 18개를 눈으로 한 번 확인. 필요하면 해당 영역 가림 처리. |
| L1 | LOW | `src/content.config.ts` (`links.href: z.string()`), `src/data/resume.ts` | 링크 주소 스킴을 강제하지 않는다. 지금은 저장소 작성자만 넣으므로 위험 낮음. | `z.string().url()` + `https:`/`mailto:`만 허용하는 refine 추가 고려. |
| L2 | LOW | `node_modules/css-what` (astro → svgo → css-select) | moderate 4건. 빌드 도구 전용이며 `dist/`에 도달하지 않음. | astro 상위 버전에서 svgo/css-what 갱신 시 업데이트. `audit fix --force`(astro 5.x로 다운그레이드)는 하지 않음. |
| L3 | LOW | `.github/workflows/deploy.yml` 7–10행 | `pages: write`, `id-token: write`가 워크플로 전체에 적용되어 `npm ci`·빌드 스크립트가 도는 build 잡도 받는다. | 최상위는 `contents: read`만 두고, deploy 잡에만 `pages: write`·`id-token: write` 부여. |
| L4 | LOW | `.github/workflows/deploy.yml` (`actions/*@v4`, `upload-pages-artifact@v3`) | 액션이 메이저 태그로 고정. 공식 액션이라 위험은 낮으나 공급망 기준으로는 SHA 고정이 권장. | 커밋 SHA로 고정하고 Dependabot(github-actions)으로 갱신. |
| L5 | LOW | `src/layouts/Base.astro` | CSP 없음. 제3자 리소스가 없어 실익은 작음. | 원하면 `<meta http-equiv="Content-Security-Policy">`로 `default-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'self'` 등 추가(인라인 스크립트는 sha256 해시로 허용). ClientRouter 동작 확인 필요. |
| L6 | LOW | `tests/privacy/blocklist.ts` 37행 `findBlocked` | 어디서도 import하지 않는 미사용 export. 모든 호출부가 `blockedIndexes`로 바뀜. `docs/01-plan.md` 104·109·112·129·198행도 여전히 `findBlocked`를 기준으로 서술. | 함수 삭제(또는 문서에 "대체됨" 표기). |
| L7 | LOW | `docs/01-plan.md` 9·154행, `docs/01-prd.md` 32·134행, `docs/01-tech-stack.md` 12·20행, `docs/02-analysis-design.md` 107·125·147행 | GSAP는 의존성에서 제거되었으나 계획·설계 문서에는 기술 스택으로 남아 있다(일부는 비교 대상 서술이라 무방). | 계획 문서는 당시 기록이므로 수정 대신 `03-implementation-log.md`나 STATE에 "GSAP 미사용·제거" 한 줄 기록으로 충분. (이번 단계에서 편집하지 않음) |

디버그 잔재: `console.log`/`debugger`/`TODO`/`FIXME` 0건. 저장소에 추적되는 임시 파일 없음(`.superpowers/`, `.claude/`, `dist/`, `.astro/`는 ignore).

## 5. 게이트 판정

기준: **CRITICAL·HIGH 0건이면 통과.**

- CRITICAL 0 / HIGH 0 / MEDIUM 2 / LOW 7
- 판정: **통과** (단, 아래 사용자 결정 항목은 푸시 전에 반드시 처리)

## 6. 사용자 결정 필요 항목 (푸시 전 릴리스 게이트)

1. **git 이력의 개인정보 (사용자 소유, 차단 항목)**: 커밋 `1932b8e` 및 그 이전 커밋의 초기 계획 문서에 금지 대상 개인 문자열 원문이 들어 있다(이후 커밋에서 삭제됨). 현재 트리와 `dist/`는 깨끗하지만, 이력을 그대로 푸시하면 공개 저장소에서 열람 가능하다. 이번 검토에서는 해당 문자열을 열어보지 않았다. 선택지: (a) 이력 재작성(`git filter-repo` 등) 후 푸시, (b) 새 저장소에 현재 트리만 단일 커밋으로 올림, (c) 노출을 감수. 결정 전 푸시 금지.
2. **M1 배포 경로**: 저장소 이름을 `dyj02056.github.io`로 할지, `base`를 하위 경로로 바꿀지.
3. **M2 이미지 육안 확인**: 스크린샷·구조도에 남은 개인정보가 없는지.
4. GitHub 저장소 Secrets에 `PRIVACY_BLOCKLIST` 등록, Settings → Pages → Source를 GitHub Actions로 설정(없으면 CI가 의도대로 실패).

## 컨트롤러 보충 (M2)
이미지 18장은 Task 2 추출 단계(`scripts/extract-assets.py`)에서 렌더링 전에 금지 목록으로 가림 처리했고, 잘라 낸 영역마다 `get_text`로 금지 문자열이 남지 않았는지 확인했다(양성 대조 포함). 단, 이는 PDF 텍스트 층 기준이라 이미지 안에 그림으로만 박힌 글자는 사람 눈으로 확인해야 한다 — 최종 보고의 사용자 확인 항목에 포함.
