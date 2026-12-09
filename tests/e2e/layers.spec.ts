import { expect, test, type Page } from '@playwright/test';

import { API_URL, mockServers, openHome, signIn } from './support/app';
import { COMMUNITY_ID, testUser } from './support/testData';

// Names of the background layers in the Géoplateforme. The app uses them as keys for its choices.
const PLAN_IGN = 'GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2';
const AERIAL_PHOTOS = 'ORTHOIMAGERY.ORTHOPHOTOS';
const IGN_MAPS = 'GEOGRAPHICALGRIDSYSTEMS.MAPS';

// The app saves the layer choices for each group and each user.
const LAYERS_CONFIGURATION_KEY = `CapacitorStorage.ESPACE_CO_LAYERS_CONFIGURATION_${COMMUNITY_ID}_${testUser.id}`;

// A background layer chosen by the group: the API sends the layer, then its geoservice.
const groupBackgroundLayer = { id: 11, title: 'Plan IGN J+1', geoservice: 501, visibility: true, opacity: 1 };
const groupBackgroundGeoservice = {
  id: 501,
  title: 'Plan IGN J+1',
  type: 'WMTS',
  url: 'https://data.geopf.fr/wmts',
  layers: 'GEOGRAPHICALGRIDSYSTEMS.MAPS.BDUNI.J1',
  format: 'image/png',
};

// An external WMS server with a single layer, like the Géorisques server of the test book.
const WMS_URL = 'https://wms.test/geoserver/wms';
const wmsCapabilities = `<?xml version="1.0" encoding="UTF-8"?>
<WMS_Capabilities version="1.3.0" xmlns="http://www.opengis.net/wms" xmlns:xlink="http://www.w3.org/1999/xlink">
  <Service><Name>WMS</Name><Title>Géorisques</Title></Service>
  <Capability>
    <Request>
      <GetMap>
        <Format>image/png</Format>
        <DCPType><HTTP><Get><OnlineResource xlink:href="${WMS_URL}"/></Get></HTTP></DCPType>
      </GetMap>
    </Request>
    <Layer>
      <Title>Géorisques</Title>
      <Layer>
        <Name>ALEA_ARGILES</Name>
        <Title>Aléa retrait-gonflement des argiles</Title>
        <CRS>EPSG:3857</CRS>
      </Layer>
    </Layer>
  </Capability>
</WMS_Capabilities>`;

// The test user, also member of a second group.
const userInTwoGroups = {
  ...testUser,
  communities_member: [
    ...testUser.communities_member,
    {
      id: 8,
      community_id: 2,
      community_name: 'Test et démo',
      role: 'member',
      active: true,
      profile: { community_id: 2, themes: [] as object[] },
    },
  ],
};
const secondCommunity = { id: 2, name: 'Test et démo', description: 'Deuxième groupe de recette', active: true };
// The guichet of the second group shows a layer of a WFS server.
const bikeLanesLayer = { id: 21, title: 'Pistes cyclables', geoservice: 601, visibility: true, opacity: 1 };
const bikeLanesGeoservice = {
  id: 601,
  title: 'Pistes cyclables',
  type: 'WFS',
  url: 'https://wfs.test/geoserver/wfs',
  layers: 'velo:pistes_cyclables',
};

interface StoredLayersConfiguration {
  groupVisibility: Record<string, boolean>;
  geoportailLayerState: { visibility: Record<string, boolean>; opacity: Record<string, number> };
  userWmsLayers: { title: string; layerName: string }[];
}

/**
 * Reads the layer choices saved on the phone.
 */
async function readLayersConfiguration(page: Page): Promise<StoredLayersConfiguration> {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), LAYERS_CONFIGURATION_KEY);
}

/**
 * A group of the layers panel, with its eye.
 */
function layerGroup(page: Page, groupTitle: string) {
  return page.getByRole('listitem').filter({ has: page.getByRole('button', { name: groupTitle, exact: true }) });
}

/**
 * A layer in the page of a group, with its eye and its opacity.
 */
function layer(page: Page, layerTitle: string) {
  return page.getByRole('listitem').filter({ has: page.getByText(layerTitle, { exact: true }) });
}

