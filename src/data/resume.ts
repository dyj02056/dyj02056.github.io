export type Item = {
  heading: string;
  meta?: string;
  lines: string[];
  emphasis?: string[];
};

export type Section = {
  id: "01" | "02" | "03" | "04" | "05" | "06";
  key: string;
  title: string;
  summary: string;
  items: Item[];
};

export type Skill = {
  area: string;
  tech: string;
  evidence: string;
  strength: "강" | "중" | "중~약";
};

export type StudyNote = { title: string; href: string; desc: string };

export const profile: {
  name: string;
  tagline: string;
  headline: [string, string, string];
  comment: string;
  intro: string;
  email: string;
  github: string;
} = {
  name: "정성원",
  tagline: "신입 개발자",
  // 첫 줄 / 강조 / 나머지: "막히면 돌아가더라도," + "반드시 해결하는" + " 신입 개발자"
  headline: ["막히면 돌아가더라도,", "반드시 해결하는", " 신입 개발자"],
  comment: "AI·보안 프로젝트 7개를 두 달 반 동안 만들고, 검증합니다.",
  intro:
    "막히면 돌아가더라도, 반드시 해결하는 신입 개발자 정성원의 포트폴리오입니다. AI·보안 프로젝트 7개를 두 달 반 동안 만들고, 검증했습니다.",
  email: "dyj02056@gmail.com",
  github: "https://github.com/dyj02056",
};

