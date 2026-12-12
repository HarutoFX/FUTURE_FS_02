import { expect, test } from '@playwright/test';
import { attachOfflineApi } from './mockApiRouter.js';

const signInAsAdmin = async (page) => {
  await page.goto('/login');
  await page.getByLabel('Email address').fill('admin@pulsecrm.test');
  await page.locator('#login-password').fill('AdminPass123!');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL('/');
};

test.describe('Mini CRM E2E Workflows', () => {
  test('Authentication: redirects unauthenticated users, rejects invalid login, persists session, and logs out', async ({
    page,
  }) => {
    await attachOfflineApi(page);

    // Unauthenticated access redirects to /login
    await page.goto('/leads');
    await expect(page).toHaveURL(/\/login$/);

    // Invalid login shows error
    await page.getByLabel('Email address').fill('admin@pulsecrm.test');
    await page.locator('#login-password').fill('WrongPass!');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByRole('alert')).toContainText(/Invalid email or password/i);

    // Valid login redirects back to the originally requested protected route (/leads)
    await page.locator('#login-password').fill('AdminPass123!');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page).toHaveURL('/leads');

    // Navigate to Overview and verify session persists across refresh
    await page.getByRole('link', { name: 'Overview' }).click();
    await expect(page).toHaveURL('/');
    await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible();

    await page.reload();
    await expect(page).toHaveURL('/');
    await expect(page.getByText('Total Leads')).toBeVisible();

    // Logout
    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('Public Contact Form: validates required fields and submits a new lead', async ({
    page,
  }) => {
    await attachOfflineApi(page);
    await page.goto('/contact');

    // Client-side validation on empty submit
    await page.getByRole('button', { name: 'Submit Inquiry' }).click();
    await expect(page.getByText('Name must be at least 2 characters.')).toBeVisible();
    await expect(page.getByText('Email address is required.')).toBeVisible();

    // Valid submission
    await page.getByLabel('Full name').fill('Marcus Chen');
    await page.getByLabel('Work email').fill('marcus@horizon.io');
    await page.getByLabel('Company').fill('Horizon AI');
    await page.getByLabel('Message').fill('Need a team CRM demo.');
    await page.getByRole('button', { name: 'Submit Inquiry' }).click();

    await expect(page.getByText(/Thank you, Marcus Chen!/i)).toBeVisible();
  });

  test('Lead Management, Notes, Follow-ups & Analytics: full CRM lifecycle', async ({
    page,
  }) => {
    await attachOfflineApi(page);
    await signInAsAdmin(page);

    // Analytics KPIs & Overdue follow-up indicator
    await expect(page.getByText('Total Leads')).toBeVisible();
    await expect(page.getByText('Leads by Source')).toBeVisible();
    await expect(page.getByText('Overdue').first()).toBeVisible();

    // Navigate to Leads & test pagination
    await page.getByRole('link', { name: 'Leads', exact: true }).click();
    await expect(page).toHaveURL('/leads');
    await expect(page.getByText(/Showing page 1 of 2/i)).toBeVisible();
    await page.getByRole('button', { name: 'Next' }).click();
    await expect(page.getByText(/Showing page 2 of 2/i)).toBeVisible();
    await page.getByRole('button', { name: 'Previous' }).click();

    // Search & filter
    await page.getByLabel('Search leads').fill('Elena');
    await expect(page.getByRole('link', { name: 'Elena Vance' })).toBeVisible();

    // Open Lead Detail
    await page.getByRole('link', { name: 'Elena Vance' }).click();
    await expect(page).toHaveURL('/leads/lead-1');

    // Update status
    await page.getByLabel('Status:').selectOption('Converted');
    await expect(page.getByText('Status updated to Converted.')).toBeVisible();

    // Add & delete note
    await page.getByLabel('New note').fill('Follow-up call scheduled');
    await page.getByRole('button', { name: 'Add Note' }).click();
    await expect(page.getByText('Follow-up call scheduled')).toBeVisible();

    // Toggle overdue follow-up complete
    await page.getByRole('button', { name: /Send revised pricing/i }).click();
    await expect(page.getByText('Follow-up marked complete.')).toBeVisible();

    // Add new follow-up
    await page.getByLabel('Follow-up title').fill('Contract review');
    await page.getByLabel('Follow-up due date').fill('2026-12-28T14:00');
    await page.getByRole('button', { name: 'Schedule' }).click();
    await expect(page.getByText('Contract review')).toBeVisible();

    // Delete lead with confirmation dialog
    await page.getByRole('button', { name: 'Delete', exact: true }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('button', { name: 'Delete lead' }).click();
    await expect(page).toHaveURL('/leads');
  });
});
