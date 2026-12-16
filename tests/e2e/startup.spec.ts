import { expect, test } from '@playwright/test';

import { SSO_URL, mockServers, openHome, signIn, skipFirstLaunchScreens } from './support/app';
import { testBookCase } from './support/testBook';

test.beforeEach(async ({ page }) => {
  await mockServers(page);
});

test('shows the welcome page on first launch, then the login page', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByText('Bienvenue', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Continuer' }).click();

  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByText('Connectez-vous', { exact: true })).toBeVisible();
});

test('asks to log in when there is no session', testBookCase("1.1 Connexion via l'API-v4 et plus"), async ({ page }) => {
  await skipFirstLaunchScreens(page);

  await page.goto('/');

  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByText('Connectez-vous', { exact: true })).toBeVisible();
});

test('opens the map after confirming the active group', testBookCase("1.1 Connexion via l'API-v4 et plus"), async ({ page }) => {
  await signIn(page);

  await page.goto('/');

  await expect(page.getByText('Bonjour, Agent Recette. Vous êtes connecté en tant que recette')).toBeVisible();
  await expect(page.getByRole('combobox')).toHaveValue('1');
  await page.getByRole('button', { name: 'Valider' }).click();

  await expect(page).toHaveURL(/\/home$/);
  await expect(page.getByRole('button', { name: 'Signalement', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Guichet' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Couches' })).toBeVisible();
});

test('opens the group choice when the SSO sends the user back with a code', testBookCase("1.1 Connexion via l'API-v4 et plus"), async ({ page }) => {
  await skipFirstLaunchScreens(page);
  // Saved by the app just before it opens the SSO login page.
  await page.addInitScript(() => {
    localStorage.setItem('temp_code_verifier', 'e2e-code-verifier');
  });
  await page.route(`${SSO_URL}/token`, async (route) => {
    await route.fulfill({
      json: {
        access_token: 'e2e-access-token',
        expires_in: 300,
        refresh_token: 'e2e-refresh-token',
        refresh_expires_in: 1800,
        token_type: 'Bearer',
      },
    });
  });
  const tokenRequest = page.waitForRequest(`${SSO_URL}/token`);

  await page.goto('/auth/callback?code=e2e-authorization-code');

  const tokenRequestBody = new URLSearchParams((await tokenRequest).postData() ?? '');
  expect(tokenRequestBody.get('code')).toBe('e2e-authorization-code');
  expect(tokenRequestBody.get('code_verifier')).toBe('e2e-code-verifier');
  await expect(page).toHaveURL(/\/community-selection$/);
  await expect(page.getByText('Bonjour, Agent Recette. Vous êtes connecté en tant que recette')).toBeVisible();
});

test('shows an error and goes back to the login page when the SSO refuses the login', async ({ page }) => {
  await skipFirstLaunchScreens(page);

  await page.goto('/auth/callback?error=access_denied');

  await expect(page.getByText("L'authentification n'a pas pu être finalisée.")).toBeVisible();
  await page.getByRole('button', { name: 'Retour à la connexion' }).click();

  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByText('Connectez-vous', { exact: true })).toBeVisible();
});

test('protects the map page from users without session', async ({ page }) => {
  await skipFirstLaunchScreens(page);

  await page.goto('/home');

  await expect(page).toHaveURL(/\/login$/);
});

test('opens the map directly with a session', async ({ page }) => {
  await openHome(page);

  await expect(page.getByText('Espace collaboratif', { exact: true })).toBeVisible();
});
