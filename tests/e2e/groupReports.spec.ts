import { expect, test, type Locator, type Page } from '@playwright/test';

import { API_URL, openHome } from './support/app';
import { COMMUNITY_ID, roadTheme, serverReport, testUser, userWithThemes } from './support/testData';

const buildingTheme = { theme: 'Bâti', attributes: [] };

// The reports of the group, as the API sends them: the most recent first.
const filledPotholeReport = { ...serverReport(503, 'Nid-de-poule rebouché'), status: 'valid' };
const roadClosedReport = { ...serverReport(502, 'Route barrée par des travaux'), author: { id: 43, username: 'collegue' } };
const fallenSignReport = { ...serverReport(501, 'Panneau de signalisation tombé'), status: 'pending' };
const groupReports = [filledPotholeReport, roadClosedReport, fallenSignReport];

// The reply of the user, and the report as the API sends it back once validated.
const reply = {
  id: 1,
  author: { id: testUser.id, username: testUser.username },
  title: '',
  content: 'Travaux terminés, route rouverte',
  status: 'valid',
  date: '2026-12-02T14:00:00+01:00',
};
const roadClosedReportAfterReply = { ...roadClosedReport, status: 'valid', replies: [reply] };

async function openGroupReports(page: Page): Promise<void> {
  await openHome(page, { user: userWithThemes([roadTheme, buildingTheme]) });
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('button', { name: 'Signalements', exact: true }).click();
  await page.getByRole('button', { name: 'Signalements du groupe' }).click();
}

async function openReport(page: Page, reportId: number): Promise<void> {
  await openGroupReports(page);
  await page.getByRole('button', { name: new RegExp(`Signalement n°${reportId}`) }).click();
}

async function openFilters(page: Page): Promise<void> {
  await openGroupReports(page);
  await page.getByRole('button', { name: 'Filtrer' }).click();
}

/**
 * The page of a report ("Fiche du signalement").
 */
function reportDetails(page: Page): Locator {
  return page.getByRole('main').filter({ has: page.getByRole('heading', { name: 'Fiche', exact: true }) });
}

/**
 * The filters page. Its boxes are drawn over hidden checkboxes: click their label, like a finger would.
 */
function filtersPage(page: Page): Locator {
  return page.getByRole('main').filter({ has: page.getByRole('heading', { name: 'Filtrer' }) });
}

/**
 * Waits for the next request of the group reports list and returns its parameters.
 * The map also asks for the reports of the group, in the area shown ("box" parameter): those requests are ignored.
 */
async function nextReportsListRequest(page: Page): Promise<URLSearchParams> {
  const request = await page.waitForRequest((request) => request.url().startsWith(`${API_URL}/reports?`) && !request.url().includes('box='));
  return new URL(request.url()).searchParams;
}

test.beforeEach(async ({ page }) => {
  await page.route(`${API_URL}/reports?*`, async (route) => {
    // Like the API: with the status "Prise en compte" (valid), only the filled pothole is sent.
    const status = new URL(route.request().url()).searchParams.get('status');
    await route.fulfill({ json: status === 'valid' ? [filledPotholeReport] : groupReports });
  });
});

// Cahier de recette : 5.2b Consulter (liste)
test('lists the reports of the active group', async ({ page }) => {
  const listRequest = nextReportsListRequest(page);

  await openGroupReports(page);

  expect((await listRequest).get('communities')).toBe(String(COMMUNITY_ID));
  await expect(page.getByRole('heading', { name: 'Signalements du groupe' })).toBeVisible();
  await expect(page.getByText('du groupe Guichet de recette')).toBeVisible();
  await expect(page.getByText('3 signalements', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /Signalement n°503/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Signalement n°502/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Signalement n°501/ })).toBeVisible();
});

// Cahier de recette : 5.2b Consulter (liste)
test('opens a report of the list and goes back to the list', async ({ page }) => {
  await openReport(page, 502);

  const details = reportDetails(page);
  await expect(details.getByText('du signalement n°502')).toBeVisible();
  await expect(details.getByText('Reçu dans nos services', { exact: true })).toBeVisible();
  await expect(details.getByText('collegue', { exact: true })).toBeVisible();
  await expect(details.getByText('Voirie', { exact: true })).toBeVisible();
  await expect(details.getByText('Etat: construction; Nature: Chemin')).toBeVisible();
  await expect(details.getByText('Route barrée par des travaux')).toBeVisible();
  await expect(details.getByText('Aucune réponse')).toBeVisible();

  await page.getByRole('button', { name: 'Back' }).click();

  await expect(page.getByRole('heading', { name: 'Fiche du signalement' })).toBeHidden();
  await expect(page.getByText('3 signalements', { exact: true })).toBeVisible();
});

