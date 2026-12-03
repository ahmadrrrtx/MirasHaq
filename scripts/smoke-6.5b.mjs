// Phase 6.5B acceptance harness — runs against a BASE URL (local build or production).
// Checks: ONE filled primary CTA above the fold · situation deep links · href crawl ·
// agent first-run → guided progress chip → rail advances → next button on replies ·
// 360px usability · Urdu RTL · console errors.
import { chromium } from 'playwright';

const BASE = process.env.BASE || 'http://127.0.0.1:3000';
const log = (...a) => console.log(a.join(' '));
const norm = (s) => (s || '').replace(/\s+/g, ' ').trim();
const results = [];

const browser = await chromium.launch();

async function newPage(width = 1440, height = 950) {
  const ctx = await browser.newContext({ viewport: { width, height } });
  const page = await ctx.newPage();
  const errs = [];
  page.on('console', (m) => { if (m.type() === 'error') errs.push(`${page.url().replace(BASE, '')} :: ${m.text().slice(0, 160)}`); });
  page.on('pageerror', (e) => errs.push(`${page.url().replace(BASE, '')} :: pageerror ${String(e).slice(0, 160)}`));
  return { page, errs, ctx };
}
const settle = async (page) => {
  await page.waitForFunction(() => (window).__mhSplashDone === true, null, { timeout: 25000 }).catch(() => {});
  await page.waitForTimeout(500);
};

// ---------- 1. homepage EN ----------
{
  const { page, errs } = await newPage();
  const res = await page.goto(BASE + '/', { waitUntil: 'networkidle', timeout: 60000 });
  await settle(page);
  log(`\n### homepage status ${res.status()}`);

  const h1 = norm(await page.locator('h1').first().innerText());
  log(`H1: ${h1}`);

  // exactly one filled primary: count elements whose computed background is the brand green
  const greenButtons = await page.evaluate(() => {
    const out = [];
    const els = Array.from(document.querySelectorAll('a,button'));
    for (const el of els) {
      const cs = getComputedStyle(el);
      const bg = cs.backgroundColor.replace(/\s/g, '');
      if (bg === 'rgb(15,76,70)') {
        const r = el.getBoundingClientRect();
        if (r.width > 60 && r.height > 26) out.push({ text: (el.textContent || '').trim().slice(0, 48), top: Math.round(r.top + window.scrollY) });
      }
    }
    return out;
  });
  const aboveFold = greenButtons.filter((b) => b.top < 900);
  log(`filled-green controls: ${greenButtons.length} (above fold: ${aboveFold.length})`);
  greenButtons.forEach((b) => log(`  • ${b.text} @${b.top}px`));
  results.push(['home: exactly one filled primary above fold', aboveFold.length === 1]);

  // situation cards + hrefs
  const sits = await page.locator('[data-testid^="situation-"]').count();
  log(`situation cards: ${sits}`);
  for (const id of ['situation-held', 'situation-numbers', 'situation-sold', 'situation-papers']) {
    const href = await page.locator(`[data-testid="${id}"]`).getAttribute('href');
    log(`  ${id} → ${href}`);
  }
  log(`trust section present: ${await page.locator('[data-testid="home-trust"]').count()}`);
  log(`demo video link rendered: ${await page.locator('text=Watch the demo').count()}`);
  await page.screenshot({ path: '/home/user/mirasnama/docs/screenshots/phase6.5b-home-en.png', fullPage: true });

  // ---------- href crawl (all internal links on home) ----------
  const hrefs = await page.$$eval('a[href]', (as) => Array.from(new Set(as.map((a) => a.getAttribute('href')))));
  const internal = hrefs.filter((h) => h && h.startsWith('/') && !h.startsWith('/api'));
  log(`\n### crawling ${internal.length} internal hrefs from home`);
  const bad = [];
  for (const h of internal) {
    const r = await page.request.get(BASE + h, { maxRedirects: 5 });
    const st = r.status();
    if (st >= 400) bad.push(`${h} → ${st}`);
  }
  log(bad.length ? `DEAD LINKS: ${bad.join(', ')}` : 'dead links: none');
  results.push(['home: no dead internal links', bad.length === 0]);

  // ---------- Urdu ----------
  await page.goto(BASE + '/', { waitUntil: 'networkidle' });
  await settle(page);
  const urBtn = page.locator('nav button', { hasText: 'اردو' }).first();
  if (await urBtn.count()) await urBtn.click();
  await page.waitForTimeout(1200);
  const dir = await page.evaluate(() => document.documentElement.dir);
  const urH1 = norm(await page.locator('h1').first().innerText());
  log(`\n### Urdu home: dir=${dir}`);
  log(`H1 (ur): ${urH1}`);
  results.push(['urdu: html dir is rtl', dir === 'rtl']);
  results.push(['urdu: H1 is the Urdu headline', /انتقال|حصہ/.test(urH1)]);
  await page.screenshot({ path: '/home/user/mirasnama/docs/screenshots/phase6.5b-home-ur.png', fullPage: true });
  log(`console errors (home): ${errs.length}`);
  errs.slice(0, 6).forEach((e) => log('  ERR ' + e));
  results.push(['home: zero console errors', errs.length === 0]);
}

