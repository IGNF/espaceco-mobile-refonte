import { expect, test, type Page } from '@playwright/test';

import { API_URL, mockServers, signIn } from './support/app';
import { COMMUNITY_ID } from './support/testData';
import { testBookCase } from './support/testBook';

// A layer of the guichet backed by a table of the collaborative database: its objects can be edited on the phone.
const DATABASE_ID = 30;
const TABLE_ID = 77;
const LAYER_TITLE = 'Tronçons de recette';
const WFS_URL = 'https://espacecollaboratif.test/gcms/wfs/recette';

const roadsLayer = {
  id: 31,
  title: LAYER_TITLE,
  database: DATABASE_ID,
  table: TABLE_ID,
  role: 'edit',
  visibility: true,
  opacity: 1,
};

// The API sends the columns as an object { 0: column, 1: column... }.
const roadsTable = {
  id: TABLE_ID,
  name: 'troncons',
  title: LAYER_TITLE,
  database: 'recette',
  database_id: DATABASE_ID,
  id_name: 'id',
  geometry_name: 'geometrie',
  tile_zoom_level: 15,
  wfs: WFS_URL,
  columns: {
    0: { name: 'id', type: 'Integer' },
    1: { name: 'nom', type: 'String' },
    2: { name: 'gcms_fingerprint', type: 'String' },
    3: { name: 'geometrie', type: 'Point', crs: 'EPSG:4326' },
  },
};

// The app keeps the changes not sent yet in localStorage, under "<database>-<table>-editions.txt".
const DRAFT_KEY = 'recette-troncons-editions.txt';

// Geometries of the draft are saved in the projection of the map (EPSG:3857). This point is in Saint-Mandé.
const ROAD_POINT = 'POINT(269925 6250450)';

// The API accepts at most 40 actions in one transaction.
const MAX_ACTIONS_PER_TRANSACTION = 40;

interface DraftRoad {
  id?: number;
  properties: Record<string, unknown>;
  geometry: string;
}

interface SentTransaction {
  actions: { state: string; data: Record<string, unknown> }[];
}

/**
 * A road drawn on the phone and not sent yet.
 */
function newRoad(index: number): DraftRoad {
  return { properties: { nom: `Tronçon ${index}` }, geometry: ROAD_POINT };
}

function newRoads(count: number): DraftRoad[] {
  return Array.from({ length: count }, (_, index) => newRoad(index + 1));
}

/**
 * A road of the server changed on the phone and not sent yet. Its fingerprint is the one the phone loaded.
 */
function editedRoad(id: number): DraftRoad {
  return {
    id,
    properties: { id, nom: `Tronçon ${id} modifié`, gcms_fingerprint: `empreinte-telephone-${id}` },
    geometry: ROAD_POINT,
  };
}

/**
 * The same road, as someone else saved it on the server in the meantime.
 */
function serverRoad(id: number) {
  return { id, nom: `Tronçon ${id} renommé sur le site`, gcms_fingerprint: `empreinte-serveur-${id}` };
}

// The answers of the API to a transaction.
const ACCEPTED = { status: 'committed' };

function conflictOn(...roadIds: number[]) {
  return {
    status: 'conflicting',
    conflicts: roadIds.map((id) => ({ server_object: serverRoad(id) })),
  };
}

/**
 * Puts changes not sent yet on the phone before the app starts, as if they had been made earlier.
 */
async function storeDraft(page: Page, draft: { insert?: DraftRoad[]; update?: DraftRoad[] }): Promise<void> {
  await page.addInitScript(({ key, draft }) => {
    localStorage.setItem(key, JSON.stringify(draft));
  }, { key: DRAFT_KEY, draft: { insert: draft.insert ?? [], update: draft.update ?? [], delete: [] } });
}

/**
 * Answers the transactions with the given answers, in order, and returns the transactions sent by the app.
 */
async function mockTransactions(page: Page, answers: object[]): Promise<SentTransaction[]> {
  const sentTransactions: SentTransaction[] = [];
  await page.route(`${API_URL}/databases/${DATABASE_ID}/transactions`, async (route) => {
    const answer = answers[sentTransactions.length];
    sentTransactions.push(route.request().postDataJSON());
    await route.fulfill({ json: answer });
  });
  return sentTransactions;
}

/**
 * A road saved on the server, where the phone is (the WFS sends it in longitude and latitude).
 * The map opens on the position of the phone, so the road is at the center of the map.
 */
function roadOnServer(id: number, nom: string) {
  return {
    type: 'Feature',
    id,
    geometry: { type: 'Point', coordinates: [2.4248, 48.8459] },
    properties: { id, nom, gcms_fingerprint: `empreinte-serveur-${id}` },
  };
}

