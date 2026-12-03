// Phase 6.5A smoke test, part 2: correct drafts flow (demo case -> pick template -> gate -> generate -> checklist)
// and the agent panes. Read-only against production.
import { chromium } from 'playwright';

const B = 'https://mirashaq-pied.vercel.app';
const log = (...a) => console.log(a.join(' '));
const norm = (s) => (s || '').replace(/\s+/g, ' ').trim();

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 950 } });
const errs = [];
const page = await ctx.newPage();
page.on('console', (m) => { if (m.type() === 'error') errs.push(`${page.url().replace(B, '')} :: ${m.text().slice(0, 180)}`); });
page.on('pageerror', (e) => errs.push(`${page.url().replace(B, '')} :: pageerror ${String(e).slice(0, 180)}`));
const count = (sel) => page.locator(sel).count();

// ---------- /drafts full flow ----------
try {
  await page.goto(B + '/drafts', { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForFunction(() => window.__mhSplashDone === true, null, { timeout: 25000 }).catch(() => {});
  await page.waitForTimeout(400);

  await page.locator('[data-testid="load-demo-drafts"]').click();
  await page.waitForTimeout(800);
  log('[drafts] demo case loaded, banner gone =', (await count('[data-testid="drafts-no-case"]')) === 0);

  // T3 = Court Court Petition u/s 372 (Succession Act 1925) — the contested/deceased-estate complaint
  await page.locator('[data-testid="tpl-pick-succession-petition-372"]').click();
  await page.waitForTimeout(900);
  log('[drafts] template picked: facts-step =', await count('[data-testid="facts-step"]'));
  const facts = norm(await page.locator('[data-testid="facts-step"]').innerText().catch(() => ''));
  log('[drafts] facts rows:', facts.slice(0, 600));
  const slotIds = await page.locator('[data-testid^="slot-"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-testid') + '=' + (e.innerText || '').trim().slice(0, 40)));
  log('[drafts] slots:', slotIds.join(' | '));
  log('[drafts] gate =', await count('[data-testid="drafts-gate"]'), '| generate disabled =', await page.locator('[data-testid="drafts-generate"]').isDisabled());
  const gateTxt = norm(await page.locator('[data-testid="drafts-gate"]').innerText().catch(() => ''));
  log('[drafts] GATE TEXT:', gateTxt.slice(0, 300));

  await page.locator('[data-testid="drafts-tick"]').check({ force: true }).catch((e) => log('tick fail', e.message.slice(0, 60)));
  await page.waitForTimeout(600);
  const gateTxt2 = norm(await page.locator('[data-testid="drafts-gate"]').innerText().catch(() => ''));
  log('[drafts] gate after tick:', gateTxt2.slice(0, 200), '| generate disabled =', await page.locator('[data-testid="drafts-generate"]').isDisabled());
  await page.screenshot({ path: 'docs/screenshots/phase6.5a-prod-drafts-gate.png' });

  await page.locator('[data-testid="drafts-generate"]').click({ timeout: 10000 });
  await page.waitForTimeout(2500);
  log('[drafts] preview-step =', await count('[data-testid="preview-step"]'), '| tables =', await count('[data-testid="draft-table"]'), '| share cells =', await count('[data-testid="share-cell"]'));
  const shares = await page.locator('[data-testid="share-cell"]').allInnerTexts().catch(() => []);
  log('[drafts] FRACTIONS:', shares.join(' '));
  const draft = norm(await page.locator('[data-testid^="print-page-"]').allInnerTexts().then((a) => a.join(' ')).catch(() => ''));
  log('[drafts] DRAFT BODY:', draft.slice(0, 900));
  log('[drafts] fill-in markers =', await count('[data-testid="fill-in"]'));
  const ur = page.locator('[data-testid="lang-ur"]');
  if (await ur.count()) {
    await ur.click().catch(() => {});
    await page.waitForTimeout(1200);
    const urText = norm(await page.locator('[data-testid^="print-page-"]').first().innerText().catch(() => ''));
    log('[drafts] URDU render chars =', urText.length, '::', urText.slice(0, 160));
    await page.locator('[data-testid="lang-en"]').click().catch(() => {});
    await page.waitForTimeout(800);
  }
  await page.screenshot({ path: 'docs/screenshots/phase6.5a-prod-drafts-preview.png', fullPage: true });

  await page.locator('[data-testid="download-open"]').click({ timeout: 8000 }).catch((e) => log('download-open fail', e.message.slice(0, 60)));
  await page.waitForTimeout(1000);
  log('[drafts] checklist modal =', await count('[data-testid="checklist-modal"]'), '| checks =', await count('[data-testid^="chk-"]'));
  log('[drafts] modal text:', norm(await page.locator('[data-testid="checklist-modal"]').innerText().catch(() => '')).slice(0, 300));
  log('[drafts] txt-cta disabled before ticks =', await page.locator('[data-testid="txt-cta"]').isDisabled().catch(() => 'n/a'));
  const chk = page.locator('[data-testid^="chk-"]');
  const cn = await chk.count();
  for (let i = 0; i < cn; i++) await chk.nth(i).check({ force: true }).catch(() => {});
  await page.waitForTimeout(700);
  log('[drafts] after all ticks: txt-cta disabled =', await page.locator('[data-testid="txt-cta"]').isDisabled().catch(() => 'n/a'), '| print-cta disabled =', await page.locator('[data-testid="print-cta"]').isDisabled().catch(() => 'n/a'));
  await page.screenshot({ path: 'docs/screenshots/phase6.5a-prod-drafts-checklist.png' });
} catch (e) { log('[/drafts] EXCEPTION ' + e.message.slice(0, 250)); }

