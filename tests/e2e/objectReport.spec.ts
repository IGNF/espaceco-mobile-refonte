import { expect, test, type Page } from '@playwright/test';

import { API_URL, mockServers, signIn } from './support/app';
import { COMMUNITY_ID, serverReport, userWithThemes } from './support/testData';
import { testBookCase } from './support/testBook';

// A layer of the guichet backed by a table of the collaborative database. Its objects can be edited, so their sheet offers to report them.
const DATABASE_ID = 30;
const TABLE_ID = 79;
const WFS_URL = 'https://espacecollaboratif.test/gcms/wfs/recette';

const objectsLayer = {
  id: 33,
  title: 'Objets de recette',
  database: DATABASE_ID,
  table: TABLE_ID,
  role: 'edit',
  visibility: true,
  opacity: 1,
};

/**
 * The table of the layer, whose geometry column has the given type.
 * The API sends the columns as an object { 0: column, 1: column... }.
 */
function objectsTable(geometryType: string) {
  return {
    id: TABLE_ID,
    name: 'objets',
    title: 'Objets de recette',
    database: 'recette',
    database_id: DATABASE_ID,
    id_name: 'id',
    geometry_name: 'geometrie',
    tile_zoom_level: 15,
    wfs: WFS_URL,
    columns: {
      0: { name: 'id', type: 'Integer' },
      1: { name: 'nom', type: 'String' },
      2: { name: 'geometrie', type: geometryType, crs: 'EPSG:4326' },
    },
  };
}

const objectTheme = { theme: 'Objets', attributes: [] };

// The API refuses a sketch object whose type does not match its geometry: "[sketch error] type and geometry are incompatible" (ticket #116).
// Each object is around the phone, so it is at the center of the map (the WFS sends it in longitude and latitude),
// and comes with the type the API pairs with its geometry.
const reportedObjects = [
  {
    // Like most tables of the BDUni, a table of buildings whose geometry is a MultiPolygon.
    geometry: {
      type: 'MultiPolygon',
      coordinates: [[[[2.4245, 48.8457], [2.4251, 48.8457], [2.4251, 48.8461], [2.4245, 48.8461], [2.4245, 48.8457]]]],
    },
    wkt: 'MULTIPOLYGON',
    sketchType: 'MultiPolygone',
  },
  {
    // A road going east.
    geometry: { type: 'LineString', coordinates: [[2.424, 48.8459], [2.4256, 48.8459]] },
    wkt: 'LINESTRING',
    sketchType: 'Ligne',
  },
];

async function openHomeWithObject(page: Page, geometry: { type: string }): Promise<void> {
  await mockServers(page, { user: userWithThemes([objectTheme]) });
  // mockServers already answers the layers of the group: the route set after it takes precedence.
  await page.route(`${API_URL}/communities/${COMMUNITY_ID}/layers?*`, async (route) => {
    await route.fulfill({ json: [objectsLayer] });
  });
  await page.route(`${API_URL}/databases/${DATABASE_ID}/tables/${TABLE_ID}`, async (route) => {
    await route.fulfill({ json: objectsTable(geometry.type) });
  });
  await page.route(`${API_URL}/databases/${DATABASE_ID}?*`, async (route) => {
    await route.fulfill({ json: { id: DATABASE_ID } });
  });
  // The map loads the objects of the layer.
  const object = { type: 'Feature', id: 1, geometry, properties: { id: 1, nom: 'Objet de recette' } };
  await page.route((url) => url.href.startsWith(WFS_URL), async (route) => {
    await route.fulfill({ json: { type: 'FeatureCollection', features: [object] } });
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
 * Reads the sketch in the body of the report sent to the API (a multipart form: one field per line).
 */
function sketchOf(body: string) {
  const sketch = body.match(/name="sketch"\r\n\r\n(.*)/)![1];
  return JSON.parse(sketch);
}

for (const { geometry, wkt, sketchType } of reportedObjects) {
  test(`sends a ${geometry.type} of the guichet with the type ${sketchType}`, testBookCase('5.3a Avancé (lier un objet)'), async ({ page }) => {
    await openHomeWithObject(page, geometry);
    await page.route(`${API_URL}/reports`, async (route) => {
      await route.fulfill({ json: serverReport(9002, 'Objet à corriger') });
    });
    const sentReport = page.waitForRequest((request) => request.url() === `${API_URL}/reports` && request.method() === 'POST');
    // The object shows up once the map has loaded it: tap again until its sheet opens.
    await expect(async () => {
      await tapMapCenter(page);
      await expect(page.getByRole('heading', { name: 'Fiche objet' })).toBeVisible({ timeout: 1000 });
    }).toPass();

    await page.getByRole('button', { name: 'Signaler cet objet' }).click();
    // In Chromium, the position set in playwright.config.ts stops coming once an object of the map is tapped,
    // and the form cannot be sent without a position. Setting the position again answers the request of the form,
    // once it has been made: set it until the form has its position.
    await expect(async () => {
      await page.context().setGeolocation({ latitude: 48.8459, longitude: 2.4248 });
      await expect(page.getByText('Localisation en cours...')).toHaveCount(0, { timeout: 1000 });
    }).toPass();
    await page.getByRole('textbox', { name: 'Commentaire' }).fill('Objet à corriger');
    await page.getByRole('button', { name: 'Envoyer' }).click();
    // The confirmation opens above the form, so its "Envoyer" button is the last one of the page.
    await page.getByRole('button', { name: 'Envoyer' }).last().click();

    await expect(page.getByRole('heading', { name: 'Signalement envoyé' })).toBeVisible();
    const sketch = sketchOf((await sentReport).postData() ?? '');
    expect(sketch.objects).toHaveLength(1);
    expect(sketch.objects[0].geometry).toMatch(new RegExp(`^${wkt}\\(`));
    expect(sketch.objects[0].type).toBe(sketchType);
  });
}