export const sections: Section[] = [
  {
    id: "01",
    key: "personal",
    title: "personal",
    summary: "연락처",
    items: [
      {
        heading: "연락처",
        lines: ["email: dyj02056@gmail.com", "github: https://github.com/dyj02056"],
      },
    ],
  },
  {
    id: "02",
    key: "education",
    title: "education",
    summary: "고려대학교 바이오의공학부 졸업",
    items: [
      {
        heading: "고려대학교 바이오의공학부",
        meta: "2014.03 ~ 2023.08",
        lines: ["졸업", "3.2 / 4.5"],
      },
      {
        heading: "대전복수고등학교",
        meta: "2011.03 ~ 2014.02",
        lines: ["졸업", "자연계"],
      },
    ],
  },
  {
    id: "03",
    key: "certificates",
    title: "certificates",
    summary: "SQLD · 정보처리기사 · TOEIC 725",
    items: [
      { heading: "SQLD (SQL 개발자)", meta: "2026.12.04", lines: [] },
      { heading: "정보처리기사", meta: "2024.12.11", lines: [] },
      { heading: "TOEIC 725", meta: "2023.04.30", lines: [] },
    ],
  },
  {
    id: "04",
    key: "training",
    title: "training",
    summary: "SKT K-뉴딜 아카데미 ALEPH 수강 중",
    items: [
      {
        heading: "SKT K-뉴딜 아카데미 'ALEPH' AI·네트워크·보안 실무 교육과정",
        meta: "2026.08.11 ~ 2026.11.12",
        lines: ["대전 korea-it 아카데미"],
      },
      {
        heading: "블록체인 네트워크 보안을 적용한 AI 서비스 기반 풀스택 개발자",
        meta: "2023.02 ~ 2023.08",
        lines: ["솔데스크 강남학원"],
      },
    ],
  },
  {
    id: "05",
    key: "self-introduction",
    title: "self-introduction",
    summary: "진로를 바꾼 계기, 강점, 협업, AI 활용, 공백기",
    items: [
      {
        heading: "Q1 진로를 바꾼 계기와 가치관",
        lines: [
          "이중 전공을 접고 하나에 집중하다 개발자의 길을 정했고, 막히면 돌아가더라도 해결하는 쪽으로 움직입니다.",
          "계기 — 바이오의공학을 전공하며 전기전자 이중 전공을 병행했지만 둘 다 감당하기 어려워, 이중 전공을 포기하고 하나에 집중하기로 했습니다. 그 결정으로 졸업은 늦어졌습니다. 이 시기에 전공 수업에서 Python 프로그래밍과 게임 개발 프로젝트를 접하면서 개발자의 길을 정했습니다.",
          "확신 — 직접 만든 게임을 앱스토어에 출시했습니다. 비용 문제로 내렸지만, 결과물 배포 및 출시 경험으로 내가 만든 서비스가 사용자에게 전달되는 즐거움을 직접 느끼며 개발자라는 목표를 굳히게 되었습니다.",
          "방향 좁히기 — 이후 국비 교육으로 웹 풀스택을 배웠으나 취업이 쉽지 않았고, 범위를 넓게 잡으면 경쟁력이 없다고 판단해 AI·보안 분야로 좁혔습니다. 현재 SKT ALEPH 과정에서 AI 풀스택 포트폴리오를 만들고 있습니다.",
          "가치관 — 막힌 상황에서 멈춰 기다리기보다, 돌아가더라도 문제를 해결하는 방향으로 움직이는 것이 제가 일하는 방식입니다.",
        ],
        emphasis: ["막히면 돌아가더라도 해결하는 쪽"],
      },
      {
        heading: "Q2 장점과 단점",
        lines: [
          "생각은 짧게, 실행은 빠르게, 문제 앞에서 직접 뛰어들어 해결하는 사람입니다.",
          "강점 ① 개선이 필요한 부분을 즉시 바꾸는 실행력 (이전에 겪은 문제가 반복되어 개선이 시급할 때 켜집니다) — AI 웹 채팅을 쓰며 같은 질문을 여러 사이트에 따로 넣어 비교해야 하는 불편이 반복되자, 11개 AI 웹 채팅 중 최대 6개를 한 화면에 띄워 같은 질문을 동시에 보내는 Windows 앱과 크롬 확장(multitude_llm_ai)을 직접 만들었습니다. 16일간 커밋 72개로 v0.1.0에서 v0.18.0까지 계속 개선했고, 태그를 올리면 설치 파일과 확장 zip이 자동으로 빌드되도록 GitHub Actions를 구성했습니다.",
          "강점 ② 집요한 문제 해결력 (몰입해서 스스로 생각하고 해결책을 찾아야 할 때 켜집니다) — wifi_traffic 해커톤(개발 2일)에서 지도의 마커가 겹쳐 개별 지점을 볼 수 없는 문제는 마커 목록 기능을 직접 보완해 풀었습니다. 또 SSID만으로는 보안접속 여부를 알 수 없었는데, 조회 서비스(WiGLE)가 일일 한도로 막히자 대전 시내 정류장 4곳을 직접 찾아가 보안접속 SSID(Public WiFi Secure)가 함께 송출됨을 확인했습니다. 같은 표기(Public_WiFi_Free)의 330개 지점에 이 결과를 적용해 서구 986곳 중 '낮음' 판정이 0곳에서 216곳으로 바뀌었고, 개발 기간 안에 배포했습니다. 표본이 4곳이라 다른 표기는 '불명'으로 남겼습니다.",
          "강점 ③ 문제를 미리 방지하는 꼼꼼함 (전체 일정과 계획에 차질이 없도록 미리 준비해야 할 때 켜집니다. 조별 프로젝트의 공식 종료일이 10/29로 줄어든 상황이 그랬습니다) — login-watchdog에서 조장으로서 L3·L4 확장 협업을 시작하기 전에 조원 3명의 역할별 작업 요청서 27개(역할마다 9개)와 내부 API 계약서(K1~K12), 담당 파일 규칙을 먼저 작성해 배포했습니다. 협업 중 바뀐 사항(코어 서브넷 변경, 작업 도구 전환 등)은 요청서에 반영했고, 통합일(월·수·금)을 정해 계약서 기준으로 작업이 맞물리는지 점검하도록 했습니다.",
          "강점이 약해지는 때 — 이 강점들은 해결 방향이 잡히고 결과가 보이는 상황에서 잘 켜집니다. 반대로 상황이 제 손을 벗어났다고 느껴지면 힘이 빠집니다. 대처: 부담되는 일부터 정리하고, 짧은 시간도 쪼개 할 수 있는 일을 처리하며 다시 흐름을 만듭니다.",
          "단점 — 다른 사람의 속도에 맞추는 일이 답답해 혼자 몰입하는 경향이 있습니다. 보완: 조장을 맡았을 때는 팀원의 수준을 먼저 맞추고 역할을 나누는 방식으로 보완했습니다.",
        ],
        emphasis: ["16일간 커밋 72개", "'낮음' 판정이 0곳에서 216곳", "작업 요청서 27개"],
      },
      {
        heading: "Q3 가장 자신 있는 프로젝트",
        meta: "login-watchdog · 4인 조별 프로젝트 · 2026.09.01~10.29 공식 종료",
        lines: [
          "login-watchdog에서 조장으로 계획 수립과 초기 구현을 맡았고, 주제 범위를 좁혀 확정했습니다.",
          "수준 맞추기 — 조원들의 개발 수준 차이가 컸기 때문에 먼저 수업 내용으로 수준을 맞췄고, 진행하면서는 수업 내용을 들으며 보충할 부분이 있는지 점검했습니다.",
          "계획·역할 분담 — 수업 목차의 키워드를 LLM에 넣어 계획 초안을 만든 뒤, 조원들이 원하는 역할을 중심으로 분담했습니다.",
          "초기 구현 — 팀원들이 바로 이어서 작업할 수 있도록 웹페이지의 기본 기능을 제가 먼저 구현해 GitHub에 올렸습니다.",
          "협업 중 갈등 조율 · 문제 — 가장 큰 조율은 주제를 정할 때였습니다. 처음 주제는 너무 추상적이고 보여줄 결과물이 없다는 지적을 받았습니다.",
          "협업 중 갈등 조율 · 조율 — 보안 기능을 웹페이지에서 직접 보여주는 것으로 범위를 좁혀 확정했습니다.",
          "협업 중 갈등 조율 · 결과 — L3·L4 계층(SYN flood, 포트 스캔 등) 탐지·차단은 제가 확장 계획과 역할 분담을 맡고 조원 3명이 구현했으며, 저는 조원들의 작업이 오류 없이 맞물리도록 통합하고 문서로 정리했습니다. 또 항상 위에 떠 있는 크롬 확장 미니 관제창은 제가 직접 만들었습니다.",
        ],
      },
      {
        heading: "Q4 AI와 내 작업의 구분",
        meta: "역할 분담 — AI Input Protection Gateway",
        lines: [
          "AI에게 코드·테스트·문서 초안을 맡기고, 무엇을 만들지·어디까지 허용할지·결과가 맞는지는 제가 정합니다.",
          "프로젝트 — AI 사이트에 보내기 전에 개인정보와 비밀 값을 검사하는 Chrome 확장 프로그램과 FastAPI 서버입니다.",
          "AI가 한 일 — Claude Code가 탐지 정규식, 테스트, 화면과 문서 초안을 작성했습니다.",
          "내가 정한 것 — 테스트 데이터만 쓰고 실제 입력은 전송하지 않으며, 기본값은 자동 차단하지 않는다는 원칙을 정했습니다.",
          "내가 내린 설계 결정 ① 판정 단위는 원문이 아닌 카테고리 ID로 설계 → 원문 없이도 판정을 재현하고 검증하기 위해",
          "내가 내린 설계 결정 ② 여러 규칙에 걸리면 가장 엄격한 판정을 따르게 설계 → 가장 위험한 쪽에 맞춰 보호하기 위해",
          "내가 내린 설계 결정 ③ 승인은 내용이 바뀌면 무효가 되는 일회용으로 설계 → 승인받은 글과 실제 전송하는 글이 달라지는 것을 막기 위해",
          "AI 결과를 그대로 믿지 않고 확인한 사례 ① 마스킹할 때 줄바꿈이 어긋나는 버그를 직접 여러 번 재현했습니다.",
          "② Ollama의 로컬 모델(qwen3.5:4b)은 이를 고치지 못했습니다.",
          "③ Groq와 DeepSeek 웹 챗에 물었더니 두 모델이 거의 같은 원인 진단과 수정 코드를 주었습니다.",
          "④ 직접 옮겨 적용하기 번거로워, 작업 폴더에 접근해 수정할 수 있는 Claude Code로 돌아와 해결했습니다.",
          "⑤ 자동 테스트(vitest 964개 등)와 실제 Chrome 테스트로 확인했습니다.",
          "한계 — 정규식 기반이라 오탐·누락이 있고 실제 AI 사이트 화면은 자동 시험으로 검증하지 못했다는 한계도 README에 적었습니다.",
        ],
        emphasis: ["카테고리 ID", "가장 엄격한 판정", "일회용"],
      },
      {
        heading: "Q5 공백기 설명과 가장 힘들었던 시기, 극복 방법",
        lines: [
          "구직 기간의 어려움을 겪은 뒤 실력의 근거를 만드는 쪽으로 움직였고, 배운 직후부터 프로젝트를 계속 만들었습니다.",
          "가장 힘들었던 시기 · 시기·상황 — 국비 교육(솔데스크) 수료 직후의 구직 기간이었습니다. 약 20회 지원했지만 비전공자였고 정보처리기사도 없는 상태였습니다.",
          "가장 힘들었던 시기 · 면접 — 바로 업무를 맡을 사람을 원했는데 저는 자신이 없어 확답을 드리지 못했고, 공지 없이 면접 자리에서 테스트를 보게 되어 당황한 적도 있습니다.",
          "가장 힘들었던 시기 · 깨달음 — \"입사 후에 배우겠다\"는 태도만으로는 부족하고 실력을 보여줄 근거가 필요하다고 판단했습니다.",
          "공백기 설명 · 2024년 — 정보처리기사를 준비해 2024년 12월에 취득했고, 프로그래머스 코딩테스트와 유튜브 강의, 인터넷 자료로 개인 학습을 이어갔습니다.",
          "공백기 설명 · 2025년 — 지원을 잠시 멈추고 부모님 카페 일을 도우며 학습을 병행했고, 방향을 다시 잡을 교육과정을 찾아보았습니다. 이 과정에서 공백이 길어졌습니다.",
          "공백기 설명 · 현재 — SKT ALEPH K-뉴딜 아카데미를 알게 되어 현재 수강 중입니다.",
          "극복 방법 · 프로젝트 — ALEPH 초반에 LLM 학습법과 프롬프트 작성, 스킬·에이전트 사용법을 익힌 직후부터 프로젝트를 계속 만들었습니다. AI Input Protection Gateway, local_LLM_build(로컬 Text-to-SQL), doc-chatbot, ai-chatbot-widget, login-watchdog(팀), wifi_traffic(2인 팀), multitude_llm_ai 등입니다.",
          "극복 방법 · 행동 — 힘든 시기에 제가 한 일은 멈춰 있지 않고 할 수 있는 것부터 행동으로 옮기는 것이었습니다. 자격증을 땄고, 학습을 이어갔고, 교육을 찾아 등록했고, 배운 직후에 바로 결과물을 만들었습니다.",
          "최근 만든 것 · wifi_traffic — 해커톤 2인 팀(개발 2026.10.20~21, 발표 22일)으로 전국 공공와이파이 지점마다 공공데이터 8개 항목으로 위험요인 점수를 매겨 신호등 색으로 보여 주는 안전 지도를 만들었습니다. 저는 백엔드·데이터(수집·정제·채점 파이프라인, FastAPI, 구글·네이버 로그인 검증, 배포)를 맡았고, 화면은 팀원이 맡았으며 겹친 마커를 확인하는 목록 기능은 제가 보완했습니다. 전국 228개 시군구(원본 94,166행)를 채점했습니다.",
          "최근 만든 것 · multitude_llm — Gemini·ChatGPT·Claude 등 11개 AI 웹 채팅 중 최대 6개를 한 화면에 띄워 같은 질문을 동시에 보내고 답변을 비교하는 Windows 앱·크롬 확장을 혼자 만들었습니다(2026.10.17~11.02, v0.18.0). 태그를 올리면 설치 파일과 확장 zip이 자동으로 빌드되도록 GitHub Actions를 구성했습니다.",
        ],
        emphasis: ["실력을 보여줄 근거"],
      },
    ],
  },
  {
    id: "06",
    key: "skills",
    title: "skills",
    summary: "기술별 증거 표와 학습 정리",
    items: [
      {
        heading: "기술별 증거 표",
        lines: [
          "기술마다 그것을 쓴 저장소를 증거로 적고, 증거 강도를 강·중·중~약으로 표시했습니다.",
        ],
      },
      {
        heading: "학습 정리 (Notion, 공개)",
        lines: ["공부한 자료를 Notion에 공개해 두었습니다. 모두 참고용입니다."],
      },
    ],
  },
];