// Cahier de recette : 5.2b Consulter (liste)
test('shows the replies of a report when unfolded, the most recent first', async ({ page }) => {
  // The API sends the replies from the oldest to the most recent.
  const firstReply = {
    id: 1,
    author: { id: 43, username: 'collegue' },
    title: '',
    content: 'Travaux prévus jusqu\'à vendredi',
    status: 'pending',
    date: '2026-12-01T09:00:00+01:00',
  };
  const answeredReport = { ...roadClosedReport, status: 'valid', replies: [firstReply, reply] };
  await page.route(`${API_URL}/reports?*`, async (route) => {
    await route.fulfill({ json: [filledPotholeReport, answeredReport, fallenSignReport] });
  });

  await openReport(page, 502);

  const details = reportDetails(page);
  await expect(details.getByText('2 réponses')).toBeVisible();
  // The replies are folded at first, so they do not hide the buttons of the report.
  const repliesButton = details.getByRole('button', { name: 'Détail des réponses' });
  await expect(repliesButton).toHaveAttribute('aria-expanded', 'false');
  const replies = details.getByRole('listitem');
  await expect(replies).toHaveCount(0);

  await repliesButton.click();

  await expect(repliesButton).toHaveAttribute('aria-expanded', 'true');
  await expect(replies).toHaveCount(2);
  await expect(replies.nth(0)).toContainText(testUser.username);
  await expect(replies.nth(0)).toContainText('02/12/2026 14:00:00');
  await expect(replies.nth(0)).toContainText('Pris en compte');
  await expect(replies.nth(0)).toContainText('Travaux terminés, route rouverte');
  await expect(replies.nth(1)).toContainText('collegue');
  await expect(replies.nth(1)).toContainText('En cours de traitement');
  await expect(replies.nth(1)).toContainText('Travaux prévus jusqu\'à vendredi');
});

// Cahier de recette : 5.2b Consulter (liste)
test('folds the replies again on the next report', async ({ page }) => {
  const answeredReport = { ...roadClosedReport, replies: [reply] };
  const answeredNextReport = { ...fallenSignReport, replies: [{ ...reply, id: 2 }] };
  await page.route(`${API_URL}/reports?*`, async (route) => {
    await route.fulfill({ json: [filledPotholeReport, answeredReport, answeredNextReport] });
  });
  await openReport(page, 502);
  const details = reportDetails(page);
  await details.getByRole('button', { name: 'Détail des réponses' }).click();
  await expect(details.getByRole('listitem')).toHaveCount(1);

  await page.getByRole('button', { name: 'Signalement suivant' }).click();

  await expect(details.getByText('du signalement n°501')).toBeVisible();
  await expect(details.getByRole('button', { name: 'Détail des réponses' })).toHaveAttribute('aria-expanded', 'false');
  await expect(details.getByRole('listitem')).toHaveCount(0);
});

// Cahier de recette : 5.2b Consulter (liste)
test('closes the report and the list with the close button', async ({ page }) => {
  await openReport(page, 502);

  await page.getByRole('banner').filter({ has: page.getByRole('heading', { name: 'Fiche du signalement' }) })
    .getByRole('button', { name: 'Close' }).click();

  await expect(page.getByRole('heading', { name: 'Fiche du signalement' })).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Signalements du groupe' })).toBeHidden();
});

// Cahier de recette : 5.9 Cloner un signalement
test('clones a report into a draft with the same theme, attributes and comment', async ({ page }) => {
  await openReport(page, 502);

  await page.getByRole('button', { name: 'Cloner' }).click();
  await expect(page.getByText('Le signalement a été cloné avec succès.')).toBeVisible();

  // The clone is a draft of "Mes signalements": open it from there.
  await page.getByRole('banner').filter({ has: page.getByRole('heading', { name: 'Fiche du signalement' }) })
    .getByRole('button', { name: 'Close' }).click();
  await page.getByRole('button', { name: 'Menu' }).click();
  // The "Signalements" group of the menu is still unfolded.
  await page.getByRole('button', { name: /^Mes signalements/ }).click();
  await expect(page.getByText('1 signalement', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: /Signalement n°/ }).click();
  await page.getByRole('button', { name: 'Modifier', exact: true }).click();

  await expect(page.getByRole('heading', { name: 'Modifier le signalement' })).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Theme *' }).getByRole('option', { selected: true })).toHaveText('Voirie');
  await expect(page.getByRole('combobox', { name: 'Etat' })).toHaveValue('construction');
  await expect(page.getByRole('combobox', { name: 'Nature *' })).toHaveValue('Chemin');
  await expect(page.getByRole('textbox', { name: 'Commentaire' })).toHaveValue('Route barrée par des travaux');
});

