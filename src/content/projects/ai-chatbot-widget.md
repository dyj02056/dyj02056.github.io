---
order: 6
title: "AI 챗봇 위젯 · 클라우드 모델"
subtitle: "<script> 한 줄로 어떤 홈페이지에도 붙이는 상담 챗봇. 알려준 정보로만 답하고 모르면 매장 문의로 안내"
period: "2026.08.20 – 08.23"
team: "개인"
role: "개인 개발"
tags: ["FastAPI", "Gemini API", "SSE", "순수 JS", "Playwright"]
icon: "chat"
category: ["ai"]
highlight: "<script> 한 줄 삽입"
stamp: "E2E OK"
links:
  - label: "GitHub"
    href: "https://github.com/dyj02056/ai-chatbot-widget"
metrics:
  - label: "삽입 방식"
    value: "widget.js 한 줄"
  - label: "대화 유지"
    value: "새로고침해도 24시간"
  - label: "무료 Gemini 응답"
    value: "4~12초"
shots:
  - src: ../../assets/projects/ai-chatbot-widget/shot-1.png
    caption: "위젯: 데스크톱 대화 화면"
  - src: ../../assets/projects/ai-chatbot-widget/shot-2.png
    caption: "위젯: 모바일 화면"
structure: ../../assets/projects/ai-chatbot-widget/structure.png
structureAlt: "고객 홈페이지에 widget.js 한 줄을 삽입하면 FastAPI(요청 제한·CORS·길이 제한)를 거쳐 Gemini API(클라우드 모델·무료 등급)로 이어지고, 업종별 prompts/*.json을 쓰며, 운영은 클라이언트의 서버·API 키로 하는 구조도"
---

## WHY

소상공인 홈페이지에 24시간 상담 챗봇을 붙여 주는 1회 제작(납품형) 서비스를 가정했습니다. 운영 비용을 떠안는 SaaS 대신 클라이언트가 자기 서버·API 키로 운영하는 방식을 택했습니다.

## STRUCTURE

고객 홈페이지에 widget.js 한 줄을 넣으면 FastAPI 서버(요청 제한·CORS·길이 제한)를 거쳐 Gemini API로 연결되고, 업종별 prompts/*.json으로 답변 범위를 정합니다. 운영은 클라이언트의 서버·API 키로 합니다.

## FEATURES

- **핵심 기능** — SSE 스트리밍, 재시도·취소, 새로고침해도 대화 24시간 유지, 분당 요청·CORS·입력 길이 제한
- **환각 방지** — 프롬프트 밖 질문은 지어내지 않고 매장 전화번호와 함께 문의로 안내

## RESULT

- Playwright로 질문→전송→답변 렌더링까지 종단 확인, 범위 밖 질문(강아지 동반) 문의 안내 확인
- 외부 플랫폼에 서비스로 등록

## TROUBLESHOOT

- **422 영구 차단** — 대화가 40개를 넘으면 서버가 계속 거부. 1차 수정이 부족해 길이를 세 곳에서 정리해 해결

## LIMIT

- 무료 Gemini 응답 4~12초·일일 한도 소진 경험, 대화 기록은 브라우저에만 저장
