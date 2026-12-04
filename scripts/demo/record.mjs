// Phase 6.5B demo recorder — drives the LIVE production build at 1920x1080 and
// writes PNG frame sequences into /home/user/video/frames/<scene>/.
// No synthetic UI: every frame is the real app.
import { chromium } from 'playwright';
import { mkdirSync, rmSync } from 'node:fs';

const BASE = process.env.BASE || 'https://mirashaq-pied.vercel.app';
const OUT = '/home/user/video/frames';
const FPS = 15;                 // capture rate; edit step re-times to 30fps
const W = 1920, H = 1080;

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: W, height: H },
  deviceScaleFactor: 1,
  reducedMotion: 'reduce',
  locale: 'en-US'
});

// Kill the splash + language chooser so recordings start on real content.
await ctx.addInitScript(() => {
  try {
    localStorage.setItem('mh-lang-chosen', 'en');
    sessionStorage.setItem('mh-splash-seen', '1');
  } catch { /* ignore */ }
});

const page = await ctx.newPage();

// Playwright screenshots never include the OS pointer, so we draw our own cursor
// (a real brand-teal arrow) plus a click ripple — the viewer must always know
// where the action is happening. Injected into every page load.
const CURSOR_JS = () => {
  const style = document.createElement('style');
  style.textContent = `
    #mh-cursor { position: fixed; z-index: 2147483647; width: 26px; height: 34px; pointer-events: none;
      transform: translate(-3px, -2px); filter: drop-shadow(0 2px 3px rgba(0,0,0,.35)); transition: none; }
    #mh-ripple { position: fixed; z-index: 2147483646; width: 18px; height: 18px; margin: -9px 0 0 -9px;
      border-radius: 999px; border: 3px solid rgba(15,76,70,.85); background: rgba(15,76,70,.18);
      pointer-events: none; animation: mhripple .55s ease-out forwards; }
    @keyframes mhripple { from { transform: scale(.6); opacity: .95 } to { transform: scale(2.6); opacity: 0 } }
    .mh-spot { outline: 3px solid #0f766e !important; outline-offset: 3px !important;
      box-shadow: 0 0 0 9px rgba(15,118,110,.14) !important; border-radius: 10px !important; }
  `;
  document.head.appendChild(style);
  const c = document.createElement('div');
  c.id = 'mh-cursor';
  c.innerHTML = `<svg viewBox="0 0 26 34" xmlns="http://www.w3.org/2000/svg">
    <path d="M2 1.5 L2 26 L8.6 20.2 L13.2 31.6 L17.6 29.8 L13 18.6 L21.5 18.2 Z"
      fill="#ffffff" stroke="#0f4c46" stroke-width="1.8" stroke-linejoin="round"/></svg>`;
  document.body.appendChild(c);
};
page.on('domcontentloaded', () => { page.evaluate(CURSOR_JS).catch(() => {}); });

let scene = '';
let n = 0;
async function shot() {
  await page.screenshot({ path: `${OUT}/${scene}/${String(n).padStart(5, '0')}.png` });
  n += 1;
}
function begin(name) { scene = name; n = 0; mkdirSync(`${OUT}/${scene}`, { recursive: true }); }
const wait = (ms) => page.waitForTimeout(ms);

/** Screenshot every ~70ms while an async action runs. */
async function roll(action, ms) {
  const t0 = Date.now();
  const frames = [];
  const p = (async () => { await action(); })();
  while (Date.now() - t0 < ms) {
    await shot();
    await wait(1000 / FPS - (Date.now() - t0) % (1000 / FPS));
  }
  await p;
  return frames;
}

/** Smooth synthetic cursor: moves the real mouse so hover states fire. */
async function moveCursor(to, steps = 26, ms = 700) {
  const from = page.__cursor || { x: W / 2, y: H / 2 };
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; // easeInOutQuad
    const x = from.x + (to.x - from.x) * e;
    const y = from.y + (to.y - from.y) * e;
    await page.mouse.move(x, y);
    page.__cursor = { x, y };
    await page.evaluate(([cx, cy]) => {
      const el = document.getElementById('mh-cursor');
      if (el) { el.style.left = cx + 'px'; el.style.top = cy + 'px'; }
    }, [x, y]).catch(() => {});
    await wait(ms / steps);
  }
}
/** Visual click: ripple at the element centre, then the real click. */
async function clickEl(el) {
  const box = await el.boundingBox();
  if (box) {
    const x = box.x + box.width / 2, y = box.y + box.height / 2;
    await page.evaluate(([cx, cy]) => {
      const r = document.createElement('div');
      r.id = 'mh-ripple';
      r.style.left = cx + 'px'; r.style.top = cy + 'px';
      document.body.appendChild(r);
      setTimeout(() => r.remove(), 600);
    }, [x, y]).catch(() => {});
  }
  await el.click({ force: true }).catch(() => {});
}

