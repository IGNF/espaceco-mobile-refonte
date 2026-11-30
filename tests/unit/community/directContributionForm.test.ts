import { describe, expect, it } from 'vitest';
import type { Table } from '@ign/mobile-core';

import {
  getDirectContributionFieldDefinitions,
  incrementDirectContributionLikeValue,
  validateAndNormalizeDirectContributionFieldValue,
  type DirectContributionFieldDefinition,
} from '@/domain/community/directContributionForm';

// The translation function returns the key, so the tests can check which message is shown.
const context = { t: (key: string) => key };

function tableWithColumns(columns: Record<string, Record<string, unknown>>): Table {
  return {
    idName: 'cleabs',
    geometryName: 'geometrie',
    columns,
  } as unknown as Table;
}

function fieldWith(values: Partial<DirectContributionFieldDefinition>): DirectContributionFieldDefinition {
  return {
    name: 'nature',
    label: 'Nature',
    kind: 'text',
    legacyType: 'string',
    required: false,
    nullable: true,
    disabled: false,
    ...values,
  };
}

describe('getDirectContributionFieldDefinitions', () => {
  it('leaves out the id and the geometry columns', () => {
    const fields = getDirectContributionFieldDefinitions(tableWithColumns({
      cleabs: { name: 'cleabs', type: 'String' },
      geometrie: { name: 'geometrie', type: 'Geometry' },
      nature: { name: 'nature', type: 'String' },
    }));

    expect(fields.map((field) => field.name)).toEqual(['nature']);
  });

  it('uses the column title as label, or the column name', () => {
    const fields = getDirectContributionFieldDefinitions(tableWithColumns({
      nature: { name: 'nature', type: 'String', title: 'Nature de la route' },
      largeur: { name: 'largeur', type: 'Double' },
    }));

    expect(fields.map((field) => field.label)).toEqual(['Nature de la route', 'largeur']);
  });

  it('shows a boolean column as a yes / no choice', () => {
    const [field] = getDirectContributionFieldDefinitions(tableWithColumns({
      prive: { name: 'prive', type: 'Boolean' },
    }));

    expect(field.kind).toBe('select');
    expect(field.options).toEqual([
      { value: 'true', label: 'Oui' },
      { value: 'false', label: 'Non' },
    ]);
  });

  it('shows a list as a choice, or a multiple choice', () => {
    const fields = getDirectContributionFieldDefinitions(tableWithColumns({
      nature: { name: 'nature', type: 'List', selectValues: ['Route', 'Chemin'] },
      usages: { name: 'usages', type: 'List', multiple: true, selectValues: { Piéton: 'pieton', Vélo: 'velo' } },
    }));

    expect(fields[0].kind).toBe('select');
    expect(fields[0].options).toEqual([
      { value: 'Route', label: 'Route' },
      { value: 'Chemin', label: 'Chemin' },
    ]);
    expect(fields[1].kind).toBe('multiselect');
    expect(fields[1].options).toEqual([
      { value: 'pieton', label: 'Piéton' },
      { value: 'velo', label: 'Vélo' },
    ]);
  });

  it('steps integers by 1 and decimals by 0.001', () => {
    const fields = getDirectContributionFieldDefinitions(tableWithColumns({
      nb_voies: { name: 'nb_voies', type: 'Integer' },
      largeur: { name: 'largeur', type: 'Double' },
    }));

    expect(fields.map((field) => [field.kind, field.step])).toEqual([
      ['number', 1],
      ['number', 0.001],
    ]);
  });

  it('marks mandatory columns as required and read only columns as disabled', () => {
    const fields = getDirectContributionFieldDefinitions(tableWithColumns({
      nature: { name: 'nature', type: 'String', mandatory: true },
      date_creation: { name: 'date_creation', type: 'Date', automatic: true },
    }));

    expect(fields[0]).toMatchObject({ required: true, nullable: false, disabled: false });
    expect(fields[1]).toMatchObject({ required: false, disabled: true });
  });

  it('normalizes a mapping constraint between two fields', () => {
    const [field] = getDirectContributionFieldDefinitions(tableWithColumns({
      sous_type: {
        name: 'sous_type',
        type: 'List',
        conditionField: 'type',
        constraint: { type: 'Mapping', mapping: { Route: ['Autoroute', 'Nationale'], Chemin: 'Sentier', Rivière: null } },
      },
    }));

    expect(field.conditionField).toBe('type');
    expect(field.constraint).toEqual({
      type: 'mapping',
      regex: undefined,
      value: undefined,
      mapping: { Route: ['Autoroute', 'Nationale'], Chemin: ['Sentier'], Rivière: [] },
    });
  });
});

