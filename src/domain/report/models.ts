import type { Report, ReportStatus } from '@ign/mobile-core';

export type ReportType = 'standard' | 'trace';

export type MapPickerMode = 'none' | 'position' | 'object' | 'sketch' | 'trace';

export interface ReportSyncMetadata {
  serverId?: number;
  photosToSend?: boolean;
}

export interface ReportExtraData {
  sync?: ReportSyncMetadata;
  [key: string]: unknown;
}

// A reply made to a report, by a member of its group
export interface ReportReply {
  id: number;
  authorName: string;
  title: string;
  content: string;
  // Status of the report set by this reply
  status: ReportStatus;
  date: Date;
}

export interface AppReport extends Report {
  replies?: ReportReply[];
  extraData?: ReportExtraData;
}

// Params to send along with the request to the API
export interface ReportListRequestParams {
  communityId: number;
  page?: number;
  limit?: number;
  status?: ReportStatus[];
  themeIds?: number[];
}

export interface ThemeFilter {
  community: number;
  theme: string;
}

// Filters that can be applied on report lists
export interface ReportFilters {
  status?: ReportStatus[];
  updating_date?: string; // ISO date string (YYYY-MM-DD)
  myReportsOnly?: boolean;
  themes?: ThemeFilter[];
}

// Result from the API response
export interface ReportListResult {
  reports: AppReport[];
  total: number;
  page: number;
  limit: number;
}
