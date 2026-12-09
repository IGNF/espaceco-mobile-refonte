import { describe, expect, it } from 'vitest';
import type { CommunityLayer } from '@ign/mobile-core';

import { getCommunityLayerKey } from '@/shared/utils/layerKey';

describe('getCommunityLayerKey', () => {
  it('joins the id, the title, the geoservice layer and the table name', () => {
    const geoserviceLayer = {
      id: 3,
      title: 'Cadastre',
      geoservice: { layers: 'CADASTRALPARCELS.PARCELLAIRE_EXPRESS' },
    } as unknown as CommunityLayer;
    const tableLayer = { id: 7, title: 'Tronçons', table: { name: 'troncon_de_route' } } as unknown as CommunityLayer;

    expect(getCommunityLayerKey(geoserviceLayer)).toBe('3::Cadastre::CADASTRALPARCELS.PARCELLAIRE_EXPRESS::');
    expect(getCommunityLayerKey(tableLayer)).toBe('7::Tronçons::::troncon_de_route');
  });

  it('leaves the missing parts empty', () => {
    // The API can send only the id of the table: it has no name to add to the key.
    const layer = { id: 7, table: 12 } as unknown as CommunityLayer;

    expect(getCommunityLayerKey(layer)).toBe('7::::::');
  });
});