describe('validateAndNormalizeDirectContributionFieldValue for text', () => {
  it('trims the value', () => {
    const result = validateAndNormalizeDirectContributionFieldValue(fieldWith({}), '  Route  ', context);

    expect(result).toEqual({ normalizedValue: 'Route' });
  });

  it('asks for a value only when the field is required', () => {
    const required = validateAndNormalizeDirectContributionFieldValue(fieldWith({ required: true }), ' ', context);
    const optional = validateAndNormalizeDirectContributionFieldValue(fieldWith({}), '', context);

    expect(required).toEqual({ normalizedValue: null, error: 'layers.directContribution.form.validation.mandatory' });
    expect(optional).toEqual({ normalizedValue: null, error: undefined });
  });

  it('checks the length', () => {
    const tooLong = validateAndNormalizeDirectContributionFieldValue(fieldWith({ maxLength: 3 }), 'Route', context);
    const tooShort = validateAndNormalizeDirectContributionFieldValue(fieldWith({ minLength: 3 }), 'Ru', context);

    expect(tooLong.error).toBe('layers.directContribution.form.validation.maxLength');
    expect(tooShort.error).toBe('layers.directContribution.form.validation.minLength');
  });

  it('checks the pattern', () => {
    const result = validateAndNormalizeDirectContributionFieldValue(fieldWith({ pattern: '^[A-Z]+$' }), 'abc', context);

    expect(result.error).toBe('layers.directContribution.form.validation.invalidRegex');
  });

  it('checks a URL', () => {
    const field = fieldWith({ pattern: '_URL_' });

    const valid = validateAndNormalizeDirectContributionFieldValue(field, 'https://www.ign.fr', context);
    const invalid = validateAndNormalizeDirectContributionFieldValue(field, 'ign.fr', context);

    expect(valid.error).toBeUndefined();
    expect(invalid.error).toBe('layers.directContribution.form.validation.invalidUrl');
  });
});

describe('validateAndNormalizeDirectContributionFieldValue for numbers', () => {
  const integerField = fieldWith({ kind: 'number', legacyType: 'integer' });
  const doubleField = fieldWith({ kind: 'number', legacyType: 'double' });

  it('turns an integer into a number', () => {
    const result = validateAndNormalizeDirectContributionFieldValue(integerField, '42', context);

    expect(result).toEqual({ normalizedValue: 42 });
  });

  it('rejects a decimal in an integer field', () => {
    const result = validateAndNormalizeDirectContributionFieldValue(integerField, '4.2', context);

    expect(result.error).toBe('layers.directContribution.form.validation.invalidNumber');
  });

  it('accepts a comma in a decimal field', () => {
    const result = validateAndNormalizeDirectContributionFieldValue(doubleField, '3,5', context);

    expect(result).toEqual({ normalizedValue: 3.5 });
  });

  it('rejects text in a decimal field', () => {
    const result = validateAndNormalizeDirectContributionFieldValue(doubleField, 'abc', context);

    expect(result.error).toBe('layers.directContribution.form.validation.invalidDouble');
  });

  it('checks the minimum and the maximum', () => {
    const tooBig = validateAndNormalizeDirectContributionFieldValue({ ...integerField, max: 10 }, '11', context);
    const tooSmall = validateAndNormalizeDirectContributionFieldValue({ ...doubleField, min: 0 }, '-1', context);

    expect(tooBig).toEqual({ normalizedValue: 11, error: 'layers.directContribution.form.validation.max' });
    expect(tooSmall).toEqual({ normalizedValue: -1, error: 'layers.directContribution.form.validation.min' });
  });
});