/**
 * Opens the app with the guichet layer and the changes stored on the phone.
 * The server holds the given roads, none by default.
 */
async function openHomeWithRoadsLayer(page: Page, serverRoads: object[] = []): Promise<void> {
  await mockServers(page);
  // mockServers already answers the layers of the group: the route set after it takes precedence.
  await page.route(`${API_URL}/communities/${COMMUNITY_ID}/layers?*`, async (route) => {
    await route.fulfill({ json: [roadsLayer] });
  });
  await page.route(`${API_URL}/databases/${DATABASE_ID}/tables/${TABLE_ID}`, async (route) => {
    await route.fulfill({ json: roadsTable });
  });
  await page.route(`${API_URL}/databases/${DATABASE_ID}?*`, async (route) => {
    await route.fulfill({ json: { id: DATABASE_ID } });
  });
  // The map loads the objects of the layer.
  await page.route((url) => url.href.startsWith(WFS_URL), async (route) => {
    await route.fulfill({ json: { type: 'FeatureCollection', features: serverRoads } });
  });
  await signIn(page);
  await page.goto('/home');
  await expect(page.getByRole('button', { name: 'Couches' })).toBeVisible();
}

/**
 * Taps the center of the map, where the phone is.
 * "ol-viewport" is the element OpenLayers draws the map in: a fixed class, not a CSS module one.
 */
async function tapMapCenter(page: Page): Promise<void> {
  const map = await page.locator('.ol-viewport').boundingBox();
  await page.mouse.click(map!.x + map!.width / 2, map!.y + map!.height / 2);
}

/**
 * Opens the guichet in the layers panel and returns the button that sends the changes of the layer.
 * Its badge shows the number of changes not sent yet.
 */
async function openSendButton(page: Page) {
  await page.getByRole('button', { name: 'Couches' }).click();
  await page.getByRole('button', { name: 'Guichet Guichet de recette', exact: true }).click();
  return page.getByRole('button', { name: `Envoyer les modifications de la couche: ${LAYER_TITLE}` });
}

function actionCounts(transactions: SentTransaction[]): number[] {
  return transactions.map((transaction) => transaction.actions.length);
}

test('sends more than 40 changes in several transactions', testBookCase('Contribution directe, envoi de plus de 40 modifications'), async ({ page }) => {
  await storeDraft(page, { insert: newRoads(45) });
  const sentTransactions = await mockTransactions(page, [ACCEPTED, ACCEPTED]);
  await openHomeWithRoadsLayer(page);
  const sendButton = await openSendButton(page);
  await expect(sendButton).toHaveText('45');

  await sendButton.click();

  await expect(page.getByText('Modifications envoyées')).toBeVisible();
  expect(actionCounts(sentTransactions)).toEqual([MAX_ACTIONS_PER_TRANSACTION, 5]);
  // Each road is sent once, in the order it was drawn.
  const sentNames = sentTransactions.flatMap((transaction) => transaction.actions.map((action) => action.data.nom));
  expect(sentNames).toEqual(newRoads(45).map((road) => road.properties.nom));
  await expect(sendButton).toBeDisabled();
  await expect(sendButton).toHaveText('');
});

test('keeps only the changes of the transaction in conflict, then sends them again', testBookCase("Contribution directe, conflits à l'envoi"), async ({ page }) => {
  // 43 new roads, then 2 changed roads: the second transaction holds 3 new roads and the 2 changed ones.
  await storeDraft(page, { insert: newRoads(43), update: [editedRoad(501), editedRoad(502)] });
  const sentTransactions = await mockTransactions(page, [ACCEPTED, conflictOn(501, 502), ACCEPTED]);
  await openHomeWithRoadsLayer(page);
  const sendButton = await openSendButton(page);
  await expect(sendButton).toHaveText('45');

  await sendButton.click();

  await expect(page.getByRole('heading', { name: 'Conflits détectés' })).toBeVisible();
  await expect(page.getByText(`2 objets sont en conflit sur ${LAYER_TITLE}`)).toBeVisible();
  await expect(page.getByRole('button', { name: /^id: 501/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^id: 502/ })).toBeVisible();
  expect(actionCounts(sentTransactions)).toEqual([MAX_ACTIONS_PER_TRANSACTION, 5]);

  // Keep the version of the phone for both roads.
  await page.getByRole('button', { name: /^id: 501/ }).click();
  await page.getByRole('button', { name: 'Forcer', exact: true }).click();
  await page.getByRole('button', { name: /^id: 502/ }).click();
  await page.getByRole('button', { name: 'Forcer', exact: true }).click();
  await page.getByRole('button', { name: 'Valider', exact: true }).click();

  await expect(page.getByText('2 conflits conservés avec la version locale')).toBeVisible();
  // The first transaction was saved: only the 5 changes of the second one are left.
  await expect(sendButton).toHaveText('5');

  await sendButton.click();

  await expect(page.getByText('Modifications envoyées')).toBeVisible();
  expect(actionCounts(sentTransactions)).toEqual([MAX_ACTIONS_PER_TRANSACTION, 5, 5]);
  // The changed roads are sent again with the fingerprint of the server, so the API accepts them.
  const resentRoads = sentTransactions[2].actions.filter((action) => action.state === 'Update');
  expect(resentRoads.map((action) => action.data)).toEqual([
    expect.objectContaining({ id: 501, gcms_fingerprint: 'empreinte-serveur-501' }),
    expect.objectContaining({ id: 502, gcms_fingerprint: 'empreinte-serveur-502' }),
  ]);
  await expect(sendButton).toHaveText('');
});

