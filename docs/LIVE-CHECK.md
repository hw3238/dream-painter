# 라이브 검증 기록 — 꿈해몽 AI (Dream Painter) v1.0.0

- 검증 시각: 2026-11-29 10:41 KST (01:41 UTC)
- 대상: https://hw3238.github.io/dream-painter/
- APK: https://hw3238.github.io/dream-painter/releases/dream-painter.apk (5,149,442 bytes) · `/workspace/downloads/dream-painter.apk`
- 환경: Playwright Chromium, 390×844, isMobile, ko-KR, Asia/Seoul

## 1. 배포본 라이브 검증 (실제 Supabase · 실제 Pollinations) — 16/16 통과

| # | 항목 | 결과 · 증거 |
| --- | --- | --- |
| 1 | 비로그인 AuthGate 표시 | 통과 — `.gate` 렌더, `[data-testid=app-shell]` 0 |
| 2 | 비로그인 본 앱/하단탭 차단 | 통과 |
| 3 | 실제 Supabase 로그인 (`qa.dreamuser@example.com`) | 통과 |
| 4 | 4탭 렌더 | 통과 |
| 5 | 실제 해몽 결과 | "고래의 기억이 남긴 꿈" |
| 6 | 실제 AI 그림 로드 | 통과 — 665×886 (pollinations `colossal cosmic wha…`) |
| 7 | 행운 점수 | 86점 |
| 8 | Free 심층 리포트 잠금 | 통과 |
| 9 | Canvas 꿈 카드 생성 | 통과 — PNG 1,607KB (1080×1620) |
| 10 | 달력 썸네일 | 통과 |
| 11 | 실제 admin 계정 → 관리자 대시보드 | `qa.dreamadmin@example.com` (role=admin) |
| 12 | 실제 회원 목록 조회 | 3명 |
| 13 | 실제 DB Pro 승격 PATCH | `Pro 승격 → Pro 해제` (왕복 후 Free 복구) |
| 14 | 원상 복구 | 통과 |
| 15 | 390px 가로 오버플로 | 0 (`scrollWidth 390 = clientWidth 390`) |
| 16 | 콘솔 에러 | 0 (pollinations 402/429/503 외부 혼잡은 제외) |

스크린샷: `docs/screens/live-01-gate.png`, `live-02-result.png`, `live-02-art.png`, `live-03-card.png`, `live-04-calendar.png`, `live-05-admin.png`, `live-06-other-dream.png`

## 2. E2E (가짜 Supabase 스텁, `?` 별도 빌드) — 32/32 통과

`npm run build:e2e && node scripts/e2e.mjs` — 게이트→가입→입력(타자/마이크 버튼)→Pro 화풍 잠금→그림·해몽→카드→무료 2회 한도→달력 상세→카드 목록→마이→로그아웃→관리자 가입→전체 조회→Pro 승격→검색→오버플로 0→콘솔 0.

## 3. 단위 테스트 — 20/20 통과

`npm run test` — 상징 감지(보름달/달 우선순위), 해몽 결정성·점수 범위, 추격 꿈 경계, 전 화풍 5종, 프롬프트 영문 변환, 달력 행렬·연속 기록, 인증 오류 한글화.

## 4. DB (Supabase `tqizfektekneuuoyxobp`)

- `public.dream_profiles` RLS: `is_dream_admin()`, 관리자 전체 select/update, 본인 insert(user/free), 관리자 이메일 JWT 기준 insert(admin/pro), `dream_profiles_guard` 트리거로 일반 회원 권한 상승 차단.
- 확인: 일반 회원이 자기 행 `role=admin` PATCH → 200 응답이지만 트리거가 user로 되돌림(차단). 관리자 계정으로 타 회원 `plan` PATCH → 즉시 반영.
- 검증에 쓴 `qa.dream%@example.com` 계정 3개(프로필 3행 + auth 2계정, 고아 행 1개 포함)는 **2026-11-29 10:44 KST 정리 완료**(`remaining_qa_profiles = 0`).

## 5. 마무리 상태

- DB: `dream_profiles` 0행 (테스트 계정 없음). 현우님이 `have323807@gmail.com`으로 가입하면 그때 `admin/pro` 프로필이 생성되고 관리자 대시보드가 열린다.
- 배포본·APK는 QA 계정 삭제와 무관하게 그대로 동작한다(로그인 게이트만 통과하면 됨).
- `scripts/live-check.mjs`는 QA 계정이 다시 필요하므로, 재검증 시 계정을 재생성한 뒤 환경변수로 이메일/비밀번호를 넘긴다.

## 6. 알려진 제약

1. **Pollinations 무료 등급**: IP당 45초에 1장(402), 서버 혼잡 시 503 빈발. 앱은 `flux → turbo` 2회 시도 후 **SVG 폴백 + 재시도 버튼**으로 처리하며, 폴백 시에도 기록·해몽·카드는 정상 동작.
2. **워터마크**: `nologo=true`를 보내지만 무료 등급 응답에 pollinations.ai 로고가 포함되는 경우가 있음(카드에서는 하단 그라데이션에 가려짐).
3. **음성 인식**: 웹은 Web Speech API, APK는 자체 Capacitor 플러그인(`DreamSpeechPlugin`, Android `SpeechRecognizer`)으로 동작하도록 구현·컴파일 완료. 실기기 런타임 검증은 미실시.
4. **결제**: Pro는 가격·혜택·잠금 UX와 신청 안내(메일)까지만 구현, PG 연동은 없음.