async function openBackgroundLayers(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Couches' }).click();
  await page.getByRole('button', { name: 'Fonds de Carte', exact: true }).click();
}

test('opens the layers panel', async ({ page }) => {
  await openHome(page);

  await page.getByRole('button', { name: 'Couches' }).click();

  await expect(page.getByRole('heading', { name: 'Mes couches' })).toBeVisible();
});

test('lists the layer groups of the active group', async ({ page }) => {
  await openHome(page);

  await page.getByRole('button', { name: 'Couches' }).click();

  await expect(page.getByRole('button', { name: /^Signalements/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Guichet Guichet de recette/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Mes flux/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Fonds de Carte/ })).toBeVisible();
});

test('closes the layers panel', async ({ page }) => {
  await openHome(page);
  await page.getByRole('button', { name: 'Couches' }).click();
  const title = page.getByRole('heading', { name: 'Mes couches' });
  await expect(title).toBeVisible();

  await page.getByRole('banner').filter({ has: title }).getByRole('button', { name: 'Close' }).click();

  await expect(title).toBeHidden();
});

// Cahier de recette : 4.1a Affichage des couches
test('hides every background layer with the eye of the "Fonds de Carte" group', async ({ page }) => {
  await openHome(page);
  await page.getByRole('button', { name: 'Couches' }).click();

  await layerGroup(page, 'Fonds de Carte').getByRole('button', { name: 'Masquer toutes les couches du groupe' }).click();

  await expect(layerGroup(page, 'Fonds de Carte').getByRole('button', { name: 'Afficher toutes les couches du groupe' })).toBeVisible();
  await expect.poll(async () => (await readLayersConfiguration(page)).groupVisibility.geoservices).toBe(false);
  await page.getByRole('button', { name: 'Fonds de Carte', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Tout afficher' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Afficher la couche' })).toHaveCount(3);
  await expect(page.getByRole('button', { name: 'Masquer la couche' })).toHaveCount(0);
});

// Cahier de recette : 4.1b Gérer le bloc "Fonds de carte"
test('lists the background layers of the group with the IGN ones', async ({ page }) => {
  await mockServers(page);
  // mockServers already answers the layers of the group: the route set after it takes precedence.
  await page.route(`${API_URL}/communities/${COMMUNITY_ID}/layers?*`, async (route) => {
    await route.fulfill({ json: [groupBackgroundLayer] });
  });
  await page.route(`${API_URL}/geoservices/${groupBackgroundGeoservice.id}`, async (route) => {
    await route.fulfill({ json: groupBackgroundGeoservice });
  });
  const groupLayerTiles = page.waitForRequest(/layer=GEOGRAPHICALGRIDSYSTEMS\.MAPS\.BDUNI\.J1/);
  await signIn(page);
  await page.goto('/home');

  await openBackgroundLayers(page);

  // The layer on top of the map comes first.
  await expect(page.getByRole('main').filter({ hasText: 'Couches du groupe' }).getByRole('listitem')).toHaveText([
    'Plan IGN J+1',
    'Cartes IGN',
    'Photographies aériennes',
    'Plan IGN',
  ]);
  await expect(layer(page, 'Plan IGN J+1').getByRole('button', { name: 'Masquer la couche' })).toBeVisible();
  await groupLayerTiles;
});

// Cahier de recette : 4.1b Gérer le bloc "Fonds de carte"
test('keeps the opacity chosen for a background layer', async ({ page }) => {
  await openHome(page);
  await openBackgroundLayers(page);

  await layer(page, 'Photographies aériennes').getByRole('slider', { name: 'Opacité de la couche' }).fill('0.5');

  await expect.poll(async () => (await readLayersConfiguration(page)).geoportailLayerState.opacity[AERIAL_PHOTOS]).toBe(0.5);
  expect((await readLayersConfiguration(page)).geoportailLayerState.opacity[PLAN_IGN]).toBe(1);
});

// Cahier de recette : 4.1b Gérer le bloc "Fonds de carte"
test('hides the "Fonds de Carte" group when all its layers are hidden', async ({ page }) => {
  await openHome(page);
  await openBackgroundLayers(page);

  // Plan IGN is the only background layer shown when the app starts.
  await layer(page, 'Plan IGN').getByRole('button', { name: 'Masquer la couche' }).click();

  await expect(page.getByRole('button', { name: 'Tout afficher' })).toBeVisible();
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(layerGroup(page, 'Fonds de Carte').getByRole('button', { name: 'Afficher toutes les couches du groupe' })).toBeVisible();
  await expect.poll(async () => (await readLayersConfiguration(page)).groupVisibility.geoservices).toBe(false);
});

