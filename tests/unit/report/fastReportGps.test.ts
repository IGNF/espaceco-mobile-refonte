import { describe, expect, it } from 'vitest';
import Feature from 'ol/Feature';
import LineString from 'ol/geom/LineString';

import { DEFAULT_FAST_REPORT_GPS_SETTINGS } from '@/features/report/constants/fastReportGps.constants';
import type { FastReportGpsSettings } from '@/features/report/types/fastReportGps';
import { applyFastReportGpsFeatureProperties } from '@/features/report/utils/fastReportGps';

function gpsSettingsWith(values: Partial<FastReportGpsSettings>): FastReportGpsSettings {
  return {
    ...DEFAULT_FAST_REPORT_GPS_SETTINGS,
    ...values,
  };
}

describe('applyFastReportGpsFeatureProperties', () => {
  it('stores the offsets of the transport mode', () => {
    const feature = new Feature();
    const settings = gpsSettingsWith({
      offsetByMode: {
        pedestrian: { planimetric: { enabled: true, value: 1.5 }, altimetric: { enabled: true, value: 0.8 } },
        car: { planimetric: { enabled: true, value: 3 }, altimetric: { enabled: true, value: 2 } },
      },
    });

    applyFastReportGpsFeatureProperties(feature, settings, 'pedestrian');

    expect(feature.getProperties()).toEqual({ deportXY: 1.5, deportZ: 0.8 });
  });

  it('does not store a disabled offset', () => {
    const feature = new Feature();
    const settings = gpsSettingsWith({
      offsetByMode: {
        pedestrian: { planimetric: { enabled: true, value: 1.5 }, altimetric: { enabled: true, value: 0.8 } },
        car: { planimetric: { enabled: false, value: 3 }, altimetric: { enabled: true, value: 2 } },
      },
    });

    applyFastReportGpsFeatureProperties(feature, settings, 'car');

    expect(feature.getProperties()).toEqual({ deportZ: 2 });
  });

  it('stores the time and the geoid height of each point when the GPS sends NMEA data', () => {
    // Each point is [x, y, altitude, timestamp, geoid height].
    const feature = new Feature(new LineString([
      [261600, 6250000, 35.5, 1764583200, 49.2],
      [261650, 6250040, 36, 1764583205, 49.3],
    ]));

    applyFastReportGpsFeatureProperties(feature, gpsSettingsWith({}), 'car');

    expect(feature.get('nmea')).toEqual([[1764583200, 49.2], [1764583205, 49.3]]);
  });

  it('stores no NMEA data when the points have no geoid height', () => {
    const feature = new Feature(new LineString([
      [261600, 6250000, 35.5, 1764583200],
      [261650, 6250040, 36, 1764583205],
    ]));

    applyFastReportGpsFeatureProperties(feature, gpsSettingsWith({}), 'car');

    expect(feature.get('nmea')).toBeUndefined();
  });
});
