import { describe, expect, it, vi } from 'vitest';
import Feature from 'ol/Feature';
import Point from 'ol/geom/Point';
import VectorLayer from 'ol/layer/Vector';
import type OlMap from 'ol/Map';
import View from 'ol/View';

import { LAYER_NAME_SIGNALEMENTS } from '@/features/map/constants/signalementLayers.constants';
import {
  canZoomToSeparateCluster,
  getRemoteReportChoiceInfo,
  getRemoteReportMembersAtPixel,
  zoomToClusterFeatures,
} from '@/features/map/utils/reportClusters';

describe('canZoomToSeparateCluster', () => {
  // At the maximum zoom (2), one map unit is one pixel. The clusters group points closer than 30 pixels.
  const map = { getView: () => new View({ resolutions: [4, 2, 1], zoom: 0 }) } as unknown as OlMap;

  it('can zoom when the points are more than 30 pixels apart at the maximum zoom', () => {
    const features = [new Feature(new Point([0, 0])), new Feature(new Point([40, 0]))];

    const canZoom = canZoomToSeparateCluster(map, features);

    expect(canZoom).toBe(true);
  });

  it('cannot zoom when the points stay clustered at the maximum zoom', () => {
    const coincidentPoints = [new Feature(new Point([0, 0])), new Feature(new Point([0, 0]))];
    const closePoints = [new Feature(new Point([0, 0])), new Feature(new Point([20, 0]))];

    expect(canZoomToSeparateCluster(map, coincidentPoints)).toBe(false);
    expect(canZoomToSeparateCluster(map, closePoints)).toBe(false);
  });

  it('cannot zoom when the view is already at the maximum zoom', () => {
    const mapAtMaxZoom = { getView: () => new View({ resolutions: [4, 2, 1], zoom: 2 }) } as unknown as OlMap;
    const features = [new Feature(new Point([0, 0])), new Feature(new Point([40, 0]))];

    const canZoom = canZoomToSeparateCluster(mapAtMaxZoom, features);

    expect(canZoom).toBe(false);
  });

  it('ignores the features without a point', () => {
    const features = [new Feature(new Point([0, 0])), new Feature(), new Feature(new Point([40, 0]))];

    const canZoom = canZoomToSeparateCluster(map, features);

    expect(canZoom).toBe(true);
  });
});

describe('zoomToClusterFeatures', () => {
  it('fits the view on the points, zooming in by two levels at most', () => {
    const fit = vi.fn();
    const map = { getView: () => ({ getZoom: () => 15, getMaxZoom: () => 20, fit }) } as unknown as OlMap;
    const features = [new Feature(new Point([0, 0])), new Feature(new Point([100, 50]))];

    zoomToClusterFeatures(map, features);

    expect(fit).toHaveBeenCalledWith([0, 0, 100, 50], expect.objectContaining({ maxZoom: 17 }));
  });

  it('does not zoom past the maximum zoom of the view', () => {
    const fit = vi.fn();
    const map = { getView: () => ({ getZoom: () => 19, getMaxZoom: () => 20, fit }) } as unknown as OlMap;
    const features = [new Feature(new Point([0, 0])), new Feature(new Point([100, 50]))];

    zoomToClusterFeatures(map, features);

    expect(fit).toHaveBeenCalledWith([0, 0, 100, 50], expect.objectContaining({ maxZoom: 20 }));
  });

  it('does not move the view when no feature has a point', () => {
    const fit = vi.fn();
    const map = { getView: () => ({ getZoom: () => 15, getMaxZoom: () => 20, fit }) } as unknown as OlMap;

    zoomToClusterFeatures(map, [new Feature()]);

    expect(fit).not.toHaveBeenCalled();
  });
});

describe('getRemoteReportChoiceInfo', () => {
  it('reads the id, the status and the theme of the report', () => {
    const report = new Feature({ id: '42', status: 'submit', attributes: [{ theme: 'Route' }, { theme: 'Bâti' }] });

    const info = getRemoteReportChoiceInfo(new Feature({ report }));

    expect(info).toEqual({ reportId: 42, status: 'submit', themeName: 'Route' });
  });

  it('leaves out the status and the theme when they are missing', () => {
    const report = new Feature({ id: 42 });

    const info = getRemoteReportChoiceInfo(new Feature({ report }));

    expect(info).toEqual({ reportId: 42, status: undefined, themeName: undefined });
  });

  it('returns null when the feature holds no report, or a report without id', () => {
    const withoutReport = getRemoteReportChoiceInfo(new Feature());
    const withoutId = getRemoteReportChoiceInfo(new Feature({ report: new Feature({ status: 'submit' }) }));

    expect(withoutReport).toBeNull();
    expect(withoutId).toBeNull();
  });
});

describe('getRemoteReportMembersAtPixel', () => {
  it('returns the reports grouped in the tapped cluster', () => {
    const reports = [new Feature({ id: 1 }), new Feature({ id: 2 })];
    const cluster = new Feature({ features: reports });
    const layer = new VectorLayer({ properties: { name: LAYER_NAME_SIGNALEMENTS } });
    const map = {
      forEachFeatureAtPixel: (_pixel: number[], callback: (feature: Feature, layer: VectorLayer) => unknown) =>
        callback(cluster, layer),
    } as unknown as OlMap;

    const members = getRemoteReportMembersAtPixel(map, [10, 10]);

    expect(members).toEqual(reports);
  });

  it('ignores the features of other layers', () => {
    const cluster = new Feature({ features: [new Feature({ id: 1 })] });
    const layer = new VectorLayer({ properties: { name: 'Croquis' } });
    const map = {
      forEachFeatureAtPixel: (_pixel: number[], callback: (feature: Feature, layer: VectorLayer) => unknown) =>
        callback(cluster, layer),
    } as unknown as OlMap;

    const members = getRemoteReportMembersAtPixel(map, [10, 10]);

    expect(members).toEqual([]);
  });
});
