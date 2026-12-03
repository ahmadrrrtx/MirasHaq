import { test, expect } from '@playwright/test';

const SRC = { id: 'S15', title: 'Pakistani Law Dataset', publisher: 'Hugging Face', url: 'https://huggingface.co/datasets/heyIamUmair/pakistani-law-family-criminal-property', fetchedAt: '2026-11-27' };

const sse = (tools: unknown[], reply: string, doneExtra: Record<string, unknown> = {}) =>
  [
    'data: ' + JSON.stringify({ type: 'answer', delta: reply }),
    'data: ' + JSON.stringify({ type: 'done', citations: ['S15'], sources: [SRC], tools, ...doneExtra }),
  ].join('\n\n') + '\n\n';

test('desktop: chat + workspace, demo case', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/agent');
  await page.waitForFunction(() => (window as unknown as { __mhSplashDone?: boolean }).__mhSplashDone === true);
  await page.screenshot({ path: 'docs/screenshots/phase3-01-desktop-empty.png' });
  await page.getByTestId('demo-btn-welcome').click();
  await expect(page.getByTestId('shares-sum')).toContainText('Σ = 1');
  await page.screenshot({ path: 'docs/screenshots/phase3-02-demo-shares.png' });
  await page.getByTestId('ws-tab-family').click();
  await expect(page.getByTestId('hajb-brother')).toContainText('Excluded by hijab');
  await page.screenshot({ path: 'docs/screenshots/phase3-03-family.png' });
  await page.getByTestId('ws-tab-drafts').click();
  await page.screenshot({ path: 'docs/screenshots/phase3-04-gate-unticked.png' });
  await page.getByTestId('confirm-tick').click();
  await expect(page.getByTestId('confirm-cta')).toBeEnabled();
  await page.screenshot({ path: 'docs/screenshots/phase3-05-gate-ticked.png' });
  await page.getByTestId('confirm-cta').click();
  await expect(page.getByText('NOTICE BODY').first()).toBeVisible();
  await page.screenshot({ path: 'docs/screenshots/phase3-06-draft-done.png' });
  // citation chip → sources
  await page.locator('[data-testid^="cite-"]').first().click();
  await expect(page.locator('[data-source-id="src-dataset-paklaw"]')).toBeVisible();
  await page.screenshot({ path: 'docs/screenshots/phase3-07-citation-sources.png' });
});

test('360px sheet + urdu', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto('/agent');
  await page.waitForFunction(() => (window as unknown as { __mhSplashDone?: boolean }).__mhSplashDone === true);
  await page.getByRole('button', { name: 'اردو', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await page.getByRole('button', { name: 'ورک اسپیس', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'ورک اسپیس' })).toBeVisible();
  await page.screenshot({ path: 'docs/screenshots/phase3-08-sheet-urdu-360.png' });
  await page.getByRole('dialog', { name: 'ورک اسپیس' }).getByRole('button', { name: 'بند کریں' }).click();
  await page.getByRole('button', { name: 'EN', exact: true }).click();
  await expect(page.locator('html')).not.toHaveAttribute('dir', 'rtl');
  await page.getByRole('button', { name: 'Workspace' }).click();
  await expect(page.getByRole('dialog', { name: 'Workspace' })).toBeVisible();
  await page.screenshot({ path: 'docs/screenshots/phase3-09-sheet-en-360.png' });
});

// unused mock guard: route to avoid real LLM on the draft CTA
test.beforeEach(async ({ page }) => {
  page.route('**/api/agent', async (route) => {
    const j = JSON.parse(route.request().postData() || '{}');
    const msgText = (j.messages ?? []).map((m: { text?: string }) => m.text ?? '').join(' ');
    const isDraft = /draft a partition/i.test(msgText);
    const tools = isDraft
      ? [{ id: 'draft_renderer', name: 'draft_renderer', args: { kind: 'partition_demand_notice' }, detail: 'NOTICE BODY: In the matter of the estate of …' },
         { id: 'law_check', name: 'law_check', args: {}, detail: 'Muslim Family Laws Ordinance 1961 · ss.3,7 [S15] · 4 hits' }]
      : [{ id: 'faraid_engine.compute', name: 'faraid_engine.compute', args: {}, detail: '4 heirs, Σ=1' },
         { id: 'law_check', name: 'law_check', args: {}, detail: 'Muslim Family Laws Ordinance 1961 · ss.3,7 [S15] · 4 hits' }];
    const reply = isDraft
      ? 'NOTICE BODY — official template text for the partition demand.'
      : 'Shares: wife 1/8, sons 7/10 (asaba), daughter 7/40, brother excluded (hijab). The notice is ready [S15].';
    const draftExtra = isDraft
      ? { kind: 'draft', draft: { kindId: 'partition_demand_notice', title: 'Partition Demand Notice', body: reply, disclaimer: 'Educational only — not legal advice.', missing: [], processNote: 'Filled from confirmed facts.' } }
      : {};
    await route.fulfill({ status: 200, contentType: 'text/event-stream', body: sse(tools, reply, draftExtra) });
  });
});
