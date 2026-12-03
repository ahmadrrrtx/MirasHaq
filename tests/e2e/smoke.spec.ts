import { test, expect } from '@playwright/test';

// Scaffold smoke — Phase 2/3 replace with the 5-step journey (design-spec §2)
// and offline-mode proof (challenge.md §7 demo requirement).
test('landing renders MirasHaq + not-legal-advice footer', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('claim sourced');
  await expect(page.locator('footer').getByText('not legal advice').first()).toBeVisible();
});
