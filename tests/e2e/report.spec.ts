import { expect, test, type Page } from '@playwright/test';

import { API_URL, openHome } from './support/app';
import { roadTheme, serverReport, userWithThemes } from './support/testData';
import { testBookCase } from './support/testBook';

async function openNewReportWithRoadTheme(page: Page): Promise<void> {
  await openHome(page, { user: userWithThemes([roadTheme]) });
  await page.getByRole('button', { name: 'Signalement', exact: true }).click();
  await page.getByRole('button', { name: 'Signalement standard' }).click();
  await page.getByRole('combobox', { name: 'Theme *' }).selectOption('Voirie');
}

test('shows the attributes of the chosen theme', testBookCase('5.1i Créer (attributs)'), async ({ page }) => {
  await openNewReportWithRoadTheme(page);

  await expect(page.getByRole('heading', { name: 'Attributs' })).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Etat' })).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Nature *' })).toBeVisible();
});

test('shows the labels of a list sent as an object and keeps its values', testBookCase('5.1j Créer (thème lié à une table)'), async ({ page }) => {
  await openNewReportWithRoadTheme(page);
  const stateField = page.getByRole('combobox', { name: 'Etat' });

  await expect(stateField.getByRole('option')).toHaveText(['', 'En service', 'En construction']);
  await stateField.selectOption('En construction');

  await expect(stateField).toHaveValue('construction');
});

test('asks for the required attributes before sending', testBookCase('5.1i Créer (attributs)'), async ({ page }) => {
  await openNewReportWithRoadTheme(page);

  await page.getByRole('button', { name: 'Envoyer' }).click();

  await expect(page.getByText('Ce champ est obligatoire')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Envoyer le signalement' })).toBeHidden();
});

test('saves a draft report on the phone', testBookCase('5.1a Créer (simple)'), async ({ page }) => {
  await openNewReportWithRoadTheme(page);

  await page.getByRole('textbox', { name: 'Commentaire' }).fill('Route barrée par des travaux');
  await page.getByRole('button', { name: 'Enregistrer le brouillon' }).click();

  await expect(page.getByText('Signalement enregistré dans les brouillons')).toBeVisible();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('CapacitorStorage.ESPACE_CO_REPORTS')))
    .toContain('Route barrée par des travaux');
});

test('sends a report to the active group', testBookCase('5.4a Envoyer'), async ({ page }) => {
  await openNewReportWithRoadTheme(page);
  await page.route(`${API_URL}/reports`, async (route) => {
    await route.fulfill({ json: serverReport(9001, 'Route barrée par des travaux') });
  });
  const sentReport = page.waitForRequest((request) => request.url() === `${API_URL}/reports` && request.method() === 'POST');

  await page.getByRole('combobox', { name: 'Etat' }).selectOption('En construction');
  await page.getByRole('combobox', { name: 'Nature *' }).selectOption('Chemin');
  await page.getByRole('textbox', { name: 'Commentaire' }).fill('Route barrée par des travaux');
  await page.getByRole('button', { name: 'Envoyer' }).click();
  await expect(page.getByRole('heading', { name: 'Envoyer le signalement' })).toBeVisible();
  // The confirmation opens above the form, so its "Envoyer" button is the last one of the page.
  await page.getByRole('button', { name: 'Envoyer' }).last().click();

  await expect(page.getByRole('heading', { name: 'Signalement envoyé' })).toBeVisible();
  const body = (await sentReport).postData() ?? '';
  expect(body).toMatch(/name="community"\s+1\s/);
  expect(body).toContain('Route barrée par des travaux');
  expect(body).toContain('"theme":"Voirie"');
  expect(body).toContain('"Etat":"construction"');
  expect(body).toContain('"Nature":"Chemin"');
});

test('keeps the report on the phone when the network is down', testBookCase('5.4b Envoyer (hors connexion)'), async ({ page }) => {
  await openNewReportWithRoadTheme(page);
  await page.route(`${API_URL}/reports`, async (route) => {
    await route.abort('internetdisconnected');
  });

  await page.getByRole('combobox', { name: 'Nature *' }).selectOption('Chemin');
  await page.getByRole('textbox', { name: 'Commentaire' }).fill('Route barrée par des travaux');
  await page.getByRole('button', { name: 'Envoyer' }).click();
  await page.getByRole('button', { name: 'Envoyer' }).last().click();

  // The message is shown in a toast and under the form: check the one under the form.
  await expect(page.getByRole('paragraph').filter({ hasText: 'Réseau indisponible. Vérifiez votre connexion puis réessayez.' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Signalement envoyé' })).toBeHidden();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('CapacitorStorage.ESPACE_CO_REPORTS')))
    .toContain('Route barrée par des travaux');
});
