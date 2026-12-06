# 집핏(ZIPFIT) — 프론트엔드

청년·신혼부부가 LH·SH 임대 공고에 **신청할 수 있는지**를 **공고문 원문 근거와 함께** 알려 주는 웹서비스의 사용자·관리자 화면입니다.

> 서비스 소개, 판정 규칙, DB, 전체 API 목록은 백엔드 README에 있습니다 → [ZIPFIT-Backend](https://github.com/ShinWooHo/ZIPFIT-Backend)
>
> 배포 주소: **https://zipfit.site** (develop에 머지하면 GitHub Actions가 빌드해서 서버에 자동 배포)

**화면에서 보이는 집핏의 강점**

- **근거가 보이는 판정** — 공고마다 신청 가능 / 확인 필요 / 신청 불가를 보여 주고, 공고 상세에서 조건마다 결과 · 기준 · 공고문 원문 문장 · 쪽수를 함께 보여 줍니다.
- **순위까지 보는 추천** — 홈 '나에게 맞는 공고'와 공고 찾기 'TOP 3'에서 신청 가능한 공고를 내 선정 순위 → 마감 가까운 순으로 골라 이유 배지(조건 모두 충족 · 내 순위 · 마감 D-n)와 함께 보여 줍니다.
- **판정별 모아 보기 · 마감 임박 표시** — 공고 찾기 판정 탭(전체 · 신청 가능 · 확인 필요 · 신청 불가 + 개수), 오늘 마감 · D-1 빨간 배지.

---

## 기술 스택

| 구분 | 사용 |
| --- | --- |
| 프레임워크 | Vue 3.5 (Composition API, `<script setup>`) |
| 빌드 · 개발 서버 | Vite 8 |
| 배포 | nginx(Docker) 컨테이너로 `dist`를 보내고 `/api` 요청을 백엔드로 넘김, GitHub Actions 자동 배포 |
| 상태 관리 | Pinia 4 (로그인 상태, 액세스 토큰) |
| 화면 이동 | vue-router 5 (로그인 · 관리자 확인) |
| API 호출 | axios (토큰이 만료되면 자동으로 재발급 후 다시 요청) |

---

## 실행 방법

준비물: Node.js(LTS), 그리고 켜져 있는 백엔드 서버(8080). 백엔드 실행 방법은 [백엔드 README](https://github.com/ShinWooHo/ZIPFIT-Backend#3-실행-방법)를 보세요.

```powershell
# ZIPFIT-Frontend 폴더 / PowerShell
npm install
npm run dev
```

브라우저에서 <http://localhost:5173>을 엽니다.

- 프론트에는 따로 넣을 환경 변수가 없습니다.
- 개발 서버가 API 요청(`/auth`, `/users`, `/notices`, `/judgments` 등)을 백엔드 `http://localhost:8080`으로 넘겨 줍니다. 설정은 `vite.config.js`의 `proxy`에 있습니다.
- 배포용 파일 만들기: `npm run build` → `dist/` 폴더. 서버에서는 nginx가 `dist`를 보내고 `/api`로 시작하는 요청을 백엔드로 넘깁니다.

---

## 화면

| 주소 | 화면 | 로그인 |
| --- | --- | --- |
| `/` | 홈 — 로그인하고 추가 정보를 넣었으면 '나에게 맞는 공고'(추천 3개) + 최근 공고 | - |
| `/signup`, `/login` | 회원가입 (이메일 중복 확인, 개인정보 동의) · 로그인 | - |
| `/my` | my — 계정 정보 · 비밀번호 변경, 판정용 기본 정보, 알림 설정 · 관심 조건, 탈퇴 | 필요 |
| `/notices` | 공고 찾기 — 추천 TOP 3(순위 반영하기: 거주지 · 청약 납입 횟수), 유형 · 지역 · 공고명 검색, 판정 탭(전체 · 신청 가능 · 확인 필요 · 신청 불가 + 개수), 공고별 판정 배지, 마감 D-day | 필요 |
| `/notices/:id` | 공고 상세 — 내 판정(조건별 결과 · 원문 근거 · 쪽수, 추가 질문으로 최종 판정, AI 설명), 내 선정 순위, 신청현황(경쟁률), 공급정보, 첨부 공고문 | 필요 |
| `/chatbot` | 챗봇 — 공고에 대해 묻고 답하기 (`?notice=번호`면 그 공고로 시작) | 필요 |
| `/admin` | 관리자 대시보드 | 관리자 |
| `/admin/reviews`, `/admin/reviews/:id` | 공고 검수 목록 · 상세 (공고문 PDF를 옆에 띄워 조건 수정 · 추가 · 승인, SH는 접수 일정 · 공급정보 초안 확인) | 관리자 |
| `/admin/sh-notices` | SH 공고문 PDF 등록 · 등록 내역 (SH는 게시판 자동 수집이 기본, 이 화면은 예비) | 관리자 |
| `/admin/logs` | 수정 이력 | 관리자 |

---

## 실제 API 연결 상태

| 상태 | 화면 · 기능 |
| --- | --- |
| 실제 API 연결 | 회원가입 · 로그인 · 토큰 재발급 · 로그아웃, 내 계정 · 비밀번호 · 기본 정보 · 탈퇴, 알림 설정 · 관심 조건, 공고 목록 · 상세 · 추가 질문, 전체 · 공고별 판정 · AI 설명, 선정 순위 · 신청현황, 챗봇 질문 · 대화 목록 · 내역 · 삭제, 관리자 검수 목록 · 상세 · 조건 수정 · 추가 · 승인 · 공고문 PDF · 수정 이력, SH 공고문 등록 · 등록 내역 |
| 예시 데이터 | 관리자 대시보드 숫자, 검수 화면의 '다시 추출' 버튼 (`src/mocks/admin.js`) — 명세에 API가 없어서 예시로 둡니다 |

---

## 폴더 구조

```
src
├── api         # 백엔드 API 호출 함수 (기능별 파일, client.js = axios 공통 설정 · 자동 재발급)
├── views       # 화면 (user, notice, chatbot, admin, settings)
├── components  # 화면 안에서 쓰는 부품 (admin, chatbot, common, my, notice, user)
├── layouts     # 공통 틀 (머리말 AppHeader, 꼬리말 AppFooter, 관리자 화면 틀 AdminLayout)
├── router      # 화면 주소 · 로그인 / 관리자 확인
├── stores      # Pinia (auth: 로그인 상태, ui)
├── constants   # 화면에서 쓰는 고정 값
├── utils       # 공통 함수
├── directives  # 공통 디렉티브
└── mocks       # 아직 API가 없는 화면용 예시 데이터
```

---

## 개발 규칙

- 브랜치: `main` ← `develop` ← `feature/*`. `develop`에서 `feature/기능이름`을 만들어 작업하고 PR로 합칩니다.
- `node_modules`, `dist`는 커밋하지 않습니다.
- API 응답 모양이 바뀌면 `src/api`의 함수와 주석부터 고칩니다.