export const skills: Skill[] = [
  { area: "언어", tech: "Python", evidence: "login-watchdog, mini-watch, local_LLM_build, doc-chatbot 등", strength: "강" },
  { area: "언어", tech: "TypeScript", evidence: "ai-input-protection-gateway, plandosee, noticeboard, login-watchdog(Next.js 화면)", strength: "강" },
  { area: "언어", tech: "JavaScript / Node(서버리스 API)", evidence: "secret-vault(Vercel 함수 api/, .mjs), multitude_llm_ai(Electron 앱·크롬 확장)", strength: "중" },
  { area: "언어", tech: "Java (Spring, Oracle, jQuery)", evidence: "project2_2 (2023, 2인 팀)", strength: "중~약" },
  { area: "프론트", tech: "React / Next.js", evidence: "plandosee(Next.js 16 App Router), login-watchdog, mini-watch", strength: "강" },
  { area: "프론트", tech: "Vite+React, Tailwind v4, shadcn/ui, ECharts, Chart.js", evidence: "noticeboard, plandosee, login-watchdog, excel-report-automation", strength: "중" },
  { area: "프론트", tech: "Chrome 확장(MV3), Preact", evidence: "ai-input-protection-gateway, login-watchdog(미니 관제창), multitude_llm_ai", strength: "중" },
  { area: "백엔드", tech: "Flask", evidence: "login-watchdog(Blueprint 7개, Limiter, CSRF), mini-watch, login_test", strength: "강" },
  { area: "백엔드", tech: "FastAPI", evidence: "local_LLM_build, doc-chatbot, ai-chatbot-widget, 보호 게이트웨이 서버", strength: "강" },
  { area: "DB", tech: "PostgreSQL(Supabase, Neon), Drizzle ORM", evidence: "login-watchdog(테이블 35개, pg_cron), plandosee", strength: "강" },
  { area: "DB", tech: "SQLite, ChromaDB", evidence: "local_LLM_build, web-crawler-books, doc-chatbot", strength: "중" },
  { area: "AI", tech: "LLM API 연동(Gemini, Groq)", evidence: "ai-chatbot-widget(SSE 스트리밍), login-watchdog(조기 경보, 프롬프트 인젝션 방어), web-crawler-books", strength: "강" },
  { area: "AI", tech: "RAG(LangChain, ChromaDB, bge-m3, Ollama)", evidence: "doc-chatbot", strength: "중" },
  { area: "AI", tech: "파인튜닝·평가(QLoRA, Unsloth, Ollama, 다수결)", evidence: "local_LLM_build", strength: "강" },
  { area: "인프라", tech: "Docker / Compose, Nginx", evidence: "mini-watch, local_LLM_build, m5d2-sample, login-watchdog(Track D: nginx·Suricata·ipset)", strength: "중" },
  { area: "인프라", tech: "GitHub Actions CI, Vercel", evidence: "login-watchdog(pytest+타입검사), plandosee, noticeboard, multitude_llm_ai(릴리스 자동화) 등", strength: "중" },
  { area: "품질", tech: "pytest, Vitest", evidence: "login-watchdog(1,492개), 보호 게이트웨이(vitest 964 + 서버 84 + DOM 65), plandosee(24개)", strength: "강" },
  { area: "보안", tech: "RBAC, 감사 로그 해시 체인, 패스키/WebAuthn", evidence: "login-watchdog, secret-vault, 보호 게이트웨이", strength: "강" },
];

