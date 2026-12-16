---
order: 4
title: "Multitude LLM — AI 웹 채팅 동시 질문·비교"
subtitle: "Gemini·ChatGPT·Claude 등 11개 AI 웹 채팅 중 최대 6개를 한 화면에 띄워 같은 질문(과 파일)을 동시에 보내고 답변을 비교하며, 로컬 프로젝트의 코드 수정까지 이어 주는 Windows 앱 · 크롬 확장"
period: "2026.10.17 – 2026.11.02"
team: "개인"
role: "개인 개발"
version: "v0.18.0"
tags: ["Electron", "Chrome 확장(MV3)", "JavaScript", "node:test", "GitHub Actions"]
icon: "grid"
category: ["ai"]
highlight: "16일, 커밋 72개"
stamp: "v0.18.0"
links:
  - label: "GitHub"
    href: "https://github.com/dyj02056/multitude_llm_ai"
metrics:
  - label: "개발 기간 · 커밋"
    value: "16일 · 72개"
  - label: "릴리스"
    value: "v0.1.0 → v0.18.0"
  - label: "node --test"
    value: "140개"
shots:
  - src: ../../assets/projects/multitude-llm/shot-1.png
    caption: "동시 질문 화면 — 네 AI 패널에 같은 질문을 보내고 답변을 나란히 확인 (패널 안은 실제 서비스가 아니라 테스트용 채팅 페이지와 예시 답변)"
structure: ../../assets/projects/multitude-llm/structure.png
structureAlt: "Windows 앱(Electron)과 크롬 확장(MV3)이 같은 화면과 공유 코드(src/shared)를 쓰는 구조도. 공통 입력창, 최대 6개 패널, 비교·분석, 프로젝트 모드, 로컬 LLM 패널, GitHub selectors.json 원격 셀렉터, 로컬 프로젝트 폴더가 이어지며 서버 없이 기록은 이 PC에만 저장"
---

## WHY

같은 질문을 여러 AI 웹 채팅에 일일이 붙여 넣어 비교하는 과정을 한 화면으로 줄이기 위해 만들었습니다. API 키 없이 각 서비스의 무료 웹 채팅을 그대로 쓰고, 질문 전송·답변 비교·코드 수정 적용까지 이어지게 했습니다.

## STRUCTURE

Windows 앱(Electron)과 크롬 확장(MV3)이 같은 화면과 공유 코드(src/shared)를 씁니다. 공통 입력창에서 패널 최대 6개로 보내고, 서버 없이 기록은 이 PC에만 남깁니다.

## FEATURES

- **동시 질문·비교** — 공통 입력창에서 패널 최대 6개에 질문·이미지·문서를 동시 전송, 답변 차이 강조와 분석 탭(공통 의견·이견 표·근거 부족·최종 답변), 기록 MD·HTML 내보내기
- **프로젝트 모드** — 로컬 폴더를 열어 AI별 수정안을 비교·미리보기(테스트 실행)한 뒤 덩어리 단위로 적용·되돌리기. 큰 작업은 계획 먼저 받고 파일별로 요청
- **템플릿·스킬** — 라이브러리·로컬 LLM 변수가 있는 내 템플릿과 스킬(SKILL.md, 최대 3개 동시 적용). 선택 기능으로 이 PC의 OpenAI 호환 서버(Ollama 등)를 패널로 추가
- **보안** — 전송 전 비밀 정보 검사, .git 안쪽 쓰기 차단, 로그인 팝업은 허용 도메인과 정확히 같을 때만 앱 안에서 열기, 로컬 LLM은 localhost만 허용
- **복원력** — 서비스 화면의 입력창·답변 위치를 못 찾으면 패널에 경고(자가진단), 앱 재배포 없이 GitHub의 selectors.json을 6시간마다 받아 갱신

## RESULT

- v0.1.0 → v0.18.0, 16일간 커밋 72개 (개인)
- v* 태그를 올리면 GitHub Actions가 Windows 설치 파일(NSIS)과 크롬 확장 zip을 만들어 GitHub Release에 첨부
- node --test 테스트 140개

## TROUBLESHOOT

- **잘린 답변 적용 사고** — 출력 한도로 끊긴 코드 수정안을 적용하면 나머지 코드가 지워질 수 있었습니다. 닫히지 않은 코드 블록·생략 표시·괄호 불균형을 감지해 적용을 막고(v0.17.0), 끊긴 곳부터 이어받아 겹치는 줄이 맞을 때만 붙이게 했습니다(v0.17.1).

## LIMIT

- 각 서비스의 웹 화면에 의존하는 비공식 방식이라 화면이 바뀌면 깨질 수 있음(자가진단·원격 셀렉터로 완화)
- 크롬 확장은 스토어 미등록(압축해제 설치)
- 각 서비스의 무료 사용 한도를 따름(한도에 걸린 패널은 표시)
