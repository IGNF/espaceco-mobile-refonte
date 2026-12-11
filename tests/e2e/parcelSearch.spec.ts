import { expect, test, type Page } from '@playwright/test';

import { openHome } from './support/app';
import { testBookCase } from './support/testBook';

const COMPLETION_URL = 'https://data.geopf.fr/geocodage/completion';
const REVERSE_URL = 'https://data.geopf.fr/geocodage/reverse';
const PARCEL_SEARCH_URL = 'https://data.geopf.fr/geocodage/search';

/**
 * A cadastral parcel of Saint-Mandé (INSEE code 94067), as the Géoplateforme sends it.
 */
function saintMandeParcel(section: string, number: string) {
  return {
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [2.4248, 48.8459] },
    properties: {
      id: `94067000${section}${number}`,
      departmentcode: '94',
      municipalitycode: '067',
      oldmunicipalitycode: '000',
      districtcode: '000',
      section,
      number,
      city: 'Saint-Mandé',
      sheet: '1',
    },
  };
}

const saintMandeParcels = [saintMandeParcel('AB', '0012'), saintMandeParcel('AC', '0007')];

async function openParcelSearch(page: Page): Promise<void> {
  await openHome(page);
  await page.getByRole('button', { name: 'Search' }).click();
  // The radio button is hidden behind its styled label.
  await page.getByText('Parcelle', { exact: true }).click();
}

async function chooseSaintMande(page: Page): Promise<void> {
  await page.getByRole('searchbox', { name: 'Choisir une commune' }).pressSequentially('Saint-Mandé');
  await page.getByRole('listitem').filter({ hasText: 'Saint-Mandé' }).click();
}

test.beforeEach(async ({ page }) => {
  // The communes suggested while typing.
  await page.route(`${COMPLETION_URL}?*`, async (route) => {
    await route.fulfill({
      json: {
        status: 'OK',
        results: [{ fulltext: 'Saint-Mandé', x: 2.4192, y: 48.8424, kind: 'commune', city: 'Saint-Mandé', zipcode: '94160' }],
      },
    });
  });
  // Once a commune is chosen, its INSEE code is read on a parcel at its position.
  await page.route(`${REVERSE_URL}?*`, async (route) => {
    await route.fulfill({ json: { type: 'FeatureCollection', features: [saintMandeParcels[0]] } });
  });
  // The parcels of the commune, filtered by section like the Géoplateforme does.
  await page.route(`${PARCEL_SEARCH_URL}?*`, async (route) => {
    const section = new URL(route.request().url()).searchParams.get('section');
    const parcels = saintMandeParcels.filter((parcel) => section === null || parcel.properties.section === section);
    await route.fulfill({ json: { type: 'FeatureCollection', features: parcels } });
  });
});

test('only lets the user type a commune at first', testBookCase('2.3 Recherche de parcelle'), async ({ page }) => {
  await openParcelSearch(page);

  await expect(page.getByRole('searchbox', { name: 'Choisir une commune' })).toBeEditable();
  await expect(page.getByRole('textbox', { name: 'Préfixe' })).not.toBeEditable();
  await expect(page.getByRole('textbox', { name: 'Section' })).not.toBeEditable();
  await expect(page.getByRole('textbox', { name: 'Numéro' })).not.toBeEditable();
});

test('lists the parcels of the commune once it is chosen', testBookCase('2.3 Recherche de parcelle'), async ({ page }) => {
  await openParcelSearch(page);
  const parcelRequest = page.waitForRequest(`${PARCEL_SEARCH_URL}?*`);

  await chooseSaintMande(page);

  const searchParams = new URL((await parcelRequest).url()).searchParams;
  expect(searchParams.get('departmentcode')).toBe('94');
  expect(searchParams.get('municipalitycode')).toBe('067');
  await expect(page.getByRole('searchbox', { name: 'Choisir une commune' })).toHaveValue('94067 - Saint-Mandé');
  await expect(page.getByRole('textbox', { name: 'Section' })).toBeEditable();
  await expect(page.getByRole('textbox', { name: 'Numéro' })).toBeEditable();
  await expect(page.getByRole('listitem').filter({ hasText: '94067-000-000-AB0012' })).toBeVisible();
  await expect(page.getByRole('listitem').filter({ hasText: '94067-000-000-AC0007' })).toBeVisible();
});

test('keeps the parcels of the section typed', testBookCase('2.3 Recherche de parcelle'), async ({ page }) => {
  await openParcelSearch(page);
  await chooseSaintMande(page);
  const otherSectionParcel = page.getByRole('listitem').filter({ hasText: '94067-000-000-AC0007' });
  await expect(otherSectionParcel).toBeVisible();

  await page.getByRole('textbox', { name: 'Section' }).pressSequentially('AB');

  await expect(otherSectionParcel).toBeHidden();
  await expect(page.getByRole('listitem').filter({ hasText: '94067-000-000-AB0012' })).toBeVisible();
});

test('closes the list once a parcel is chosen', testBookCase('2.3 Recherche de parcelle'), async ({ page }) => {
  await openParcelSearch(page);
  await chooseSaintMande(page);
  const parcel = page.getByRole('listitem').filter({ hasText: '94067-000-000-AB0012' });

  await parcel.click();

  await expect(parcel).toBeHidden();
});
