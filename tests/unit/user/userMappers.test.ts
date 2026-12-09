import { describe, expect, it } from 'vitest';

import { mapApiUserToAppUser, type ApiUserResponse } from '@/domain/user/mappers';

function apiUserWith(values: Partial<ApiUserResponse>): ApiUserResponse {
  return {
    id: 42,
    email: 'agent@example.com',
    firstName: 'Camille',
    lastName: 'Martin',
    username: 'cmartin',
    ...values,
  };
}

describe('mapApiUserToAppUser', () => {
  it('copies the user and its communities', () => {
    const user = mapApiUserToAppUser(apiUserWith({
      avatar: 'https://example.com/avatar.png',
      description: 'Agent de terrain',
      communities: [{ id: 5, name: 'Routes' }],
      communities_member: [{ id: 7, community_id: 5, community_name: 'Routes' }],
      shared_themes: [{ community_id: 8, community_name: 'Ponts', themes: [] }],
    }));

    expect(user).toEqual({
      id: 42,
      email: 'agent@example.com',
      firstName: 'Camille',
      lastName: 'Martin',
      username: 'cmartin',
      avatar: 'https://example.com/avatar.png',
      description: 'Agent de terrain',
      communities: [{ id: 5, name: 'Routes' }],
      communities_member: [{ id: 7, community_id: 5, community_name: 'Routes' }],
      shared_themes: [{ community_id: 8, community_name: 'Ponts', themes: [] }],
    });
  });

  it('uses empty lists when the API sends no communities', () => {
    const user = mapApiUserToAppUser(apiUserWith({}));

    expect(user.communities).toEqual([]);
    expect(user.communities_member).toEqual([]);
    expect(user.shared_themes).toEqual([]);
  });
});
