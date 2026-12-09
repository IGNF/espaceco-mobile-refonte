import { expect, test, type Page } from '@playwright/test';

import { API_URL, openHome, readStoredReports, storeReports } from './support/app';
import { COMMUNITY_ID, draftReport, roadTheme, serverReport, testUser, userWithThemes } from './support/testData';

const lightingTheme = {
  theme: 'Eclairage',
  attributes: [{ name: 'Type', type: 'list', values: ['Lampadaire', 'Projecteur'] }],
};

// Themes of the test book group "Mobile test 3".
const emptyTheme = { theme: 'Bidon', attributes: [] };

const completeTheme = {
  theme: 'Complet',
  attributes: [
    { name: 'Texte', type: 'text', default: 'Valeur par défaut' },
    { name: 'Case (FAUX)', type: 'checkbox', default: '0' },
    { name: 'Case (VRAI)', type: 'checkbox', default: '1' },
    { name: 'Liste (NULL)', type: 'list', values: ['item1', 'item2', 'item3'] },
    { name: 'Liste (item2)', type: 'list', values: ['item1', 'item2', 'item3'], default: 'item2' },
    { name: 'Date', type: 'date' },
    { name: 'Date (anniversaire)', type: 'date', default: '1967-04-06' },
    { name: 'Entier (10)', type: 'integer', default: '10' },
    { name: 'Double (3.4)', type: 'double', default: '3.4' },
  ],
};

// The list "Dégâts Scolytes" is sent as an object { label: key }.
const damageValues = {
  'A compléter': 'NR',
  'Peuplement sain': 'S',
  'Peuplement scolyté vert': 'V',
  'Peuplement sain ou vert indifférenciable': 'I',
  'Peuplement scolyté rouge': 'R',
  'Peuplement scolyté gris': 'G',
  'Peuplement scolyté rouge ou gris indifférenciable': 'X',
  'Coupe rase': 'C',
};

// A theme linked to a table: each attribute also carries its table column in "original",
// with the column title and its constraints.
// Shape written from the legacy app, not from a real answer: compare it with /users/me on the qualif (theme 375).
const tableTheme = {
  theme: 'Thème_table_Mobile3',
  attributes: [
    {
      name: 'degats_scolytes',
      type: 'list',
      values: damageValues,
      default: 'NR',
      original: { name: 'degats_scolytes', title: 'Dégâts Scolytes', type: 'string', enum: damageValues, default_value: 'NR', nullable: false },
    },
    {
      name: 'mot_cle',
      type: 'text',
      default: 'txt',
      mandatory: true,
      original: { name: 'mot_cle', title: 'Mot clé', type: 'string', default_value: 'txt', nullable: false, min_length: 2, max_length: 10 },
    },
    {
      name: 'vrai_faux',
      type: 'checkbox',
      default: '1',
      original: { name: 'vrai_faux', title: 'Vrai/Faux', type: 'boolean', default_value: true },
    },
    {
      name: 'entier_a_remplir',
      type: 'integer',
      default: '12',
      mandatory: true,
      original: { name: 'entier_a_remplir', title: 'Entier à remplir', type: 'integer', default_value: 12, nullable: false, min_value: 10, max_value: 15 },
    },
    {
      name: 'double_a_remplir',
      type: 'double',
      default: '18.4',
      mandatory: true,
      original: { name: 'double_a_remplir', title: 'Double à remplir', type: 'double', default_value: 18.4, nullable: false, min_value: 17.5, max_value: 35.5 },
    },
  ],
};

const LIGHTING_COMMUNITY_ID = 2;

const lightingCommunity = {
  id: LIGHTING_COMMUNITY_ID,
  name: 'Guichet éclairage',
  description: 'Second groupe de l’utilisateur de recette',
  active: true,
};

// The test user, member of the test group (theme Voirie) and of a lighting group (theme Eclairage).
const userInTwoGroups = {
  ...testUser,
  communities_member: [
    { ...testUser.communities_member[0], profile: { community_id: COMMUNITY_ID, themes: [roadTheme] } },
    {
      id: 8,
      community_id: LIGHTING_COMMUNITY_ID,
      community_name: 'Guichet éclairage',
      role: 'member',
      active: true,
      profile: { community_id: LIGHTING_COMMUNITY_ID, themes: [lightingTheme] },
    },
  ],
};

