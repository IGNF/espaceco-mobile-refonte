import { describe, expect, it } from 'vitest';
import { ReportStatus } from '@ign/mobile-core';

import type { AppReport } from '@/domain/report/models';
import {
  getReportSyncState,
  setReportSyncState,
} from '@/features/report/utils/reportSyncState';

function reportWith(values: Partial<AppReport>): AppReport {
  return {
    id: 101,
    communityId: 5,
    themeId: 0,
    geometry: 'POINT(2.35 48.85)',
    comment: 'Route fermée',
    status: ReportStatus.Draft,
    createdAt: new Date('2026-11-02T09:15:00+01:00'),
    ...values,
  };
}

describe('getReportSyncState', () => {
  it('reads the server id and the photos to send', () => {
    const report = reportWith({ extraData: { sync: { serverId: 42, photosToSend: true } } });

    const syncState = getReportSyncState(report);

    expect(syncState).toEqual({ serverId: 42, photosToSend: true });
  });

  it('returns an empty state when the report has no sync data', () => {
    const report = reportWith({});

    const syncState = getReportSyncState(report);

    expect(syncState).toEqual({ serverId: undefined, photosToSend: false });
  });

  it('ignores a server id that is not a positive number', () => {
    const report = reportWith({ extraData: { sync: { serverId: -3, photosToSend: true } } });

    const syncState = getReportSyncState(report);

    expect(syncState).toEqual({ serverId: undefined, photosToSend: true });
  });
});

describe('setReportSyncState', () => {
  it('stores the sync state and keeps the other extra data', () => {
    const report = reportWith({ extraData: { other: 'value', sync: { serverId: 12 } } });

    const updatedReport = setReportSyncState(report, { serverId: 42, photosToSend: true });

    expect(updatedReport).toEqual({
      ...report,
      extraData: { other: 'value', sync: { serverId: 42, photosToSend: true } },
    });
  });

  it('does not store a server id that is not a positive number', () => {
    const report = reportWith({});

    const updatedReport = setReportSyncState(report, { serverId: 0 });

    expect(updatedReport.extraData).toEqual({ sync: { serverId: undefined, photosToSend: false } });
  });

  it('does not change the given report', () => {
    const report = reportWith({ extraData: { sync: { serverId: 12 } } });

    setReportSyncState(report, { serverId: 42, photosToSend: true });

    expect(report.extraData).toEqual({ sync: { serverId: 12 } });
  });
});
