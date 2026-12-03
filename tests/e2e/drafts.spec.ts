import { test, expect, type Page } from '@playwright/test';

/**
 * Phase-4 ACCEPTANCE golden test (brief §ACCEPTANCE):
 *   demo case → T3 contains ZERO vague blanks for known facts, share fraction
 *   matches engine, statute refs + source IDs present, checklist gates the
 *   download, print preview = clean 2-page A4, Urdu version RTL-correct.
 *   Same core for T1/T2/T4.
 */

const ENGINE_FRACS = ['1/8', '7/10', '7/40']; // engine output for the demo graph

async function gotoAgent(page: Page) {
  await page.goto('/agent');
  await page.waitForFunction(() => (window as unknown as { __mhSplashDone?: boolean }).__mhSplashDone === true);
}

/** Load the demo case in /agent so /drafts pre-fills from localStorage. */
async function loadDemoCase(page: Page) {
  await gotoAgent(page);
  await page.getByTestId('demo-btn-welcome').click();
  await expect(page.getByTestId('shares-sum')).toContainText('Σ = 1');
}

async function pickAndGenerate(page: Page, tplId: string) {
  await page.goto('/drafts');
  await expect(page.getByTestId('drafts-gallery')).toBeVisible();
  await page.getByTestId(`tpl-pick-${tplId}`).click();
  await expect(page.getByTestId('facts-step')).toBeVisible();
  // Confirm gate: generate disabled until ticked.
  await expect(page.getByTestId('drafts-generate')).toBeDisabled();
  await page.getByTestId('drafts-tick').check();
  await expect(page.getByTestId('drafts-generate')).toBeEnabled();
  await page.getByTestId('drafts-generate').click();
  await expect(page.getByTestId('preview-step')).toBeVisible();
  await expect(page.getByTestId('print-page-1')).toBeVisible();
}

async function assertNoVagueBlanks(page: Page) {
  const text = await page.getByTestId('print-root').innerText();
  expect(text).not.toMatch(/\[_+\]/); // never a [___] blank
  expect(text).not.toContain('{{'); // no unresolved tokens
}

async function assertTwoPageA4(page: Page) {
  await expect(page.getByTestId('print-page-1')).toBeVisible();
  await expect(page.getByTestId('print-page-2')).toBeVisible();
  await expect(page.getByTestId('print-page-3')).toHaveCount(0);
  // No clipped content inside either sheet (overflow hidden must not hide text).
  const overflow = await page.getByTestId('print-root').evaluate((root) =>
    Array.from(root.querySelectorAll('.print-page')).map((el) => ({
      scroll: (el as HTMLElement).scrollHeight,
      client: (el as HTMLElement).clientHeight
    }))
  );
  for (const p of overflow) expect(p.scroll).toBeLessThanOrEqual(p.client); // no slack: +2px hid a sub-pixel spill that split sheets across PDF pages
  // Real PDF: exactly 2 A4 pages.
  const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
  const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) ?? []).length;
  expect(pages).toBe(2);
}

