import { describe, expect, it } from 'vitest';
import Feature from 'ol/Feature';
import Point from 'ol/geom/Point';
import VectorLayer from 'ol/layer/Vector';

import {
  REPORT_FEATURE_KIND_PROP,
  REPORT_OBJECT_KEY_PROP,
  REPORT_OBJECT_LABEL_PROP,
  applyReportObjectMetadata,
  buildReportObjectKey,
  getLayerDisplayTitle,
  getReportFeatureKind,
  getReportObjectKey,
  getReportObjectLabel,
  getReportObjectLayerName,
  getReportObjectLayerTitle,
} from '@/features/report/utils/reportObjects';

describe('getLayerDisplayTitle', () => {
  it('prefers the layer title', () => {
    const layer = new VectorLayer({ properties: { title: ' Routes ', name: 'troncon_de_route' } });

    const title = getLayerDisplayTitle(layer);

    expect(title).toBe('Routes');
  });

  it('falls back to the layer name when the title is empty', () => {
    const layer = new VectorLayer({ properties: { title: '', name: 'troncon_de_route' } });

    const title = getLayerDisplayTitle(layer);

    expect(title).toBe('troncon_de_route');
  });

  it('returns null without a layer', () => {
    const title = getLayerDisplayTitle(null);

    expect(title).toBeNull();
  });
});

describe('getReportFeatureKind', () => {
  it('reads the kind stored on the feature', () => {
    const feature = new Feature({ [REPORT_FEATURE_KIND_PROP]: 'sketch' });

    const kind = getReportFeatureKind(feature);

    expect(kind).toBe('sketch');
  });

  it('returns null for an unknown kind', () => {
    const feature = new Feature({ [REPORT_FEATURE_KIND_PROP]: 'photo' });

    const kind = getReportFeatureKind(feature);

    expect(kind).toBeNull();
  });
});

describe('getReportObjectLabel', () => {
  it('uses the label stored by the app first', () => {
    const feature = new Feature({ [REPORT_OBJECT_LABEL_PROP]: 'Pont Neuf', nom: 'Rue de la Paix' });

    const label = getReportObjectLabel(feature);

    expect(label).toBe('Pont Neuf');
  });

  it('uses a name field before the nature', () => {
    const feature = new Feature({ nature: 'Route', nom: 'Rue de la Paix' });

    const label = getReportObjectLabel(feature);

    expect(label).toBe('Rue de la Paix');
  });

  it('uses the nature when the name is empty', () => {
    const feature = new Feature({ commune: 'Lyon', nom: '  ', nature: 'Route' });

    const label = getReportObjectLabel(feature);

    expect(label).toBe('Route');
  });

  it('reads the name from a column such as nom_1_gauche', () => {
    const feature = new Feature({ nature: 'Route à 1 chaussée', nom_1_gauche: 'Rue de la Paix' });

    const label = getReportObjectLabel(feature);

    expect(label).toBe('Rue de la Paix');
  });

  it('does not take the number of lanes of a road for its name', () => {
    // A BD TOPO road without name: "nombre_de_voies" contains "nom" but holds a count.
    const feature = new Feature({ nom_collaboratif_gauche: null, nature: 'Route à 1 chaussée', nombre_de_voies: 2 });

    const label = getReportObjectLabel(feature);

    expect(label).toBe('Route à 1 chaussée');
  });

  it('falls back to the first readable field, skipping technical ones', () => {
    const feature = new Feature({
      _gid: 'abc',
      geom_type: 'Point',
      shape_area: '12',
      sens: 'D',
      commune: 'Lyon',
    });

    const label = getReportObjectLabel(feature);

    expect(label).toBe('Lyon');
  });

  it('returns null when no field can be shown', () => {
    const feature = new Feature({ geometry: new Point([2.35, 48.85]), sens: 'D' });

    const label = getReportObjectLabel(feature);

    expect(label).toBeNull();
  });
});

describe('buildReportObjectKey', () => {
  it('uses the key stored by the app first', () => {
    const feature = new Feature({ [REPORT_OBJECT_KEY_PROP]: 'routes::id::12' });
    feature.setId(99);

    const key = buildReportObjectKey(feature, 'routes');

    expect(key).toBe('routes::id::12');
  });

  it('uses the feature id', () => {
    const feature = new Feature({ nature: 'Route' });
    feature.setId('troncon_de_route.42');

    const key = buildReportObjectKey(feature, 'routes');

    expect(key).toBe('routes::id::troncon_de_route.42');
  });

  it('keeps an id of 0', () => {
    const feature = new Feature({ nature: 'Route' });
    feature.setId(0);

    const key = buildReportObjectKey(feature, 'routes');

    expect(key).toBe('routes::id::0');
  });

  it('uses an id-like property when the feature has no id', () => {
    const feature = new Feature({ nature: 'Route', gid: 42 });

    const key = buildReportObjectKey(feature, 'routes');

    expect(key).toBe('routes::property::gid::42');
  });

  it('uses the geometry and the fields when nothing looks like an id', () => {
    const feature = new Feature({ geometry: new Point([2.35, 48.85]), nature: 'Route', largeur: 5 });

    const key = buildReportObjectKey(feature, 'routes');

    expect(key).toBe('routes::geometry::Point::2.350000,48.850000,2.350000,48.850000::largeur=5|nature=Route');
  });

  it('uses the fields alone when the feature has no geometry', () => {
    const feature = new Feature({ nature: 'Route', largeur: 5 });

    const key = buildReportObjectKey(feature, 'routes');

    expect(key).toBe('routes::properties::largeur=5|nature=Route');
  });

  it('returns a key for an empty feature', () => {
    const feature = new Feature();

    const key = buildReportObjectKey(feature, 'routes');

    expect(key).toBe('routes::feature');
  });
});

describe('applyReportObjectMetadata', () => {
  it('stores the metadata and marks the feature as an object', () => {
    const feature = new Feature({ nature: 'Route' });

    applyReportObjectMetadata(feature, {
      key: 'routes::id::12',
      label: 'Rue de la Paix',
      layerTitle: 'Routes',
      layerName: 'troncon_de_route',
    });

    expect(getReportObjectKey(feature)).toBe('routes::id::12');
    expect(getReportObjectLabel(feature)).toBe('Rue de la Paix');
    expect(getReportObjectLayerTitle(feature)).toBe('Routes');
    expect(getReportObjectLayerName(feature)).toBe('troncon_de_route');
    expect(getReportFeatureKind(feature)).toBe('object');
  });

  it('stores no layer information when there is none', () => {
    const feature = new Feature({ nature: 'Route' });

    applyReportObjectMetadata(feature, {
      key: 'routes::id::12',
      label: 'Rue de la Paix',
      layerTitle: null,
    });

    expect(getReportObjectLayerTitle(feature)).toBeNull();
    expect(getReportObjectLayerName(feature)).toBeNull();
  });
});