// ---------- /agent ----------
try {
  await page.goto(B + '/agent', { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForFunction(() => window.__mhSplashDone === true, null, { timeout: 25000 }).catch(() => {});
  await page.waitForTimeout(900);
  log('\n[agent] URL =', page.url());
  log('[agent] demo buttons =', await count('[data-testid^="demo-btn"]'), '| mic =', await count('[data-testid="webspeech-mic"]'), '| voice-lang =', await count('[data-testid="voice-lang"]'), '| ask-draft =', await count('[data-testid="ask-draft"]'));
  const radios = await page.locator('[role="tab"], [role="radio"], button[aria-pressed]').allInnerTexts().catch(() => []);
  log('[agent] toggles:', radios.map(norm).filter(Boolean).slice(0, 20).join(' | '));
  const allBtns = await page.locator('button').allInnerTexts().catch(() => []);
  log('[agent] buttons:', allBtns.map(norm).filter(Boolean).slice(0, 30).join(' | '));
  const body0 = norm(await page.locator('body').innerText().catch(() => ''));
  log('[agent] body chars =', body0.length, '::', body0.slice(0, 400));
  await page.screenshot({ path: 'docs/screenshots/phase6.5a-prod-agent.png', fullPage: false });

  await page.locator('[data-testid="demo-btn-welcome"]').click({ timeout: 10000 }).catch((e) => log('demo click fail', e.message.slice(0, 80)));
  await page.waitForTimeout(6000);
  const body1 = norm(await page.locator('body').innerText().catch(() => ''));
  log('[agent] after demo, body chars =', body1.length);
  log('[agent] body:', body1.slice(0, 1400));
  log('[agent] tool-cards =', await count('[data-testid="tool-cards"]'), '| cite chips =', await count('[data-testid^="cite-"]'), '| unverified =', await count('[data-testid="unverified-badge"]'));
  await page.screenshot({ path: 'docs/screenshots/phase6.5a-prod-agent-demo.png', fullPage: true });
} catch (e) { log('[/agent] EXCEPTION ' + e.message.slice(0, 250)); }

log('\nconsole errors total:', errs.length);
errs.slice(0, 15).forEach((e) => log('  ERR ' + e));
await browser.close();
