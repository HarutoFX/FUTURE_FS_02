import { expect, test } from '@playwright/test';
import { attachOfflineApi } from './mockApiRouter.js';

test.describe('Dark Mode Verification', () => {
  test('enforces dark mode across login, dashboard, leads, contact, and mobile viewports', async ({
    page,
  }) => {
    await attachOfflineApi(page);
    await page.goto('/login');

    await expect(page.locator('html')).toHaveClass(/dark/);

    await page.getByLabel('Email address').fill('admin@pulsecrm.test');
    await page.locator('#login-password').fill('AdminPass123!');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page).toHaveURL('/');
    await expect(page.locator('html')).toHaveClass(/dark/);
    await expect(page.getByText('Leads by Source')).toBeVisible();

    await page.getByRole('link', { name: 'Leads', exact: true }).click();
    await expect(page).toHaveURL('/leads');
    await expect(page.locator('html')).toHaveClass(/dark/);

    await page.setViewportSize({ width: 390, height: 844 });
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(mobileOverflow).toBe(false);

    await page.goto('/contact');
    await expect(page.locator('html')).toHaveClass(/dark/);
  });
});
