import { test, expect, type Page } from '@playwright/test';

// Phase-3 acceptance (plan-agent-workspace): AppShell (no footer), demo →
// exact engine shares, real tool cards, confirm gate, [S#] → Sources with
// fetch date, UNVERIFIED badge, 360px bottom sheet, Urdu RTL.

test.setTimeout(60_000);

/** Wait out the first-open splash (it self-dismisses; pointerdown also skips). */
async function gotoAgent(page: Page) {
  await page.goto('/agent');
  await page.waitForFunction(
    () => (window as Window & { __mhSplashDone?: boolean }).__mhSplashDone === true,
    undefined,
    { timeout: 15_000 }
  );
}

function sse(events: Record<string, unknown>[]): string {
  return events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join('');
}

test('AppShell: full-screen agent, no marketing footer, top-bar chrome', async ({ page }) => {
  await gotoAgent(page);

  // R8/§1: footer is absent on /agent (Shell's footer is gone).
  await expect(page.locator('footer')).toHaveCount(0);

  // Top bar: back link, case title, device badge, EN/اردو, engine version.
  await expect(page.getByRole('link', { name: /Back to site/ })).toHaveAttribute('href', '/');
  await expect(page.locator('header').getByText('New case')).toBeVisible();
  await expect(page.getByText('Case stays on device')).toBeVisible();
  await expect(page.getByRole('button', { name: 'EN', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'اردو', exact: true })).toBeVisible();
  await expect(page.getByText(/Engine v0\.1\.0/)).toBeVisible();

  // Split view: chat composer + workspace pane both present.
  await expect(page.locator('#agent-input')).toBeVisible();
  await expect(page.getByTestId('workspace')).toBeVisible();
  await expect(page.getByTestId('step-tracker')).toBeVisible(); // default deep mode
});

test('Load demo case → shares match the engine exactly + tool card appears', async ({ page }) => {
  await gotoAgent(page);

  await page.getByTestId('demo-btn-welcome').click();

  // Engine numbers, asserted exactly (same values as tests/unit/phase3-workspace.test.ts).
  const shares = page.getByTestId('workspace');
  await expect(shares.getByTestId('share-wife')).toContainText('1/8');
  await expect(shares.getByTestId('share-son')).toContainText('7/10');
  await expect(shares.getByTestId('share-daughter')).toContainText('7/40');
  await expect(shares.getByTestId('share-brother')).toContainText('Excluded');
  await expect(shares.getByTestId('shares-sum')).toContainText('Σ = 1');

  // Real tool card in chat — faraid_engine.compute with the real Σ.
  const tool = page.getByTestId('tool-cards').getByTestId('tool-card').filter({ hasText: 'faraid_engine.compute' });
  await expect(tool).toBeVisible();
  await expect(tool).toContainText('4 heirs, Σ=1');

  // Slot intake display: 5/9 known with the missing list.
  await page.getByTestId('ws-tab-case').click();
  await expect(page.getByTestId('slots-known')).toContainText('5/9 known');
  await expect(page.getByTestId('slots-missing')).toContainText('Sect');

  // Family tab: SVG tree + hajb reason on the excluded brother.
  await page.getByTestId('ws-tab-family').click();
  await expect(page.getByTestId('family-tree').locator('svg')).toBeVisible();
  await expect(page.getByTestId('hajb-brother')).toContainText('Excluded by hijab');

  // Editable facts: bump son 2 → 3 on the Case tab → shares recompute through
  // the real engine (expected: son 3/4, daughter 1/8, Σ still 1 — unit probe numbers).
  await page.getByTestId('ws-tab-case').click();
  await page.getByRole('button', { name: '+ Son' }).click();
  await page.getByTestId('ws-tab-shares').click();
  await expect(page.getByTestId('share-son')).toContainText('3/4');
  await expect(page.getByTestId('share-daughter')).toContainText('1/8');
  await expect(page.getByTestId('shares-sum')).toContainText('Σ = 1');
  // And the edit re-locked the confirm gate (facts changed → re-confirm).
  await page.getByTestId('ws-tab-drafts').click();
  await expect(page.getByTestId('confirm-tick')).not.toBeChecked();
});