const userWithoutGroup = { ...testUser, communities_member: [] };

// The phone position: the map starts centered on it, and a new report is placed there.
const PHONE_POSITION = '2.424800, 48.845900';

async function openNewReport(page: Page, user: typeof testUser): Promise<void> {
  await openHome(page, { user });
  await page.getByRole('button', { name: 'Signalement', exact: true }).click();
  await page.getByRole('button', { name: 'Signalement standard' }).click();
}

async function openReportsMenu(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('button', { name: 'Signalements', exact: true }).click();
}

// Cahier de recette : 5.1a Créer (simple)
test('counts the new draft in the menu and lists it in my reports', async ({ page }) => {
  // One draft is already on the phone.
  await storeReports(page, [draftReport(1001, 'Route barrée par des travaux')]);
  await openNewReport(page, userWithThemes([roadTheme, lightingTheme]));

  await page.getByRole('combobox', { name: 'Theme *' }).selectOption('Eclairage');
  await page.getByRole('combobox', { name: 'Type' }).selectOption('Lampadaire');
  await page.getByRole('textbox', { name: 'Commentaire' }).fill('Lampadaire éteint');
  await page.getByRole('button', { name: 'Enregistrer le brouillon' }).click();
  await expect(page.getByText('Signalement enregistré dans les brouillons')).toBeVisible();

  await openReportsMenu(page);
  await expect(page.getByRole('button', { name: 'Mes signalements 2' })).toBeVisible();
  await page.getByRole('button', { name: 'Mes signalements 2' }).click();
  await expect(page.getByText('2 signalements', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /Signalement n°.*Eclairage/ })).toBeVisible();
});

// Cahier de recette : 5.1c Créer (annuler)
test('saves nothing when the new report is cancelled', async ({ page }) => {
  await openNewReport(page, userWithThemes([roadTheme]));
  await page.getByRole('combobox', { name: 'Theme *' }).selectOption('Voirie');
  await page.getByRole('combobox', { name: 'Nature *' }).selectOption('Chemin');
  await page.getByRole('textbox', { name: 'Commentaire' }).fill('Route barrée par des travaux');

  await page.getByRole('button', { name: 'Annuler' }).click();
  await expect(page.getByRole('heading', { name: 'Quitter la page ?' })).toBeVisible();
  await page.getByRole('button', { name: 'Quitter sans enregistrer' }).click();

  await expect(page.getByRole('heading', { name: 'Nouveau', exact: true })).toBeHidden();
  expect(await readStoredReports(page)).toEqual({});
});

// Cahier de recette : 5.1d Créer (déplacer)
test('moves the new report to the point chosen on the map', async ({ page }) => {
  await openNewReport(page, userWithThemes([roadTheme]));
  // The position is shown as "longitude, latitude".
  const position = page.getByText(/^\d+\.\d{6}, \d+\.\d{6}$/);
  await expect(position).toHaveText(PHONE_POSITION);

  await page.getByRole('button', { name: 'Modifier la position' }).click();
  await expect(page.getByRole('button', { name: 'Valider la position' })).toBeVisible();
  // The form slides down to uncover the map: wait for it, or the mouse would drag the form instead of the map.
  await expect(page.getByRole('heading', { name: 'Nouveau', exact: true })).not.toBeInViewport();
  // Drags the map with the mouse: the new position is the point under the pointer in the middle of the map.
  await page.mouse.move(200, 500);
  await page.mouse.down();
  await page.mouse.move(100, 400, { steps: 10 });
  await page.mouse.up();
  await page.getByRole('button', { name: 'Valider la position' }).click();

  await expect(page.getByRole('button', { name: 'Valider la position' })).toBeHidden();
  await expect(position).toBeVisible();
  await expect(position).not.toHaveText(PHONE_POSITION);
});

