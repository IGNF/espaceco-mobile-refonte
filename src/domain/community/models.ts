import type {
  Community,
  CommunityMember,
  CommunityLayer,
} from '@ign/mobile-core';

export type CommunityAttributeType = 'text' | 'list' | 'checkbox' | 'date' | 'integer' | 'double';

// For a theme linked to a table: the column of the table, with its title and its constraints.
export interface CommunityThemeAttributeColumn {
  name: string;
  title?: string;
  nullable?: boolean;
  min_length?: number | null;
  max_length?: number | null;
  min_value?: number | null;
  max_value?: number | null;
}

export interface CommunityThemeAttribute {
  name: string;
  type: CommunityAttributeType;
  mandatory?: boolean;
  // For 'list' type: a list of values, or an object whose keys are the labels and whose values are the stored values.
  values?: string[] | Record<string, string>;
  default?: string; // "0"/"1" for checkbox, text for others
  original?: CommunityThemeAttributeColumn;
}

export interface CommunityThemeConfig {
  theme: string;
  attributes: CommunityThemeAttribute[];
  autofilled_attributes: CommunityThemeAttribute[];
  // optional fields for shared themes
  communityId?: number;
  communityName?: string;
  global?: boolean;
  help?: string;
}

export interface AppCommunity extends Community {
  allMembersCanValid: boolean; // If this attribute really exists, it should be added to the core Community interface
  appData: object;
}

export interface AppCommunityLayer extends CommunityLayer {
  appData: object;
}

export interface AppCommunityMember extends CommunityMember {
  appData: object;
}
