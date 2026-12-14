import { expect, test, type Page } from '@playwright/test';

import { API_URL, mockServers, signIn, storeReports } from './support/app';
import { COMMUNITY_ID, draftReport, serverReport } from './support/testData';
import { testBookCase } from './support/testBook';

// A layer of the guichet backed by a table of the collaborative database.
const DATABASE_ID = 30;
const TABLE_ID = 78;
const WFS_URL = 'https://espacecollaboratif.test/gcms/wfs/recette';

const pathsLayer = {
  id: 32,
  title: 'Chemins de recette',
  database: DATABASE_ID,
  table: TABLE_ID,
  role: 'view',
  visibility: true,
  opacity: 1,
};

// The API sends the columns as an object { 0: column, 1: column... }.
const pathsTable = {
  id: TABLE_ID,
  name: 'chemins',
  title: 'Chemins de recette',
  database: 'recette',
  database_id: DATABASE_ID,
  id_name: 'id',
  geometry_name: 'geometrie',
  tile_zoom_level: 15,
  wfs: WFS_URL,
  columns: {
    0: { name: 'id', type: 'Integer' },
    1: { name: 'nom', type: 'String' },
    2: { name: 'geometrie', type: 'LineString', crs: 'EPSG:4326' },
  },
};

// Two objects cross where the phone is, so the map opens on them (the WFS sends them in longitude and latitude).
// A road of more than 2 km, going east: framed, the map shows the phone on its left.
const longRoad = {
  type: 'Feature',
  id: 1,
  geometry: { type: 'LineString', coordinates: [[2.4207, 48.8459], [2.452, 48.8459]] },
  properties: { id: 1, nom: 'Grande rue' },
};
// A path of 40 m, going north.
const shortPath = {
  type: 'Feature',
  id: 2,
  geometry: { type: 'LineString', coordinates: [[2.4248, 48.84572], [2.4248, 48.84608]] },
  properties: { id: 2, nom: 'Petit sentier' },
};

