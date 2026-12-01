import { describe, expect, it } from 'vitest';

import { mapApiCommunityToAppCommunity } from '@/domain/community/mappers';

describe('mapApiCommunityToAppCommunity', () => {
  it('keeps the fields of the API and adds the app fields', () => {
    // The API does not send all_members_can_valid today: the value is false by default.
    const community = mapApiCommunityToAppCommunity({ id: 12, name: 'Voirie', offline_allowed: true });

    expect(community).toEqual({
      id: 12,
      name: 'Voirie',
      offline_allowed: true,
      allMembersCanValid: false,
      appData: {},
    });
  });

  it('reads all_members_can_valid when the API sends it', () => {
    const community = mapApiCommunityToAppCommunity({ id: 12, name: 'Voirie', all_members_can_valid: true });

    expect(community.allMembersCanValid).toBe(true);
  });
});
