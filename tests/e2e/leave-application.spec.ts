import { test, expect, type Page } from '@playwright/test';

/**
 * E2E Flow 5: Leave Application Flow
 */
export async function testLeaveApplicationFlow(page: Page) {
  await page.goto('/leave');
  await expect(page).toHaveURL(/\/leave/);
  await expect(page.locator('main')).toBeVisible();
}

test.describe('Leave Application Module', () => {
  test('unauthenticated requests to /leave are gated by login', async ({ page }) => {
    await page.goto('/leave');
    await expect(page.locator('#username-input')).toBeVisible();
  });

  test('authenticated user can open leave application page', async ({ page }) => {
    const username = process.env.E2E_USERNAME;
    const password = process.env.E2E_PASSWORD;
    test.skip(!username || !password, 'Set E2E_USERNAME and E2E_PASSWORD to verify authenticated leave application flow.');

    await page.goto('/login');
    await page.fill('#username-input', username!);
    await page.fill('#password-input', password!);
    await page.click('button[type="submit"]');
    await page.waitForURL('**/dashboard');

    await testLeaveApplicationFlow(page);
  });
});
