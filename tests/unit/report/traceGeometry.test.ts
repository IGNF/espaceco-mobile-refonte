import { describe, expect, it } from 'vitest';
import Feature from 'ol/Feature';
import LineString from 'ol/geom/LineString';
import Point from 'ol/geom/Point';

import {
  calculateTraceStats,
  cleanLineStringCoordinates,
  findLineStringFeature,
  getLineStringGeometry,
} from '@/features/report/utils/traceGeometry';

describe('getLineStringGeometry', () => {
  it('returns the line of a trace feature', () => {
    const line = new LineString([[0, 0], [300, 400]]);
    const feature = new Feature(line);

    const geometry = getLineStringGeometry(feature);

    expect(geometry).toBe(line);
  });

  it('returns null for a feature that is not a line', () => {
    const feature = new Feature(new Point([2.35, 48.85]));

    const geometry = getLineStringGeometry(feature);

    expect(geometry).toBeNull();
  });

  it('returns null for a feature without geometry', () => {
    const geometry = getLineStringGeometry(new Feature());

    expect(geometry).toBeNull();
  });

  it('returns null without a feature', () => {
    const geometry = getLineStringGeometry(null);

    expect(geometry).toBeNull();
  });
});

describe('calculateTraceStats', () => {
  it('counts the points and rounds the length', () => {
    // The trace is in the map projection (EPSG:3857), whose units are meters.
    const line = new LineString([[0, 0], [300, 400], [300, 1000.4]]);

    const stats = calculateTraceStats(line);

    expect(stats).toEqual({ pointCount: 3, distanceMeters: 1100 });
  });
});

describe('findLineStringFeature', () => {
  it('returns the first feature holding a line', () => {
    const point = new Feature(new Point([2.35, 48.85]));
    const trace = new Feature(new LineString([[0, 0], [300, 400]]));

    const feature = findLineStringFeature([point, trace]);

    expect(feature).toBe(trace);
  });

  it('returns null when no feature holds a line', () => {
    const point = new Feature(new Point([2.35, 48.85]));

    const feature = findLineStringFeature([point]);

    expect(feature).toBeNull();
  });
});

describe('cleanLineStringCoordinates', () => {
  it('removes the points with a missing or zero coordinate', () => {
    const line = new LineString([[1, 2], [0, 5], [3, 0], [Number.NaN, 3], [4, Number.POSITIVE_INFINITY], [6, 7]]);

    cleanLineStringCoordinates(line);

    expect(line.getCoordinates()).toEqual([[1, 2], [6, 7]]);
  });

  it('keeps the altitude and time of each point', () => {
    const line = new LineString([[1, 2, 35.5, 1764583200], [0, 0, 0, 1764583201]]);

    cleanLineStringCoordinates(line);

    expect(line.getCoordinates()).toEqual([[1, 2, 35.5, 1764583200]]);
  });
});