test('Confirm gate: draft request blocked until the facts are ticked', async ({ page }) => {
  await gotoAgent(page);

  let apiCalls = 0;
  await page.route('**/api/agent', async (route) => {
    apiCalls += 1;
    await route.fulfill({
      status: 200,
      headers: { 'Content-Type': 'text/event-stream; charset=utf-8' },
      body: sse([
        { type: 'status', phase: 'answering', found: 1, flow: null, mode: 'deep', kind: 'draft' },
        { type: 'answer', delta: 'NOTICE BODY — official template text.\n' },
        {
          type: 'done',
          kind: 'draft',
          draft: {
            kindId: 'legal_notice',
            title: 'Legal Notice',
            processNote: 'Filled from confirmed facts.',
            disclaimer: 'Educational only.',
            missing: [],
            body: 'NOTICE BODY — official template text.\n'
          },
          followUps: [],
          sources: [],
          provider: 'offline',
          tools: [
            { name: 'law_check', detail: 'Transfer of Property 1882 · ss.4 [S15] · 1 hit', ok: true },
            { name: 'draft_renderer', detail: 'legal_notice', ok: true }
          ]
        }
      ])
    });
  });

  // 1) Unticked → the send never leaves the client.
  await page.locator('#agent-input').fill('Draft a partition demand notice for my case');
  await page.locator('#agent-input').press('Enter');
  await expect(page.getByText('Drafting is locked')).toBeVisible();
  expect(apiCalls).toBe(0);

  // The gate opened the Drafts tab with the editable facts table + disabled CTA.
  const cta = page.getByTestId('confirm-cta');
  await expect(cta).toBeDisabled();
  await expect(page.getByTestId('confirm-tick')).not.toBeChecked();
  await expect(page.getByTestId('gate-heirs')).toBeVisible();

  // 2) Tick → CTA unlocks → real draft request goes through.
  await page.getByTestId('confirm-tick').check();
  await expect(cta).toBeEnabled();
  await expect(page.getByText('Facts confirmed')).toBeVisible();
  await cta.click();

  await expect(page.locator('[data-testid="tool-card"]', { hasText: 'draft_renderer' })).toBeVisible();
  await expect(page.locator('[data-testid="tool-card"]', { hasText: 'law_check' })).toBeVisible();
  await expect(page.getByText('NOTICE BODY — official template text.')).toBeVisible();
  expect(apiCalls).toBe(1);
});

test('Citation chip [S#] opens Sources with fetch date; unsourced → UNVERIFIED', async ({ page }) => {
  await gotoAgent(page);

  let call = 0;
  await page.route('**/api/agent', async (route) => {
    call += 1;
    const withSource = call === 1;
    await route.fulfill({
      status: 200,
      headers: { 'Content-Type': 'text/event-stream; charset=utf-8' },
      body: sse([
        { type: 'status', phase: 'answering', found: 2, flow: null, mode: 'deep' },
        {
          type: 'done',
          kind: 'reply',
          reply: withSource
            ? 'Shares follow the fixed portions — see the cited act.'
            : 'A general explanation without a bundled source.',
          followUps: [],
          sources: withSource
            ? [{ id: 'src-dataset-paklaw', title: 'Pakistani Law Dataset — structured family/property', url: 'https://example.com/paklaw' }]
            : [],
          provider: 'offline',
          tools: withSource
            ? [{ name: 'law_check', detail: 'Muslim Family Laws 1961 · ss.4,7 [S15] · 2 hits', ok: true }]
            : []
        }
      ])
    });
  });

  // Sourced reply → [S15] chip → Sources tab card with fetch date.
  await page.locator('#agent-input').fill('What does the law say about inheritance shares?');
  await page.locator('#agent-input').press('Enter');
  const chip = page.getByTestId('cite-src-dataset-paklaw');
  await expect(chip).toContainText('[S15]');
  await chip.click();
  const card = page.locator('[data-source-id="src-dataset-paklaw"]');
  await expect(card).toBeVisible();
  const paklaw = (JSON.parse(require('node:fs').readFileSync('knowledge/sources.json', 'utf8')) as { sources: { id: string; fetchedAt: string }[] }).sources.find((x) => x.id === 'src-dataset-paklaw')!;
  await expect(card).toContainText(`Fetched ${paklaw.fetchedAt}`);
  await expect(card).toContainText('S15');

  // law_check tool card from the same done event.
  await expect(page.locator('[data-testid="tool-card"]', { hasText: 'law_check' })).toBeVisible();

  // Unsourced reply → amber UNVERIFIED badge.
  await page.locator('#agent-input').fill('Explain radd in general terms');
  await page.locator('#agent-input').press('Enter');
  await expect(page.getByTestId('unverified-badge')).toBeVisible();
  await expect(page.getByTestId('unverified-badge')).toContainText('UNVERIFIED');
});

test('360px: composer usable, workspace opens as a bottom sheet', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await gotoAgent(page);

  await expect(page.locator('#agent-input')).toBeVisible();
  await page.locator('#agent-input').fill('hello');
  await expect(page.locator('#agent-input')).toHaveValue('hello');

  // Desktop pane is not rendered at 360 — the toggle opens the mobile sheet.
  await expect(page.getByTestId('workspace')).toHaveCount(0);
  await page.getByRole('button', { name: 'Workspace' }).click();
  const sheet = page.getByRole('dialog', { name: 'Workspace' });
  await expect(sheet).toBeVisible();

  // Tabs switch inside the sheet; demo loads; shares render at 360.
  await page.getByTestId('demo-btn').click();
  await expect(page.getByTestId('shares-sum')).toContainText('Σ = 1');
  await page.getByTestId('ws-tab-sources').click();
  await expect(page.getByTestId('sources-list')).toBeVisible();

  // Close the sheet.
  await sheet.getByRole('button', { name: 'Close' }).click();
  await expect(page.getByTestId('workspace')).toHaveCount(0);
});

test('Urdu: top-bar toggle flips the workspace to RTL', async ({ page }) => {
  await gotoAgent(page);

  await page.getByRole('button', { name: 'اردو', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');

  // Workspace chrome is Urdu (Nastaliq/Arabic script).
  await expect(page.getByTestId('ws-tab-shares')).toContainText('حصے');
  await expect(page.getByText('کیس صرف ڈیوائس پر')).toBeVisible();
  await expect(page.getByRole('button', { name: 'اردو', exact: true })).toHaveAttribute('aria-pressed', 'true');
});
