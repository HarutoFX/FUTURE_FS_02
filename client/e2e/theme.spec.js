import { expect, test } from '@playwright/test';
import { attachOfflineApi } from './mockApiRouter.js';

test.describe('Theme Mode & Persistence', () => {
  test('defaults to dark mode, toggles to light mode, persists across reload and navigation, and works on mobile', async ({
    page,
  }) => {
    await attachOfflineApi(page);
    await page.goto('/login');

    // Default dark mode
    await expect(page.locator('html')).toHaveClass(/dark/);

    // Toggle to light mode on login page
    await page.getByRole('button', { name: 'Switch to light mode' }).click();
    await expect(page.locator('html')).not.toHaveClass(/dark/);
    const storedLight = await page.evaluate(() =>
      localStorage.getItem('pulsecrm_theme')
    );
    expect(storedLight).toBe('light');

    // Persists after reload
    await page.reload();
    await expect(page.locator('html')).not.toHaveClass(/dark/);

    // Sign in and verify persistence across dashboard & leads navigation
    await page.getByLabel('Email address').fill('admin@pulsecrm.test');
    await page.locator('#login-password').fill('AdminPass123!');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page).toHaveURL('/');
    await expect(page.locator('html')).not.toHaveClass(/dark/);
    await expect(page.getByText('Leads by Source')).toBeVisible();

    // Toggle back to dark mode in Topbar
    await page.getByRole('button', { name: 'Switch to dark mode' }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);

    // Persists across navigation & reload on /leads
    await page.getByRole('link', { name: 'Leads', exact: true }).click();
    await expect(page).toHaveURL('/leads');
    await page.reload();
    await expect(page.locator('html')).toHaveClass(/dark/);

    // Verify mobile layout in dark mode without horizontal overflow
    await page.setViewportSize({ width: 390, height: 844 });
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(mobileOverflow).toBe(false);
  });
});
