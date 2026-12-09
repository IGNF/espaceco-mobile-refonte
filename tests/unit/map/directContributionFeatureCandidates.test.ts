import { describe, expect, it } from 'vitest';
import type { CommunityLayer, Table } from '@ign/mobile-core';
import Feature from 'ol/Feature';
import Point from 'ol/geom/Point';
import Polygon from 'ol/geom/Polygon';
import VectorLayer from 'ol/layer/Vector';
import type OlMap from 'ol/Map';
import VectorSource from 'ol/source/Vector';
import { getUid } from 'ol/util';

import {
  getDirectContributionFeatureCandidatesAtPixel,
  type DirectContributionFeatureCandidatesAtPixelOptions,
} from '@/features/map/utils/directContributionFeatureCandidates';

const communityLayer = { id: 5, title: 'Routes', table: { name: 'troncon_de_route' } } as unknown as CommunityLayer;
const table = { idName: 'cleabs', geometryName: 'geometrie' } as unknown as Table;

// A map where a pixel and a coordinate are the same numbers, so a distance reads the same in both.
const map = {
  forEachFeatureAtPixel: () => undefined,
  getCoordinateFromPixel: (pixel: number[]) => pixel,
  getPixelFromCoordinate: (coordinate: number[]) => coordinate,
} as unknown as OlMap;

function optionsWith(
  values: Partial<DirectContributionFeatureCandidatesAtPixelOptions>,
): DirectContributionFeatureCandidatesAtPixelOptions {
  return {
    map,
    pixel: [0, 0],
    layer: new VectorLayer(),
    source: new VectorSource(),
    communityLayer,
    table,
    hitTolerance: 10,
    fallbackLabel: 'Objet',
    ...values,
  };
}

describe('getDirectContributionFeatureCandidatesAtPixel labels', () => {
  it('labels a feature with its name and shows its id below', () => {
    const feature = new Feature({
      geometry: new Point([0, 0]),
      cleabs: 'TRONROUT001',
      nature: 'Route',
      nom: 'Rue de la Paix',
    });

    const candidates = getDirectContributionFeatureCandidatesAtPixel(
      optionsWith({ source: new VectorSource({ features: [feature] }) }),
    );

    expect(candidates).toEqual([{
      // The key of the community layer (id::title::geoservice layer::table), then the id of the feature.
      key: '5::Routes::::troncon_de_route:TRONROUT001',
      label: 'Rue de la Paix',
      secondaryLabel: 'cleabs : TRONROUT001',
      feature,
      layer: communityLayer,
      table,
    }]);
  });

  it('uses the nature when the name is empty', () => {
    const feature = new Feature({ geometry: new Point([0, 0]), cleabs: 'TRONROUT001', nom: '  ', nature: 'Route' });

    const candidates = getDirectContributionFeatureCandidatesAtPixel(
      optionsWith({ source: new VectorSource({ features: [feature] }) }),
    );

    expect(candidates).toMatchObject([{ label: 'Route', secondaryLabel: 'cleabs : TRONROUT001' }]);
  });

  it('does not take the number of lanes of a road for its name', () => {
    // A BD TOPO road without name: "nombre_de_voies" contains "nom" but holds a count.
    const feature = new Feature({
      geometry: new Point([0, 0]),
      cleabs: 'TRONROUT001',
      nature: 'Route à 1 chaussée',
      nom_collaboratif_gauche: null,
      nombre_de_voies: 2,
    });

    const candidates = getDirectContributionFeatureCandidatesAtPixel(
      optionsWith({ source: new VectorSource({ features: [feature] }) }),
    );

    expect(candidates).toMatchObject([{ label: 'Route à 1 chaussée' }]);
  });

  it('uses the id when there is no name nor nature, and does not repeat it below', () => {
    const feature = new Feature({ geometry: new Point([0, 0]), cleabs: 'TRONROUT001', largeur: 5 });

    const candidates = getDirectContributionFeatureCandidatesAtPixel(
      optionsWith({ source: new VectorSource({ features: [feature] }) }),
    );

    expect(candidates).toMatchObject([{ label: 'TRONROUT001', secondaryLabel: undefined }]);
  });

  it('reads the id of the feature when the table has no id column', () => {
    const feature = new Feature({ geometry: new Point([0, 0]), nom: 'Pont Neuf' });
    feature.setId(42);

    const candidates = getDirectContributionFeatureCandidatesAtPixel(optionsWith({
      source: new VectorSource({ features: [feature] }),
      table: { geometryName: 'geometrie' } as unknown as Table,
    }));

    expect(candidates).toMatchObject([{
      key: '5::Routes::::troncon_de_route:42',
      label: 'Pont Neuf',
      secondaryLabel: 'id : 42',
    }]);
  });

  it('uses the first readable value when the feature has no id', () => {
    // Technical properties and one letter codes would make poor labels.
    const feature = new Feature({
      geometry: new Point([0, 0]),
      _id_interne: 'x1',
      geom_wkt: 'POINT (0 0)',
      code: 'A',
      etat: 'En service',
    });

    const candidates = getDirectContributionFeatureCandidatesAtPixel(
      optionsWith({ source: new VectorSource({ features: [feature] }) }),
    );

    expect(candidates).toMatchObject([{
      key: `5::Routes::::troncon_de_route:${getUid(feature)}`,
      label: 'En service',
      secondaryLabel: undefined,
    }]);
  });

  it('uses the fallback label when nothing is readable', () => {
    const feature = new Feature(new Point([0, 0]));

    const candidates = getDirectContributionFeatureCandidatesAtPixel(
      optionsWith({ source: new VectorSource({ features: [feature] }) }),
    );

    expect(candidates).toMatchObject([{ label: 'Objet', secondaryLabel: undefined }]);
  });
});

