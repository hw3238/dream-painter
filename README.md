# 🌙 꿈해몽 AI · Dream Painter

당신의 무의식을 비추는 꿈의 등불. 꿈을 적으면 AI가 그림과 해몽을 그려드립니다.

- **웹 (GitHub Pages)**: https://hw3238.github.io/dream-painter/
- **Android APK**: `/releases/dream-painter.apk` (웹 배포본 내려받기)
- **스택**: Vite + React 18 + TypeScript + Capacitor 6 (Android) + Supabase (Auth/DB)
- **AI 그림**: [Pollinations](https://image.pollinations.ai) · **해몽**: 자체 상징 사전 110종 엔진

## 주요 기능

| 기능 | 설명 |
| --- | --- |
| 음성 + 타자 기록 | Web Speech API `ko-KR` 음성 인식(Android `RECORD_AUDIO`), 언제든 타자 입력 |
| 기분 태그 | 신비로움 · 평온함 · 설렘 · 불안 · 기이함 · 행복 |
| 화풍 선택 | 기본 몽환 일러스트(Free) + 타로 골드·지브리 수채화·다크 판타지·네온 사이버(Pro) |
| AI 그림 | 768×1024 실제 생성, 별빛 스켈레톤 로딩, 실패 시 재시도 + 고품질 SVG 폴백 |
| 해몽 엔진 | 한 줄 제목 · 무의식 심리 · 전통 길몽/흉몽 · 행운 점수(원형 게이지) · 키워드 태그 · 오늘의 조언 |
| 꿈 달력 | 월별 썸네일, 연속 기록 N일, 기록한 꿈 수, 날짜별 상세 모달 |
| 꿈 카드 | Canvas 1080×1620 타로 카드, PNG 다운로드 / Web Share 공유 (`docs/screens/05-card.png`) |
| 회원 게이트 | Supabase Auth 로그인 필수, 비로그인 시 `AuthGate`만 렌더 |
| 수익화 | Free(하루 2회·기본 화풍) / Pro(월 4,900원·연 39,000원 안내), Pro 잠금 모달 |
| 관리자 | `role === 'admin'` 전용 대시보드 — 총/Pro/Free/누적 꿈, 검색·필터, Free↔Pro 즉시 PATCH |

## 실행

```bash
npm install
npm run dev        # http://127.0.0.1:5173
npm run build      # dist/
npm run test       # 단위 테스트 (해몽 엔진·달력·프롬프트)
npm run build:e2e && LD_LIBRARY_PATH=... npm run e2e   # Playwright E2E (스텁 Supabase)
npm run live       # 배포본 라이브 검증 (실제 Supabase)
```

## 구조

```
src/
  lib/      engine.ts(해몽 엔진) symbols.ts(상징 110+) art.ts(그림/폴백)
            api.ts(Supabase·스텁) auth.tsx records.ts(달력 데이터) card.ts(Canvas)
  components/ AuthGate HomeTab DreamResult CalendarTab CardsTab MyTab AdminDashboard
              ProModal CardStudio Sheet StarField
supabase/policies.sql   dream_profiles RLS 정책 (관리자 insert/승격, 권한 상승 차단 트리거)
android/                Capacitor Android 프로젝트
docs/screens/           검증 스크린샷
```

## DB

`public.dream_profiles` — id(=auth.uid), email, nickname, role(user|admin), plan(free|pro), dream_count, last_dream_at, created_at, last_seen_at

- 관리자 이메일은 JWT 이메일 기준으로 `admin/pro` insert 허용
- 일반 회원은 `user/free` insert, 자기 행의 카운터만 update
- `dream_profiles_guard` 트리거가 일반 회원의 role/plan 상승을 되돌림

## 테스트 현황

- TypeScript 오류 0 · `npm run build` 성공
- 단위 테스트 20 passed (상징 감지·해몽 결정성·점수 범위·달력·프롬프트)
- Playwright E2E 32 checks passed (게이트 잠금→가입→입력→생성→Pro 잠금→카드→달력→관리자 승격→오버플로/콘솔 0)
- 라이브 검증: `docs/LIVE-CHECK.md`
