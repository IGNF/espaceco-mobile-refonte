import { expect, test, type Page } from '@playwright/test';

import { API_URL, openHome, readStoredReports, storeReports } from './support/app';
import { draftReport, roadTheme, serverReport, userWithThemes } from './support/testData';
import { testBookCase } from './support/testBook';

async function openMyReports(page: Page): Promise<void> {
  await openHome(page, { user: userWithThemes([roadTheme]) });
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('button', { name: 'Signalements', exact: true }).click();
  await page.getByRole('button', { name: /^Mes signalements/ }).click();
}

async function openDraftForm(page: Page, reportId: number): Promise<void> {
  await openMyReports(page);
  await page.getByRole('button', { name: new RegExp(`Signalement n°${reportId}`) }).click();
  await page.getByRole('button', { name: 'Modifier', exact: true }).click();
}

test.beforeEach(async ({ page }) => {
  await storeReports(page, [
    draftReport(1001, 'Route barrée par des travaux'),
    draftReport(1002, 'Panneau de signalisation tombé'),
  ]);
});

test('lists the drafts saved on the phone', testBookCase('5.4a Envoyer'), async ({ page }) => {
  await openMyReports(page);

  await expect(page.getByText('2 signalements', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /Signalement n°1001/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Signalement n°1002/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Envoyer (2)' })).toBeEnabled();
});

test('reopens a draft with the values chosen before', testBookCase('5.3e Modifier'), async ({ page }) => {
  await openDraftForm(page, 1001);

  await expect(page.getByRole('heading', { name: 'Modifier le signalement' })).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Theme *' }).getByRole('option', { selected: true })).toHaveText('Voirie');
  await expect(page.getByRole('combobox', { name: 'Etat' })).toHaveValue('construction');
  await expect(page.getByRole('combobox', { name: 'Nature *' })).toHaveValue('Chemin');
  await expect(page.getByRole('textbox', { name: 'Commentaire' })).toHaveValue('Route barrée par des travaux');
});

test('saves the changes made to a draft', testBookCase('5.3e Modifier'), async ({ page }) => {
  await openDraftForm(page, 1001);

  await page.getByRole('textbox', { name: 'Commentaire' }).fill('Route rouverte à la circulation');
  await page.getByRole('button', { name: 'Enregistrer le brouillon' }).click();

  await expect(page.getByText('Signalement enregistré dans les brouillons')).toBeVisible();
  await expect.poll(async () => (await readStoredReports(page))['1001'].comment).toBe('Route rouverte à la circulation');
  // The draft is updated, not saved a second time.
  expect(Object.keys(await readStoredReports(page))).toEqual(['1001', '1002']);
});

test('deletes a draft', testBookCase('5.3f Supprimer'), async ({ page }) => {
  await openMyReports(page);
  await page.getByRole('button', { name: /Signalement n°1001/ }).click();

  await page.getByRole('button', { name: 'Supprimer', exact: true }).click();
  await expect(page.getByText('Supprimer le signalement n°1001')).toBeVisible();
  // The confirmation opens above the report, so its "Supprimer" button is the last one of the page.
  await page.getByRole('button', { name: 'Supprimer', exact: true }).last().click();

  await expect(page.getByText('1 signalement', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /Signalement n°1001/ })).toBeHidden();
  expect(Object.keys(await readStoredReports(page))).toEqual(['1002']);
});

test('sends all the drafts', testBookCase('5.4a Envoyer'), async ({ page }) => {
  let nextServerId = 9001;
  const sentBodies: string[] = [];
  await page.route(`${API_URL}/reports`, async (route) => {
    sentBodies.push(route.request().postData() ?? '');
    await route.fulfill({ json: serverReport(nextServerId, 'Envoyé depuis la liste') });
    nextServerId += 1;
  });
  await openMyReports(page);

  await page.getByRole('button', { name: 'Envoyer (2)' }).click();

  await expect(page.getByRole('button', { name: /Signalement n°9001/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Signalement n°9002/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Envoyer (0)' })).toBeDisabled();
  expect(await readStoredReports(page)).toEqual({});
  // Without input_device, the website shows "Saisie sur le site web" (ticket #117).
  expect(sentBodies).toHaveLength(2);
  for (const body of sentBodies) {
    expect(body).toContain('name="input_device"\r\n\r\nPHONE');
  }
});

test('keeps the drafts when the network is down', testBookCase('5.4b Envoyer (hors connexion)'), async ({ page }) => {
  await page.route(`${API_URL}/reports`, async (route) => {
    await route.abort('internetdisconnected');
  });
  await openMyReports(page);

  await page.getByRole('button', { name: 'Envoyer (2)' }).click();

  const failures = page.getByRole('alert');
  await expect(failures).toContainText("2 signalements n'ont pas pu être envoyés");
  await expect(failures).toContainText('Signalement n°1001 : Réseau indisponible');
  await expect(failures).toContainText('Signalement n°1002 : Réseau indisponible');
  await expect(page.getByRole('button', { name: 'Envoyer (2)' })).toBeEnabled();
  expect(Object.keys(await readStoredReports(page))).toEqual(['1001', '1002']);
});

test('empties the list', testBookCase('5.3f Supprimer'), async ({ page }) => {
  await openMyReports(page);

  await page.getByRole('button', { name: 'Vider la liste' }).click();
  await page.getByRole('button', { name: 'Tous les signalements' }).click();
  await page.getByRole('button', { name: 'Nettoyer' }).click();

  await expect(page.getByText('Aucun signalement enregistré')).toBeVisible();
  expect(await readStoredReports(page)).toEqual({});
});
