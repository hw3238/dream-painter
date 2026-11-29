/**
 * 배포본 라이브 검증 — 실제 Supabase + 실제 Pollinations
 *   QA_FREE_EMAIL=... QA_FREE_PASSWORD=... QA_ADMIN_EMAIL=... QA_ADMIN_PASSWORD=... node scripts/live-check.mjs
 *
 * 주의: 2026-11-29 완료 시점에 QA 계정(qa.dream%@example.com)은 브리프 요구대로 삭제되었다.
 * 다시 실행하려면 Supabase Auth에 QA 계정 2개(일반/관리자)를 만들고,
 * 관리자 계정은 SQL로 role='admin' 승격한 뒤 아래 기본값 또는 환경변수를 사용한다.
 */
import { chromium } from 'playwright';
import path from 'node:path';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SHOTS = path.join(ROOT, 'docs', 'screens');
const URL = 'https://hw3238.github.io/dream-painter/';

const FREE = {
  email: process.env.QA_FREE_EMAIL ?? 'qa.dreamuser@example.com',
  password: process.env.QA_FREE_PASSWORD ?? 'DreamQA!2026',
  name: 'QA유저',
};
const ADMIN = {
  email: process.env.QA_ADMIN_EMAIL ?? 'qa.dreamadmin@example.com',
  password: process.env.QA_ADMIN_PASSWORD ?? 'DreamQA!2026',
  name: 'QA관리자',
};

mkdirSync(SHOTS, { recursive: true });

