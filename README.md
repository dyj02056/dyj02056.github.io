# 정성원 포트폴리오 "타자기 원고"

이력서를 "종이 위 타자기 원고" 콘셉트로 만든 정적 포트폴리오 (Astro).
배포 주소: https://dyj02056.github.io/

## 실행 명령

| 명령 | 설명 |
|---|---|
| `npm install` | 의존성 설치 (`npx playwright install chromium` 1회 필요) |
| `npm run dev` | 개발 서버 |
| `npm run build` | 타입 검사 + 정적 빌드 (`dist/`) |
| `npm run preview` | 빌드 결과 미리보기 |
| `npm test` | 단위 테스트 (Vitest) |
| `npm run test:cov` | 커버리지 포함 단위 테스트 |
| `npm run e2e` | E2E 테스트 (Playwright, 빌드 후 포트 4321에서 실행) |

문서: `docs/01-prd.md`, `docs/01-tech-stack.md`

## 배포 (GitHub Pages)

- 저장소 이름은 `dyj02056.github.io` 여야 `https://dyj02056.github.io/` 로 배포됩니다.
- Settings → Pages → Source 를 **GitHub Actions** 로 설정합니다.
- `main` 에 push 하면 `.github/workflows/deploy.yml` 이 빌드 → 개인정보 검사 → 배포를 실행합니다.

### 개인정보 검사용 시크릿 `PRIVACY_BLOCKLIST`

공개하면 안 되는 문자열 목록(한 줄에 하나)은 저장소에 커밋하지 않습니다.

1. 로컬: 저장소 루트의 `.privacy-blocklist`(gitignore됨)에 한 줄에 하나씩 적습니다.
2. CI: Settings → Secrets and variables → Actions → New repository secret,
   이름 `PRIVACY_BLOCKLIST`, 값에 같은 목록(줄바꿈 구분)을 붙여 넣습니다.
3. 시크릿이 있으면 워크플로가 `npx vitest run tests/privacy.test.ts` 로 `dist/` 를 검사하고, 걸리면 배포가 중단됩니다.
   시크릿이 비어 있거나 공백뿐이면 CI에서는 **실패**합니다(조용히 건너뛰지 않음).
   로컬 새 클론에는 `.privacy-blocklist`가 없으므로 `npm test`는 금지어 단언만 건너뛰고(경고), 나머지는 그대로 실행됩니다.
4. 로컬 검사: `npm run build && npx vitest run tests/privacy.test.ts`