// ---------- 2. agent first run → guided → rail → next ----------
{
  const { page, errs } = await newPage();
  await page.goto(BASE + '/agent', { waitUntil: 'networkidle', timeout: 60000 });
  await settle(page);
  const choices = await page.locator('[data-testid^="first-run-"]').count();
  log(`\n### agent first-run choices rendered: ${choices}`);
  results.push(['agent: first-run choices (not blank chat)', choices >= 3]);
  const rail0 = await page.locator('[data-testid^="rail-"]').count();
  log(`rail steps visible on arrival: ${rail0}`);
  await page.screenshot({ path: '/home/user/mirasnama/docs/screenshots/phase6.5b-agent-firstrun.png' });

  // guided intake
  await page.locator('[data-testid="first-run-guided"]').click();
  await page.waitForTimeout(600);
  const prog1 = norm(await page.locator('[data-testid="intake-progress"]').innerText().catch(() => ''));
  log(`intake progress: ${prog1}`);
  results.push(['agent: guided intake shows progress chip', /1 of ~6|1 از/.test(prog1)]);

  const stepText = async () => norm(await page.locator('[data-testid="guided-intake"] h2').innerText().catch(() => ''));
  log(`Q1: ${await stepText()}`);
  await page.locator('[data-testid="chip-him"]').click();
  await page.locator('[data-testid="intake-next"]').click();
  await page.waitForTimeout(400);
  log(`Q2: ${await stepText()}`);
  await page.locator('[data-testid="chip-punjab"]').click();
  await page.locator('[data-testid="intake-next"]').click();
  await page.waitForTimeout(400);
  log(`Q3: ${await stepText()}`);
  await page.locator('[data-testid="heir-wife"]').click();
  await page.locator('[data-testid="heir-son"]').click();
  await page.locator('[data-testid="heir-son"]').click();
  await page.locator('[data-testid="heir-daughter"]').click();
  await page.locator('[data-testid="intake-next"]').click();
  await page.waitForTimeout(400);
  log(`Q4: ${await stepText()}`);
  await page.locator('[data-testid="chip-none"]').click().catch(() => {});
  await page.locator('[data-testid="intake-next"]').click();
  await page.waitForTimeout(400);
  log(`Q5: ${await stepText()}`);
  await page.locator('[data-testid="chip-sib-no"]').click().catch(() => {});
  await page.locator('[data-testid="intake-next"]').click();
  await page.waitForTimeout(400);
  const progLast = norm(await page.locator('[data-testid="intake-progress"]').innerText().catch(() => ''));
  log(`Q6: ${await stepText()} | ${progLast}`);
  await page.locator('[data-testid="chip-asset-land"]').click().catch(() => {});
  await page.screenshot({ path: '/home/user/mirasnama/docs/screenshots/phase6.5b-agent-intake.png' });
  await page.locator('[data-testid="intake-next"]').click();
  await page.waitForTimeout(1800);

  const railStates = await page.locator('[data-testid^="rail-"]').evaluateAll((els) =>
    els.map((e) => `${e.getAttribute('data-testid')}=${e.getAttribute('data-state')}`)
  );
  log(`rail after intake: ${railStates.join(' ')}`);
  const factsDone = railStates.some((s) => s.includes('rail-facts=done'));
  const sharesDone = railStates.some((s) => s.includes('rail-shares=done'));
  results.push(['agent: rail marks Facts done', factsDone]);
  results.push(['agent: rail marks Shares done (engine Σ=1)', sharesDone]);

  const nextBtn = page.locator('[data-testid="reply-next"] button');
  log(`next-step button on reply: ${await nextBtn.count()}`);
  if (await nextBtn.count()) log(`  text: ${norm(await nextBtn.innerText())}`);
  results.push(['agent: reply carries ONE next step', (await nextBtn.count()) === 1]);

  // advance the rail by clicking the next step (Process), which is NOT done yet
  await nextBtn.click().catch(() => {});
  await page.waitForTimeout(900);
  const railStates2 = await page.locator('[data-testid^="rail-"]').evaluateAll((els) =>
    els.map((e) => `${e.getAttribute('data-testid')}=${e.getAttribute('data-state')}`)
  );
  log(`rail after next-step: ${railStates2.join(' ')}`);
  results.push(['agent: rail advances Process after opening it', railStates2.some((s) => s.endsWith('process=done'))]);
  const wsShown = await page.locator('[data-testid="workspace"]').count();
  log(`workspace pane rendered: ${wsShown}`);
  await page.screenshot({ path: '/home/user/mirasnama/docs/screenshots/phase6.5b-agent-rail.png', fullPage: true });

  // demo case → rail. Clear storage first: a stored case correctly suppresses the
  // first-run screen (it is a first run, not a every run).
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await page.goto(BASE + '/agent', { waitUntil: 'networkidle' });
  await settle(page);
  await page.locator('[data-testid="demo-btn-welcome"]').click();
  await page.waitForTimeout(2500);
  const railDemo = await page.locator('[data-testid^="rail-"]').evaluateAll((els) =>
    els.map((e) => `${e.getAttribute('data-testid')}=${e.getAttribute('data-state')}`)
  );
  log(`rail on demo case: ${railDemo.join(' ')}`);
  const toolCollapsed = await page.locator('[data-testid="tool-card"]').first().evaluate((el) => el.getAttribute('data-expanded')).catch(() => 'n/a');
  const toolText = norm(await page.locator('[data-testid="tool-card"]').first().innerText().catch(() => ''));
  log(`tool card collapsed=${toolCollapsed} text="${toolText}"`);
  results.push(['agent: tool cards collapsed to one human line', toolCollapsed === 'false']);
  // The demo case lights Facts + Shares; Process stays open until the user opens it.
  results.push(['agent: demo case lights Facts + Shares', railDemo.some((s) => s.endsWith('facts=done')) && railDemo.some((s) => s.endsWith('shares=done'))]);
  log(`console errors (agent): ${errs.length}`);
  errs.slice(0, 6).forEach((e) => log('  ERR ' + e));
  results.push(['agent: zero console errors', errs.length === 0]);
}

