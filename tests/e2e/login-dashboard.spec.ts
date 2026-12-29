import { test, expect, type Page } from '@playwright/test';

/**
 * E2E Flow 1: Login -> Dashboard Navigation Flow with Invalid Credential Error Case
 */
export async function testLoginAndDashboardFlow(page: Page, username: string, password: string) {
  await page.goto('/login');
  await page.fill('#username-input', 'invalid_user');
  await page.fill('#password-input', 'wrong_pass');
  await page.click('button[type="submit"]');

  await expect(page.locator('[role="alert"]')).toBeVisible();

  await page.fill('#username-input', username);
  await page.fill('#password-input', password);
  await page.click('button[type="submit"]');

  await page.waitForURL('**/dashboard');
  await expect(page.locator('body')).toContainText('JB Automation Portal');
}

test.describe('Authentication & Login Screen', () => {
  test('renders JB Automation Portal branding, feature badges, and bilingual toggle', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: 'JB Automation Portal' })).toBeVisible();
    await expect(page.locator('#username-input')).toBeVisible();
    await expect(page.locator('#password-input')).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toBeVisible();

    for (const pill of [
      'Automatic Order & Bill Generator',
      'Late Sitting',
      'Holiday',
      'Night Duty',
      'Leave Application',
      'Lunch Bill',
      'Closing Bill',
      'TAZ Committee Form',
      'Hardware Requisition',
    ]) {
      await expect(page.getByText(pill, { exact: true })).toBeVisible();
    }

    const langToggle = page.locator('button[title="Switch to English"]');
    await langToggle.click();
    await expect(page.getByText('Janata Bank PLC', { exact: true }).first()).toBeVisible();
  });

  test('shows error alert on invalid credentials', async ({ page }) => {
    await page.goto('/login');
    await page.fill('#username-input', '999999');
    await page.fill('#password-input', 'wrong-password');
    await page.click('button[type="submit"]');

    await expect(page.locator('[role="alert"]')).toBeVisible();
  });

  test('authenticated login navigates to dashboard when E2E credentials are configured', async ({ page }) => {
    const username = process.env.E2E_USERNAME;
    const password = process.env.E2E_PASSWORD;
    test.skip(!username || !password, 'Set E2E_USERNAME and E2E_PASSWORD to verify authenticated dashboard navigation.');

    await testLoginAndDashboardFlow(page, username!, password!);
  });
});
