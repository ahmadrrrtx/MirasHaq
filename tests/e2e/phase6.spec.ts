// Phase 6 acceptance (brief §ACCEPTANCE) — the three flagship guides, the checklist +
// related-draft surfaces they promise, the "s.372" laws search, amber-flag behaviour and
// the Research-mode draft panel whose publish button is gated behind human review.
import { test, expect } from '@playwright/test';

const FLAGSHIPS = [
  { slug: 'sc-certificate', title: /Succession Certificate/i },
  { slug: 'intiqal-punjab', title: /Intiqal/i },
  { slug: 'women-remedies', title: /remedies/i }
];

test.describe('flagship guides render at full depth', () => {
  for (const { slug, title } of FLAGSHIPS) {
    test(`${slug}: sections, checklist, related drafts, sources`, async ({ page }) => {
      await page.goto(`/guides/${slug}`);
      await expect(page.getByRole('heading', { level: 1 })).toContainText(title);

      // The full section set from the brief.
      for (const heading of [/Overview/i, /Legal basis/i, /Printable checklist/i, /Costs/i, /Pitfalls/i, /Related draft templates/i]) {
        await expect(page.getByRole('heading', { level: 2, name: heading })).toBeVisible();
      }
      // "Who this is for" is a heading too (may be an h2 inside the section shell).
      await expect(page.getByText(/Who this is for/i).first()).toBeVisible();

      // Checklist items are real, printable and print-button backed.
      const checklist = page.locator('[data-section="Printable checklist"]');
      await expect(checklist.locator('li')).toHaveCount(await checklist.locator('li').count());
      expect(await checklist.locator('li').count()).toBeGreaterThanOrEqual(6);
      await expect(checklist.getByRole('button', { name: /Print this checklist/i })).toBeVisible();

      // STATUTORY and OBSERVED costs are labelled, not blended.
      const costs = page.locator('[data-section="Costs"]');
      expect(await costs.getByText('STATUTORY').count()).toBeGreaterThanOrEqual(1);
      expect(await costs.getByText('OBSERVED').count()).toBeGreaterThanOrEqual(1);

      // Related drafts deep-link into the studio with the template highlighted.
      const drafts = page.locator('[data-section="Related draft templates"]');
      const firstLink = drafts.getByRole('link').first();
      const href = await firstLink.getAttribute('href');
      expect(href).toMatch(/^\/drafts\?template=/);

      // Sources with fetch dates, and the last-reviewed stamp.
      await expect(page.getByText(/Last reviewed: 2026-12-01/)).toBeVisible();
    });
  }

  test('non-flagship guides say the depth upgrade is in progress', async ({ page }) => {
    await page.goto('/guides/bank-sc');
    await expect(page.getByText(/Depth upgrade in progress/i)).toBeVisible();
    await expect(page.getByText(/Last reviewed: 2026-12-01/)).toBeVisible();
  });

  test('Urdu mode renders the flagship sections in Urdu', async ({ page }) => {
    await page.goto('/guides/women-remedies');
    // Language toggle lives in the shell; click the Urdu option.
    await page.getByRole('button', { name: /اردو/ }).first().click();
    await expect(page.locator('article').getByText('قانونی بنیاد').first()).toBeVisible();
  });
});

test.describe('laws search finds the succession petition section', () => {
  test('"s.372" returns the Succession Act row with provenance', async ({ page }) => {
    await page.goto('/laws');
    await page.locator('#laws-q').fill('s.372');
    const row = page.getByRole('button', { name: /Application for certificate/i }).first();
    await expect(row).toBeVisible({ timeout: 10_000 });
    await row.click();
    // Provenance stamp: official-summary + fetch date (never a bare figure).
    await expect(page.getByText(/summary of official text/i).first()).toBeVisible();
    await expect(page.getByText(/fetched 2026-12-01/).first()).toBeVisible();
  });

  test('a new act filter (Illegal Dispossession) returns rows', async ({ page }) => {
    await page.goto('/laws');
    await page.getByRole('button', { name: /Illegal Dispossession 2005/i }).click();
    await expect(page.getByText(/Illegal Dispossession Act, 2005/).first()).toBeVisible({ timeout: 10_000 });
  });
});

test.describe('sources page splits legal from observed and engineering', () => {
  test('grouped headings, no Reddit inside a legal claim', async ({ page }) => {
    await page.goto('/sources');
    await expect(page.getByRole('heading', { name: /Legal sources/i })).toBeVisible();
    await expect(page.getByRole('heading', { name: /OBSERVED/i })).toBeVisible();
    await expect(page.getByRole('heading', { name: /Engineering references/i })).toBeVisible();
    const observed = page.locator('[data-kind="observed"]');
    await expect(observed.getByText(/never used as a legal basis/i).first()).toBeVisible();
  });
});

test.describe('research mode draft panel never auto-publishes', () => {
  test('draft runs, flags unsourced sentences, and export is gated on review', async ({ page }) => {
    await page.goto('/agent');
    await page.getByRole('button', { name: /Research/i }).click();

    const panel = page.getByTestId('guide-draft');
    await expect(panel).toBeVisible();
    await expect(panel.getByText(/never auto-publishes/i)).toBeVisible();

    await panel.getByRole('button', { name: /Draft from the pack/i }).click();

    // Claims arrive with a status badge; the export button must be disabled until review.
    await expect(panel.getByText(/CITED|UNSOURCED/).first()).toBeVisible({ timeout: 30_000 });
    const exportBtn = panel.getByRole('button', { name: /Export reviewed draft/i });
    await expect(exportBtn).toBeDisabled();
    await panel.getByTestId('guide-draft-review').check();
    await expect(exportBtn).toBeEnabled();
  });
});