/** Teal outline on the element under discussion (cleared on the next one). */
async function spotlight(sel) {
  await page.evaluate((s) => {
    document.querySelectorAll('.mh-spot').forEach((e) => e.classList.remove('mh-spot'));
    const el = document.querySelector(s);
    if (el) el.classList.add('mh-spot');
  }, sel).catch(() => {});
}
async function unspot() {
  await page.evaluate(() => document.querySelectorAll('.mh-spot').forEach((e) => e.classList.remove('mh-spot'))).catch(() => {});
}

async function hold(ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) { await shot(); await wait(1000 / FPS); }
}
async function holdAt(el, ms = 900) {
  const box = await el.boundingBox();
  if (box) await moveCursor({ x: box.x + box.width / 2, y: box.y + box.height / 2 });
  await hold(ms);
}
const settle = async () => {
  await page.waitForFunction(() => window.__mhSplashDone === true, null, { timeout: 30000 }).catch(() => {});
  await wait(400);
};

const scenes = [];

// ————————————————————————— 02 · HOMEPAGE —————————————————————————
{
  await page.goto(BASE + '/', { waitUntil: 'networkidle', timeout: 90000 });
  await settle();
  begin('02-home');
  await hold(1200);
  await spotlight('[data-testid="home-primary-cta"]');
  await holdAt(page.locator('[data-testid="home-primary-cta"]'), 1600);
  await unspot();
  await holdAt(page.locator('[data-testid="home-secondary-link"]'), 900);
  await page.evaluate(() => document.querySelector('[data-testid="home-situations"]')?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
  await hold(1400);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
  await hold(800);
  scenes.push('02-home');
}

// ————————————————————————— 03 · SITUATION CARDS —————————————————————————
{
  begin('03-situations');
  for (const id of ['situation-held', 'situation-numbers', 'situation-sold', 'situation-papers']) {
    await holdAt(page.locator(`[data-testid="${id}"]`), 700);
  }
  await page.evaluate(() => document.querySelector('[data-testid="home-situations"]')?.scrollIntoView({ block: 'center', behavior: 'smooth' }));
  await hold(700);
  await holdAt(page.locator('[data-testid="situation-held"]'), 900);
  await roll(async () => {
    await clickEl(page.locator('[data-testid="situation-held"]'));
    await page.waitForLoadState('networkidle');
    await settle();
  }, 1400);
  scenes.push('03-situations');
}

// ————————————————————————— 04 · AGENT FIRST RUN + INTAKE —————————————————————————
{
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await page.goto(BASE + '/agent', { waitUntil: 'networkidle', timeout: 90000 });
  await settle();
  begin('04-agent');
  await hold(900);
  const choices = page.locator('[data-testid="first-run-choices"]');
  await holdAt(page.locator('[data-testid="first-run-guided"]'), 1200);
  await holdAt(page.locator('[data-testid="first-run-calc"]'), 700);
  await holdAt(page.locator('[data-testid="demo-btn-welcome"]'), 700);
  await holdAt(page.locator('[data-testid="first-run-guided"]'), 400);

  await roll(async () => { await clickEl(page.locator('[data-testid="first-run-guided"]')); }, 900);
  await hold(700);
  const intake = page.locator('[data-testid="guided-intake"]');
  await holdAt(page.locator('[data-testid="intake-progress"]'), 900);

  // Q1 · who passed away
  await holdAt(page.locator('[data-testid="chip-him"]'), 700);
  await roll(async () => { await clickEl(page.locator('[data-testid="chip-him"]')); }, 450);
  await roll(async () => { await clickEl(page.locator('[data-testid="intake-next"]')); }, 700);

  // Q2 · province
  await holdAt(page.locator('[data-testid="intake-progress"]'), 600);
  await holdAt(page.locator('[data-testid="chip-punjab"]'), 650);
  await roll(async () => { await clickEl(page.locator('[data-testid="chip-punjab"]')); }, 400);
  await roll(async () => { await clickEl(page.locator('[data-testid="intake-next"]')); }, 700);

  // Q3 · heirs (tap counts)
  await holdAt(page.locator('[data-testid="heir-wife"]'), 550);
  await clickEl(page.locator('[data-testid="heir-wife"]'));
  await hold(450);
  await holdAt(page.locator('[data-testid="heir-son"]'), 400);
  await clickEl(page.locator('[data-testid="heir-son"]'));
  await hold(350);
  await clickEl(page.locator('[data-testid="heir-son"]'));
  await hold(350);
  await holdAt(page.locator('[data-testid="heir-daughter"]'), 400);
  await clickEl(page.locator('[data-testid="heir-daughter"]'));
  await hold(650);
  await roll(async () => { await clickEl(page.locator('[data-testid="intake-next"]')); }, 600);

  // Q4 · parents, Q5 · siblings
  await holdAt(page.locator('[data-testid="chip-none"]'), 650);
  await clickEl(page.locator('[data-testid="chip-none"]'));
  await hold(350);
  await roll(async () => { await clickEl(page.locator('[data-testid="intake-next"]')); }, 600);
  await holdAt(page.locator('[data-testid="chip-sib-no"]'), 650);
  await clickEl(page.locator('[data-testid="chip-sib-no"]'));
  await hold(350);
  await roll(async () => { await clickEl(page.locator('[data-testid="intake-next"]')); }, 600);

  // Q6 · assets → finish
  await holdAt(page.locator('[data-testid="intake-progress"]'), 800);
  await holdAt(page.locator('[data-testid="chip-asset-land"]'), 600);
  await clickEl(page.locator('[data-testid="chip-asset-land"]'));
  await hold(300);
  await clickEl(page.locator('[data-testid="chip-asset-bank"]'));
  await hold(500);
  await roll(async () => { await clickEl(page.locator('[data-testid="intake-next"]')); }, 1200);
  scenes.push('04-agent');
}

// ————————————————————————— 05 · RAIL + SHARES —————————————————————————
{
  begin('05-shares');
  await hold(600);
  await spotlight('[data-testid="case-rail"]');
  await holdAt(page.locator('[data-testid="case-rail"]'), 1500);
  await unspot();
  const sharesTab = page.locator('[data-testid="ws-tab-shares"]');
  if (await sharesTab.count()) await holdAt(sharesTab, 1200);
  const tool = page.locator('[data-testid="tool-card"]').first();
  if (await tool.count()) {
    await holdAt(tool, 900);
    await roll(async () => { await clickEl(tool.locator('button').first()); }, 800);
  }
  await hold(900);
  scenes.push('05-shares');
}

// ————————————————————————— 06 · PROCESS + SOURCES —————————————————————————
{
  begin('06-process');
  const next = page.locator('[data-testid="reply-next"] button').first();
  if (await next.count()) {
    await holdAt(next, 900);
    await roll(async () => { await next.click(); }, 1000);
  }
  await hold(900);
  const routeTab = page.locator('[data-testid="ws-tab-route"]');
  if (await routeTab.count()) await holdAt(routeTab, 900);
  await hold(900);
  const srcTab = page.locator('[data-testid="ws-tab-sources"]');
  if (await srcTab.count()) { await holdAt(srcTab, 600); await srcTab.click(); await hold(1300); }
  scenes.push('06-process');
}

// ————————————————————————— 07 · DRAFTS —————————————————————————
{
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await page.goto(BASE + '/drafts', { waitUntil: 'networkidle', timeout: 90000 });
  await settle();
  begin('07-drafts');
  await hold(1000);
  await page.evaluate(() => document.querySelector('[data-testid="drafts-gallery"]')?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
  await hold(600);
  const card = page.locator('[data-testid="tpl-succession-petition-372"]');
  await holdAt(card, 1100);
  await page.evaluate(() => document.querySelector('[data-testid="tpl-meta-succession-petition-372"]')?.scrollIntoView({ block: 'center', behavior: 'smooth' }));
  await hold(1200);
  await holdAt(page.locator('[data-testid="load-demo-drafts"]'), 900);
  await roll(async () => { await clickEl(page.locator('[data-testid="load-demo-drafts"]')); }, 900);
  await hold(600);
  await holdAt(page.locator('[data-testid="tpl-pick-succession-petition-372"]'), 900);
  await roll(async () => { await clickEl(page.locator('[data-testid="tpl-pick-succession-petition-372"]')); }, 900);
  await hold(1100);
  await spotlight('[data-testid="drafts-gate"]');
  await holdAt(page.locator('[data-testid="drafts-gate"]'), 1500);
  await unspot();
  await roll(async () => { await clickEl(page.locator('[data-testid="drafts-tick"]')); }, 900);
  await hold(600);
  await holdAt(page.locator('[data-testid="drafts-generate"]'), 700);
  await roll(async () => { await clickEl(page.locator('[data-testid="drafts-generate"]')); }, 1600);
  await hold(900);
  await page.evaluate(() => document.querySelector('[data-testid="draft-table"]')?.scrollIntoView({ block: 'center', behavior: 'smooth' }));
  await hold(1800);
  await spotlight('[data-testid="draft-table"]');
  await holdAt(page.locator('[data-testid="share-cell"]').first(), 1400);
  await unspot();
  await page.evaluate(() => document.querySelector('[data-testid="print-page-1"]')?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
  await hold(1400);
  await holdAt(page.locator('[data-testid="download-open"]'), 800);
  await roll(async () => { await clickEl(page.locator('[data-testid="download-open"]')); }, 900);
  await hold(1400);
  const chks = page.locator('[data-testid^="chk-"]');
  const cn = await chks.count();
  for (let i = 0; i < Math.min(cn, 5); i++) {
    await chks.nth(i).check({ force: true }).catch(() => {});
    await hold(260);
  }
  await hold(1200);
  scenes.push('07-drafts');
}

// ————————————————————————— 08 · URDU —————————————————————————
{
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await page.goto(BASE + '/', { waitUntil: 'networkidle', timeout: 90000 });
  await settle();
  const ur = page.locator('nav button', { hasText: 'اردو' }).first();
  await ur.click().catch(() => {});
  await wait(1400);
  begin('08-urdu');
  await hold(1600);
  await page.evaluate(() => window.scrollBy({ top: 240, behavior: 'smooth' }));
  await hold(1600);
  scenes.push('08-urdu');
}

console.log(JSON.stringify({ scenes, frames: scenes.map((s) => `${s}`) }));
await browser.close();