// Cahier de recette : 5.8a Répondre à un signalement (utilisateur autorisé)
test('opens the reply form with every status the user can choose', async ({ page }) => {
  await openReport(page, 502);

  await page.getByRole('button', { name: 'Répondre' }).click();

  await expect(page.getByRole('heading', { name: 'Répondre au signalement' })).toBeVisible();
  // The reply field and the status list have no label linked to them.
  await expect(page.getByPlaceholder('Saisissez votre réponse...')).toBeEmpty();
  const statusList = page.getByRole('combobox');
  await expect(statusList.getByRole('option', { selected: true })).toHaveText('Reçu dans nos services');
  await expect(statusList.getByRole('option')).toHaveText([
    'Reçu dans nos services',
    'En cours de traitement',
    'En attente de qualification',
    'En attente de saisie',
    'En attente de validation',
    'Pris en compte',
    'Déjà pris en compte',
    'Rejeté (hors spéc.)',
    'Rejeté (hors propos)',
  ]);
});

// Cahier de recette : 5.8a Répondre à un signalement (utilisateur autorisé)
test('asks for a reply or a new status before sending', async ({ page }) => {
  await openReport(page, 502);
  await page.getByRole('button', { name: 'Répondre' }).click();

  await page.getByRole('button', { name: 'Envoyer la réponse' }).click();

  await expect(page.getByText('Veuillez saisir une réponse ou modifier le statut du signalement.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Répondre au signalement' })).toBeVisible();
});

// Cahier de recette : 5.8b Valider un signalement
test('validates a report with a reply and a closing status', async ({ page }) => {
  await page.route(`${API_URL}/reports/502/replies`, async (route) => {
    await route.fulfill({ json: reply });
  });
  // Once the reply is sent, the app reloads the report.
  await page.route(`${API_URL}/reports/502`, async (route) => {
    await route.fulfill({ json: roadClosedReportAfterReply });
  });
  const sentReply = page.waitForRequest((request) => request.url() === `${API_URL}/reports/502/replies` && request.method() === 'POST');
  await openReport(page, 502);

  await page.getByRole('button', { name: 'Répondre' }).click();
  await page.getByPlaceholder('Saisissez votre réponse...').fill('Travaux terminés, route rouverte');
  await page.getByRole('combobox').selectOption('Pris en compte');
  await page.getByRole('button', { name: 'Envoyer la réponse' }).click();

  expect((await sentReply).postDataJSON()).toEqual({ title: '', content: 'Travaux terminés, route rouverte', status: 'valid' });
  await expect(page.getByRole('heading', { name: 'Répondre au signalement' })).toBeHidden();
  const details = reportDetails(page);
  await expect(details.getByText('Pris en compte', { exact: true })).toBeVisible();
  await expect(details.getByText('1 réponse', { exact: true })).toBeVisible();
  await details.getByRole('button', { name: 'Détail des réponses' }).click();
  await expect(details.getByRole('listitem')).toContainText('Travaux terminés, route rouverte');
});

