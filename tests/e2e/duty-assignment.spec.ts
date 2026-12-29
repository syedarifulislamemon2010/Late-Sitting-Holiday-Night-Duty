import { test, expect, type Page } from '@playwright/test';

/**
 * E2E Flow 2: Duty Assignment Flow
 */
export async function testDutyAssignmentFlow(page: Page) {
  await page.goto('/roster');
  await expect(page).toHaveURL(/\/roster/);
  await expect(page.locator('main')).toBeVisible();
}

test.describe('Duty Roster Management', () => {
  test('unauthenticated requests to /roster are gated by login', async ({ page }) => {
    await page.goto('/roster');
    await expect(page.locator('#username-input')).toBeVisible();
  });

  test('authenticated user can open roster page', async ({ page }) => {
    const username = process.env.E2E_USERNAME;
    const password = process.env.E2E_PASSWORD;
    test.skip(!username || !password, 'Set E2E_USERNAME and E2E_PASSWORD to verify authenticated roster flow.');

    await page.goto('/login');
    await page.fill('#username-input', username!);
    await page.fill('#password-input', password!);
    await page.click('button[type="submit"]');
    await page.waitForURL('**/dashboard');

    await testDutyAssignmentFlow(page);
  });
});
