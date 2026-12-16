import type { Report, ReportStatus } from '@ign/mobile-core';
import type { AppReport, ReportReply } from './models';

/**
 * Author/User info from API
 */
export interface ApiAuthor {
  id: number;
  username: string;
}

/**
 * Location info (commune, departement, territory)
 */
export interface ApiLocation {
  name: string;
  title: string;
  type: {
    name: string;
    title: string;
  };
  deleted?: boolean;
  extent?: number[];
}

/**
 * Theme attribute from API
 */
export interface ApiThemeAttribute {
  community: number;
  theme: string;
  attributes: any[];
}

/**
 * Reply from API
 */
export interface ApiReply {
  id: number;
  author: ApiAuthor;
  title: string;
  content: string;
  status: string;
  date: string;
}

/**
 * Full API response for a report
 */
export interface ApiReportResponse {
  id: number;
  community: number;
  geometry: string;
  comment: string;
  attributes?: ApiThemeAttribute[];
  status: string;
  opening_date: string;
  updating_date?: string;
  closing_date?: string;
  author?: ApiAuthor;
  validator?: ApiAuthor;
  commune?: ApiLocation;
  departement?: ApiLocation;
  territory?: ApiLocation;
  device_version?: string;
  input_device?: string;
  sketch?: string;
  sketch_xml?: string;
  replies?: ApiReply[];
  attachments?: any[];
}

/**
 * Extract theme name from attributes array
 */
function extractThemeName(attributes?: ApiThemeAttribute[]): string | undefined {
  if (!attributes || attributes.length === 0) return undefined;
  return attributes[0]?.theme;
}

/**
 * Extract theme ID (community) from attributes array
 * Note: The API puts theme info in attributes[0].community
 */
function extractThemeId(attributes?: ApiThemeAttribute[]): number {
  if (!attributes || attributes.length === 0) return 0;
  return attributes[0]?.community || 0;
}

function mapApiReplyToReportReply(apiReply: ApiReply): ReportReply {
  return {
    id: apiReply.id,
    authorName: apiReply.author.username,
    title: apiReply.title,
    content: apiReply.content,
    status: apiReply.status as ReportStatus,
    date: new Date(apiReply.date),
  };
}

export function mapApiReportToAppReport(apiReport: ApiReportResponse): AppReport {
  const themeName = extractThemeName(apiReport.attributes);

  return {
    id: apiReport.id,
    communityId: apiReport.community,
    themeId: extractThemeId(apiReport.attributes),
    geometry: apiReport.geometry,
    comment: apiReport.comment,
    attributes: apiReport.attributes ? {
      raw: apiReport.attributes,
      themeName,
    } : undefined,
    status: apiReport.status as ReportStatus,
    createdAt: apiReport.opening_date ? new Date(apiReport.opening_date) : new Date(),
    modifiedAt: apiReport.updating_date ? new Date(apiReport.updating_date) : undefined,
    userId: apiReport.author?.id,
    sketch: apiReport.sketch,
    // Extra data not in the core Report interface
    author: apiReport.author,
    validator: apiReport.validator,
    closingDate: apiReport.closing_date ? new Date(apiReport.closing_date) : undefined,
    commune: apiReport.commune,
    departement: apiReport.departement,
    territory: apiReport.territory,
    deviceVersion: apiReport.device_version,
    inputDevice: apiReport.input_device,
    sketchXml: apiReport.sketch_xml,
    replies: apiReport.replies?.map(mapApiReplyToReportReply),
    attachments: apiReport.attachments,
  };
}

export function mapApiReportsToAppReports(apiReports: ApiReportResponse[]): AppReport[] {
  return apiReports.map(mapApiReportToAppReport);
}

/**
 * Tells the API that the report comes from the mobile app.
 */
const REPORT_INPUT_DEVICE = 'PHONE';

/**
 * Convert a local Report to the API request body format.
 */
export function mapAppReportToApiBody(report: Report, communityId: number): Record<string, any> {
  const body: Record<string, any> = {
    geometry: report.geometry,
    community: communityId,
    comment: report.comment,
    status: report.status,
    sketch: report.sketch,
    input_device: REPORT_INPUT_DEVICE,
    device_version: report.deviceVersion,
  };

  // API expects:
  // {
  //   community: number,
  //   theme: string,
  //   attributes: { [dynamicFieldName]: value }
  // }
  // and not a flat object with custom fields at root level.
  if (report.attributes) {
    const attributesRecord = report.attributes as Record<string, any>;
    const { themeName, attributes: nestedAttributes, ...dynamicAttributes } = attributesRecord;
    delete dynamicAttributes.raw;

    const normalizedDynamicAttributes = (
      nestedAttributes &&
      typeof nestedAttributes === 'object' &&
      !Array.isArray(nestedAttributes)
    )
      ? nestedAttributes
      : dynamicAttributes;

    const apiAttributes: Record<string, any> = {
      community: report.communityId,
      attributes: normalizedDynamicAttributes,
    };

    if (themeName) {
      apiAttributes.theme = themeName;
    }

    body.attributes = JSON.stringify(apiAttributes);
  }

  return body;
}
