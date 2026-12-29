import { test, expect, type Page } from '@playwright/test';

/**
 * E2E Flow 4: Employee Directory Management Flow
 */
export async function testEmployeeManagementFlow(page: Page) {
  await page.goto('/employees');
  await expect(page).toHaveURL(/\/employees/);
  await expect(page.locator('main')).toBeVisible();
}

test.describe('Employee & Cell Directory', () => {
  test('unauthenticated requests to /employees are gated by login', async ({ page }) => {
    await page.goto('/employees');
    await expect(page.locator('#username-input')).toBeVisible();
  });

  test('authenticated user can open employee directory', async ({ page }) => {
    const username = process.env.E2E_USERNAME;
    const password = process.env.E2E_PASSWORD;
    test.skip(!username || !password, 'Set E2E_USERNAME and E2E_PASSWORD to verify authenticated employee directory flow.');

    await page.goto('/login');
    await page.fill('#username-input', username!);
    await page.fill('#password-input', password!);
    await page.click('button[type="submit"]');
    await page.waitForURL('**/dashboard');

    await testEmployeeManagementFlow(page);
  });
});