describe('validateAndNormalizeDirectContributionFieldValue for dates', () => {
  it('rejects a day that does not exist', () => {
    const field = fieldWith({ kind: 'date', legacyType: 'date' });

    const leapDay = validateAndNormalizeDirectContributionFieldValue(field, '2024-02-29', context);
    const wrongDay = validateAndNormalizeDirectContributionFieldValue(field, '2024-02-30', context);

    expect(leapDay).toEqual({ normalizedValue: '2024-02-29' });
    expect(wrongDay.error).toBe('layers.directContribution.form.validation.invalidDate');
  });

  it('checks the minimum date', () => {
    const field = fieldWith({ kind: 'date', legacyType: 'date', min: '2024-01-01' });

    const result = validateAndNormalizeDirectContributionFieldValue(field, '2023-12-31', context);

    expect(result.error).toBe('layers.directContribution.form.validation.min');
  });

  it('turns the date and time of the input into the API format', () => {
    const field = fieldWith({ kind: 'datetime', legacyType: 'datetime' });

    const valid = validateAndNormalizeDirectContributionFieldValue(field, '2024-05-01T10:30', context);
    const invalid = validateAndNormalizeDirectContributionFieldValue(field, '2024-05-01T25:00', context);

    expect(valid).toEqual({ normalizedValue: '2024-05-01 10:30:00' });
    expect(invalid.error).toBe('layers.directContribution.form.validation.invalidDate');
  });

  it('checks months and years', () => {
    const month = validateAndNormalizeDirectContributionFieldValue(fieldWith({ kind: 'month', legacyType: 'yearmonth' }), '2024-13', context);
    const year = validateAndNormalizeDirectContributionFieldValue(fieldWith({ kind: 'year', legacyType: 'year' }), '24', context);

    expect(month.error).toBe('layers.directContribution.form.validation.invalidDate');
    expect(year.error).toBe('layers.directContribution.form.validation.invalidDate');
  });
});

describe('validateAndNormalizeDirectContributionFieldValue for choices', () => {
  it('turns a yes / no choice into a boolean', () => {
    const field = fieldWith({ kind: 'select', legacyType: 'boolean' });

    expect(validateAndNormalizeDirectContributionFieldValue(field, 'true', context)).toEqual({ normalizedValue: true });
    expect(validateAndNormalizeDirectContributionFieldValue(field, 'false', context)).toEqual({ normalizedValue: false });
  });

  it('removes the empty values of a multiple choice', () => {
    const field = fieldWith({ kind: 'multiselect', legacyType: 'list' });

    const result = validateAndNormalizeDirectContributionFieldValue(field, ['pieton', ''], context);

    expect(result).toEqual({ normalizedValue: ['pieton'] });
  });

  it('asks for at least one value in a required multiple choice', () => {
    const field = fieldWith({ kind: 'multiselect', legacyType: 'list', required: true });

    const result = validateAndNormalizeDirectContributionFieldValue(field, [], context);

    expect(result.error).toBe('layers.directContribution.form.validation.mandatory');
  });
});

describe('incrementDirectContributionLikeValue', () => {
  const today = new Date(2026, 10, 30);

  it('adds the first like', () => {
    const result = incrementDirectContributionLikeValue(null, 7, today);

    expect(result).toEqual({ kind: 'like', cnt: 1, userid: 7, validDate: '2026-11-30' });
  });

  it('adds a like to the value stored as JSON', () => {
    const result = incrementDirectContributionLikeValue('{"cnt":3,"userid":5,"validDate":"2026-11-01"}', 7, today);

    expect(result).toEqual({ kind: 'like', cnt: 4, userid: 7, validDate: '2026-11-30' });
  });

  it('counts only one like per user and per day', () => {
    const likedToday = { kind: 'like', cnt: 4, userid: 7, validDate: '2026-11-30' };

    const result = incrementDirectContributionLikeValue(likedToday, 7, today);

    expect(result.cnt).toBe(4);
  });
});
