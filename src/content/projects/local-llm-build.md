---
order: 5
title: "local_LLM_build — 로컬 Text-to-SQL"
subtitle: "한국어 질문을 SQL로 바꿔 실행하는 로컬 LLM (Qwen2.5-Coder-3B를 QLoRA로 파인튜닝, Ollama로 CPU 서빙)"
period: "2026.10.05 – 2026.10.08"
team: "개인"
role: "개인 개발"
tags: ["Python", "FastAPI", "Ollama", "QLoRA(Unsloth)", "SQLite", "React·Vite", "Docker Compose", "pytest"]
icon: "sql"
category: ["ai"]
highlight: "Spider 61.8% → 73.4%"
stamp: "+11.6%p"
links:
  - label: "GitHub"
    href: "https://github.com/dyj02056/local_LLM_build"
metrics:
  - label: "Spider 정확도 (61.8% → 73.4%)"
    value: "73.4% (+11.6%p)"
    ratio: 0.734
  - label: "SQL 오류율"
    value: "13.4% → 6.1%"
  - label: "서로 다른 모델 5개 다수결 Spider"
    value: "75.3%"
  - label: "외부 LLM 질문 118문항 (v3)"
    value: "61.0% → 69.5%"
shots:
  - src: ../../assets/projects/local-llm-build/shot-1.png
    caption: "정산 리포트: 평가 결과"
structure: ../../assets/projects/local-llm-build/structure.png
structureAlt: "내 PC(CPU)에서 클라우드 API 없이 도는 구조도. 한국어·영어 질문이 FastAPI로 들어가 스키마와 질문으로 프롬프트를 만들고, Ollama의 파인튜닝 모델(베이스라인·v1·v2·v3·7B·다수결)이 SQL을 만들면, 읽기 전용 SELECT만 5초 제한으로 SQLite에서 실행해 최대 200행의 결과 표를 돌려줌"
---

## WHY

기업이 사내 데이터 유출 위험 때문에 외부 LLM 사용을 꺼리고, 그 대안으로 모델 파일을 받아 로컬에서 쓰는 방식이 필요하다는 점을 조사하다 알게 되었습니다. 계속되는 개인정보 유출 사건도 계기가 되어, 클라우드 API 없이 내 PC(CPU)에서 한국어 질문을 SQL로 바꿔 실행하는 모델을 직접 만들고 파인튜닝 효과를 측정으로 확인했습니다.

## STRUCTURE

내 PC(CPU)에서 클라우드 API 없이 동작합니다. 질문과 스키마로 프롬프트를 만들어 Ollama의 파인튜닝 모델에 보내고, 나온 SQL은 읽기 전용 SELECT만 5초 제한으로 SQLite에서 실행해 최대 200행의 결과 표로 돌려줍니다.

## FEATURES

- **평가** — Spider 1,034문제 · 한국어 100문제 · 외부 LLM 질문 118문항
- **self-correction** — 실행 오류를 모델에 다시 보여 주고 재시도(+1.0%p)
- **데모·배포** — 모델 비교 영수증·정산 리포트(React), docker compose up 한 줄 실행

## RESULT

- Spider 61.8% → 73.4% (+11.6%p), SQL 오류율 13.4% → 6.1%
- 한국어 쇼핑몰 100문제는 오히려 70% → 67%로 하락, v3로 외부 118문항 61.0% → 69.5%
- 7B 모델 86.4%, 서로 다른 모델 5개 다수결 Spider 75.3%(같은 모델 변형만 섞으면 70.6%로 손해)

## TROUBLESHOOT

- **Loss nan** — Kaggle 학습 중 Loss가 nan이 되는 문제를 찾아 해결했습니다.

## LIMIT

- 7B·다수결은 다른 컴퓨터에서 측정, 같은 218문제로 방법을 골라 처음 보는 질문으로 재검증 필요
- CPU 응답 5~30초, 7B는 응답 시간이 약 2배
