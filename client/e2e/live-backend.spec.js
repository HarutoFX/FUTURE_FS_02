import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';

const isLive = process.env.E2E_LIVE === '1';

const getEnvValue = (key) => {
  const envPath = path.resolve(process.cwd(), '../server/.env');
  if (!fs.existsSync(envPath)) return '';
  const line = fs
    .readFileSync(envPath, 'utf8')
    .split(/\r?\n/)
    .find((l) => l.startsWith(`${key}=`));
  return line ? line.slice(key.length + 1).trim() : '';
};

test.describe('Live Express + MongoDB Atlas E2E', () => {
  test.skip(!isLive, 'Set E2E_LIVE=1 with running backend and Vite dev server');
  test.use({ baseURL: 'http://localhost:5173' });

  test('full-stack flow: public lead capture -> admin login -> status/notes/follow-ups -> analytics -> cleanup delete -> logout', async ({
    page,
  }) => {
    const adminEmail = getEnvValue('ADMIN_EMAIL');
    const adminPassword = getEnvValue('ADMIN_PASSWORD');
    expect(adminEmail).toBeTruthy();
    expect(adminPassword).toBeTruthy();

    const uniqueSuffix = Date.now();
    const leadName = `Live Test Lead ${uniqueSuffix}`;
    const leadEmail = `live.${uniqueSuffix}@example.com`;

    // 1. Public contact form submission -> real MongoDB Atlas
    await page.goto('/contact');
    await page.getByLabel('Full name').fill(leadName);
    await page.getByLabel('Work email').fill(leadEmail);
    await page.getByLabel('Company').fill('Atlas Verification Corp');
    await page.getByLabel('Message').fill('Testing live Express + MongoDB flow');
    await page.getByRole('button', { name: 'Submit Inquiry' }).click();
    await expect(page.getByText(`Thank you, ${leadName}!`)).toBeVisible();

    // 2. Unauthenticated access redirects to /login
    await page.goto('/leads');
    await expect(page).toHaveURL(/\/login$/);

    // 3. Admin login with HttpOnly cookie
    await page.getByLabel('Email address').fill(adminEmail);
    await page.locator('#login-password').fill(adminPassword);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page).toHaveURL('/leads');

    // 4. Search for the real lead in MongoDB and open details
    await page.getByLabel('Search leads').fill(leadEmail);
    await expect(page.getByRole('link', { name: leadName })).toBeVisible();
    await page.getByRole('link', { name: leadName }).click();
    await expect(page).toHaveURL(/\/leads\/[a-f0-9]{24}$/);

    // 5. Status transition: New -> Contacted -> Converted
    await page.getByLabel('Status:').selectOption('Contacted');
    await expect(page.getByText('Status updated to Contacted.')).toBeVisible();
    await page.getByLabel('Status:').selectOption('Converted');
    await expect(page.getByText('Status updated to Converted.')).toBeVisible();

    // 6. Add note & schedule + complete follow-up
    await page.getByLabel('New note').fill('Verified live MongoDB persistence');
    await page.getByRole('button', { name: 'Add Note' }).click();
    await expect(page.getByText('Verified live MongoDB persistence')).toBeVisible();

    await page.getByLabel('Follow-up title').fill('Live onboarding check');
    await page.getByLabel('Follow-up due date').fill('2026-12-29T10:00');
    await page.getByRole('button', { name: 'Schedule' }).click();
    await expect(page.getByText('Live onboarding check')).toBeVisible();

    await page.getByRole('button', { name: /Live onboarding check/i }).click();
    await expect(page.getByText('Follow-up marked complete.')).toBeVisible();

    // 7. Verify session persistence across reload & Dashboard analytics
    await page.getByRole('link', { name: 'Overview' }).click();
    await expect(page).toHaveURL('/');
    await page.reload();
    await expect(page.getByText('Total Leads')).toBeVisible();
    await expect(page.getByText('Leads by Source')).toBeVisible();

    // 8. Clean up test lead from MongoDB via UI delete confirmation
    await page.getByRole('link', { name: 'Leads', exact: true }).click();
    await page.getByLabel('Search leads').fill(leadEmail);
    await page.getByRole('link', { name: leadName }).click();
    await page.getByRole('button', { name: 'Delete', exact: true }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('button', { name: 'Delete lead' }).click();
    await expect(page).toHaveURL('/leads');

    // 9. Logout
    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page).toHaveURL(/\/login$/);
  });
});
