import { describe, expect, it } from 'vitest';
import { ReportStatus, type Report } from '@ign/mobile-core';

import type { CommunityThemeConfig } from '@/domain/community/models';
import {
  applyThemeToReportTemplate,
  getReportTemplateTheme,
} from '@/features/report/utils/reportTemplate';

function reportWith(values: Partial<Report>): Report {
  return {
    id: 101,
    communityId: 5,
    themeId: 0,
    geometry: 'POINT(2.35 48.85)',
    comment: 'Nid de poule',
    status: ReportStatus.Draft,
    createdAt: new Date('2026-11-02T09:15:00+01:00'),
    ...values,
  };
}

function themeWith(values: Partial<CommunityThemeConfig>): CommunityThemeConfig {
  return {
    theme: 'GPS@Route',
    communityId: 5,
    attributes: [],
    autofilled_attributes: [],
    ...values,
  };
}

describe('getReportTemplateTheme', () => {
  it('builds the theme from the report theme name and community', () => {
    const report = reportWith({ attributes: { themeName: 'GPS@Route', nature: 'Chemin' } });

    const theme = getReportTemplateTheme(report);

    expect(theme).toEqual({
      theme: 'GPS@Route',
      communityId: 5,
      attributes: [],
      autofilled_attributes: [],
    });
  });

  it('uses an empty theme name when the report has none', () => {
    const report = reportWith({});

    const theme = getReportTemplateTheme(report);

    expect(theme.theme).toBe('');
  });
});

describe('applyThemeToReportTemplate', () => {
  it('keeps the report as it is when the theme does not change', () => {
    const report = reportWith({ attributes: { themeName: 'GPS@Route', nature: 'Chemin' } });

    const updatedReport = applyThemeToReportTemplate(report, themeWith({
      attributes: [{ name: 'nature', type: 'text', default: 'Route' }],
    }));

    expect(updatedReport).toBe(report);
  });

  it('resets the attributes to the defaults of the new theme and keeps the rest', () => {
    const report = reportWith({
      attributes: { themeName: 'GPS@Route', nature: 'Chemin' },
      photos: [{ localPath: 'photo-1.jpg' }],
    });

    const updatedReport = applyThemeToReportTemplate(report, themeWith({
      theme: 'GPS@Pont',
      attributes: [
        { name: 'etat', type: 'text', default: 'Bon' },
        { name: 'largeur', type: 'double' },
      ],
    }));

    expect(updatedReport).toEqual({
      ...report,
      attributes: { etat: 'Bon', largeur: '', themeName: 'GPS@Pont' },
    });
  });

  it('moves the report to the community of a shared theme', () => {
    // A shared theme with the same name can belong to another community.
    const report = reportWith({ attributes: { themeName: 'GPS@Route' } });

    const updatedReport = applyThemeToReportTemplate(report, themeWith({ communityId: 8 }));

    expect(updatedReport.communityId).toBe(8);
    expect(updatedReport.attributes).toEqual({ themeName: 'GPS@Route' });
  });

  it('keeps the report community when the theme has none', () => {
    const report = reportWith({ attributes: { themeName: 'GPS@Route' } });

    const updatedReport = applyThemeToReportTemplate(report, themeWith({
      theme: 'GPS@Pont',
      communityId: undefined,
    }));

    expect(updatedReport.communityId).toBe(5);
    expect(updatedReport.attributes).toEqual({ themeName: 'GPS@Pont' });
  });
});
