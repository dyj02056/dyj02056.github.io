---
order: 7
title: "회사 문서 AI 챗봇 · 로컬 모델"
subtitle: "PDF를 넣으면 로컬 LLM이 출처 파일명과 함께 한국어로 답하는 웹 서비스. 같은 원칙(아는 정보로만 답하고, 모르면 모른다고 안내)을 문서 유출을 막는 로컬 조건에서 구현"
period: "2026.09.16 – 09.19"
team: "개인"
role: "개인 개발"
tags: ["FastAPI", "Ollama(Kanana-2-3B)", "bge-m3", "LangChain", "ChromaDB", "Streamlit"]
icon: "doc"
category: ["ai"]
highlight: "문서 유출 0 · API 비용 0원"
stamp: "LOCAL"
links:
  - label: "GitHub"
    href: "https://github.com/dyj02056/doc-chatbot"
metrics:
  - label: "API 비용"
    value: "0원"
  - label: "문서 유출"
    value: "0"
  - label: "샘플 문서 3종 5문항 시험"
    value: "4개 정답"
  - label: "로그 로테이션"
    value: "5MB × 4"
shots:
  - src: ../../assets/projects/doc-chatbot/shot-1.png
    caption: "문서 챗봇 실제 실행 화면(샘플 문서, 5문항 중 2문항)"
structure: ../../assets/projects/doc-chatbot/structure.png
structureAlt: "내 PC에서 문서를 외부 서버로 보내지 않고 도는 구조도. Streamlit 웹 화면에서 PDF를 넣고 질문하면 FastAPI /ask가 접수하고, LangChain RAG가 ChromaDB 검색과 bge-m3 임베딩으로 문서를 찾아, Ollama의 Kanana-2-3B가 출처 파일명과 함께 한국어로 답변"
---

## WHY

회사 문서를 외부 서버로 보내지 않고 쓰기 위해(API 비용 0원·문서 유출 0·오프라인) 로컬 모델을 썼습니다. 범위는 완성품이 아닌 내 PC에서 도는 데모 프로토타입입니다.

## STRUCTURE

Streamlit 웹 화면에서 PDF를 넣고 질문하면 FastAPI /ask가 받아 LangChain RAG로 문서를 인덱싱·검색(ChromaDB, bge-m3 임베딩)하고, Ollama의 Kanana-2-3B가 출처 파일명과 함께 한국어로 답합니다. 모두 내 PC 안에서 돌고 문서를 외부 서버로 보내지 않습니다.

## FEATURES

- **핵심 기능** — PDF 인덱싱, 출처 표시, 로그 로테이션(5MB×4), 백업 스크립트, 장애 대응 플레이북
- **환각 방지** — 문서에 없으면 "문서에서 찾을 수 없습니다"로 답하도록 프롬프트·후처리

## RESULT

- 샘플 문서 3종으로 5문항 시험 4개 정답(연차·병가·허브 연결·매출 없음), 식대는 오답

## TROUBLESHOOT

- **few-shot** — 작은 모델은 규칙보다 예시를 잘 따라 프롬프트에 예시를 넣어 해결

## LIMIT

- 식대를 "1만 원"으로 오답(문서는 월 3만원)·정식 평가셋 없음
- Windows·PDF만·단일 사용자·응답 5~30초, 출처는 검색된 문서 전체 표시
