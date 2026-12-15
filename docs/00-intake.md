# 00. 접수

## 목표 (한 문장)
이력서(개발자_이력서_정성원_v4.5.pdf, 16쪽)의 내용을 바탕으로, 섹션을 누르면 자연스러운 동적 효과와 함께 내용이 펼쳐지고 프로젝트마다 상세 페이지가 있는 "손으로 만든 느낌"의 포트폴리오 랜딩페이지를 만든다.

## 원본 자료 요약
- 이력서는 이미 터미널/마크다운 콘셉트(`~/resume.md — 정성원`, `$ whoami`, `// 01 personal`)로 구성되어 있다.
- 섹션: 01 personal, 02 education, 03 certificates, 04 training, 05 self-introduction(Q1~Q5), 06 skills(증거 표), 06-2 study notes(Notion), 07 projects.
- 프로젝트 7개: AI 입력정보 보호 게이트웨이, login-watchdog, Wifi Traffic, Multitude LLM, local_LLM_build, AI 챗봇 위젯, 회사 문서 AI 챗봇.
- 프로젝트마다 WHY / STRUCTURE / FEATURES / RESULT / MY ROLE / TROUBLESHOOT / LIMIT 구조가 있다.
- PDF 안에 스크린샷 이미지가 있다(7, 8, 9, 11, 13, 14, 15, 16쪽 등).

## 제약
- 사용자 요구: (1) 섹션 클릭 시 자연스러운 동적 이펙트로 내용 표시 (2) 프로젝트 상세 기술 (3) AI가 만든 티가 나지 않는 수작업 느낌.
- 개인정보(생년월일·전화번호·주소)는 공개 사이트에 그대로 올리지 않는 것을 기본값으로 한다(설계 단계에서 확인).
- push·배포는 사용자가 허용하기 전까지 하지 않는다.

## 가정
- 프로젝트 루트는 현재 저장소 `C:\projects_jsw\-portfolio_jsw`(git, main, README.md만 존재).
- 이미지 자산은 PDF에서 추출해 쓰고, 원본 고해상도 스크린샷이 있으면 사용자가 나중에 교체한다.
- 정적 사이트(서버·DB 없음).

## 모드
- **전체 모드** (2026-12-15 사용자 선택). 이유: 섹션 7개 + 프로젝트 상세 7개로 파일이 3개를 넘고, 디자인 완성도(수작업 느낌)를 리뷰·E2E·5축 평가로 끌어올리기 위함.

## 대체 스킬 사용 항목
- PDF 읽기: Read 도구의 PDF 렌더러(poppler) 미설치 → pymupdf로 텍스트 추출.
- 그 외 필요한 스킬과 Agent 도구는 모두 사용 가능.
