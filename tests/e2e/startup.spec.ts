import { expect, test } from '@playwright/test';

import { mockServers, openHome, signIn, skipFirstLaunchScreens } from './support/app';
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

test('protects the map page from users without session', async ({ page }) => {
  await skipFirstLaunchScreens(page);

  await page.goto('/home');

  await expect(page).toHaveURL(/\/login$/);
});

test('opens the map directly with a session', async ({ page }) => {
  await openHome(page);

  await expect(page.getByText('Espace collaboratif', { exact: true })).toBeVisible();
});
