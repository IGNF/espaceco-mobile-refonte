import { describe, expect, it } from 'vitest';
import type { CommunityLayer } from '@ign/mobile-core';

import { mapLayerGroupsToSummaries, mapLayerToGroupItem } from '@/features/map/mappers/layerGroupMappers';
import type { LayerGroupDetails, LayerGroupVisibility } from '@/features/map/types/layerGroups';

describe('mapLayerToGroupItem', () => {
  it('builds the item of a geoservice layer', () => {
    const layer = {
      id: 3,
      title: 'Cadastre',
      geoservice: { layers: 'CADASTRALPARCELS.PARCELLAIRE_EXPRESS', description: ' Parcelles cadastrales ' },
    } as unknown as CommunityLayer;

    const item = mapLayerToGroupItem(layer, 'Style par défaut');

    expect(item).toEqual({
      id: '3::Cadastre::CADASTRALPARCELS.PARCELLAIRE_EXPRESS::',
      layerKey: '3::Cadastre::CADASTRALPARCELS.PARCELLAIRE_EXPRESS::',
      title: 'Cadastre',
      visible: true,
      opacity: 1,
      description: 'Parcelles cadastrales',
      styleChoices: [],
      selectedStyleId: undefined,
    });
  });

  it('names a layer without title after its table, its geoservice, or its id', () => {
    const tableLayer = { id: 7, title: '', table: { title: 'Tronçons', name: 'troncon_de_route' } } as unknown as CommunityLayer;
    const geoserviceLayer = { id: 8, title: ' ', geoservice: { layers: 'ADMINEXPRESS-COG' } } as unknown as CommunityLayer;
    const layerWithoutName = { id: 9, title: '' } as unknown as CommunityLayer;

    const tableItem = mapLayerToGroupItem(tableLayer, 'Style par défaut');
    const geoserviceItem = mapLayerToGroupItem(geoserviceLayer, 'Style par défaut');
    const itemWithoutName = mapLayerToGroupItem(layerWithoutName, 'Style par défaut');

    expect(tableItem.title).toBe('Tronçons');
    expect(geoserviceItem.title).toBe('ADMINEXPRESS-COG');
    expect(itemWithoutName.title).toBe('Couche 9');
  });

  it('prefers the description of the layer, then the one of its geoservice or its table', () => {
    const layerWithDescription = {
      id: 7,
      title: 'Tronçons',
      description: 'Routes du guichet',
      table: { name: 'troncon_de_route', description: 'Table des tronçons' },
    } as unknown as CommunityLayer;
    const tableWithDescription = {
      id: 7,
      title: 'Tronçons',
      description: '',
      table: { name: 'troncon_de_route', description: 'Table des tronçons' },
    } as unknown as CommunityLayer;

    const firstItem = mapLayerToGroupItem(layerWithDescription, 'Style par défaut');
    const secondItem = mapLayerToGroupItem(tableWithDescription, 'Style par défaut');

    expect(firstItem.description).toBe('Routes du guichet');
    expect(secondItem.description).toBe('Table des tronçons');
  });

  it('keeps the visibility sent by the API', () => {
    const layer = { id: 7, title: 'Tronçons', visible: false } as unknown as CommunityLayer;

    const item = mapLayerToGroupItem(layer, 'Style par défaut');

    expect(item.visible).toBe(false);
  });

  it('keeps the opacity between 0 and 1, and uses 1 when it is not a number', () => {
    const tooHigh = { id: 1, title: 'A', opacity: 1.5 } as unknown as CommunityLayer;
    const tooLow = { id: 2, title: 'B', opacity: -0.2 } as unknown as CommunityLayer;
    const halfVisible = { id: 3, title: 'C', opacity: 0.5 } as unknown as CommunityLayer;
    const notANumber = { id: 4, title: 'D', opacity: Number.NaN } as unknown as CommunityLayer;

    expect(mapLayerToGroupItem(tooHigh, 'Style par défaut').opacity).toBe(1);
    expect(mapLayerToGroupItem(tooLow, 'Style par défaut').opacity).toBe(0);
    expect(mapLayerToGroupItem(halfVisible, 'Style par défaut').opacity).toBe(0.5);
    expect(mapLayerToGroupItem(notANumber, 'Style par défaut').opacity).toBe(1);
  });

  it('adds the style choices of a collaborative layer', () => {
    // mobile-core has a built-in style for the table troncon_de_route: it is offered first.
    const layer = {
      id: 7,
      title: 'Tronçons',
      table: { name: 'troncon_de_route', styles: [{ id: 11, name: 'Par nature' }] },
    } as unknown as CommunityLayer;

    const item = mapLayerToGroupItem(layer, 'Style par défaut');

    expect(item.styleChoices).toEqual([
      { id: 'default', label: 'Style par défaut' },
      { id: '11', label: 'Par nature' },
    ]);
    expect(item.selectedStyleId).toBe('default');
  });
});

describe('mapLayerGroupsToSummaries', () => {
  const groupVisibility: LayerGroupVisibility = {
    signalements: true,
    guichet: false,
    mesCartes: true,
    geoservices: true,
  };

  it('counts the items and reads the visibility of each group, in the same order', () => {
    const layerGroups: LayerGroupDetails[] = [
      {
        id: 'guichet',
        title: 'Guichet Voirie',
        items: [
          { id: 'a', title: 'Tronçons', layerKey: 'a' },
          { id: 'b', title: 'Bâtiments', layerKey: 'b' },
        ],
      },
      { id: 'mesCartes', title: 'Mes cartes', items: [] },
    ];

    const summaries = mapLayerGroupsToSummaries(layerGroups, groupVisibility);

    expect(summaries).toEqual([
      { id: 'guichet', title: 'Guichet Voirie', count: 2, visible: false, canToggle: true, directContribution: undefined },
      { id: 'mesCartes', title: 'Mes cartes', count: 0, visible: true, canToggle: false, directContribution: undefined },
    ]);
  });

  it('adds up the pending changes of the layers open to direct contribution', () => {
    const layerGroups: LayerGroupDetails[] = [
      {
        id: 'guichet',
        title: 'Guichet Voirie',
        items: [
          {
            id: 'a',
            title: 'Tronçons',
            layerKey: 'a',
            directContribution: { editable: true, locked: false, pendingChangesCount: 2, isSubmitting: false },
          },
          {
            id: 'b',
            title: 'Bâtiments',
            layerKey: 'b',
            directContribution: { editable: true, locked: false, pendingChangesCount: 3, isSubmitting: true },
          },
          { id: 'c', title: 'Cadastre', layerKey: 'c' },
        ],
      },
    ];

    const [summary] = mapLayerGroupsToSummaries(layerGroups, groupVisibility);

    expect(summary.directContribution).toEqual({ pendingChangesCount: 5, isSubmitting: true });
  });
});