// Cahier de recette : 4.1b Gérer le bloc "Fonds de carte"
test('shows the "Fonds de Carte" group again when one of its layers is shown', async ({ page }) => {
  await openHome(page);
  await openBackgroundLayers(page);
  await layer(page, 'Plan IGN').getByRole('button', { name: 'Masquer la couche' }).click();
  await expect(page.getByRole('button', { name: 'Tout afficher' })).toBeVisible();
  const aerialPhotoTiles = page.waitForRequest(/layer=ORTHOIMAGERY\.ORTHOPHOTOS/);

  await layer(page, 'Photographies aériennes').getByRole('button', { name: 'Afficher la couche' }).click();

  await expect(page.getByRole('button', { name: 'Tout masquer' })).toBeVisible();
  await expect(layer(page, 'Photographies aériennes').getByRole('button', { name: 'Masquer la couche' })).toBeVisible();
  await expect(layer(page, 'Plan IGN').getByRole('button', { name: 'Afficher la couche' })).toBeVisible();
  // The map shows the layer without any other click.
  await aerialPhotoTiles;
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(layerGroup(page, 'Fonds de Carte').getByRole('button', { name: 'Masquer toutes les couches du groupe' })).toBeVisible();
});

// Cahier de recette : 4.1b Gérer le bloc "Fonds de carte"
test('keeps the choice of each background layer while the group is hidden', async ({ page }) => {
  await openHome(page);
  await openBackgroundLayers(page);
  await layer(page, 'Photographies aériennes').getByRole('button', { name: 'Afficher la couche' }).click();
  await page.getByRole('button', { name: 'Back' }).click();

  await layerGroup(page, 'Fonds de Carte').getByRole('button', { name: 'Masquer toutes les couches du groupe' }).click();

  await expect(layerGroup(page, 'Fonds de Carte').getByRole('button', { name: 'Afficher toutes les couches du groupe' })).toBeVisible();
  await expect.poll(async () => (await readLayersConfiguration(page)).groupVisibility.geoservices).toBe(false);
  expect((await readLayersConfiguration(page)).geoportailLayerState.visibility).toEqual({
    [PLAN_IGN]: true,
    [AERIAL_PHOTOS]: true,
    [IGN_MAPS]: false,
  });

  // Showing the group again brings back the layers shown before.
  await layerGroup(page, 'Fonds de Carte').getByRole('button', { name: 'Afficher toutes les couches du groupe' }).click();
  await page.getByRole('button', { name: 'Fonds de Carte', exact: true }).click();
  await expect(layer(page, 'Plan IGN').getByRole('button', { name: 'Masquer la couche' })).toBeVisible();
  await expect(layer(page, 'Photographies aériennes').getByRole('button', { name: 'Masquer la couche' })).toBeVisible();
  await expect(layer(page, 'Cartes IGN').getByRole('button', { name: 'Afficher la couche' })).toBeVisible();
});

// Cahier de recette : 4.2f Persistance des choix d'affichage
test('keeps the display choices after the app is reopened', async ({ page }) => {
  await openHome(page);
  await openBackgroundLayers(page);
  await layer(page, 'Photographies aériennes').getByRole('button', { name: 'Afficher la couche' }).click();
  await page.getByRole('button', { name: 'Back' }).click();
  await layerGroup(page, 'Signalements').getByRole('button', { name: 'Masquer toutes les couches du groupe' }).click();
  // Wait for the choices to be saved before closing the app.
  await expect.poll(async () => (await readLayersConfiguration(page)).groupVisibility.signalements).toBe(false);
  expect((await readLayersConfiguration(page)).geoportailLayerState.visibility[AERIAL_PHOTOS]).toBe(true);

  await page.reload();

  await page.getByRole('button', { name: 'Couches' }).click();
  await expect(layerGroup(page, 'Signalements').getByRole('button', { name: 'Afficher toutes les couches du groupe' })).toBeVisible();
  await expect(layerGroup(page, 'Fonds de Carte').getByRole('button', { name: 'Masquer toutes les couches du groupe' })).toBeVisible();
  await page.getByRole('button', { name: 'Fonds de Carte', exact: true }).click();
  await expect(layer(page, 'Plan IGN').getByRole('button', { name: 'Masquer la couche' })).toBeVisible();
  await expect(layer(page, 'Photographies aériennes').getByRole('button', { name: 'Masquer la couche' })).toBeVisible();
  await expect(layer(page, 'Cartes IGN').getByRole('button', { name: 'Afficher la couche' })).toBeVisible();
});

