import { describe, expect, it } from 'vitest';

import type { CommunityThemeAttribute } from '@/domain/community/models';
import {
  getReportAttributeError,
  getReportAttributeLabel,
  getReportAttributeOptions,
  isReportAttributeRequired,
} from '@/features/report/utils/reportAttributes';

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

// An attribute of a theme linked to a table: it also carries its table column, with its title and its constraints.
const wordAttribute: CommunityThemeAttribute = {
  name: 'mot_cle',
  type: 'text',
  original: { name: 'mot_cle', title: 'Mot clé', nullable: false, min_length: 2, max_length: 10 },
};
const countAttribute: CommunityThemeAttribute = {
  name: 'entier_a_remplir',
  type: 'integer',
  original: { name: 'entier_a_remplir', title: 'Entier à remplir', min_value: 0, max_value: 15 },
};

describe('getReportAttributeLabel', () => {
  it('shows the title of the table column', () => {
    expect(getReportAttributeLabel(wordAttribute)).toBe('Mot clé');
  });

  it('shows the name of the attribute when the theme has no table', () => {
    expect(getReportAttributeLabel({ name: 'Nature', type: 'list' })).toBe('Nature');
  });
});

describe('isReportAttributeRequired', () => {
  it('requires an attribute marked mandatory on the theme', () => {
    expect(isReportAttributeRequired({ name: 'Nature', type: 'list', mandatory: true })).toBe(true);
  });

  it('requires an attribute whose table column refuses empty values', () => {
    expect(isReportAttributeRequired(wordAttribute)).toBe(true);
  });

  it('does not require the other attributes', () => {
    expect(isReportAttributeRequired({ name: 'Etat', type: 'list' })).toBe(false);
    expect(isReportAttributeRequired(countAttribute)).toBe(false);
  });
});

describe('getReportAttributeError', () => {
  it('accepts an empty optional attribute', () => {
    expect(getReportAttributeError(countAttribute, '')).toBeNull();
  });

  it('refuses an empty required attribute', () => {
    expect(getReportAttributeError(wordAttribute, '  ')).toEqual({ messageKey: 'fieldRequired' });
  });

  it('checks the number format of the optional attributes too', () => {
    expect(getReportAttributeError(countAttribute, '12.5')).toEqual({ messageKey: 'invalidInteger' });
    expect(getReportAttributeError({ name: 'Largeur', type: 'double' }, '3,5')).toEqual({ messageKey: 'invalidDecimal' });
  });

  it('checks the length of a text', () => {
    expect(getReportAttributeError(wordAttribute, 'a')).toEqual({ messageKey: 'minLength', limit: 2 });
    expect(getReportAttributeError(wordAttribute, 'Scolyte typographe')).toEqual({ messageKey: 'maxLength', limit: 10 });
    expect(getReportAttributeError(wordAttribute, 'Scolyte')).toBeNull();
  });

  it('checks the limits of a number, 0 included', () => {
    expect(getReportAttributeError(countAttribute, '-1')).toEqual({ messageKey: 'min', limit: 0 });
    expect(getReportAttributeError(countAttribute, '16')).toEqual({ messageKey: 'max', limit: 15 });
    expect(getReportAttributeError(countAttribute, '0')).toBeNull();
    expect(getReportAttributeError(countAttribute, '15')).toBeNull();
  });

  it('ignores the limits the API sends empty', () => {
    const attribute: CommunityThemeAttribute = {
      name: 'commentaire',
      type: 'text',
      original: { name: 'commentaire', min_length: null, max_length: null },
    };

    expect(getReportAttributeError(attribute, 'Arbre tombé sur la route')).toBeNull();
  });
});
