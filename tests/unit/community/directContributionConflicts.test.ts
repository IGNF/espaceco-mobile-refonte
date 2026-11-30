import { describe, expect, it } from 'vitest';

import {
  getDirectContributionConflictFieldDiffs,
  parseDirectContributionConflict,
  type DirectContributionConflictObject,
} from '@/domain/community/directContributionConflicts';

const context = {
  layerKey: '12',
  layerTitle: 'Tronçons',
  idName: 'cleabs',
};

describe('parseDirectContributionConflict', () => {
  it('reads the objects in conflict from the API transaction', () => {
    const conflict = parseDirectContributionConflict(
      {
        status: 'conflicting',
        conflicts: [
          { server_object: { cleabs: 'T1', nature: 'Chemin', gcms_fingerprint: 'abc' } },
        ],
      },
      context,
    );

    expect(conflict).toEqual({
      layerKey: '12',
      layerTitle: 'Tronçons',
      idName: 'cleabs',
      conflicts: [
        {
          key: '12:T1',
          objectId: 'T1',
          objectLabel: 'cleabs: T1',
          serverFingerprint: 'abc',
          serverObject: { cleabs: 'T1', nature: 'Chemin', gcms_fingerprint: 'abc' },
        },
      ],
    });
  });

  it('returns null when the transaction is not in conflict', () => {
    const conflict = parseDirectContributionConflict(
      { status: 'committed', conflicts: [{ server_object: { cleabs: 'T1' } }] },
      context,
    );

    expect(conflict).toBeNull();
  });

  it('skips the conflicts without server object or without id', () => {
    const conflict = parseDirectContributionConflict(
      {
        status: 'conflicting',
        conflicts: [
          {},
          { server_object: { nature: 'Chemin' } },
          { server_object: { cleabs: 42 } },
        ],
      },
      context,
    );

    expect(conflict?.conflicts.map((item) => item.objectId)).toEqual([42]);
  });

  it('returns null when no conflict can be read', () => {
    expect(parseDirectContributionConflict({ status: 'conflicting', conflicts: [{}] }, context)).toBeNull();
    expect(parseDirectContributionConflict(null, context)).toBeNull();
  });
});

describe('getDirectContributionConflictFieldDiffs', () => {
  const conflictObject: DirectContributionConflictObject = {
    key: '12:T1',
    objectId: 'T1',
    objectLabel: 'cleabs: T1',
    serverObject: {
      cleabs: 'T1',
      nature: 'Chemin',
      largeur: 4,
      gcms_fingerprint: 'abc',
      geometry: 'POINT(0 0)',
    },
  };
  const localObject = {
    cleabs: 'T1',
    nature: 'Route',
    largeur: '4',
    importance: '2',
  };

  it('compares the fields changed locally and the fields sent back by the server', () => {
    const diffs = getDirectContributionConflictFieldDiffs(localObject, conflictObject, ['nature'], false, 'cleabs');

    expect(diffs).toEqual([
      {
        name: 'nature',
        localValue: 'Route',
        serverValue: 'Chemin',
        state: 'different',
        isLocallyUpdated: true,
        isServerValueReturned: true,
      },
      {
        name: 'largeur',
        localValue: '4',
        serverValue: 4,
        state: 'equal',
        isLocallyUpdated: false,
        isServerValueReturned: true,
      },
    ]);
  });

  it('never shows the id, the fingerprint or the geometry', () => {
    const diffs = getDirectContributionConflictFieldDiffs(localObject, conflictObject, [], true, 'cleabs');
    const names = diffs.map((diff) => diff.name);

    expect(names).not.toContain('cleabs');
    expect(names).not.toContain('gcms_fingerprint');
    expect(names).not.toContain('geometry');
  });

  it('adds the other local fields when asked', () => {
    const diffs = getDirectContributionConflictFieldDiffs(localObject, conflictObject, [], true, 'cleabs');
    const importance = diffs.find((diff) => diff.name === 'importance');

    expect(importance).toEqual({
      name: 'importance',
      localValue: '2',
      serverValue: undefined,
      state: 'different',
      isLocallyUpdated: false,
      isServerValueReturned: false,
    });
  });
});
