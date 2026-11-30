import { describe, expect, it } from 'vitest';

import {
  convertCoordinateFields,
  parseCoordinate,
  type CoordinateFields,
} from '@/features/search/utils/coordinates';

function fieldsWith(values: Partial<CoordinateFields>): CoordinateFields {
  return {
    hemisphere: 'N',
    decimal: '',
    degrees: '',
    minutes: '',
    seconds: '',
    ...values,
  };
}

describe('parseCoordinate in decimal format', () => {
  it('reads a decimal latitude', () => {
    const result = parseCoordinate('latitude', 'decimal', fieldsWith({ decimal: '48.8584' }));

    expect(result).toEqual({ value: 48.8584 });
  });

  it('accepts a comma as decimal separator', () => {
    const result = parseCoordinate('latitude', 'decimal', fieldsWith({ decimal: '48,5' }));

    expect(result).toEqual({ value: 48.5 });
  });

  it('makes the value negative in the southern and western hemispheres', () => {
    const south = parseCoordinate('latitude', 'decimal', fieldsWith({ hemisphere: 'S', decimal: '21.1' }));
    const west = parseCoordinate('longitude', 'decimal', fieldsWith({ hemisphere: 'W', decimal: '61.5' }));

    expect(south).toEqual({ value: -21.1 });
    expect(west).toEqual({ value: -61.5 });
  });

  it('asks for a value when the field is empty', () => {
    const result = parseCoordinate('latitude', 'decimal', fieldsWith({ decimal: '  ' }));

    expect(result).toEqual({ error: { code: 'required', field: 'decimal' } });
  });

  it('rejects text and signed numbers', () => {
    const text = parseCoordinate('latitude', 'decimal', fieldsWith({ decimal: 'abc' }));
    const signed = parseCoordinate('latitude', 'decimal', fieldsWith({ decimal: '-48' }));

    expect(text).toEqual({ error: { code: 'invalidNumber', field: 'decimal' } });
    expect(signed).toEqual({ error: { code: 'invalidNumber', field: 'decimal' } });
  });

  it('rejects a latitude above 90 and a longitude above 180', () => {
    const latitude = parseCoordinate('latitude', 'decimal', fieldsWith({ decimal: '91' }));
    const longitude = parseCoordinate('longitude', 'decimal', fieldsWith({ decimal: '180.5' }));

    expect(latitude).toEqual({ error: { code: 'latitudeOutOfRange', field: 'decimal' } });
    expect(longitude).toEqual({ error: { code: 'longitudeOutOfRange', field: 'decimal' } });
  });

  it('accepts the limits', () => {
    const latitude = parseCoordinate('latitude', 'decimal', fieldsWith({ decimal: '90' }));
    const longitude = parseCoordinate('longitude', 'decimal', fieldsWith({ decimal: '180' }));

    expect(latitude).toEqual({ value: 90 });
    expect(longitude).toEqual({ value: 180 });
  });
});

describe('parseCoordinate in degrees, minutes, seconds format', () => {
  it('converts degrees, minutes and seconds to decimal degrees', () => {
    const result = parseCoordinate(
      'latitude',
      'dms',
      fieldsWith({ degrees: '48', minutes: '51', seconds: '30' }),
    );

    expect(result.value).toBeCloseTo(48.858333, 6);
  });

  it('reads empty minutes and seconds as 0', () => {
    const result = parseCoordinate('longitude', 'dms', fieldsWith({ degrees: '2' }));

    expect(result).toEqual({ value: 2 });
  });

  it('asks for the degrees', () => {
    const result = parseCoordinate('longitude', 'dms', fieldsWith({ minutes: '30' }));

    expect(result).toEqual({ error: { code: 'required', field: 'degrees' } });
  });

  it('rejects 60 minutes or 60 seconds', () => {
    const minutes = parseCoordinate('latitude', 'dms', fieldsWith({ degrees: '45', minutes: '60' }));
    const seconds = parseCoordinate('latitude', 'dms', fieldsWith({ degrees: '45', seconds: '60' }));

    expect(minutes).toEqual({ error: { code: 'minutesRange', field: 'minutes' } });
    expect(seconds).toEqual({ error: { code: 'secondsRange', field: 'seconds' } });
  });

  it('points the out of range error at the degrees field', () => {
    const result = parseCoordinate('latitude', 'dms', fieldsWith({ degrees: '90', minutes: '1' }));

    expect(result).toEqual({ error: { code: 'latitudeOutOfRange', field: 'degrees' } });
  });
});

describe('convertCoordinateFields', () => {
  it('fills degrees, minutes and seconds from a decimal value', () => {
    const result = convertCoordinateFields('latitude', 'dms', fieldsWith({ decimal: '48.858333' }));

    expect(result).toMatchObject({ degrees: '48', minutes: '51', seconds: '30' });
  });

  it('rounds 59.999 seconds up to the next minute', () => {
    const result = convertCoordinateFields('latitude', 'dms', fieldsWith({ decimal: '45.0166664' }));

    expect(result).toMatchObject({ degrees: '45', minutes: '1', seconds: '0' });
  });

  it('fills the decimal value from degrees, minutes and seconds', () => {
    const result = convertCoordinateFields(
      'latitude',
      'decimal',
      fieldsWith({ degrees: '48', minutes: '51', seconds: '30' }),
    );

    expect(result.decimal).toBe('48.858333');
  });

  it('drops trailing zeros', () => {
    const result = convertCoordinateFields('latitude', 'decimal', fieldsWith({ degrees: '45', minutes: '30' }));

    expect(result.decimal).toBe('45.5');
  });

  it('clears every value but keeps the hemisphere when the typed value is invalid', () => {
    const result = convertCoordinateFields(
      'longitude',
      'dms',
      fieldsWith({ hemisphere: 'W', decimal: 'abc', degrees: '1' }),
    );

    expect(result).toEqual({ hemisphere: 'W', decimal: '', degrees: '', minutes: '', seconds: '' });
  });
});
