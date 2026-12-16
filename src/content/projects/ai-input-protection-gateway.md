---
order: 1
title: "AI 입력정보 보호 게이트웨이"
subtitle: "ChatGPT·Claude·Gemini에 글을 보내기 직전에 개인정보·비밀키를 검사하고, 가려서 보내게 돕는 Chrome 확장과 조직용 서버"
period: "2026.09.29 – 2026.10.02"
team: "개인"
role: "개인 개발"
version: "v1.7.0"
tags: ["Chrome MV3", "TypeScript", "React/Preact", "FastAPI", "Vitest", "Astro"]
icon: "shield"
category: ["ai", "security"]
highlight: "테스트 vitest 964개 통과"
stamp: "DOM 65/65"
links:
  - label: "GitHub"
    href: "https://github.com/dyj02056/ai-input-protection-gateway"
  - label: "공개 사이트·데모"
    href: "https://dyj02056.github.io/ai-input-protection-gateway"
metrics:
  - label: "vitest"
    value: "964개 통과"
  - label: "서버 테스트"
    value: "84개"
  - label: "e2e"
    value: "13개"
  - label: "정책 대조"
    value: "40/40"
    ratio: 1
  - label: "실제 Chrome DOM"
    value: "65/65 통과"
    ratio: 1
shots:
  - src: ../../assets/projects/ai-input-protection-gateway/shot-1.png
    caption: "발표자료 장면 · 마스킹과 복원 흐름"
  - src: ../../assets/projects/ai-input-protection-gateway/shot-2.png
    caption: "발표자료 장면 · 관리 콘솔"
structure: ../../assets/projects/ai-input-protection-gateway/structure.png
structureAlt: "브라우저(Chrome 확장 MV3)에서 AI 사이트 입력창의 글을 로컬 탐지 9종과 4단계 정책 판정(허용·마스킹·승인 필요·차단)으로 전송 직전에 집행하고, 조직 서버(FastAPI)는 정책 배포·승인·감사 로그와 관리 콘솔을 맡는 구조도"
---

## WHY

직원들이 업무 속도를 위해 고객 목록·계약서·소스코드·API 키를 외부 AI에 그대로 붙여넣는 일이 흔합니다. 규정과 교육만으로는 보내는 순간을 막을 수 없고 전부 차단하면 개인 계정으로 우회하기 때문에, 막기만 하지 않고 마스킹·승인이라는 안전한 통과 경로를 함께 제공하는 도구를 만들었습니다.

## STRUCTURE

검사는 전부 브라우저 안에서 이루어지고, 서버에는 별도 동의 시에만 범주 ID·조치·시각만 전달합니다. 서버(FastAPI)는 정책 배포·승인·감사 로그(해시 체인)와 관리 콘솔을 맡습니다.

## FEATURES

- **전송 전 검사** — 입력·붙여넣기·첨부(txt/csv/docx/xlsx/hwpx)를 브라우저 안에서만 검사
- **9종 탐지** — 주민번호·전화·이메일·API 키·카드·계좌 등. 전각·Base64 우회도 해석
- **4단계 판정** — 여러 항목이 걸리면 가장 엄격한 판정 적용
- **승인 워크플로** — 관리자 승인 후 내용이 같을 때만 딱 한 번 통과
- **조직 서버** — 정책 버전·롤백, 감사 로그 해시 체인 검증

## RESULT

- vitest 964 · 서버 84 · e2e 13 · 정책 대조 40/40 · 실제 Chrome DOM 65/65 통과
- 공개 사이트·데모를 GitHub Pages로 배포, 스토어 제출용 패키지·등록 문안 준비

## TROUBLESHOOT

- **줄바꿈 버그** — 여러 줄 마스킹 시 빈 줄이 생겨 5줄이 9줄로 늘었습니다. innerText가 문단 경계를 줄바꿈 2개로 세는 것이 원인이어서, 구조 순회로 읽고 위치 기반 치환으로 바꿨습니다. 수정 전 코드로 실패를 먼저 재현한 뒤 16/16 통과를 확인했습니다.

## LIMIT

- 정규식 기반이라 오탐·누락이 있고 이름·주소 탐지는 없음
- 실제 AI 사이트 화면은 자동 시험으로 검증하지 못함
- 서버는 로컬 시연용(TLS·SSO·DB 없음)
