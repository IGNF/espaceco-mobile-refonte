import { expect, test, type Page } from '@playwright/test';

import { API_URL, openHome } from './support/app';
import { userWithThemes } from './support/testData';

const roadTheme = {
  theme: 'Voirie',
  attributes: [
    // Values sent as an object { label: value }, like theme 375:Theme_table_recette_mobile_TestEcriture
    // which crashed the form before the fix.
    { name: 'Etat', type: 'list', values: { 'En service': 'service', 'En construction': 'construction' } },
    { name: 'Nature', type: 'list', values: ['Route', 'Chemin'], mandatory: true },
  ],
};

async function openNewReportWithRoadTheme(page: Page): Promise<void> {
  await openHome(page, { user: userWithThemes([roadTheme]) });
  await page.getByRole('button', { name: 'Signalement', exact: true }).click();
  await page.getByRole('button', { name: 'Signalement standard' }).click();
  await page.getByRole('combobox', { name: 'Theme *' }).selectOption('Voirie');
}

test('shows the attributes of the chosen theme', async ({ page }) => {
  await openNewReportWithRoadTheme(page);

  await expect(page.getByRole('heading', { name: 'Attributs' })).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Etat' })).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Nature *' })).toBeVisible();
});

test('shows the labels of a list sent as an object and keeps its values', async ({ page }) => {
  await openNewReportWithRoadTheme(page);
  const stateField = page.getByRole('combobox', { name: 'Etat' });

  await expect(stateField.getByRole('option')).toHaveText(['', 'En service', 'En construction']);
  await stateField.selectOption('En construction');

  await expect(stateField).toHaveValue('construction');
});

test('asks for the required attributes before sending', async ({ page }) => {
  await openNewReportWithRoadTheme(page);

  await page.getByRole('button', { name: 'Envoyer' }).click();

  await expect(page.getByText('Ce champ est obligatoire')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Envoyer le signalement' })).toBeHidden();
});

test('saves a draft report on the phone', async ({ page }) => {
  await openNewReportWithRoadTheme(page);

  await page.getByRole('textbox', { name: 'Commentaire' }).fill('Route barrée par des travaux');
  await page.getByRole('button', { name: 'Enregistrer le brouillon' }).click();

  await expect(page.getByText('Signalement enregistré dans les brouillons')).toBeVisible();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('CapacitorStorage.ESPACE_CO_REPORTS')))
    .toContain('Route barrée par des travaux');
});

test('sends a report to the active group', async ({ page }) => {
  await openNewReportWithRoadTheme(page);
  await page.route(`${API_URL}/reports`, async (route) => {
    await route.fulfill({
      json: {
        id: 9001,
        community: 1,
        geometry: 'POINT(2.3522 48.8566)',
        comment: 'Route barrée par des travaux',
        status: 'submit',
        opening_date: '2026-11-30T10:00:00+01:00',
        attributes: [{ community: 1, theme: 'Voirie', attributes: { Etat: 'construction', Nature: 'Chemin' } }],
      },
    });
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
