---
order: 3
title: "Wifi Traffic — 공공와이파이 안전 지도"
subtitle: "전국 공공와이파이 지점마다 공공데이터 8개 항목으로 위험요인 점수(0~100)를 매겨 신호등 색으로 보여 주고, 가중치를 직접 바꿔 볼 수 있는 안전 지도 (점수는 해킹 확률이 아닌 위험요인 지표)"
period: "2026.10.20 – 2026.10.21(발표 22일)"
team: "해커톤 2인 팀"
role: "백엔드·데이터"
tags: ["Python", "FastAPI", "Neon(PostgreSQL·PostGIS)", "GitHub Actions", "Next.js", "카카오맵", "Vercel", "pytest"]
icon: "wifi"
category: ["security"]
highlight: "전국 94,166행 채점"
stamp: "DEPLOYED"
links:
  - label: "GitHub"
    href: "https://github.com/dyj02056/wifi_traffic"
  - label: "화면 배포"
    href: "https://wifi-traffic.vercel.app"
  - label: "API 배포"
    href: "https://wifi-traffic-api.vercel.app"
metrics:
  - label: "채점한 시군구"
    value: "228개 (원본 94,166행)"
  - label: "pytest"
    value: "94개 통과"
  - label: "골든 테스트 (Python·JS 채점 일치)"
    value: "51건"
  - label: "설명문 가드레일 검사"
    value: "2,902건 중 실패 0"
  - label: "대전 서구 '낮음' 판정"
    value: "0 → 216곳 (986곳 중)"
shots:
  - src: ../../assets/projects/wifi-traffic/shot-1.png
    caption: "지점 상세 · 신호등 이미지(오른쪽 위)와 지도 마커(가운데), 같은 좌표 AP는 마커 1개로 표시"
  - src: ../../assets/projects/wifi-traffic/shot-2.png
    caption: "보안접속(R1)·밀집도(R5)만 남기면 지도 색과 순위표가 바로 바뀝니다 (고양시, 낮음 382 · 주의 2 · 높음 229)"
structure: ../../assets/projects/wifi-traffic/structure.png
structureAlt: "백엔드 구조도. 표준데이터 CSV(전국 94,166행)를 GitHub Actions가 매일 05:00에 정제·채점해 Neon DB(PostgreSQL·PostGIS)에 저장하고, FastAPI가 점수·근거·로그인을 제공하며, Next.js 카카오맵 신호등 화면과 구글·네이버 소셜 로그인 검증이 이어지는 구조. 내가 맡은 범위는 초록색으로 표시"
---

## WHY

공공와이파이에 연결하는 순간 보안접속 여부와 관리 상태를 알 방법이 없고, 공공데이터는 "어디 있나"만 알려 줍니다. 위치·SSID·설치연월·관리기관 항목을 지점별 위험요인 점수로 바꿔 연결하기 전에 확인하도록 만들었습니다. 지점 단위 사건 데이터가 없어서 '위험요인 지표'로 범위를 한정했습니다.

## STRUCTURE

표준데이터 CSV(전국 94,166행)를 GitHub Actions가 매일 05:00에 정제·채점해 Neon DB에 넣고, FastAPI가 점수·근거·로그인을 제공해 Next.js 카카오맵 신호등으로 보여 줍니다. 회원 정보는 로그인 종류·소셜 ID·이름·지역만 저장하고 이메일·비밀번호는 저장하지 않으며, API 장애 시 정적 번들(고양·서초·구로)로 자동 전환했다가 5분 뒤 복귀합니다. 프런트 화면(Next.js·카카오맵) 구성·디자인은 팀원이 담당했습니다.

## FEATURES

- **매일 자동 수집** — GitHub Actions가 전국 표준데이터를 받아 정제·채점한 뒤 Neon DB에 저장하고, 추가·삭제 이력을 비교
- **8개 위험요인** — 보안접속 30 · 시설유형 20 · 노후도 15 · 실외 10 · 밀집도 10 · 제공주체 5 · 신고경로 5 · 데이터 최신성 5 (가정 규칙은 '가정' 라벨)
- **SSID 라벨** — 상위 SSID 96개를 직접 확정(SSID 있는 행의 95.1%), 라벨 미확정 지역은 '임시(무효)' 표시
- **소셜 로그인** — 구글·네이버 로그인을 서버에서 검증, 이메일·비밀번호는 저장하지 않음
- **점수 분리** — 범죄·침해사고 통계는 배경 패널 전용 — 점수 모듈이 import하지 않음(테스트로 검사)

## RESULT

- 전국 228개 시군구(원본 94,166행) 채점, 화면·API를 나눠 Vercel에 배포
- 수집 스냅샷 2회 저장(2026-10-20·21, 각 94,166행), 현재 94,145곳 보관 · GitHub Actions 4회 실행 모두 성공
- pytest 94개 통과(DB 연동 2개는 별도 실행), 골든 51건(경계값 포함)으로 Python·JS 채점 일치 검증
- 근거값 기반 설명문 2,902건 가드레일 검사 실패 0

## MY ROLE

백엔드·데이터를 맡았습니다.

- 수집·정제·채점 파이프라인(ingest·census·clean·score·changes·sensitivity), 채점 엔진과 8개 규칙의 상수 분리
- DB 5개 표 설계(snapshots·wifi_current·wifi_changes·bundle_docs·users), FastAPI, 구글·네이버 로그인 서버 검증, 프런트의 API 호출부
- GitHub Actions 자동 수집, Vercel 배포, API 계약(JSON Schema 10종)과 골든 테스트, SSID 라벨링 96개
- 신호등 이미지와 마커 마우스 올림 말풍선(이름·점수, 등급 색) 제작, 같은 좌표 AP 묶음

## TROUBLESHOOT

- **겹친 마커** — 같은 좌표에 AP가 여러 개면 겹친 마커 색이 순위표·상세 점수와 달랐습니다. 같은 좌표 AP를 마커 1개로 묶고, 위험 점수가 가장 낮은(가장 안전한) AP를 대표로 보여 주며 상세에서 같은 장소 AP로 전환하게 했습니다.
- **SSID로 보안접속을 알 수 없음** — 'Free'만 적힌 지점 20,747곳은 불명(0.5)으로 두고 WiGLE로 대조했지만 일일 한도로 1곳만 판단됐습니다. 대전 시내 정류장 4곳의 Wi-Fi 목록을 직접 확인해 Free·Secure 동시 송출을 근거 문서로 남기고 해당 SSID 330행을 secure로 바꿨습니다(대전 서구 986곳 낮음 0→216).

## LIMIT

- 시설유형·실외·노후도는 가정이며, 지점 단위 사건 데이터가 없어 점수는 위험요인 지표
- 현장 확인 4곳을 330행에 적용(표본 작음), WiGLE 대조 1곳. 구로구 접속환경 검증은 데이터에 해당 칸이 없어 못 함
- '내 위치' GPS는 범위가 이상하게 표시되어 제외, 지도를 눌러 직접 지정
- 라벨 확정 125 · 임시 45 · SSID 없음 58개 시군구, 원본은 2일 전 기준이라 현장과 다를 수 있음