const results = [];
const failures = [];
function check(name, ok, detail = '') {
  results.push({ name, ok });
  if (!ok) failures.push(`${name} ${detail}`);
  console.log(`${ok ? '  ✓' : '  ✗'} ${name}${detail ? ` — ${detail}` : ''}`);
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (m) => console.log(`\n▶ ${m} (${new Date().toISOString().slice(11, 19)})`);

async function login(page, { email, password, nickname }) {
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('text=당신의 무의식을', { timeout: 15000 });
  await page.click('button[role="tab"]:has-text("로그인")');
  await page.fill('#gate-email', email);
  await page.fill('#gate-password', password);
  await page.click('button[type="submit"]');
  await page.waitForSelector('[data-testid="app-shell"]', { timeout: 25000 });
  void nickname;
}

async function main() {
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    locale: 'ko-KR',
    timezoneId: 'Asia/Seoul',
  });
  const errors = [];
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  page.on('console', (m) => {
    // pollinations 무료 등급의 402/429/503 은 외부 서비스 혼잡 — 폴백으로 처리되므로 앱 오류로 보지 않는다
    if (m.type() === 'error' && !/pollinations|\b(402|429|503)\b/i.test(m.text())) errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));

  log('1 live gate');
  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.waitForSelector('text=당신의 무의식을', { timeout: 20000 });
  check('라이브 AuthGate 표시', await page.locator('.gate').isVisible());
  check('비로그인 본 앱 차단', (await page.locator('[data-testid="app-shell"]').count()) === 0);
  await page.screenshot({ path: path.join(SHOTS, 'live-01-gate.png') });

  log('2 free user login (real Supabase)');
  await login(page, FREE);
  check('실제 Supabase 로그인 성공', true);
  const planBadge = await page.locator('.nav-item').count();
  check('4탭 렌더', planBadge === 4);

  log('3 real AI generation');
  await page.fill(
    '[data-testid="dream-input"]',
    '밤바다 위로 거대한 고래가 떠올랐다. 달빛이 물결 위로 흩어지고 나는 해변에 서서 그 장면을 바라보았다.',
  );
  await page.click('[data-testid="mood-신비로움"]');
  await page.click('[data-testid="generate-button"]');
  await page.waitForSelector('.result-title', { timeout: 90000 });
  const title = (await page.locator('.result-title').first().innerText()).trim();
  check('실제 해몽 결과', title.length > 4, title);
  const imgReady = await page.evaluate(async () => {
    const img = document.querySelector('.art-frame img');
    if (!img) return { ok: false };
    if (!img.complete) await new Promise((r) => {
      img.onload = r;
      img.onerror = r;
      setTimeout(r, 45000);
    });
    return { ok: img.naturalWidth > 200, w: img.naturalWidth, h: img.naturalHeight, src: img.src.slice(0, 60) };
  });
  const isFallback = String(imgReady.src ?? '').startsWith('data:image/svg');
  if (isFallback) {
    check(
      'AI 그림 폴백(외부 혼잡) + 재시도 버튼',
      (await page.locator('button:has-text("AI 그림 다시 시도하기")').count()) > 0,
      'pollinations 503 → SVG 폴백',
    );
  } else {
    check('실제 AI 그림 로드', imgReady.ok, JSON.stringify(imgReady));
  }
  const luck = await page.locator('.gauge-num').first().innerText();
  check('행운 점수', Number(luck) > 0, `${luck}점`);
  check('Free 심층 리포트 잠금', (await page.locator('.pro-lock').count()) > 0);
  await page.locator('.result-head').scrollIntoViewIfNeeded();
  await wait(900);
  await page.screenshot({ path: path.join(SHOTS, 'live-02-result.png') });
  await page.locator('.art-frame').scrollIntoViewIfNeeded();
  await wait(600);
  await page.screenshot({ path: path.join(SHOTS, 'live-02-art.png') });

  log('4 card + calendar');
  await page.locator('button.share-cta').click();
  await page.waitForFunction(() => {
    const img = document.querySelector('.modal img[alt="꿈 카드 미리보기"]');
    return img && img.getAttribute('src')?.startsWith('data:image/png');
  }, { timeout: 45000 });
  const cardLen = (await page.locator('img[alt="꿈 카드 미리보기"]').getAttribute('src'))?.length ?? 0;
  check('Canvas 카드 생성', cardLen > 5000, `${Math.round(cardLen / 1024)}KB`);
  await page.screenshot({ path: path.join(SHOTS, 'live-03-card.png') });
  await page.locator('.modal .close-btn').click();
  await wait(400);

  await page.click('[data-testid="nav-calendar"]');
  await page.waitForSelector('[data-testid="calendar-grid"]');
  check('달력 썸네일', (await page.locator('.day-cell img').count()) >= 1);
  await page.locator('.day-cell.has-dream').first().click();
  await wait(500);
  await page.screenshot({ path: path.join(SHOTS, 'live-04-calendar.png') });
  await page.locator('.modal .close-btn').click();
  await wait(300);

  log('5 admin login (real role=admin)');
  await page.click('[data-testid="nav-my"]');
  await page.waitForSelector('text=로그아웃');
  await page.locator('.menu-item.danger').click();
  await page.waitForSelector('text=당신의 무의식을', { timeout: 15000 });
  await login(page, ADMIN);
  await page.click('[data-testid="nav-my"]');
  await page.waitForSelector('[data-testid="admin-toggle"]', { timeout: 15000 });
  check('실제 admin 계정 → 관리자 대시보드', true);
  await page.click('[data-testid="admin-toggle"]');
  await page.waitForSelector('[data-testid="admin-user-list"]');
  await wait(1200);
  const rows = await page.locator('.user-row').count();
  check('실제 회원 목록 조회', rows >= 3, `${rows}명`);
  await page.screenshot({ path: path.join(SHOTS, 'live-05-admin.png') });

  log('6 real Pro promote → 계정 로그인 확인 → 원복');
  const target = page.locator('[data-testid="toggle-plan-qa.dreamuser@example.com"]');
  const beforeLabel = (await target.innerText()).trim();
  await target.click();
  await page.waitForFunction(
    () =>
      document
        .querySelector('[data-testid="toggle-plan-qa.dreamuser@example.com"]')
        ?.textContent?.includes('Pro 해제'),
    { timeout: 15000 },
  );
  const afterLabel = (await target.innerText()).trim();
  check('실제 DB Pro 승격 PATCH', beforeLabel.includes('승격') && afterLabel.includes('해제'), `${beforeLabel} → ${afterLabel}`);

  // 승격된 계정으로 다시 로그인 → Pro 잠금이 풀리는지 확인
  await page.click('[data-testid="nav-my"]');
  await page.locator('.menu-item.danger').click();
  await page.waitForSelector('text=당신의 무의식을', { timeout: 15000 });
  await login(page, FREE);
  const proPill = await page.locator('.nav-item').count();
  await page.click('[data-testid="nav-my"]');
  await page.waitForSelector('.pill.pro', { timeout: 10000 });
  check('승격 계정 로그인 시 PRO 등급 표시', proPill === 4 && (await page.locator('.pill.pro').count()) > 0);
  check('Pro 전용 화풍 잠금 해제', (await page.locator('.chip.locked').count()) === 0);
  await page.screenshot({ path: path.join(SHOTS, 'live-07-pro-user.png') });

  // 관리자로 돌아가 원복
  await page.locator('.menu-item.danger').click();
  await page.waitForSelector('text=당신의 무의식을', { timeout: 15000 });
  await login(page, ADMIN);
  await page.click('[data-testid="nav-my"]');
  await page.waitForSelector('[data-testid="admin-toggle"]', { timeout: 15000 });
  await page.click('[data-testid="admin-toggle"]');
  await page.waitForSelector('[data-testid="admin-user-list"]');
  await wait(1000);
  await page.locator('[data-testid="toggle-plan-qa.dreamuser@example.com"]').click();
  await page.waitForFunction(
    () =>
      document
        .querySelector('[data-testid="toggle-plan-qa.dreamuser@example.com"]')
        ?.textContent?.includes('Pro 승격'),
    { timeout: 15000 },
  );
  check('원상 복구(Free 해제)', true);

  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  check('390px 오버플로 0', overflow.scrollWidth <= overflow.clientWidth + 1, JSON.stringify(overflow));
  check('콘솔 에러 0', errors.length === 0, errors.slice(0, 3).join(' | '));

  await browser.close();
  console.log(`\n결과: ${results.filter((r) => r.ok).length}/${results.length} 통과`);
  if (failures.length) {
    console.log('\n실패:');
    failures.forEach((f) => console.log(' - ' + f));
    process.exitCode = 1;
  }
}

main().catch((e) => {
  console.error('LIVE 예외:', e.message);
  process.exitCode = 1;
});