// Cahier de recette : 5.1e Créer (pointé)
test('offers to create a report where the map is long pressed', async ({ page }) => {
  await openHome(page, { user: userWithThemes([roadTheme]) });
  // The mouse presses the map itself: wait until the loading screen no longer covers it.
  await expect(page.getByText("Chargement de l'application...")).toBeHidden();

  await page.mouse.move(100, 300);
  await page.mouse.down();
  // The actions open after half a second of press: the mouse stays down until they show.
  await expect(page.getByRole('dialog', { name: 'Action sur la carte' })).toBeVisible();
  await page.mouse.up();
  await page.getByRole('button', { name: 'Créer un signalement' }).click();

  await expect(page.getByRole('heading', { name: 'Nouveau', exact: true })).toBeVisible();
  // The report is placed where the map was pressed, not at the phone position in the middle of the map.
  const position = page.getByText(/^\d+\.\d{6}, \d+\.\d{6}$/);
  await expect(position).toBeVisible();
  await expect(position).not.toHaveText(PHONE_POSITION);
});

// Cahier de recette : 5.1g Créer (thème 2)
test('offers no theme in a group without themes and still saves the draft', async ({ page }) => {
  await openNewReport(page, userWithThemes([]));

  await expect(page.getByRole('combobox', { name: 'Theme', exact: true }).getByRole('option')).toHaveText(['Choisir un theme']);
  await page.getByRole('textbox', { name: 'Commentaire' }).fill('Panneau de signalisation tombé');
  await page.getByRole('button', { name: 'Enregistrer le brouillon' }).click();

  await expect(page.getByText('Signalement enregistré dans les brouillons')).toBeVisible();
  const [draft] = Object.values(await readStoredReports(page));
  expect(draft.comment).toBe('Panneau de signalisation tombé');
});

