import { describe, expect, it } from 'vitest';

import { getReportAttributeOptions } from '@/features/report/utils/reportAttributes';

describe('getReportAttributeOptions', () => {
  it('uses each value as its own label when the API sends an array', () => {
    const options = getReportAttributeOptions({
      name: 'nature',
      type: 'list',
      values: ['Route', 'Chemin'],
    });

    expect(options).toEqual([
      { value: 'Route', label: 'Route' },
      { value: 'Chemin', label: 'Chemin' },
    ]);
  });

  it('reads the labels from the keys when the API sends an object', () => {
    // Seen on theme 375:Theme_table_recette_mobile_TestEcriture, which crashed the report form.
    const options = getReportAttributeOptions({
      name: 'etat',
      type: 'list',
      values: { 'En service': 'service', 'En construction': 'construction' },
    });

    expect(options).toEqual([
      { value: 'service', label: 'En service' },
      { value: 'construction', label: 'En construction' },
    ]);
  });

  it('returns no option when the attribute has no values', () => {
    const options = getReportAttributeOptions({ name: 'nature', type: 'list' });

    expect(options).toEqual([]);
  });
});
