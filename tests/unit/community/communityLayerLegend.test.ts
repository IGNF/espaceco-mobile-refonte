import { describe, expect, it } from 'vitest';
import type { CommunityLayer } from '@ign/mobile-core';

import { getCommunityLayerLegends } from '@/features/community/utils/communityLayerLegend';

describe('getCommunityLayerLegends', () => {
  it('builds one legend item per named rule of the style', () => {
    const layer = {
      id: 7,
      title: 'Tronçons',
      table: {
        name: 'troncon_de_route',
        style: {
          id: 4,
          name: 'Par nature',
          children: [
            { name: ' Route ', strokeColor: '#ff0000' },
            { name: 'Chemin', fillColor: [0, 128, 0] },
            { name: 'Sentier', color: '#888888', fillColor: [0, 0, 255, 0.5] },
            { name: 'Bac', uri: 'https://espacecollaboratif.ign.fr/gcms/style/image/bac.png' },
          ],
        },
      },
    } as unknown as CommunityLayer;

    const legends = getCommunityLayerLegends([layer]);

    expect(legends).toEqual([
      {
        layerKey: '7::Tronçons::::troncon_de_route',
        title: 'Tronçons',
        items: [
          { label: 'Route', color: '#ff0000' },
          { label: 'Chemin', color: 'rgb(0, 128, 0)' },
          { label: 'Sentier', color: 'rgba(0, 0, 255, 0.5)' },
          { label: 'Bac', imageUrl: 'https://espacecollaboratif.ign.fr/gcms/style/image/bac.png' },
        ],
      },
    ]);
  });

  it('skips the rules without name and the images that are not web addresses', () => {
    const layer = {
      id: 7,
      title: 'Tronçons',
      table: {
        name: 'troncon_de_route',
        style: {
          id: 4,
          children: [
            { name: '', fillColor: '#ff0000' },
            { strokeColor: '#00ff00' },
            { name: 'Bac', uri: 'bac.png' },
          ],
        },
      },
    } as unknown as CommunityLayer;

    const legends = getCommunityLayerLegends([layer]);

    expect(legends).toEqual([
      {
        layerKey: '7::Tronçons::::troncon_de_route',
        title: 'Tronçons',
        items: [{ label: 'Bac' }],
      },
    ]);
  });

  it('uses the color of the style itself when it has no rules', () => {
    const layer = {
      id: 8,
      title: '',
      table: { name: 'batiment', title: 'Bâtiments', style: { id: 2, fillColor: '#cc9966' } },
    } as unknown as CommunityLayer;

    const legends = getCommunityLayerLegends([layer]);

    expect(legends).toEqual([
      { layerKey: '8::::::batiment', title: 'Bâtiments', color: '#cc9966', items: [] },
    ]);
  });

  it('leaves out the layers without style or with nothing to show', () => {
    const withoutStyle = { id: 3, title: 'Cadastre', geoservice: { layers: 'CADASTRALPARCELS' } } as unknown as CommunityLayer;
    const emptyStyle = {
      id: 8,
      title: 'Bâtiments',
      table: { name: 'batiment', style: { id: 2, children: [] } },
    } as unknown as CommunityLayer;

    const legends = getCommunityLayerLegends([withoutStyle, emptyStyle]);

    expect(legends).toEqual([]);
  });

  it('keeps the order of the layers', () => {
    const roads = {
      id: 7,
      title: 'Tronçons',
      table: { name: 'troncon_de_route', style: { id: 4, strokeColor: '#ff0000' } },
    } as unknown as CommunityLayer;
    const buildings = {
      id: 8,
      title: 'Bâtiments',
      table: { name: 'batiment', style: { id: 2, fillColor: '#cc9966' } },
    } as unknown as CommunityLayer;

    const legends = getCommunityLayerLegends([buildings, roads]);

    expect(legends.map((legend) => legend.title)).toEqual(['Bâtiments', 'Tronçons']);
  });
});