describe('getDirectContributionFeatureCandidatesAtPixel hits', () => {
  it('keeps only the features within the tolerance of the tapped pixel', () => {
    const near = new Feature({ geometry: new Point([5, 0]), nom: 'Proche' });
    // In the square searched around the tap, but 12.7 pixels away.
    const inCorner = new Feature({ geometry: new Point([9, 9]), nom: 'Dans le coin' });
    const far = new Feature({ geometry: new Point([50, 0]), nom: 'Loin' });

    const candidates = getDirectContributionFeatureCandidatesAtPixel(
      optionsWith({ source: new VectorSource({ features: [near, inCorner, far] }) }),
    );

    expect(candidates.map((candidate) => candidate.label)).toEqual(['Proche']);
  });

  it('finds a polygon tapped inside its surface, far from its outline', () => {
    // Outline-only polygons are drawn on their contour, so the map alone would not find them.
    const parcel = new Feature({
      geometry: new Polygon([[[-100, -100], [100, -100], [100, 100], [-100, 100], [-100, -100]]]),
      nom: 'Parcelle',
    });

    const candidates = getDirectContributionFeatureCandidatesAtPixel(
      optionsWith({ source: new VectorSource({ features: [parcel] }) }),
    );

    expect(candidates.map((candidate) => candidate.label)).toEqual(['Parcelle']);
  });

  it('adds the features drawn at the pixel on the edited layer only', () => {
    const layer = new VectorLayer();
    const drawn = new Feature({ geometry: new Point([0, 0]), nom: 'Dessinée' });
    const cluster = new Feature({ geometry: new Point([0, 0]), features: [drawn] });
    const onOtherLayer = new Feature({ geometry: new Point([0, 0]), nom: 'Autre couche' });
    const mapWithDrawnFeatures = {
      forEachFeatureAtPixel: (_pixel: number[], callback: (feature: Feature, layer: VectorLayer) => unknown) => {
        callback(cluster, layer);
        callback(onOtherLayer, new VectorLayer());
        callback(drawn, layer);
      },
      getCoordinateFromPixel: (pixel: number[]) => pixel,
      getPixelFromCoordinate: (coordinate: number[]) => coordinate,
    } as unknown as OlMap;

    const candidates = getDirectContributionFeatureCandidatesAtPixel(optionsWith({ map: mapWithDrawnFeatures, layer }));

    expect(candidates.map((candidate) => candidate.label)).toEqual(['Dessinée']);
  });

  it('lists once a feature found both on the map and in the source', () => {
    const layer = new VectorLayer();
    const feature = new Feature({ geometry: new Point([0, 0]), cleabs: 'TRONROUT001', nom: 'Rue de la Paix' });
    const mapWithDrawnFeature = {
      forEachFeatureAtPixel: (_pixel: number[], callback: (feature: Feature, layer: VectorLayer) => unknown) =>
        callback(feature, layer),
      getCoordinateFromPixel: (pixel: number[]) => pixel,
      getPixelFromCoordinate: (coordinate: number[]) => coordinate,
    } as unknown as OlMap;

    const candidates = getDirectContributionFeatureCandidatesAtPixel(optionsWith({
      map: mapWithDrawnFeature,
      layer,
      source: new VectorSource({ features: [feature] }),
    }));

    expect(candidates.map((candidate) => candidate.label)).toEqual(['Rue de la Paix']);
  });
});
