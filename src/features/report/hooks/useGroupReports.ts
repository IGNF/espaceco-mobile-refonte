import { useState, useEffect, useCallback, useRef } from 'react';

import { collabApiClient } from '@/infra/api';

import { useCommunity } from '@/features/community/hooks/useCommunity';
import { useAuth } from '@/features/auth/hooks/useAuth';

import type { AppReport, ReportFilters } from '@/domain/report/models';
import { mapApiReportsToAppReports, type ApiReportResponse } from '@/domain/report/mappers';
import { toAppError } from '@/shared/errors/appError';

interface UseGroupReportsOptions {
  limit?: number;
  filters?: ReportFilters;
}

interface UseGroupReportsResult {
  reports: AppReport[];
  isLoading: boolean;
  isLoadingMore: boolean;
  error: Error | null;
  hasMore: boolean;
  loadMore: () => Promise<AppReport[]>;
  replaceReport: (updatedReport: AppReport) => void;
}

export function useGroupReports(options: UseGroupReportsOptions = {}): UseGroupReportsResult {
  const { limit = 10, filters } = options;
  const { activeCommunity } = useCommunity();
  const { user } = useAuth();

  const [reports, setReports] = useState<AppReport[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [hasMore, setHasMore] = useState(true);

  // Track current page for pagination (starts at 1)
  const pageRef = useRef(1);
  // Track loading state synchronously to prevent duplicate requests
  const isLoadingRef = useRef(false);
  const hasMoreRef = useRef(true);

  const fetchReports = useCallback(async (page: number, append: boolean = false): Promise<AppReport[]> => {
    if (!activeCommunity) {
      setReports([]);
      setHasMore(false);
      hasMoreRef.current = false;
      return [];
    }

    // Set loading ref immediately to prevent duplicate calls
    isLoadingRef.current = true;

    if (append) {
      setIsLoadingMore(true);
    } else {
      setIsLoading(true);
    }
    setError(null);

    try {
      const params: Record<string, any> = {
        communities: activeCommunity.id,
        page,
        limit,
      };

      if (filters?.status && filters.status.length > 0) {
        params.status = filters.status.join(',');
      }
      if (filters?.updating_date) {
        params.updating_date = filters.updating_date;
      }
      if (filters?.myReportsOnly && user) {
        params.author = user.id;
      }
      if (filters?.themes && filters.themes.length > 0) {
        params.attributes = JSON.stringify(filters.themes);
      }

      // sort by updating date, descending? Available sortable attributes are: id, comment, opening_date, closing_date, updating_date, status, input_device, device_version
      params.sort = 'id:DESC';

      const response = await collabApiClient.report.getAll(params);

      const apiReports = response.data as ApiReportResponse[];
      const appReports = mapApiReportsToAppReports(apiReports);

      // Check if we received fewer reports than requested (means no more data)
      const receivedLessThanLimit = appReports.length < limit;
      setHasMore(!receivedLessThanLimit);
      hasMoreRef.current = !receivedLessThanLimit;

      if (append) {
        setReports(prev => [...prev, ...appReports]);
      } else {
        setReports(appReports);
      }

      // Update page for next request
      pageRef.current = page + 1;
      return appReports;

    } catch (err) {
      console.error('fetchReports => error', err);
      setError(toAppError(err, { fallbackKind: 'unknown', fallbackTranslationKey: 'errors.global.failedToFetchReports' }));
      if (!append) {
        setReports([]);
      }
      return [];
    } finally {
      setIsLoading(false);
      setIsLoadingMore(false);
      isLoadingRef.current = false;
    }
  }, [activeCommunity, user, limit, filters]);

  // Initial fetch when community or filters change
  useEffect(() => {
    pageRef.current = 1;
    hasMoreRef.current = true;
    setHasMore(true);
    fetchReports(1, false);
  }, [fetchReports]);

  const loadMore = useCallback(async () => {
    // Use refs for synchronous checks to prevent duplicate requests
    if (isLoadingRef.current || !hasMoreRef.current) return [];
    return fetchReports(pageRef.current, true);
  }, [fetchReports]);

  // Puts back in the list a report changed from its page (after a reply), without asking the API again.
  const replaceReport = useCallback((updatedReport: AppReport) => {
    setReports(prev => prev.map(report => report.id === updatedReport.id ? updatedReport : report));
  }, []);

  return {
    reports,
    isLoading,
    isLoadingMore,
    error,
    hasMore,
    loadMore,
    replaceReport,
  };
}
