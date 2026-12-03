// Phase-5 calculator e2e (brief §1–§7): /hisse live results, waterfall cap,
// MFLO toggle flips the outcome, Send-to-Agent handoff, /flow redirect.
import { test, expect } from '@playwright/test';

test.describe('calculator /hisse', () => {
  // The Share Sheet mirrors shares/explanations in hidden print-only DOM —
  // scope every assertion to the on-screen region to avoid strict-mode hits.
  test('old /flow route redirects to /hisse', async ({ page }) => {
    await page.goto('/flow');
    await expect(page).toHaveURL(/\/hisse$/);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });

  test('builder + live shares: wife 1/8, son 7/8', async ({ page }) => {
    await page.goto('/hisse');
    const ui = page.locator('.screen-only');
    // add son
    await page.getByRole('combobox', { name: 'Add heir' }).selectOption('son');
    await page.getByRole('button', { name: 'Add heir' }).click();
    // add wife
    await page.getByRole('combobox', { name: 'Add heir' }).selectOption('wife');
    await page.getByRole('button', { name: 'Add heir' }).click();

    const shares = ui.getByRole('table').first();
    await expect(shares.getByText('Wife')).toBeVisible();
    await expect(shares.getByText('1/8', { exact: true })).toBeVisible();
    await expect(shares.getByText('7/8', { exact: true })).toBeVisible();
    // engine stamp present (R4: fractions come from the engine only)
    await expect(ui.getByText(/Engine 0\.1\.0\+islamic-utils/)).toBeVisible();
  });

  test('waterfall: funeral 50k + debt 200k + wasiyyat 40% capped with warning', async ({ page }) => {
    await page.goto('/hisse');
    const ui = page.locator('.screen-only');
    await page.getByRole('combobox', { name: 'Add heir' }).selectOption('wife');
    await page.getByRole('button', { name: 'Add heir' }).click();

    await page.getByLabel(/Funeral expenses/i).fill('50000');
    await page.getByLabel(/Debts/i).fill('200000');
    await page.getByLabel(/Wasiyyat/i).fill('340000'); // 40% of the 850k estate
    // gross must exist for the cap to bite: add an asset row
    await page.getByRole('button', { name: 'Add asset' }).click();
    await page.locator('input[placeholder*="Value"]').first().fill('850000');

    // cap warning + arithmetic
    await expect(ui.getByText(/capped at one third/i)).toBeVisible();
    await expect(ui.getByText('850,000 - 50,000 = 800,000')).toBeVisible();
    await expect(ui.getByText('600,000 / 3 = 200,000 (cap)')).toBeVisible();
    await expect(ui.getByText('Net distributable')).toBeVisible();
    await expect(ui.getByText('400,000', { exact: true }).first()).toBeVisible();
  });

  test('MFLO s.4 toggle changes the orphaned-grandchild outcome', async ({ page }) => {
    await page.goto('/hisse');
    const ui = page.locator('.screen-only');
    await page.getByRole('combobox', { name: 'Add heir' }).selectOption('wife');
    await page.getByRole('button', { name: 'Add heir' }).click();
    await page.getByRole('combobox', { name: 'Add heir' }).selectOption('grandson');
    await page.getByRole('button', { name: 'Add heir' }).click();

    // default ON (law of Pakistan): represented son leaves the grandson 7/8
    const shares = ui.getByRole('table').first();
    await expect(shares.getByText('7/8', { exact: true })).toBeVisible();
    await expect(shares.getByText('1/8', { exact: true })).toBeVisible();

    // switch OFF: grandson excluded with the statute reason
    await page.getByRole('button', { name: /Classical: no representation/i }).click();
    await expect(ui.getByText(/Excluded — MFLO representation is switched off/i)).toBeVisible();
    await expect(ui.getByText('No representation — MFLO 1961 s.4 off')).toBeVisible();

    // back ON restores representation
    await page.getByRole('button', { name: /Represent the line/i }).click();
    await expect(ui.getByRole('table').first().getByText('7/8', { exact: true })).toBeVisible();
  });

  test('Send to Agent hands the case over intact', async ({ page }) => {
    await page.goto('/hisse');
    const ui = page.locator('.screen-only');
    await page.getByRole('combobox', { name: 'Add heir' }).selectOption('mother');
    await page.getByRole('button', { name: 'Add heir' }).click();

    await page.getByRole('button', { name: /Send to Agent/i }).click();
    await expect(page).toHaveURL(/\/agent$/);

    const stored = await page.evaluate(() => localStorage.getItem('mirashaq:case'));
    expect(stored).toBeTruthy();
    const parsed = JSON.parse(stored!);
    expect(parsed.graph.heirs.some((h: { rel: string }) => h.rel === 'mother')).toBe(true);
  });

  test('Share Sheet print button + honesty label present', async ({ page }) => {
    await page.goto('/hisse');
    const ui = page.locator('.screen-only');
    await expect(page.locator('.screen-only').getByText(/Hanafi \(Sunni\) is the default/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /Share Sheet/i })).toBeVisible();
    // print sheets exist in the DOM but stay hidden on screen
    const sheets = page.locator('.print-only .print-page');
    await expect(sheets).toHaveCount(0); // no report yet → no sheets
  });
});