// Cahier de recette : 5.1i Créer (attributs)
test('shows the attributes of the theme with their default values', async ({ page }) => {
  await openNewReport(page, userWithThemes([emptyTheme, completeTheme]));
  const themeField = page.getByRole('combobox', { name: 'Theme *' });

  await themeField.selectOption('Bidon');
  await expect(page.getByRole('heading', { name: 'Attributs' })).toBeHidden();
  await themeField.selectOption('Complet');

  await expect(page.getByRole('heading', { name: 'Attributs' })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Texte' })).toHaveValue('Valeur par défaut');
  await expect(page.getByRole('checkbox', { name: 'Case (FAUX)' })).not.toBeChecked();
  await expect(page.getByRole('checkbox', { name: 'Case (VRAI)' })).toBeChecked();
  await expect(page.getByRole('combobox', { name: 'Liste (NULL)' })).toHaveValue('');
  await expect(page.getByRole('combobox', { name: 'Liste (NULL)' }).getByRole('option')).toHaveText(['', 'item1', 'item2', 'item3']);
  await expect(page.getByRole('combobox', { name: 'Liste (item2)' })).toHaveValue('item2');
  await expect(page.getByRole('textbox', { name: 'Date', exact: true })).toHaveValue('');
  await expect(page.getByRole('textbox', { name: 'Date (anniversaire)' })).toHaveValue('1967-04-06');
  await expect(page.getByRole('spinbutton', { name: 'Entier (10)' })).toHaveValue('10');
  await expect(page.getByRole('spinbutton', { name: 'Double (3.4)' })).toHaveValue('3.4');
});

// Cahier de recette : 5.1i Créer (attributs)
test('refuses letters in the number attributes', async ({ page }) => {
  await openNewReport(page, userWithThemes([completeTheme]));
  await page.getByRole('combobox', { name: 'Theme *' }).selectOption('Complet');

  await page.getByRole('spinbutton', { name: 'Entier (10)' }).pressSequentially('abc');
  await page.getByRole('spinbutton', { name: 'Double (3.4)' }).pressSequentially('abc');

  await expect(page.getByRole('spinbutton', { name: 'Entier (10)' })).toHaveValue('10');
  await expect(page.getByRole('spinbutton', { name: 'Double (3.4)' })).toHaveValue('3.4');
});

// Cahier de recette : 5.1i Créer (attributs)
test('saves the attribute values in the draft', async ({ page }) => {
  await openNewReport(page, userWithThemes([completeTheme]));
  await page.getByRole('combobox', { name: 'Theme *' }).selectOption('Complet');

  await page.getByRole('textbox', { name: 'Texte' }).fill('Barrière tombée');
  // The checkbox itself is hidden behind its drawing: tap its label, like a user.
  await page.getByText('Case (FAUX)').click();
  await page.getByRole('combobox', { name: 'Liste (NULL)' }).selectOption('item3');
  await page.getByRole('textbox', { name: 'Date', exact: true }).fill('2026-12-09');
  await page.getByRole('spinbutton', { name: 'Entier (10)' }).fill('12');
  await page.getByRole('spinbutton', { name: 'Double (3.4)' }).fill('5.6');
  await page.getByRole('button', { name: 'Enregistrer le brouillon' }).click();

  await expect(page.getByText('Signalement enregistré dans les brouillons')).toBeVisible();
  const [draft] = Object.values(await readStoredReports(page));
  expect(draft.attributes).toMatchObject({
    themeName: 'Complet',
    'Texte': 'Barrière tombée',
    'Case (FAUX)': '1',
    'Case (VRAI)': '1',
    'Liste (NULL)': 'item3',
    'Liste (item2)': 'item2',
    'Date': '2026-12-09',
    'Date (anniversaire)': '1967-04-06',
    'Entier (10)': '12',
    'Double (3.4)': '5.6',
  });
});

// Cahier de recette : 5.1j Créer (thème lié à une table)
test('shows the list labels and the default values of a theme linked to a table', async ({ page }) => {
  await openNewReport(page, userWithThemes([tableTheme]));
  await page.getByRole('combobox', { name: 'Theme *' }).selectOption('Thème_table_Mobile3');

  // Each field shows the title of its column, not its name.
  const damageField = page.getByRole('combobox', { name: 'Dégâts Scolytes *' });
  await expect(damageField.getByRole('option')).toHaveText([
    '',
    'A compléter',
    'Peuplement sain',
    'Peuplement scolyté vert',
    'Peuplement sain ou vert indifférenciable',
    'Peuplement scolyté rouge',
    'Peuplement scolyté gris',
    'Peuplement scolyté rouge ou gris indifférenciable',
    'Coupe rase',
  ]);
  await expect(damageField.getByRole('option', { selected: true })).toHaveText('A compléter');
  await expect(damageField).toHaveValue('NR');
  await expect(page.getByRole('textbox', { name: 'Mot clé *' })).toHaveValue('txt');
  await expect(page.getByRole('checkbox', { name: 'Vrai/Faux' })).toBeChecked();
  await expect(page.getByRole('spinbutton', { name: 'Entier à remplir *' })).toHaveValue('12');
  await expect(page.getByRole('spinbutton', { name: 'Double à remplir *' })).toHaveValue('18.4');
});

// Cahier de recette : 5.1j Créer (thème lié à une table)
test('asks for the missing values of a theme linked to a table before sending', async ({ page }) => {
  await openNewReport(page, userWithThemes([tableTheme]));
  await page.getByRole('combobox', { name: 'Theme *' }).selectOption('Thème_table_Mobile3');

  await page.getByRole('spinbutton', { name: 'Entier à remplir *' }).clear();
  await page.getByRole('spinbutton', { name: 'Double à remplir *' }).clear();
  await page.getByRole('button', { name: 'Envoyer' }).click();

  await expect(page.getByText('Ce champ est obligatoire')).toHaveCount(2);
  await expect(page.getByRole('heading', { name: 'Envoyer le signalement' })).toBeHidden();
});

// Cahier de recette : 5.1j Créer (thème lié à une table)
test('checks the limits of the table columns before sending', async ({ page }) => {
  await openNewReport(page, userWithThemes([tableTheme]));
  await page.getByRole('combobox', { name: 'Theme *' }).selectOption('Thème_table_Mobile3');

  await page.getByRole('textbox', { name: 'Mot clé *' }).fill('a');
  await page.getByRole('spinbutton', { name: 'Entier à remplir *' }).fill('16');
  await page.getByRole('spinbutton', { name: 'Double à remplir *' }).fill('17.4');
  await page.getByRole('button', { name: 'Envoyer' }).click();

  await expect(page.getByText('Le texte ne doit pas faire moins de 2 caractères')).toBeVisible();
  await expect(page.getByText('La valeur ne doit pas être supérieure à 15')).toBeVisible();
  await expect(page.getByText('La valeur ne doit pas être inférieure à 17.5')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Envoyer le signalement' })).toBeHidden();

  await page.getByRole('textbox', { name: 'Mot clé *' }).fill('Scolyte');
  await page.getByRole('spinbutton', { name: 'Entier à remplir *' }).fill('15');
  await page.getByRole('spinbutton', { name: 'Double à remplir *' }).fill('17.5');
  await page.getByRole('button', { name: 'Envoyer' }).click();

  await expect(page.getByRole('heading', { name: 'Envoyer le signalement' })).toBeVisible();
});

// Cahier de recette : 5.3d Changer de groupe
test('offers the themes of the new group after changing group', async ({ page }) => {
  await page.route(`${API_URL}/communities/${LIGHTING_COMMUNITY_ID}`, async (route) => {
    await route.fulfill({ json: lightingCommunity });
  });
  await page.route(`${API_URL}/communities/${LIGHTING_COMMUNITY_ID}/layers?*`, async (route) => {
    await route.fulfill({ json: [] });
  });
  await openNewReport(page, userInTwoGroups);
  const themeField = page.getByRole('combobox', { name: 'Theme *' });
  await expect(themeField.getByRole('option')).toHaveText(['Choisir un theme', 'Voirie']);
  await page.getByRole('button', { name: 'Annuler' }).click();

  await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('button', { name: 'Mon compte', exact: true }).click();
  await page.getByRole('button', { name: 'Mes groupes' }).click();
  await page.getByRole('button', { name: 'Guichet éclairage' }).click();
  await page.getByRole('button', { name: 'Changer pour ce groupe' }).click();
  await page.getByRole('button', { name: 'Changer', exact: true }).click();
  await page.getByRole('button', { name: 'Signalement', exact: true }).click();
  await page.getByRole('button', { name: 'Signalement standard' }).click();

  await expect(page.getByText("signalement sur l'Espace collaboratif IGN - Guichet éclairage")).toBeVisible();
  await expect(themeField.getByRole('option')).toHaveText(['Choisir un theme', 'Eclairage']);
});

// Cahier de recette : Utilisateur sans groupe
test('lets a user without group save a report without theme', async ({ page }) => {
  await openNewReport(page, userWithoutGroup);

  // No theme to choose: the field is not required.
  await expect(page.getByRole('combobox', { name: 'Theme', exact: true }).getByRole('option')).toHaveText(['Choisir un theme']);
  await page.getByRole('textbox', { name: 'Commentaire' }).fill('Chemin effondré');
  await page.getByRole('button', { name: 'Enregistrer le brouillon' }).click();
  await expect(page.getByText('Signalement enregistré dans les brouillons')).toBeVisible();

  await openReportsMenu(page);
  await expect(page.getByRole('button', { name: 'Mes signalements 1' })).toBeVisible();
});

// Cahier de recette : Utilisateur sans groupe
test('lets a user without group send a report without theme', async ({ page }) => {
  await page.route(`${API_URL}/reports`, async (route) => {
    await route.fulfill({ json: serverReport(9002, 'Chemin effondré') });
  });
  const sentReport = page.waitForRequest((request) => request.url() === `${API_URL}/reports` && request.method() === 'POST');
  await openNewReport(page, userWithoutGroup);

  await page.getByRole('textbox', { name: 'Commentaire' }).fill('Chemin effondré');
  await page.getByRole('button', { name: 'Envoyer' }).click();
  // The confirmation opens above the form, so its "Envoyer" button is the last one of the page.
  await page.getByRole('button', { name: 'Envoyer' }).last().click();

  await expect(page.getByRole('heading', { name: 'Signalement envoyé' })).toBeVisible();
  const body = (await sentReport).postData() ?? '';
  expect(body).toContain('Chemin effondré');
  expect(body).not.toContain('"theme"');
});
