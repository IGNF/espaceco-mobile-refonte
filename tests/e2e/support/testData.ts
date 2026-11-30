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

// Its list "Etat" is sent as an object { label: value }, like theme 375:Theme_table_recette_mobile_TestEcriture
// which crashed the report form before the fix.
export const roadTheme = {
  theme: 'Voirie',
  attributes: [
    { name: 'Etat', type: 'list', values: { 'En service': 'service', 'En construction': 'construction' } },
    { name: 'Nature', type: 'list', values: ['Route', 'Chemin'], mandatory: true },
  ],
};

/**
 * A draft report of the Voirie theme, as the app saves it on the phone.
 */
export function draftReport(id: number, comment: string) {
  return {
    id,
    communityId: COMMUNITY_ID,
    themeId: 0,
    geometry: 'POINT(2.4248 48.8459)',
    comment,
    attributes: { themeName: 'Voirie', Etat: 'construction', Nature: 'Chemin' },
    status: 'draft',
    createdAt: '2026-11-30T09:00:00.000Z',
    modifiedAt: '2026-11-30T09:00:00.000Z',
    photos: [],
  };
}

/**
 * A report as the API sends it back once created.
 */
export function serverReport(id: number, comment: string) {
  return {
    id,
    community: COMMUNITY_ID,
    geometry: 'POINT(2.4248 48.8459)',
    comment,
    status: 'submit',
    opening_date: '2026-11-30T10:00:00+01:00',
    attributes: [{ community: COMMUNITY_ID, theme: 'Voirie', attributes: { Etat: 'construction', Nature: 'Chemin' } }],
  };
}