test('golden T3: demo case → zero blanks, engine shares, sources, checklist gate, 2-page A4, Urdu RTL', async ({ page }) => {
  await loadDemoCase(page);
  await page.goto('/drafts');
  await expect(page.getByTestId('drafts-gallery')).toBeVisible();

  // Pick T3 → required facts pre-filled from the case (brief §4).
  await page.getByTestId('tpl-pick-punjab-ombudsperson-complaint').click();
  await expect(page.getByTestId('facts-step')).toBeVisible();
  await expect(page.getByTestId('slot-death_date')).toHaveText('14-08-2026');
  await expect(page.getByTestId('slot-province')).toHaveText('PUNJAB');
  await expect(page.getByTestId('slot-heirs')).toContainText('wife');

  // Confirm gate: generate disabled until ticked → tick → generate.
  await expect(page.getByTestId('drafts-generate')).toBeDisabled();
  await page.getByTestId('drafts-tick').check();
  await expect(page.getByTestId('drafts-generate')).toBeEnabled();
  await page.getByTestId('drafts-generate').click();
  await expect(page.getByTestId('print-page-1')).toBeVisible();

  // 1) ZERO vague blanks for known facts; explicit instructions for unknowns.
  await assertNoVagueBlanks(page);
  const fills = page.getByTestId('fill-in');
  expect(await fills.count()).toBeGreaterThan(0);
  await expect(fills.first()).toContainText('fill before filing');
  await expect(page.getByTestId('fillins-count')).toContainText('7');

  // 2) Share fractions match the engine exactly (wife 1/8 · sons 7/10 · daughter 7/40).
  const shareCells = await page.getByTestId('share-cell').allInnerTexts();
  for (const f of ENGINE_FRACS) expect(shareCells).toContain(f);

  // 3) Statute refs + source IDs + fetch dates inside the document.
  const text = await page.getByTestId('print-root').innerText();
  expect(text).toContain('Act X of 2021');
  expect(text).toContain('s.8');
  expect(text).toContain('PLD 2023 Lahore 711');
  expect(text).toContain('src-ombudsmanpunjab-how');
  expect(text).toContain('src-lhc-pld711');
  expect(text).toContain('fetched 2026-12-02');
  expect(text).toContain('vacant since May 2025'); // Phase-0 office-status warning
  expect(text).toContain('Engine 0.1.0'); // footer: engine version
  expect(text).toContain('Template punjab-ombudsperson-complaint v1.0.0');
  expect(text).toContain('Not legal advice');

  // 4) Checklist gates the download.
  await page.getByTestId('download-open').click();
  const modal = page.getByTestId('checklist-modal');
  await expect(modal).toBeVisible();
  await expect(page.getByTestId('print-cta')).toBeDisabled();
  await expect(page.getByTestId('txt-cta')).toBeDisabled();
  for (let i = 1; i <= 5; i++) await page.getByTestId(`chk-${i}`).check();
  await expect(page.getByTestId('print-cta')).toBeEnabled();
  await expect(page.getByTestId('txt-cta')).toBeEnabled();
  await page.getByTestId('modal-close').click();
  await expect(modal).toBeHidden();

  // 5) Print preview = clean 2-page A4.
  await assertTwoPageA4(page);

  // 6) Urdu version RTL-correct.
  await page.getByTestId('lang-ur').click();
  await expect(page.getByTestId('print-root')).toHaveAttribute('dir', 'rtl');
  await expect(page.getByTestId('print-page-1')).toHaveAttribute('dir', 'rtl');
  const urText = await page.getByTestId('print-root').innerText();
  expect(urText).toMatch(/[؀-ۿ]/); // Arabic-script content
  expect(urText).toContain('شکایت');
  await assertNoVagueBlanks(page);
  await assertTwoPageA4(page);
});

const CORE = [
  { id: 'nadra-sc-loa-pack', statute: 'Succession Certificates Act', src: 'src-nadra-succession', date: '2026-12-02' },
  { id: 'succession-petition-372', statute: 's.372', src: 'src-legallawfirm-succession', date: '2026-12-02' },
  { id: 'intiqal-virasat-pack', statute: 'Punjab Land Revenue Act', src: 'src-plra-punjab', date: '2026-11-27' }
];

for (const c of CORE) {
  test(`golden ${c.id}: zero blanks, statute + sources, 2-page A4, Urdu RTL`, async ({ page }) => {
    await loadDemoCase(page);
    await pickAndGenerate(page, c.id);

    await assertNoVagueBlanks(page);

    const text = await page.getByTestId('print-root').innerText();
    expect(text).toContain(c.statute);
    expect(text).toContain(c.src);
    expect(text).toContain(`fetched ${c.date}`);
    expect(text).toContain('v1.0.0');
    // Engine fractions present wherever a share schedule renders.
    const shareCells = await page.getByTestId('share-cell').allInnerTexts();
    if (shareCells.length > 0) {
      for (const f of ENGINE_FRACS) expect(shareCells).toContain(f);
    }

    // Checklist gate.
    await page.getByTestId('download-open').click();
    await expect(page.getByTestId('print-cta')).toBeDisabled();
    for (let i = 1; i <= 5; i++) await page.getByTestId(`chk-${i}`).check();
    await expect(page.getByTestId('print-cta')).toBeEnabled();
    await page.getByTestId('modal-close').click();

    await assertTwoPageA4(page);

    // Urdu RTL.
    await page.getByTestId('lang-ur').click();
    await expect(page.getByTestId('print-root')).toHaveAttribute('dir', 'rtl');
    await assertNoVagueBlanks(page);
    await assertTwoPageA4(page);
  });
}

test('chat routes into the same pipeline: Ask agent to draft + workspace studio link', async ({ page }) => {
  await gotoAgent(page);
  await page.getByTestId('ask-draft').click();
  await expect(page).toHaveURL(/\/drafts$/);
  await expect(page.getByTestId('drafts-gallery')).toBeVisible();

  // Workspace Drafts tab → studio link.
  await gotoAgent(page);
  await page.getByTestId('demo-btn-welcome').click();
  await page.getByTestId('ws-tab-drafts').click();
  await page.getByTestId('drafts-studio-link').click();
  await expect(page).toHaveURL(/\/drafts$/);
  // Case persisted across the route change → pick is enabled immediately.
  await expect(page.getByTestId('tpl-pick-punjab-ombudsperson-complaint')).toBeEnabled();
});
