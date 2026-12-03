// Phase 6 screenshots — flagship guides, laws search, sources split, research-mode drafting.
import { test, expect } from '@playwright/test';

const settle = async (page: import('@playwright/test').Page) => {
  await page.waitForFunction(() => (window as unknown as { __mhSplashDone?: boolean }).__mhSplashDone === true, null, { timeout: 15_000 }).catch(() => {});
  await expect(page.locator('h1').first()).toBeVisible();
  await page.waitForTimeout(250);
};

test('phase6 screenshots', async ({ page }) => {
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 1440, height: 1000 });

  // 1. sc-certificate flagship — full section stack
  await page.goto('/guides/sc-certificate');
  await settle(page);
  await page.screenshot({ path: 'docs/screenshots/phase6-01-sc-guide-top.png', fullPage: false });
  await page.locator('[data-section="Printable checklist"]').scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'docs/screenshots/phase6-02-sc-checklist.png' });

  // 2. intiqal — steps with office / token / timeline
  await page.goto('/guides/intiqal-punjab');
  await settle(page);
  await page.locator('[data-section="Steps"]').scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'docs/screenshots/phase6-03-intiqal-steps.png' });

  // 3. women-remedies — costs split STATUTORY vs OBSERVED
  await page.goto('/guides/women-remedies');
  await settle(page);
  await page.locator('[data-section="Costs"]').scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'docs/screenshots/phase6-04-women-costs.png' });

  // 4. related drafts deep link
  await page.locator('[data-section="Related draft templates"]').scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'docs/screenshots/phase6-05-related-drafts.png' });

  // 5. laws: s.372 search + provenance stamp
  await page.goto('/laws');
  await settle(page);
  await page.locator('#laws-q').fill('s.372');
  await page.getByRole('button', { name: /Application for certificate/i }).first().waitFor();
  await page.getByRole('button', { name: /Application for certificate/i }).first().click();
  await page.screenshot({ path: 'docs/screenshots/phase6-06-laws-s372.png' });

  // 6. sources split by kind
  await page.goto('/sources');
  await settle(page);
  await page.screenshot({ path: 'docs/screenshots/phase6-07-sources-split.png' });

  // 7. research mode → guide drafting panel
  await page.goto('/agent');
  await page.waitForFunction(() => (window as unknown as { __mhSplashDone?: boolean }).__mhSplashDone === true);
  await page.getByRole('button', { name: /Research/i }).click();
  await page.getByTestId('guide-draft').waitFor();
  await page.screenshot({ path: 'docs/screenshots/phase6-08-research-panel.png' });
  await page.getByTestId('guide-draft').getByRole('button', { name: /Draft from the pack/i }).click();
  await page.getByText(/CITED|UNSOURCED/).first().waitFor({ timeout: 60_000 });
  await page.getByTestId('guide-draft').scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'docs/screenshots/phase6-09-research-draft.png' });
});