test('shows the conflicts of every transaction together', testBookCase("Contribution directe, conflits à l'envoi"), async ({ page }) => {
  // 39 new roads, then 2 changed roads: road 501 ends the first transaction, road 502 is alone in the second.
  await storeDraft(page, { insert: newRoads(39), update: [editedRoad(501), editedRoad(502)] });
  const sentTransactions = await mockTransactions(page, [conflictOn(501), conflictOn(502)]);
  await openHomeWithRoadsLayer(page);
  const sendButton = await openSendButton(page);
  await expect(sendButton).toHaveText('41');

  await sendButton.click();

  await expect(page.getByRole('heading', { name: 'Conflits détectés' })).toBeVisible();
  await expect(page.getByText(`2 objets sont en conflit sur ${LAYER_TITLE}`)).toBeVisible();
  await expect(page.getByRole('button', { name: /^id: 501/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^id: 502/ })).toBeVisible();
  // The second transaction is sent even though the first one is in conflict.
  expect(actionCounts(sentTransactions)).toEqual([MAX_ACTIONS_PER_TRANSACTION, 1]);
  // Both transactions were refused: nothing was saved.
  await page.getByRole('button', { name: 'Fermer', exact: true }).click();
  await expect(sendButton).toHaveText('41');
});

test('sends the change of an object made before the app was restarted', testBookCase('Contribution directe, modification envoyée après un redémarrage'), async ({ page }) => {
  const sentTransactions = await mockTransactions(page, [ACCEPTED]);
  await openHomeWithRoadsLayer(page, [roadOnServer(501, 'Rue de la recette')]);

  // The road shows up once the map has loaded it: tap again until its sheet opens.
  await expect(async () => {
    await tapMapCenter(page);
    await expect(page.getByRole('heading', { name: 'Fiche objet' })).toBeVisible({ timeout: 1000 });
  }).toPass();
  await page.getByRole('button', { name: "Editer l'objet" }).click();
  await page.getByRole('textbox', { name: 'nom' }).fill('Rue renommée sur le téléphone');
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  // Wait for the change to be saved on the phone before closing the app.
  await expect.poll(() => page.evaluate((key) => localStorage.getItem(key), DRAFT_KEY))
    .toContain('Rue renommée sur le téléphone');

  await page.reload();

  const sendButton = await openSendButton(page);
  await expect(sendButton).toHaveText('1');
  await sendButton.click();

  await expect(page.getByText('Modifications envoyées')).toBeVisible();
  expect(sentTransactions[0].actions).toEqual([
    expect.objectContaining({
      state: 'Update',
      data: expect.objectContaining({ id: 501, nom: 'Rue renommée sur le téléphone' }),
    }),
  ]);
});

test('sends the changes of a draft saved without the list of changed fields', testBookCase('Contribution directe, modification envoyée après un redémarrage'), async ({ page }) => {
  // Drafts saved by mobile-core 1.0.7 and older do not say which fields changed. Some are still on phones.
  await storeDraft(page, { update: [editedRoad(501)] });
  const sentTransactions = await mockTransactions(page, [ACCEPTED]);
  await openHomeWithRoadsLayer(page);
  const sendButton = await openSendButton(page);
  await expect(sendButton).toHaveText('1');

  await sendButton.click();

  await expect(page.getByText('Modifications envoyées')).toBeVisible();
  // Every field and the geometry are sent, so that no change is lost.
  const sentRoad = sentTransactions[0].actions[0].data;
  expect(sentRoad).toEqual(expect.objectContaining({ id: 501, nom: 'Tronçon 501 modifié' }));
  expect(sentRoad.geometrie).toMatch(/^POINT/);
});
