// Phase 6.5A live-production smoke test, v2 — uses the real data-testids.
import { chromium } from 'playwright';

const B = 'https://mirashaq-pied.vercel.app';
const out = [];
const log = (...a) => { const s = a.join(' '); out.push(s); console.log(s); };
const norm = (s) => (s || '').replace(/\s+/g, ' ').trim();

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 950 } });
const consoleErrors = [];
const page = await ctx.newPage();
page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(`${page.url().replace(B, '')} :: ${m.text().slice(0, 170)}`); });
page.on('pageerror', (e) => consoleErrors.push(`${page.url().replace(B, '')} :: pageerror ${String(e).slice(0, 170)}`));

async function visit(path) {
  const res = await page.goto(B + path, { waitUntil: 'networkidle', timeout: 60000 }).catch(() => null);
  await page.waitForFunction(() => window.__mhSplashDone === true, null, { timeout: 25000 }).catch(() => {});
  await page.waitForTimeout(500);
  return res ? res.status() : 0;
}
const count = (sel) => page.locator(sel).count();

// ---------- /drafts ----------
try {
  const st = await visit('/drafts');
  log(`\n### /drafts  status=${st}`);
  log(`gallery tiles=${await count('[data-testid^="tpl-"]:not([data-testid^="tpl-pick-"])')} pick-buttons=${await count('[data-testid^="tpl-pick-"]')}`);
  log(`no-case banner=${await count('[data-testid="drafts-no-case"]')} demo button=${await count('[data-testid="load-demo-drafts"]')}`);
  await page.locator('[data-testid="load-demo-drafts"]').click();
  await page.waitForTimeout(3000);
  log(`after demo: facts-step=${await count('[data-testid="facts-step"]')} slots=${await count('[data-testid^="slot-"]')}`);
  const slotText = norm(await page.locator('[data-testid="facts-step"]').innerText().catch(() => ''));
  log(`facts text: ${slotText.slice(0, 520)}`);
  log(`GATE present=${await count('[data-testid="drafts-gate"]')} generate=${await count('[data-testid="drafts-generate"]')}`);
  log(`gate text: ${norm(await page.locator('[data-testid="drafts-gate"]').innerText().catch(() => '')).slice(0, 260)}`);
  log(`generate disabled (gate locked): ${await page.locator('[data-testid="drafts-generate"]').isDisabled().catch(() => 'n/a')}`);
  // tick the confirmations
  const tick = page.locator('[data-testid="drafts-tick"]');
  const n = await tick.count();
  log(`confirm checkboxes=${n}`);
  for (let i = 0; i < n; i++) { await tick.nth(i).check({ force: true }).catch(() => {}); }
  await page.waitForTimeout(1200);
  log(`gate text after tick: ${norm(await page.locator('[data-testid="drafts-gate"]').innerText().catch(() => '')).slice(0, 200)}`);
  log(`generate disabled after tick: ${await page.locator('[data-testid="drafts-generate"]').isDisabled().catch(() => 'n/a')}`);
  await page.locator('[data-testid="drafts-generate"]').click({ timeout: 8000 }).catch((e) => log('generate click: ' + e.message.slice(0, 70)));
  await page.waitForTimeout(3500);
  log(`preview-step=${await count('[data-testid="preview-step"]')} draft-table=${await count('[data-testid="draft-table"]')} share-cells=${await count('[data-testid="share-cell"]')}`);
  const shares = await page.locator('[data-testid="share-cell"]').allInnerTexts().catch(() => []);
  log(`FRACTIONS rendered: ${shares.join(' ')}`);
  const preview = norm(await page.locator('[data-testid^="print-page-"]').first().innerText().catch(() => ''));
  log(`draft body snippet: ${preview.slice(0, 420)}`);
  log(`fill-in markers=${await count('[data-testid="fill-in"]')} footer=${norm(await page.locator('[data-testid="draft-footer"]').first().innerText().catch(() => '')).slice(0, 120)}`);
  log(`download-open=${await count('[data-testid="download-open"]')}`);
  await page.locator('[data-testid="download-open"]').click({ timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(1200);
  log(`checklist modal (gate on download)=${await count('[data-testid="checklist-modal"]')} checks=${await count('[data-testid^="chk-"]')}`);
  log(`modal note: ${norm(await page.locator('[data-testid="checklist-modal"]').innerText().catch(() => '')).slice(0, 240)}`);
  await page.locator('[data-testid="modal-close"]').click({ timeout: 5000 }).catch(() => {});
  await page.screenshot({ path: 'docs/screenshots/phase6.5a-prod-drafts.png', fullPage: true });
} catch (e) { log('[/drafts] EXCEPTION ' + e.message.slice(0, 200)); }

// ---------- /agent ----------
try {
  const st = await visit('/agent');
  log(`\n### /agent  status=${st}`);
  log(`demo buttons=${await count('[data-testid^="demo-btn"]')} mic=${await count('[data-testid="webspeech-mic"], [data-testid="voice-lang"]')}`);
  const tabs = await page.locator('button[role="tab"], [role="tab"]').allInnerTexts().catch(() => []);
  log(`tabs (${tabs.length}): ${tabs.map(norm).join(' | ')}`);
  const btns = await page.locator('main button').allInnerTexts().catch(() => []);
  log(`main buttons: ${btns.map(norm).filter(Boolean).slice(0, 22).join(' | ')}`);
  const d = page.locator('[data-testid="demo-btn-welcome"]');
  if (await d.count()) {
    await d.click({ timeout: 8000 }).catch(() => {});
    await page.waitForTimeout(4000);
  }
  const body = norm(await page.locator('main').innerText().catch(() => ''));
  log(`body after demo (${body.length} chars): ${body.slice(0, 700)}`);
  const panes = await page.locator('main [data-pane], main aside, main section').count();
  log(`panes/sections/asides=${panes}`);
  log(`tool-cards=${await count('[data-testid="tool-cards"]')} cite chips=${await count('[data-testid^="cite-"]')} unverified badge=${await count('[data-testid="unverified-badge"]')}`);
  await page.screenshot({ path: 'docs/screenshots/phase6.5a-prod-agent.png', fullPage: true });
} catch (e) { log('[/agent] EXCEPTION ' + e.message.slice(0, 200)); }

// ---------- /hisse calculator + home ----------
try {
  const st = await visit('/hisse');
  log(`\n### /hisse  status=${st}`);
  const body = norm(await page.locator('main').innerText().catch(() => ''));
  log(`body: ${body.slice(0, 300)}`);
  const addMale = page.locator('button:has-text("Male")').first();
  log(`heir add controls: ${await page.locator('button:has-text("Male"), button:has-text("Female")').count()}`);
  await page.screenshot({ path: 'docs/screenshots/phase6.5a-prod-hisse.png', fullPage: false });
} catch (e) { log('[/hisse] EXCEPTION ' + e.message.slice(0, 160)); }

for (const p of ['/', '/laws', '/guides', '/sources']) {
  try {
    const st = await visit(p);
    if (p === '/laws') {
      const q = page.locator('#laws-q');
      await q.fill('s.372');
      await page.waitForTimeout(3000);
      const body = norm(await page.locator('main').innerText().catch(() => ''));
      const i = body.indexOf('372');
      log(`\n### /laws  status=${st}  s.372 in results=${i > -1}`);
      log(`laws excerpt: ${body.slice(Math.max(0, i - 60), i + 320)}`);
    } else {
      const body = norm(await page.locator('main').innerText().catch(() => ''));
      log(`\n### ${p}  status=${st}  mainText=${body.length}ch :: ${body.slice(0, 150)}`);
    }
    await page.screenshot({ path: `docs/screenshots/phase6.5a-prod-${p === '/' ? 'home' : p.slice(1)}.png`, fullPage: false });
  } catch (e) { log(`[${p}] EXCEPTION ` + e.message.slice(0, 160)); }
}

log(`\n### console errors: ${consoleErrors.length}`);
consoleErrors.slice(0, 15).forEach((e) => log('  ERR ' + e));
await browser.close();