async function openHomeWithPathsLayer(page: Page): Promise<void> {
  await mockServers(page);
  // mockServers already answers the layers of the group: the route set after it takes precedence.
  await page.route(`${API_URL}/communities/${COMMUNITY_ID}/layers?*`, async (route) => {
    await route.fulfill({ json: [pathsLayer] });
  });
  await page.route(`${API_URL}/databases/${DATABASE_ID}/tables/${TABLE_ID}`, async (route) => {
    await route.fulfill({ json: pathsTable });
  });
  await page.route(`${API_URL}/databases/${DATABASE_ID}?*`, async (route) => {
    await route.fulfill({ json: { id: DATABASE_ID } });
  });
  // The map loads the objects of the layer.
  await page.route((url) => url.href.startsWith(WFS_URL), async (route) => {
    await route.fulfill({ json: { type: 'FeatureCollection', features: [longRoad, shortPath] } });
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
 * Taps the center of the map until the list of what is under the tapped point opens, with this subtitle.
 * The objects show up once the map has loaded them.
 */
async function tapMapCenterUntilListOpens(page: Page, subtitle: string): Promise<void> {
  await expect(async () => {
    await tapMapCenter(page);
    await expect(page.getByText(subtitle)).toBeVisible({ timeout: 1000 });
  }).toPass();
}

/**
 * Taps where the two objects cross, until the list to choose one of them opens.
 */
async function tapBothObjects(page: Page): Promise<void> {
  await tapMapCenterUntilListOpens(page, '2 objets sont sous ce point');
}

/**
 * Tells whether the orange of the highlight is drawn at the center of the map.
 * OpenLayers draws the map in canvases: the color of their center pixel is read on each of them.
 */
async function isHighlightAtMapCenter(page: Page): Promise<boolean> {
  return page.locator('.ol-viewport').evaluate((viewport) => {
    return Array.from(viewport.querySelectorAll('canvas')).some((canvas) => {
      const [red, green, blue] = canvas.getContext('2d')!
        .getImageData(canvas.width / 2, canvas.height / 2, 1, 1).data;
      // The orange of the highlight is #ff9d00.
      return red > 230 && green > 130 && green < 180 && blue < 60;
    });
  });
}

/**
 * The scale shown at the bottom of the map, like "100 m" or "2 km".
 */
function scaleLine(page: Page) {
  return page.locator('.ol-scale-line-inner');
}

async function scaleInMeters(page: Page): Promise<number> {
  const [value, unit] = (await scaleLine(page).innerText()).split(' ');
  return unit === 'km' ? Number(value) * 1000 : Number(value);
}

test('frames each object chosen among overlapping ones, zooming out or in', testBookCase("6.1b Consultation d'objets vecteur"), async ({ page }) => {
  await openHomeWithPathsLayer(page);
  await tapBothObjects(page);
  const scaleAtTap = await scaleInMeters(page);

  await page.getByRole('button', { name: /^Grande rue/ }).click();

  await expect(page.getByRole('heading', { name: 'Fiche objet' })).toBeVisible();
  // The road is longer than the map at the scale of the tap: the map zooms out.
  await expect.poll(() => scaleInMeters(page)).toBeGreaterThan(scaleAtTap);

  await page.getByRole('button', { name: 'Back' }).click();
  await page.getByRole('button', { name: /^Petit sentier/ }).click();

  // The path is shorter than the map at the scale of the tap: the map zooms in.
  await expect.poll(() => scaleInMeters(page)).toBeLessThan(scaleAtTap);
});

test('shows the map as it was at the tap when going back to the list of objects', testBookCase("6.1b Consultation d'objets vecteur"), async ({ page }) => {
  await openHomeWithPathsLayer(page);
  await tapBothObjects(page);
  const scaleAtTap = await scaleLine(page).innerText();
  await page.getByRole('button', { name: /^Grande rue/ }).click();
  await expect.poll(() => scaleLine(page).innerText()).not.toBe(scaleAtTap);

  await page.getByRole('button', { name: 'Back' }).click();

  await expect(page.getByRole('heading', { name: 'Choisir un objet' })).toBeVisible();
  await expect(scaleLine(page)).toHaveText(scaleAtTap);
  // The map is centered on the phone again: tapping its center finds both objects.
  await page.getByRole('button', { name: 'Annuler' }).click();
  // The list fades out before the map can be tapped again: until then, the tap would land on it.
  await expect(page.getByRole('heading', { name: 'Choisir un objet' })).toBeHidden();
  await tapMapCenter(page);
  await expect(page.getByText('2 objets sont sous ce point')).toBeVisible();
});

test('highlights on the map the object whose details are open', testBookCase("6.1b Consultation d'objets vecteur"), async ({ page }) => {
  await openHomeWithPathsLayer(page);
  await tapBothObjects(page);
  expect(await isHighlightAtMapCenter(page)).toBe(false);

  // The map is framed on the middle of the path, where it crosses the road.
  await page.getByRole('button', { name: /^Petit sentier/ }).click();

  await expect(page.getByRole('heading', { name: 'Fiche objet' })).toBeVisible();
  await expect.poll(() => isHighlightAtMapCenter(page)).toBe(true);

  await page.getByRole('button', { name: 'Back' }).click();

  await expect(page.getByRole('heading', { name: 'Choisir un objet' })).toBeVisible();
  await expect.poll(() => isHighlightAtMapCenter(page)).toBe(false);
});

test('lists a draft under the tapped point with the objects, and goes back to the list from each', testBookCase("6.1b Consultation d'objets vecteur"), async ({ page }) => {
  // The draft is saved where the two objects cross.
  await storeReports(page, [draftReport(1001, 'Route barrée par des travaux')]);
  await openHomeWithPathsLayer(page);

  await tapMapCenterUntilListOpens(page, '3 éléments sont sous ce point');

  await expect(page.getByRole('heading', { name: 'Choisir un objet ou un signalement' })).toBeVisible();
  const reportChoice = page.getByRole('button', { name: /Signalement n°1001/ });
  await expect(reportChoice.getByText('Signalement', { exact: true })).toBeVisible();
  await expect(reportChoice).toContainText('Brouillon');

  await reportChoice.click();

  await expect(page.getByRole('heading', { name: 'Fiche du signalement' })).toBeVisible();

  await page.getByRole('button', { name: 'Back' }).click();

  await expect(page.getByRole('heading', { name: 'Fiche du signalement' })).toBeHidden();
  await expect(page.getByText('3 éléments sont sous ce point')).toBeVisible();

  await page.getByRole('button', { name: /^Petit sentier/ }).click();

  await expect(page.getByRole('heading', { name: 'Fiche objet' })).toBeVisible();

  await page.getByRole('button', { name: 'Back' }).click();

  await expect(page.getByText('3 éléments sont sous ce point')).toBeVisible();
});

test('lists a report of the group under the tapped point with the objects', testBookCase("6.1b Consultation d'objets vecteur"), async ({ page }) => {
  // The report is where the two objects cross.
  const roadClosedReport = serverReport(502, 'Route barrée par des travaux');
  await page.route(`${API_URL}/reports?*`, async (route) => {
    await route.fulfill({ json: [roadClosedReport] });
  });
  await page.route(`${API_URL}/reports/502`, async (route) => {
    await route.fulfill({ json: roadClosedReport });
  });
  await openHomeWithPathsLayer(page);

  await tapMapCenterUntilListOpens(page, '3 éléments sont sous ce point');

  const reportChoice = page.getByRole('button', { name: /Signalement n°502/ });
  await expect(reportChoice.getByText('Signalement', { exact: true })).toBeVisible();
  await expect(reportChoice).toContainText('Voirie · Reçu dans nos services');

  await reportChoice.click();

  await expect(page.getByRole('heading', { name: 'Fiche du signalement' })).toBeVisible();
  await expect(page.getByText('du signalement n°502')).toBeVisible();
});

test('closes the list when the draft chosen in it is deleted', testBookCase("6.1b Consultation d'objets vecteur"), async ({ page }) => {
  await storeReports(page, [draftReport(1001, 'Route barrée par des travaux')]);
  await openHomeWithPathsLayer(page);
  await tapMapCenterUntilListOpens(page, '3 éléments sont sous ce point');
  await page.getByRole('button', { name: /Signalement n°1001/ }).click();

  await page.getByRole('button', { name: 'Supprimer', exact: true }).click();
  // The confirmation opens above the report, so its "Supprimer" button is the last one of the page.
  await page.getByRole('button', { name: 'Supprimer', exact: true }).last().click();

  await expect(page.getByRole('heading', { name: 'Fiche du signalement' })).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Choisir un objet ou un signalement' })).toBeHidden();
});