// Cahier de recette : 5.8b Valider un signalement
test('shows the new status in the list after a reply', async ({ page }) => {
  await page.route(`${API_URL}/reports/502/replies`, async (route) => {
    await route.fulfill({ json: reply });
  });
  await page.route(`${API_URL}/reports/502`, async (route) => {
    await route.fulfill({ json: roadClosedReportAfterReply });
  });
  await openReport(page, 502);
  await page.getByRole('button', { name: 'Répondre' }).click();
  await page.getByPlaceholder('Saisissez votre réponse...').fill('Travaux terminés, route rouverte');
  await page.getByRole('combobox').selectOption('Pris en compte');
  await page.getByRole('button', { name: 'Envoyer la réponse' }).click();
  await expect(reportDetails(page).getByText('1 réponse', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Back' }).click();

  const reportRow = page.getByRole('button', { name: /Signalement n°502/ });
  await expect(reportRow.getByLabel('Status: valid')).toBeVisible();
  await reportRow.click();
  await expect(reportDetails(page).getByText('Pris en compte', { exact: true })).toBeVisible();
  await expect(reportDetails(page).getByText('1 réponse', { exact: true })).toBeVisible();
});

// Cahier de recette : 5.7a Filtrer par thème
test('asks only for the reports of the chosen theme', async ({ page }) => {
  await openFilters(page);
  // The themes of the user's profile are offered, none is chosen at first.
  await expect(page.getByRole('checkbox', { name: 'Voirie' })).not.toBeChecked();
  await expect(page.getByRole('checkbox', { name: 'Bâti' })).not.toBeChecked();

  await filtersPage(page).getByText('Voirie').click();
  const listRequest = nextReportsListRequest(page);
  await page.getByRole('button', { name: 'Appliquer les filtres' }).click();

  expect((await listRequest).get('attributes')).toBe('[{"community":1,"theme":"Voirie"}]');
  // Each active filter is shown above the list, with a button to remove it.
  await expect(page.getByRole('button', { name: 'Voirie Remove' })).toBeVisible();
});

// Cahier de recette : 5.7b Filtrer par statut
test('lists only the reports of the chosen status', async ({ page }) => {
  await openFilters(page);

  await page.getByRole('button', { name: 'Prise en compte', exact: true }).click();
  const listRequest = nextReportsListRequest(page);
  await page.getByRole('button', { name: 'Appliquer les filtres' }).click();

  expect((await listRequest).get('status')).toBe('valid');
  await expect(page.getByText('1 signalement', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /Signalement n°503/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Signalement n°502/ })).toBeHidden();
});

// Cahier de recette : 5.7b Filtrer par statut
test('asks only for the reports of the user with "Mes signalements"', async ({ page }) => {
  await openFilters(page);

  await filtersPage(page).getByText('Mes signalements').click();
  const listRequest = nextReportsListRequest(page);
  await page.getByRole('button', { name: 'Appliquer les filtres' }).click();

  expect((await listRequest).get('author')).toBe(String(testUser.id));
  await expect(page.getByRole('button', { name: 'Mes signalements Remove' })).toBeVisible();
});

// Cahier de recette : 5.7c Filtrer par date
test('asks only for the reports updated at the chosen date', async ({ page }) => {
  await openFilters(page);

  // The date field has no label linked to it.
  await page.getByPlaceholder('jj/mm/aaaa').fill('2026-11-01');
  const listRequest = nextReportsListRequest(page);
  await page.getByRole('button', { name: 'Appliquer les filtres' }).click();

  expect((await listRequest).get('updating_date')).toBe('2026-11-01');
  await expect(page.getByRole('button', { name: '01/11/2026 Remove' })).toBeVisible();
});

// Cahier de recette : 5.7d Filtrer avec plusieurs critères
test('combines several filters', async ({ page }) => {
  await openFilters(page);

  await filtersPage(page).getByText('Mes signalements').click();
  await filtersPage(page).getByText('Voirie').click();
  await page.getByRole('button', { name: 'En cours de traitement', exact: true }).click();
  await page.getByRole('button', { name: 'Rejeté', exact: true }).click();
  await page.getByPlaceholder('jj/mm/aaaa').fill('2026-11-01');
  const listRequest = nextReportsListRequest(page);
  await page.getByRole('button', { name: 'Appliquer les filtres' }).click();

  const params = await listRequest;
  expect(params.get('author')).toBe(String(testUser.id));
  expect(params.get('attributes')).toBe('[{"community":1,"theme":"Voirie"}]');
  expect(params.get('status')).toBe('pending,reject');
  expect(params.get('updating_date')).toBe('2026-11-01');
});

// Cahier de recette : 5.7d Filtrer avec plusieurs critères
test('removes one filter, then all the filters', async ({ page }) => {
  await openFilters(page);
  await filtersPage(page).getByText('Voirie').click();
  await page.getByRole('button', { name: 'Prise en compte', exact: true }).click();
  await page.getByRole('button', { name: 'Appliquer les filtres' }).click();
  await expect(page.getByText('1 signalement', { exact: true })).toBeVisible();

  const afterRemoveRequest = nextReportsListRequest(page);
  await page.getByRole('button', { name: 'Voirie Remove' }).click();
  const afterRemove = await afterRemoveRequest;
  expect(afterRemove.has('attributes')).toBe(false);
  expect(afterRemove.get('status')).toBe('valid');

  await page.getByRole('button', { name: 'Filtrer' }).click();
  const afterEraseRequest = nextReportsListRequest(page);
  await page.getByRole('button', { name: 'Effacer les filtres' }).click();

  expect((await afterEraseRequest).has('status')).toBe(false);
  await expect(page.getByText('3 signalements', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Prise en compte Remove' })).toBeHidden();
});