// Cahier de recette : 4.3b Affichage d'un WMS externe
test('adds a layer of an external WMS server to "Mes flux"', async ({ page }) => {
  await page.route(`${WMS_URL}?SERVICE=WMS&REQUEST=GetCapabilities`, async (route) => {
    await route.fulfill({ contentType: 'text/xml', body: wmsCapabilities });
  });
  await openHome(page);
  await page.getByRole('button', { name: 'Couches' }).click();

  await page.getByRole('button', { name: 'Ajouter un flux WMS' }).click();
  await page.getByRole('textbox', { name: 'URL' }).fill(WMS_URL);
  await page.getByRole('button', { name: 'Rechercher' }).click();
  // The preview of the layer also asks the WMS server for an image: wait for it, so the next request comes from the map.
  const previewImage = page.waitForRequest(/LAYERS=ALEA_ARGILES/);
  await page.getByRole('button', { name: /Aléa retrait-gonflement des argiles/ }).click();
  await previewImage;
  const mapTiles = page.waitForRequest(/LAYERS=ALEA_ARGILES/);
  await page.getByRole('button', { name: 'Charger' }).click();

  await mapTiles;
  await page.getByRole('button', { name: 'Mes flux', exact: true }).click();
  await expect(layer(page, 'Aléa retrait-gonflement des argiles').getByRole('button', { name: 'Masquer la couche' })).toBeVisible();
  await expect.poll(async () => (await readLayersConfiguration(page)).userWmsLayers).toEqual([
    expect.objectContaining({ title: 'Aléa retrait-gonflement des argiles', layerName: 'ALEA_ARGILES' }),
  ]);
});

// Cahier de recette : 6.1a Affichage d'un guichet
test('shows the guichet of the group chosen in "Mes groupes"', async ({ page }) => {
  await page.route(`${API_URL}/communities/2`, async (route) => {
    await route.fulfill({ json: secondCommunity });
  });
  await page.route(`${API_URL}/communities/2/layers?*`, async (route) => {
    await route.fulfill({ json: [bikeLanesLayer] });
  });
  await page.route(`${API_URL}/geoservices/${bikeLanesGeoservice.id}`, async (route) => {
    await route.fulfill({ json: bikeLanesGeoservice });
  });
  await page.route(`${API_URL}/reports?*`, async (route) => {
    await route.fulfill({ json: [] });
  });
  await openHome(page, { user: userInTwoGroups });
  const bikeLanesObjects = page.waitForRequest(/typeNames=velo%3Apistes_cyclables/);

  await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('button', { name: 'Mon compte' }).click();
  await page.getByRole('button', { name: 'Mes groupes' }).click();
  await page.getByRole('button', { name: 'Test et démo' }).click();
  await page.getByRole('button', { name: 'Changer pour ce groupe' }).click();
  await page.getByRole('button', { name: 'Changer', exact: true }).click();

  // The map loads the objects of the layer from the WFS server.
  await bikeLanesObjects;
  await page.getByRole('button', { name: 'Couches' }).click();
  await page.getByRole('button', { name: 'Guichet Test et démo', exact: true }).click();
  await expect(layer(page, 'Pistes cyclables').getByRole('button', { name: 'Masquer la couche' })).toBeVisible();
  await page.getByRole('banner').filter({ hasText: 'Guichet Test et démo' }).getByRole('button', { name: 'Close' }).click();
  await page.getByRole('button', { name: 'Signalement', exact: true }).click();
  await expect(page.getByText('dans le groupe "Test et démo"')).toBeVisible();
});
