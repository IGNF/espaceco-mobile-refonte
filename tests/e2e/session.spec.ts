import { expect, test, type Page } from '@playwright/test';

import { API_URL, SSO_URL, mockServers, openHome, signIn } from './support/app';
import { roadTheme, userWithThemes } from './support/testData';

async function openAppWithExpiredAccessToken(page: Page): Promise<void> {
  await mockServers(page);
  await signIn(page, { accessTokenExpired: true });
  await page.goto('/home');
}

test('renews an expired access token without asking to log in again', async ({ page }) => {
  await page.route(`${SSO_URL}/token`, async (route) => {
    await route.fulfill({
      json: {
        access_token: 'e2e-renewed-access-token',
        expires_in: 300,
        refresh_token: 'e2e-renewed-refresh-token',
        refresh_expires_in: 1800,
        token_type: 'Bearer',
      },
    });
  });
  const tokenRequest = page.waitForRequest(`${SSO_URL}/token`);
  const userRequest = page.waitForRequest(`${API_URL}/users/me`);

  await openAppWithExpiredAccessToken(page);

  await expect(page.getByRole('button', { name: 'Couches' })).toBeVisible();
  expect(new URLSearchParams((await tokenRequest).postData() ?? '').get('refresh_token')).toBe('e2e-refresh-token');
  expect((await userRequest).headers().authorization).toBe('Bearer e2e-renewed-access-token');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('CapacitorStorage.ESPACE_CO_access_token')))
    .toBe('e2e-renewed-access-token');
});

test('asks to log in again when the SSO refuses to renew the session', async ({ page }) => {
  await page.route(`${SSO_URL}/token`, async (route) => {
    await route.fulfill({ status: 400, json: { error: 'invalid_grant', error_description: 'Session not active' } });
  });
  const tokenRequest = page.waitForRequest(`${SSO_URL}/token`);

  await openAppWithExpiredAccessToken(page);

  await tokenRequest;
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByText('Connectez-vous', { exact: true })).toBeVisible();
});

test('keeps the report and asks to log in again when the session expired while the app was open', async ({ page }) => {
  await page.clock.install();
  await openHome(page, { user: userWithThemes([roadTheme]) });
  await page.getByRole('button', { name: 'Signalement', exact: true }).click();
  await page.getByRole('button', { name: 'Signalement standard' }).click();
  await page.getByRole('combobox', { name: 'Theme *' }).selectOption('Voirie');
  await page.getByRole('combobox', { name: 'Nature *' }).selectOption('Chemin');
  await page.getByRole('textbox', { name: 'Commentaire' }).fill('Route barrée par des travaux');

  // The phone stays open two hours: both tokens of the session expire.
  await page.clock.fastForward('02:00:00');
  await page.getByRole('button', { name: 'Envoyer' }).click();
  await page.getByRole('button', { name: 'Envoyer' }).last().click();

  await expect(page.getByText('Session expirée')).toBeVisible();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('CapacitorStorage.ESPACE_CO_REPORTS')))
    .toContain('Route barrée par des travaux');
  await page.getByRole('button', { name: 'Se reconnecter' }).click();
  await expect(page).toHaveURL(/\/login$/);
});
