import { describe, expect, it } from 'vitest';
import type { Report } from '@ign/mobile-core';

import {
  mapApiReportToAppReport,
  mapAppReportToApiBody,
  type ApiReportResponse,
} from '@/domain/report/mappers';

function apiReportWith(values: Partial<ApiReportResponse>): ApiReportResponse {
  return {
    id: 101,
    community: 5,
    geometry: 'POINT(2.35 48.85)',
    comment: 'Route fermée',
    status: 'submit',
    opening_date: '2026-11-02T09:15:00+01:00',
    ...values,
  };
}

function reportWith(values: Partial<Report>): Report {
  return {
    id: 101,
    communityId: 5,
    themeId: 0,
    geometry: 'POINT(2.35 48.85)',
    comment: 'Route fermée',
    status: 'draft',
    createdAt: new Date('2026-11-02T09:15:00+01:00'),
    ...values,
  } as Report;
}

describe('mapApiReportToAppReport', () => {
  it('reads the theme from the first attribute group', () => {
    const report = mapApiReportToAppReport(apiReportWith({
      attributes: [{ community: 8, theme: 'Route', attributes: [] }],
    }));

    expect(report.themeId).toBe(8);
    expect(report.attributes).toEqual({
      raw: [{ community: 8, theme: 'Route', attributes: [] }],
      themeName: 'Route',
    });
  });

  it('works without attributes', () => {
    const report = mapApiReportToAppReport(apiReportWith({}));

    expect(report.themeId).toBe(0);
    expect(report.attributes).toBeUndefined();
  });

  it('turns the API dates into Date objects', () => {
    const report = mapApiReportToAppReport(apiReportWith({
      updating_date: '2026-11-03T10:00:00+01:00',
    }));

    expect(report.createdAt).toEqual(new Date('2026-11-02T09:15:00+01:00'));
    expect(report.modifiedAt).toEqual(new Date('2026-11-03T10:00:00+01:00'));
    expect(report.closingDate).toBeUndefined();
  });

  it('takes the user id from the author', () => {
    const report = mapApiReportToAppReport(apiReportWith({
      author: { id: 42, username: 'agent' },
    }));

    expect(report.userId).toBe(42);
  });

  it('keeps the author name, the status and the date of each reply', () => {
    const report = mapApiReportToAppReport(apiReportWith({
      replies: [{
        id: 7,
        author: { id: 42, username: 'agent' },
        title: 'Vérification',
        content: 'Route rouverte',
        status: 'valid',
        date: '2026-11-04T08:30:00+01:00',
      }],
    }));

    expect(report.replies).toEqual([{
      id: 7,
      authorName: 'agent',
      title: 'Vérification',
      content: 'Route rouverte',
      status: 'valid',
      date: new Date('2026-11-04T08:30:00+01:00'),
    }]);
  });
});

describe('mapAppReportToApiBody', () => {
  it('sends the report in the active community and the theme in its own community', () => {
    // A shared theme can belong to another community than the one the user works in.
    const body = mapAppReportToApiBody(
      reportWith({ communityId: 8, attributes: { themeName: 'Route', nature: 'Chemin' } }),
      5,
    );

    expect(body.community).toBe(5);
    expect(JSON.parse(body.attributes)).toEqual({
      community: 8,
      theme: 'Route',
      attributes: { nature: 'Chemin' },
    });
  });

  it('does not send the raw API attributes back', () => {
    const body = mapAppReportToApiBody(
      reportWith({ attributes: { themeName: 'Route', raw: [{ theme: 'Route' }], nature: 'Chemin' } }),
      5,
    );

    expect(JSON.parse(body.attributes).attributes).toEqual({ nature: 'Chemin' });
  });

  it('uses the nested attributes when there are some', () => {
    const body = mapAppReportToApiBody(
      reportWith({ attributes: { themeName: 'Route', attributes: { nature: 'Chemin' } } }),
      5,
    );

    expect(JSON.parse(body.attributes).attributes).toEqual({ nature: 'Chemin' });
  });

  it('tells the API that the report comes from the mobile app', () => {
    // Without input_device, the website shows "Saisie sur le site web" (ticket #117).
    const body = mapAppReportToApiBody(reportWith({}), 5);

    expect(body.input_device).toBe('PHONE');
  });

  it('sends no attributes when the report has none', () => {
    const body = mapAppReportToApiBody(reportWith({}), 5);

    expect(body).not.toHaveProperty('attributes');
    expect(body).toMatchObject({
      geometry: 'POINT(2.35 48.85)',
      comment: 'Route fermée',
      status: 'draft',
    });
  });
});
