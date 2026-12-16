---
order: 2
title: "login-watchdog"
subtitle: "로그인 공격의 탐지·판단·차단을 사람 손 없이 자동화하고, L3/L4 차단은 목표 5초 안(중앙값 2.7초)에 끝내는 보안 관제 서비스"
period: "2026.09.01 – 2026.10.29(공식 종료)"
team: "4인 팀"
role: "조장"
tags: ["Flask", "Supabase(PostgreSQL)", "Next.js·TypeScript", "ECharts", "Groq API", "Docker Compose", "nginx·Suricata", "Chrome 확장(MV3)", "GitHub Actions", "Vercel", "pytest"]
icon: "radar"
category: ["security"]
highlight: "차단 중앙값 2.7초"
stamp: "PASS 1,492"
links:
  - label: "배포 (L7)"
    href: "https://login-watchdog.vercel.app"
  - label: "GitHub"
    href: "https://github.com/dyj02056/login-watchdog"
metrics:
  - label: "탐지→차단 중앙값 (목표 5초)"
    value: "2.7초"
    ratio: 0.54
  - label: "L3/L4 시연 시나리오 S4~S9"
    value: "7/7 PASS"
    ratio: 1
  - label: "pytest"
    value: "1,492개 통과"
  - label: "미니 관제창 Node 테스트"
    value: "25개 통과"
shots:
  - src: ../../assets/projects/login-watchdog/shot-1.png
    caption: "관리자 위협 현황 대시보드"
  - src: ../../assets/projects/login-watchdog/shot-2.png
    caption: "관리자 공격 상세 화면"
structure: ../../assets/projects/login-watchdog/structure.png
structureAlt: "발표자료 시스템 구조도. 초록은 L7, 청록은 L3/L4(Track D, Docker), 빨강은 차단을 나타내고, 오른쪽 아래 미니 관제창(크롬 확장)이 앱을 폴링하는 구조"
---

## WHY

브루트포스 같은 로그인 공격을 사람이 로그를 뒤지지 않아도 자동으로 막고 알리고 관제하는 흐름을 직접 구현해 보기 위해 만들었습니다. 처음 주제가 추상적이고 보여줄 결과물이 없다는 지적을 받은 뒤, 보안 기능을 웹페이지에서 직접 보여주는 것으로 범위를 좁혀 확정했습니다.

## STRUCTURE

발표자료 시스템 구조도입니다. 초록은 L7, 청록은 L3/L4(Track D, Docker), 빨강은 차단이며, 오른쪽 아래 미니 관제창(크롬 확장)이 앱을 폴링합니다.

## FEATURES

- **탐지·잠금·알림** — 60초 안에 5회 초과 실패 시 IP 5분 자동 잠금 → Slack·메일
- **L3/L4 탐지·차단** — Suricata·Scapy 센서가 SYN flood·포트 스캔을 탐지하면 서명된 경보로 앱에 전달 → fw-agent가 nginx 정문 ipset으로 L4 차단 (Track D)
- **판단·대응** — 같은 IP의 이벤트를 하나의 사건으로 묶어(상관분석) 위험등급 4단계로 판정, LLM 조기 경보는 관리자 승인 후 대응, SOAR 플레이북·영구 잠금 승격
- **관제 화면 3개** — 추이·히트맵·공격 흐름도·실시간 이벤트·처리 작업대
- **미니 관제창** — 크롬 확장(MV3). 항상 위 작은 창(PiP)에 최근 30분 위협 등급·1분 그래프·최근 공격 5건을 보여 주고, 평소엔 10초마다 새 공격만 확인(조회 1번)
- **권한(RBAC)** — 3개 관리자 역할, 서버가 요청마다 확인
- **계정·방어 보강** — 가입·로그인·이메일 인증·비밀번호 재설정·게시판 / 허니팟·빈도 제한·IPv6 /64 단위 잠금

## RESULT

- login-watchdog.vercel.app 배포(L7), 가입·로그인·관리자 대시보드 스모크 테스트로 검증
- pytest 1,492개 통과(2026-11-02), push마다 GitHub Actions(pytest·타입 검사), 미니 관제창 Node 테스트 25개 통과
- L3/L4 시연 시나리오 S4~S9 7개 모두 PASS, 탐지→차단 중앙값 2.7초(2026-10-29)

## MY ROLE

조장으로서 맡은 일입니다.

- L7 공격 탐지·대응 구현, 대시보드 틀과 관제 보드용 Next.js 제작
- 미니 관제창(크롬 확장 MV3) 직접 개발 — PiP 창 화면, 새 공격 확인 API(/api/pip/check), 확장 테스트 25개
- Track D(L3/L4): 확장 계획 수립, 조원 3명의 역할 분담과 작업 프롬프트 작성, 조원 작업을 오류 없이 맞물리게 통합하고 문서 정리

## TROUBLESHOOT

- **변장 공격** — 출발지를 우리 서버 주소로 위조한 SYN 폭주가 차단 대상이 되어 정문이 앱 응답까지 버릴 수 있던 문제를, 인프라 주소는 차단 요청·목록에서 제외하고 fw-agent도 거부하게 해 막았습니다.
- **조용한 실패** — 차단 규칙(ipset) 적용이 실패해도 알림 없이 묻히던 문제를, 실패 시 Slack 알림과 10초 간격 3회 재시도, 끝내 실패하면 "포기" 알림을 보내도록 바꿔 해결했습니다.
- **어긋난 시계** — 시연 PC와 DB의 시계가 약 7초 어긋나 차단 속도 측정과 자동 점검이 틀어지던 문제를, 시각을 DB 기록 기준으로 재도록 바꾸고 시계를 동기화한 뒤 재측정해 해결했습니다.
- **병렬 작업 충돌** — 조원 3명이 동시에 작업하면 서로의 파일과 인터페이스가 어긋날 수 있어, 내부 API 4개 창구·계약서 v1.0·담당 파일 규칙(AGENTS.md)을 먼저 만들어 배포했습니다.
- **미니 관제창 PiP** — 크롬이 PiP 창을 사용자 클릭으로만 열고 연 문서가 닫히면 함께 닫는 제약을, 고정 탭을 PiP 호스트로 두고 확인 타이머를 PiP 창의 것으로 쓰게 해 풀었습니다.

## LIMIT

- IP 단위 잠금이라 공유 IP 사용자가 함께 잠길 수 있음
- 대시보드는 실시간이 아닌 5초 폴링
- L3/L4 차단은 로컬 Docker 환경에서만 동작(Vercel 배포는 L7만)
- 미니 관제창은 최근 30분 공격만 보고, 공격이 와도 창이 저절로 열리지는 않음(크롬 정책)
