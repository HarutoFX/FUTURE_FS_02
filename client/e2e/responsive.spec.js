import { expect, test } from '@playwright/test';
import { attachOfflineApi } from './mockApiRouter.js';

const VIEWPORTS = [
  { name: 'desktop', width: 1920, height: 1080 },
  { name: 'laptop', width: 1440, height: 900 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'mobile', width: 390, height: 844 },
];

test.describe('Responsive Layout & Screenshot Verification', () => {
  for (const vp of VIEWPORTS) {
    test(`verifies ${vp.name} (${vp.width}x${vp.height}) without horizontal overflow`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await attachOfflineApi(page);

      // Login screen
      await page.goto('/login');
      const loginOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(loginOverflow).toBe(false);

      if (vp.name === 'desktop') {
        await page.screenshot({
          path: '../docs/screenshots/login-desktop.png',
          fullPage: true,
        });
      }

      await page.getByLabel('Email address').fill('admin@pulsecrm.test');
      await page.locator('#login-password').fill('AdminPass123!');
      await page.getByRole('button', { name: 'Sign in' }).click();
      await expect(page).toHaveURL('/');
      await expect(page.getByText('Total Leads')).toBeVisible();

      const dashOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(dashOverflow).toBe(false);

      await page.screenshot({
        path: `../docs/screenshots/dashboard-${vp.name}.png`,
        fullPage: true,
      });

      // Leads page
      if (vp.width < 1024) {
        await page.getByRole('button', { name: 'Open navigation menu' }).click();
      }
      await page.getByRole('link', { name: 'Leads', exact: true }).click();
      await expect(page).toHaveURL('/leads');
      await expect(page.locator('a:visible', { hasText: 'Elena Vance' })).toBeVisible();

      const leadsOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(leadsOverflow).toBe(false);

      if (vp.name === 'desktop' || vp.name === 'mobile') {
        await page.screenshot({
          path: `../docs/screenshots/leads-${vp.name}.png`,
          fullPage: true,
        });
      }

      // Public contact form
      await page.goto('/contact');
      const contactOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(contactOverflow).toBe(false);

      if (vp.name === 'desktop') {
        await page.screenshot({
          path: '../docs/screenshots/contact-desktop.png',
          fullPage: true,
        });
      }
    });
  }
});