export const studyNotes: StudyNote[] = [
  { title: "Git/GitHub 교육과정", href: "https://app.notion.com/p/Git-GitHub-05e1ab98887b82bf806c0129b229565b", desc: "비전공자용 Git·GitHub 실전 목차, 6개 Part (참고용)" },
  { title: "C Study Advanced", href: "https://app.notion.com/p/C-Study-Advanced-3e51ab98887b80c6ae5ad9c1621ed9fe", desc: "C 12개 모듈 목차. 빌드·포인터·동적 메모리·파일 I/O (참고용)" },
  { title: "Python Study Advanced", href: "https://app.notion.com/p/Python-Study-Advanced-3c81ab98887b8159b6f8d979c48e50d2", desc: "Python3 문법~asyncio·FastAPI·OpenAI API 연동, 0~45장 (참고용)" },
  { title: "자료구조 Study", href: "https://app.notion.com/p/Study-3cd1ab98887b81579dd4c0565c02a06e", desc: "배열·트리·그래프~트라이·LRU 캐시·B-Tree, 0~16장 (참고용)" },
  { title: "Algorithm Study", href: "https://app.notion.com/p/Algorithm-Study-3cc1ab98887b81a2b68ff355065d2150", desc: "Big-O·정렬·DFS/BFS·DP 등 0~10단계 완료, 로드맵 0~15 (참고용)" },
  { title: "네트워크 공부자료", href: "https://app.notion.com/p/3ce1ab98887b81939496dac095004160", desc: "OSI 7계층·서브넷·DNS·VPN/방화벽·Zero Trust, Day 1~8 (참고용)" },
  { title: "ML·DL 커리큘럼", href: "https://app.notion.com/p/3d51ab98887b8152ac3ee90f7f3a530a", desc: "머신러닝·딥러닝 Phase 0~8 목차, 일부 단원만 본문 작성 (참고용)" },
  { title: "프로그래밍 언어 공부 자료 모음", href: "https://app.notion.com/p/b7b1ab98887b83cd9b510123f3c51e05", desc: "C·Java·Go·Rust, React·Vue·Next.js 등 16종 입문 가이드 (참고용)" },
];