// ---------- 3. 360px mobile ----------
{
  const { page, errs } = await newPage(360, 740);
  for (const p of ['/', '/agent', '/drafts']) {
    await page.goto(BASE + p, { waitUntil: 'networkidle' });
    await settle(page);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    const libBtn = await page.locator('[data-testid="nav-mobile-menu"]').count();
    log(`\n### 360px ${p}: horizontal overflow=${overflow}px · mobile library button=${libBtn}`);
    results.push([`360px ${p}: no horizontal overflow`, overflow <= 1]);
    await page.screenshot({ path: `/home/user/mirasnama/docs/screenshots/phase6.5b-360-${p === '/' ? 'home' : p.slice(1)}.png`, fullPage: false });
  }
  await page.goto(BASE + '/drafts', { waitUntil: 'networkidle' });
  await settle(page);
  const gallery = await page.locator('[data-testid^="tpl-meta-"]').count();
  log(`drafts gallery meta blocks (Who/What/Office/Fee/Time): ${gallery}`);
  const metaText = norm(await page.locator('[data-testid^="tpl-meta-"]').first().innerText().catch(() => ''));
  log(`  sample: ${metaText.slice(0, 260)}`);
  results.push(['drafts: cards show who/what/office/fee/time', gallery >= 4]);
  results.push(['360px: zero console errors', errs.length === 0]);
  log(`console errors (mobile): ${errs.length}`);
}

log('\n### RESULT TABLE');
results.forEach(([name, ok]) => log(`  ${ok ? 'PASS' : 'FAIL'}  ${name}`));
const failed = results.filter(([, ok]) => !ok);
log(`\n${results.length - failed.length}/${results.length} checks pass`);
await browser.close();
