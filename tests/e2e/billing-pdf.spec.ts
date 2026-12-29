import { test, expect, type Page } from '@playwright/test';

/**
 * E2E Flow 3: Bill Generation and PDF Print Preview Flow
 */
export async function testBillingPdfFlow(page: Page) {
  await page.goto('/billing');
  await expect(page).toHaveURL(/\/billing/);
  await expect(page.locator('main')).toBeVisible();
}

test.describe('Billing & Print Preview', () => {
  test('unauthenticated requests to /billing are gated by login', async ({ page }) => {
    await page.goto('/billing');
    await expect(page.locator('#username-input')).toBeVisible();
  });

  test('authenticated user can open billing module', async ({ page }) => {
    const username = process.env.E2E_USERNAME;
    const password = process.env.E2E_PASSWORD;
    test.skip(!username || !password, 'Set E2E_USERNAME and E2E_PASSWORD to verify authenticated billing flow.');

    await page.goto('/login');
    await page.fill('#username-input', username!);
    await page.fill('#password-input', password!);
    await page.click('button[type="submit"]');
    await page.waitForURL('**/dashboard');

    await testBillingPdfFlow(page);
  });
});
