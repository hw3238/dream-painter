/**
 * 꿈해몽 AI E2E — 가짜 Supabase 스텁 빌드(dist-e2e)로 인증 게이트부터 전체 흐름 검증
 *   npm run build:e2e && node scripts/e2e.mjs
 * 검증 항목:
 *   1) AuthGate 잠금 (본 앱 접근 차단)
 *   2) 회원가입 → 게이트 해제
 *   3) 타자 입력 + 음성 버튼 존재
 *   4) 그림·해몽 생성 (pollinations 응답은 fixture로 대체)
 *   5) Free Pro 잠금 모달 / 무료 2회 한도
 *   6) 꿈 카드 Canvas 미리보기·다운로드 버튼
 *   7) 달력 썸네일·상세 모달
 *   8) 관리자 대시보드 전체 조회 + Pro 승격 PATCH
 *   9) 390px 가로 오버플로 0, 콘솔 에러 0
 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PORT = 4180;
const BASE = `http://127.0.0.1:${PORT}/`;
const SHOTS = path.join(ROOT, 'docs', 'screens');
const FIXTURE = path.join(ROOT, 'scripts', 'fixtures', 'dream-art.png');

mkdirSync(SHOTS, { recursive: true });

if (!existsSync(path.join(ROOT, 'dist-e2e', 'index.html'))) {
  console.error('!! dist-e2e 가 없습니다. 먼저 `npm run build:e2e` 를 실행하세요.');
  process.exit(1);
}

const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', 'dist-e2e'], {
  cwd: ROOT,
  stdio: 'ignore',
});

const results = [];
const failures = [];
function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
  if (!ok) failures.push(`${name} ${detail}`);
  console.log(`${ok ? '  ✓' : '  ✗'} ${name}${detail ? ` — ${detail}` : ''}`);
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  await wait(900);
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    locale: 'ko-KR',
    timezoneId: 'Asia/Seoul',
  });

  const consoleErrors = [];
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  const step = (n) => console.log(`\n▶ ${n} (${new Date().toISOString().slice(11, 19)})`);
  step('1 auth gate');
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(m.text());
  });
  page.on('pageerror', (e) => consoleErrors.push(`pageerror: ${e.message}`));

  // AI 이미지 생성은 네트워크 대신 fixture 로 응답 (결정적 테스트)
  await context.route('https://image.pollinations.ai/**', async (route) => {
    await route.fulfill({ status: 200, contentType: 'image/png', path: FIXTURE });
  });

  // 1) 인증 게이트
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('text=당신의 무의식을', { timeout: 10000 });
  check('AuthGate 표시', await page.locator('.gate').isVisible());
  check('비로그인 시 본 앱 차단', (await page.locator('[data-testid="app-shell"]').count()) === 0);
  check('비로그인 시 하단 네비 차단', (await page.locator('.bottom-nav').count()) === 0);
  await page.screenshot({ path: path.join(SHOTS, '01-auth-gate.png'), fullPage: false });

  step('2 signup');
  // 2) 회원가입
  await page.fill('#gate-nickname', '달빛수집가');
  await page.fill('#gate-email', 'dreamer1@test.com');
  await page.fill('#gate-password', 'dream1234');
  await page.click('button[type="submit"]');
  await page.waitForSelector('[data-testid="app-shell"]', { timeout: 15000 });
  check('회원가입 후 AuthGate 해제', true);
  check('하단 4탭 표시', (await page.locator('.nav-item').count()) === 4);
  await page.screenshot({ path: path.join(SHOTS, '02-home.png') });

  step('3 input ui');
  // 3) 입력 UI
  check('타자 입력창', await page.locator('[data-testid="dream-input"]').isVisible());
  check('음성 마이크 버튼', await page.locator('[data-testid="mic-button"]').isVisible());

  step('4 pro style lock');
  // 4) Pro 화풍 잠금 → 모달
  await page.click('[data-testid="style-tarot"]');
  await page.waitForSelector('text=Dream Painter Pro', { timeout: 5000 });
  check('Free가 Pro 화풍 선택 시 업그레이드 모달', true);
  await page.screenshot({ path: path.join(SHOTS, '03-pro-modal.png') });
  await page.locator('.modal .close-btn').click();
  await wait(300);

  step('5 generate');
  // 5) 꿈 생성
  const dreamText =
    '바다 위로 거대한 고래가 떠올랐고 나는 해변에 서 있었다. 달빛이 물결에 부서지고 하늘에는 별이 쏟아졌다.';
  await page.fill('[data-testid="dream-input"]', dreamText);
  await page.click('[data-testid="mood-신비로움"]');
  await page.click('[data-testid="generate-button"]');
  await page.waitForSelector('text=꿈의 상징을 읽고 있어요', { timeout: 5000 }).catch(() => {});
  await page.waitForSelector('.result-title', { timeout: 30000 });
  const title = (await page.locator('.result-title').first().innerText()).trim();
  check('꿈 그림 + 해몽 결과 렌더', title.length > 4, title);
  check('AI 그림 표시', (await page.locator('.art-frame img').first().isVisible()));
  const luck = await page.locator('.gauge-num').first().innerText();
  check('행운 점수 게이지', Number(luck) >= 0 && Number(luck) <= 100, `${luck}점`);
  check('무의식 심리 분석', (await page.locator('text=무의식 심리 분석').count()) > 0);
  check('전통 길몽 풀이', (await page.locator('text=전통 길몽').count()) > 0);
  check('Free 심층 리포트 잠금', (await page.locator('.pro-lock').count()) > 0);
  await page.screenshot({ path: path.join(SHOTS, '04-result.png'), fullPage: true });

  step('6 card studio');
  // 6) 꿈 카드
  await page.locator('button.share-cta').click();
  await page.waitForSelector('text=꿈 카드', { timeout: 5000 });
  await page.waitForFunction(() => {
    const img = document.querySelector('.modal img[alt="꿈 카드 미리보기"]');
    return img && img.getAttribute('src')?.startsWith('data:image/png');
  }, { timeout: 20000 });
  const cardSrc = await page.locator('img[alt="꿈 카드 미리보기"]').getAttribute('src');
  check('Canvas 꿈 카드 PNG 생성', Boolean(cardSrc && cardSrc.length > 5000), `${Math.round((cardSrc?.length ?? 0) / 1024)}KB`);
  check('카드 다운로드 버튼', await page.locator('button[aria-label="PNG 다운로드"]').isEnabled());
  await page.screenshot({ path: path.join(SHOTS, '05-card.png') });
  await page.locator('.modal .close-btn').click();
  await wait(300);

  step('7 free limit');
  // 7) 두 번째 생성 후 무료 한도
  await page.locator('button:has-text("새 꿈 기록하기")').click();
  await page.fill('[data-testid="dream-input"]', '숲속에서 커다란 사슴을 만났고 손에 황금 열쇠가 쥐어져 있었다.');
  await page.click('[data-testid="generate-button"]');
  await page.waitForSelector('.result-title', { timeout: 30000 });
  check('2번째 무료 생성 성공', true);
  await page.locator('button:has-text("새 꿈 기록하기")').click();
  await page.fill('[data-testid="dream-input"]', '문이 잠겨 있었는데 열쇠가 없어서 계속 두드렸다.');
  await page.click('[data-testid="generate-button"]');
  await page.waitForSelector('text=오늘의 무료 꿈 생성 2회를 모두 사용했어요', { timeout: 6000 });
  check('무료 2회 초과 시 Pro 안내', true);
  await page.locator('.modal .close-btn').click();
  await wait(300);

  step('8 calendar');
  // 8) 달력
  await page.click('[data-testid="nav-calendar"]');
  await page.waitForSelector('[data-testid="calendar-grid"]');
  const thumbs = await page.locator('.day-cell img').count();
  check('달력에 꿈 썸네일 표시', thumbs >= 1, `${thumbs}개`);
  await page.locator('.day-cell.has-dream').first().click();
  await page.waitForSelector('text=꿈 카드 만들기', { timeout: 5000 });
  check('날짜 클릭 시 꿈 상세 모달', true);
  await page.screenshot({ path: path.join(SHOTS, '06-calendar.png') });
  await page.locator('.modal .close-btn').click();
  await wait(200);

  step('9 cards tab');
  // 9) 꿈 카드 탭
  await page.click('[data-testid="nav-cards"]');
  await page.waitForSelector('[data-testid="dream-card"]');
  const cards = await page.locator('[data-testid="dream-card"]').count();
  check('꿈 카드 목록', cards >= 2, `${cards}장`);
  await page.screenshot({ path: path.join(SHOTS, '07-cards.png') });

  step('10 my tab');
  // 10) 마이 + 일반 유저 관리자 미노출
  await page.click('[data-testid="nav-my"]');
  await page.waitForSelector('text=Dream Painter Pro');
  check('마이 · 구독 안내', (await page.locator('.pro-banner').count()) > 0);
  check('일반 유저에게 관리자 대시보드 숨김', (await page.locator('[data-testid="admin-toggle"]').count()) === 0);
  await page.screenshot({ path: path.join(SHOTS, '08-my.png') });

  step('11 logout');
  // 11) 로그아웃
  await page.locator('.menu-item.danger').click();
  await page.waitForSelector('text=당신의 무의식을', { timeout: 8000 });
  check('로그아웃 후 게이트 복귀', true);

  step('12 admin signup');
  // 12) 관리자 가입
  await page.click('button[role="tab"]:has-text("회원가입")');
  await page.fill('#gate-nickname', '꿈지기 관리자');
  await page.fill('#gate-email', 'have323807@gmail.com');
  await page.fill('#gate-password', 'admin1234');
  await page.click('button[type="submit"]');
  await page.waitForSelector('[data-testid="app-shell"]', { timeout: 15000 });
  await page.click('[data-testid="nav-my"]');
  await page.waitForSelector('[data-testid="admin-toggle"]', { timeout: 8000 });
  check('관리자 계정 → 관리자 대시보드 노출', true);
  await page.click('[data-testid="admin-toggle"]');
  await page.waitForSelector('[data-testid="admin-user-list"]');
  const rows = await page.locator('.user-row').count();
  check('관리자 전체 회원 조회', rows >= 3, `${rows}명`);
  const total = await page.locator('.admin-stat .n').first().innerText();
  check('총 회원 요약', Number(total) >= 3, `${total}명`);
  await page.screenshot({ path: path.join(SHOTS, '09-admin.png'), fullPage: true });

  step('13 promote');
  // 13) Pro 승격 PATCH
  const toggle = page.locator('[data-testid="toggle-plan-whale@example.com"]');
  const before = await toggle.innerText();
  await toggle.click();
  await page.waitForFunction(
    () => document.querySelector('[data-testid="toggle-plan-whale@example.com"]')?.textContent?.includes('Pro 해제'),
    { timeout: 6000 },
  );
  const after = await page.locator('[data-testid="toggle-plan-whale@example.com"]').innerText();
  check('Pro 승격 PATCH', before.includes('Pro 승격') && after.includes('Pro 해제'), `${before} → ${after}`);
  const proCount = await page.locator('.admin-stat .n').nth(1).innerText();
  check('Pro 회원 수 갱신', Number(proCount) >= 2, `${proCount}명`);

  // 14) 검색
  await page.fill('[data-testid="admin-search"]', 'whale');
  await wait(400);
  check('회원 검색', (await page.locator('.user-row').count()) === 1);
  await page.fill('[data-testid="admin-search"]', '');
  await wait(300);

  // 15) 390px 오버플로 / 콘솔 에러
  const overflow = await page.evaluate(() => {
    const w = document.documentElement.clientWidth;
    const bad = [] ;
    document.querySelectorAll('*').forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && (r.right > w + 1 || r.left < -1)) {
        bad.push(`${el.tagName}.${el.className}`.slice(0, 60));
      }
    });
    return { scrollWidth: document.documentElement.scrollWidth, clientWidth: w, bad: bad.slice(0, 5) };
  });
  check('390px 가로 오버플로 0', overflow.scrollWidth <= overflow.clientWidth + 1, JSON.stringify(overflow));

  check('콘솔 에러 0', consoleErrors.length === 0, consoleErrors.slice(0, 3).join(' | '));

  await browser.close();

  console.log(`\n결과: ${results.filter((r) => r.ok).length}/${results.length} 통과`);
  if (failures.length) {
    console.log('\n실패:');
    failures.forEach((f) => console.log(' - ' + f));
    process.exitCode = 1;
  }
}

main()
  .catch(async (e) => {
    console.error('E2E 예외:', e);
    process.exitCode = 1;
  })
  .finally(() => {
    server.kill();
  });
