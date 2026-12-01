import { describe, expect, it } from 'vitest';
import type { CommunityLayer, Table } from '@ign/mobile-core';

import {
  applyLayerStyleSelection,
  getLayerStyleChoices,
  getSelectedLayerStyleId,
  hasDefaultCollabStyle,
  hasLayerStyleChoices,
} from '@/features/map/utils/layerStyles';

// mobile-core has a built-in style for some tables, such as troncon_de_route, but not for others.

describe('hasDefaultCollabStyle', () => {
  it('tells whether mobile-core has a built-in style for the table', () => {
    const roads = { name: 'troncon_de_route' } as unknown as Table;
    const points = { name: 'points_de_collecte' } as unknown as Table;

    expect(hasDefaultCollabStyle(roads)).toBe(true);
    expect(hasDefaultCollabStyle(points)).toBe(false);
  });
});

describe('hasLayerStyleChoices', () => {
  it('offers a choice when the table has several styles', () => {
    const layer = {
      id: 7,
      title: 'Points de collecte',
      table: { name: 'points_de_collecte', styles: [{ id: 1, name: 'Par type' }, { id: 2, name: 'Par état' }] },
    } as unknown as CommunityLayer;

    expect(hasLayerStyleChoices(layer)).toBe(true);
  });

  it('offers a choice when mobile-core has a built-in style, even with a single style', () => {
    const layer = {
      id: 7,
      title: 'Tronçons',
      table: { name: 'troncon_de_route', style: { id: 1, name: 'Par nature' } },
    } as unknown as CommunityLayer;

    expect(hasLayerStyleChoices(layer)).toBe(true);
  });

  it('offers no choice for a single style or a layer without table', () => {
    const singleStyle = {
      id: 7,
      title: 'Points de collecte',
      table: { name: 'points_de_collecte', style: { id: 1, name: 'Par type' } },
    } as unknown as CommunityLayer;
    const withoutTable = { id: 3, title: 'Cadastre' } as unknown as CommunityLayer;

    expect(hasLayerStyleChoices(singleStyle)).toBe(false);
    expect(hasLayerStyleChoices(withoutTable)).toBe(false);
  });
});

describe('getLayerStyleChoices', () => {
  it('lists the styles of the table, named "Style <id>" when they have no name', () => {
    const layer = {
      id: 7,
      title: 'Points de collecte',
      table: { name: 'points_de_collecte', styles: [{ id: 1, name: 'Par type' }, { id: 2 }] },
    } as unknown as CommunityLayer;

    const choices = getLayerStyleChoices(layer, 'Style par défaut');

    expect(choices).toEqual([
      { id: '1', label: 'Par type' },
      { id: '2', label: 'Style 2' },
    ]);
  });

  it('puts the built-in style of mobile-core first', () => {
    const layer = {
      id: 7,
      title: 'Tronçons',
      table: { name: 'troncon_de_route', styles: [{ id: 1, name: 'Par nature' }] },
    } as unknown as CommunityLayer;

    const choices = getLayerStyleChoices(layer, 'Style par défaut');

    expect(choices).toEqual([
      { id: 'default', label: 'Style par défaut' },
      { id: '1', label: 'Par nature' },
    ]);
  });

  it('uses the style of the table when the table has no list of styles', () => {
    const layer = {
      id: 7,
      title: 'Tronçons',
      table: { name: 'troncon_de_route', style: { id: 4, name: 'Par importance' } },
    } as unknown as CommunityLayer;

    const choices = getLayerStyleChoices(layer, 'Style par défaut');

    expect(choices).toEqual([
      { id: 'default', label: 'Style par défaut' },
      { id: '4', label: 'Par importance' },
    ]);
  });

  it('skips the styles without id', () => {
    const layer = {
      id: 7,
      title: 'Points de collecte',
      table: { name: 'points_de_collecte', styles: [{ id: 1, name: 'Par type' }, { name: 'Brouillon' }] },
    } as unknown as CommunityLayer;

    const choices = getLayerStyleChoices(layer, 'Style par défaut');

    expect(choices).toEqual([{ id: '1', label: 'Par type' }]);
  });

  it('returns no choice for a single style', () => {
    const layer = {
      id: 7,
      title: 'Points de collecte',
      table: { name: 'points_de_collecte', styles: [{ id: 1, name: 'Par type' }] },
    } as unknown as CommunityLayer;

    const choices = getLayerStyleChoices(layer, 'Style par défaut');

    expect(choices).toEqual([]);
  });
});

describe('getSelectedLayerStyleId', () => {
  it('returns the id of the style of the table as text', () => {
    const layer = {
      id: 7,
      title: 'Points de collecte',
      table: { name: 'points_de_collecte', style: { id: 2, name: 'Par état' } },
    } as unknown as CommunityLayer;

    expect(getSelectedLayerStyleId(layer)).toBe('2');
  });

  it('returns the built-in style when the table has no style selected', () => {
    const roads = { id: 7, title: 'Tronçons', table: { name: 'troncon_de_route' } } as unknown as CommunityLayer;
    const points = { id: 8, title: 'Points de collecte', table: { name: 'points_de_collecte' } } as unknown as CommunityLayer;

    expect(getSelectedLayerStyleId(roads)).toBe('default');
    expect(getSelectedLayerStyleId(points)).toBeUndefined();
  });
});

describe('applyLayerStyleSelection', () => {
  it('sets the chosen style on a copy of the layer', () => {
    const layer = {
      id: 7,
      title: 'Points de collecte',
      table: {
        name: 'points_de_collecte',
        style: { id: 1, name: 'Par type' },
        styles: [{ id: 1, name: 'Par type' }, { id: 2, name: 'Par état' }],
      },
    } as unknown as CommunityLayer;

    const updatedLayer = applyLayerStyleSelection(layer, '2');

    expect(updatedLayer.table?.style).toEqual({ id: 2, name: 'Par état' });
    expect(layer.table?.style).toEqual({ id: 1, name: 'Par type' });
  });

  it('keeps the layer as it is when the style is unknown', () => {
    const layer = {
      id: 7,
      title: 'Points de collecte',
      table: { name: 'points_de_collecte', styles: [{ id: 1, name: 'Par type' }] },
    } as unknown as CommunityLayer;

    const updatedLayer = applyLayerStyleSelection(layer, '99');

    expect(updatedLayer).toBe(layer);
  });

  it('removes the style of the table to use the built-in style, and keeps it in the list', () => {
    // Without this, the style the table came with could not be chosen again.
    const layer = {
      id: 7,
      title: 'Tronçons',
      table: { name: 'troncon_de_route', style: { id: 4, name: 'Par importance' } },
    } as unknown as CommunityLayer;

    const updatedLayer = applyLayerStyleSelection(layer, 'default');

    expect(updatedLayer.table).toEqual({
      name: 'troncon_de_route',
      style: undefined,
      styles: [{ id: 4, name: 'Par importance' }],
    });
  });
});
