// Fake data returned by the mocked collaborative API, in the shape the real API sends.

export const COMMUNITY_ID = 1;

export const testUser = {
  id: 42,
  username: 'recette',
  email: 'recette@example.test',
  firstName: 'Agent',
  lastName: 'Recette',
  communities_member: [
    {
      id: 7,
      community_id: COMMUNITY_ID,
      community_name: 'Guichet de recette',
      role: 'member',
      active: true,
      profile: { community_id: COMMUNITY_ID, themes: [] as object[] },
    },
  ],
};

/**
 * The test user, with report themes in its profile for the active group.
 */
export function userWithThemes(themes: object[]): typeof testUser {
  return {
    ...testUser,
    communities_member: [
      { ...testUser.communities_member[0], profile: { community_id: COMMUNITY_ID, themes } },
    ],
  };
}

export const testCommunity = {
  id: COMMUNITY_ID,
  name: 'Guichet de recette',
  description: 'Guichet utilisé par les tests automatiques',
  active: true,
};
