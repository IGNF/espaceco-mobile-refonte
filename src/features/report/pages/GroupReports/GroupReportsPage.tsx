import { useState, useRef, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import type OlMap from 'ol/Map';
import type { CommunityLayer, ReportStatus } from '@ign/mobile-core';

import { SlideUpPage } from '@/shared/ui/SlideUpPage';
import { PageHeader } from '@/shared/ui/PageHeader';

import { useGroupReports } from '@/features/report/hooks/useGroupReports';
import { useCommunity } from '@/features/community/hooks/useCommunity';
import { ReportRow } from '@/features/report/components/Reports/ReportRow';
import { ReportDetailsPage } from '@/features/report/pages/ReportDetails/ReportDetailsPage';
import { ReportFiltersPage } from '@/features/report/pages/ReportFilters/ReportFiltersPage';
import { ActiveFilters } from '@/features/report/components/ActiveFilters/ActiveFilters';

import { Loading } from '@/shared/ui/Loading';

import type { AppReport, ReportFilters } from '@/domain/report/models';

import IconFilter from '@/shared/assets/icons/icon-filter.svg?react';

import styles from '../reportsListPage.module.css';
import screen from '@/shared/styles/screen.module.css';
import typography from '@/shared/styles/typography.module.css';
import { getUserFacingErrorMessage } from '@/shared/errors/appError';

export interface GroupReportsPageProps {
  isOpen: boolean;
  onClose: () => void;
  map?: OlMap | null;
  vectorLayers?: CommunityLayer[];
  onSearchPanelVisibilityChange?: (isVisible: boolean) => void;
  onMapPickerActiveChange?: (isActive: boolean) => void;
  onTraceDirectionActiveChange?: (isActive: boolean) => void;
}

export function GroupReportsPage({
  isOpen,
  onClose,
  map,
  vectorLayers,
  onSearchPanelVisibilityChange,
  onMapPickerActiveChange,
  onTraceDirectionActiveChange,
}: GroupReportsPageProps) {
  const { t } = useTranslation();
  const { activeCommunity, isLoading: isCommunityLoading } = useCommunity();
  const [filters, setFilters] = useState<ReportFilters>({});
  const { reports, isLoading, isLoadingMore, error, hasMore, loadMore, replaceReport } = useGroupReports({ filters });
  const [selectedReport, setSelectedReport] = useState<AppReport | null>(null);
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);
  const [isDetailsNavigationLoading, setIsDetailsNavigationLoading] = useState(false);
  const selectedReportIndex = selectedReport
    ? reports.findIndex((report) => report.id === selectedReport.id)
    : -1;
  const hasPreviousReport = selectedReportIndex > 0;
  const hasNextReport = selectedReportIndex >= 0 && (
    selectedReportIndex < reports.length - 1 ||
    hasMore
  );

  // Ref for the sentinel element
  const sentinelRef = useRef<HTMLDivElement>(null);

  // Set up scroll-based infinite loading
  useEffect(() => {
    if (!isOpen) return;

    const handleScroll = () => {
      const sentinel = sentinelRef.current;
      if (!sentinel || !hasMore || isLoadingMore || isLoading) return;

      const rect = sentinel.getBoundingClientRect();
      const isVisible = rect.top <= window.innerHeight + 200;

      if (isVisible) {
        void loadMore();
      }
    };

    // Listen on window since SlideUpPage handles scroll at its level
    window.addEventListener('scroll', handleScroll, true);

    // Check immediately in case content is already scrolled or short
    handleScroll();

    return () => {
      window.removeEventListener('scroll', handleScroll, true);
    };
  }, [isOpen, hasMore, isLoadingMore, isLoading, loadMore]);

  const handleReportClick = useCallback((report: AppReport) => {
    setSelectedReport(report);
  }, []);

  const handleDetailsBack = useCallback(() => {
    setSelectedReport(null);
  }, []);

  const handleReplySuccess = useCallback((updatedReport: AppReport) => {
    setSelectedReport(updatedReport);
    replaceReport(updatedReport);
  }, [replaceReport]);

  const handleDetailsClose = useCallback(() => {
    setSelectedReport(null);
    onClose();
  }, [onClose]);

  const handlePreviousReport = useCallback(() => {
    setSelectedReport(reports[selectedReportIndex - 1]);
  }, [reports, selectedReportIndex]);

  const handleNextReport = useCallback(async () => {
    // Test if there is a next report in the current list first
    if (selectedReportIndex < reports.length - 1) {
      setSelectedReport(reports[selectedReportIndex + 1]);
      return;
    }

    // If not, load more reports
    setIsDetailsNavigationLoading(true);
    try {
      const nextReports = await loadMore();
      if (nextReports.length > 0) {
        setSelectedReport(nextReports[0]);
      }
    } finally {
      setIsDetailsNavigationLoading(false);
    }
  }, [loadMore, reports, selectedReportIndex]);

  const handleFilter = () => {
    setIsFiltersOpen(true);
  };

  const handleFiltersClose = () => {
    setIsFiltersOpen(false);
  };

  const handleFiltersApply = useCallback((newFilters: ReportFilters) => {
    setFilters(newFilters);
  }, []);

  const handleRemoveStatus = useCallback((status: ReportStatus) => {
    setFilters(prev => {
      const next = { ...prev, status: prev.status?.filter(s => s !== status) };
      if (!next.status || next.status.length === 0) delete next.status;
      return next;
    });
  }, []);

  const handleRemoveDate = useCallback(() => {
    setFilters(prev => {
      const next = { ...prev };
      delete next.updating_date;
      return next;
    });
  }, []);

  const handleRemoveMyReportsOnly = useCallback(() => {
    setFilters(prev => {
      const next = { ...prev };
      delete next.myReportsOnly;
      return next;
    });
  }, []);

  const handleRemoveTheme = useCallback((theme: { community: number; theme: string }) => {
    setFilters(prev => {
      const next = { ...prev, themes: prev.themes?.filter(t => !(t.community === theme.community && t.theme === theme.theme)) };
      if (!next.themes || next.themes.length === 0) delete next.themes;
      return next;
    });
  }, []);

  const renderContent = () => {
    if (isCommunityLoading) {
      return <Loading label={t('reports.general.loading')} />;
    }

    if (!activeCommunity) {
      return <div className={styles.empty}>{t('reports.groupReports.noCommunitySelected')}</div>;
    }

    if (isLoading) {
      return <Loading label={t('reports.groupReports.loadingReports')} />;
    }

    if (error && reports.length === 0) {
      return <div className={styles.error}>{getUserFacingErrorMessage(error, t)}</div>;
    }

    return (
      <>
        <div className={styles.countAndActionsWrapper}>
          <p className={styles.count}>
            <strong>{reports.length} {reports.length === 1 ? t('reports.general.report_singular') : t('reports.general.report_plural')}</strong>
          </p>
          <button
            className={styles.filterButton}
            onClick={handleFilter}
            aria-label={t('reports.general.filter')}
          >
            <IconFilter className={styles.filterIcon} />
            <span className={styles.filterLabel}>{t('reports.general.filter')}</span>
          </button>
        </div>
        <ActiveFilters
          filters={filters}
          onRemoveStatus={handleRemoveStatus}
          onRemoveDate={handleRemoveDate}
          onRemoveMyReportsOnly={handleRemoveMyReportsOnly}
          onRemoveTheme={handleRemoveTheme}
        />
        <div className={styles.reportList}>
          {reports.map((report) => (
            <ReportRow
              key={report.id}
              report={report}
              onClick={handleReportClick}
            />
          ))}

          {/* Sentinel element for infinite scroll */}
          <div ref={sentinelRef} className={styles.sentinel} />

          {/* Loading more indicator */}
          {isLoadingMore && (
            <Loading size="small" />
          )}

          {/* End of list message */}
          {!hasMore && reports.length > 0 && (
            <div className={styles.endOfList}>
              {t('reports.groupReports.noMoreReports')}
            </div>
          )}
        </div>
      </>
    );
  };

  return (
    <SlideUpPage
      isOpen={isOpen}
      onClose={onClose}
      className={selectedReport ? styles.hiddenBehindChild : undefined}
    >
      <PageHeader
        title={t('reports.groupReports.headerTitle')}
        subtitle={activeCommunity?.name || t('reports.groupReports.headerSubtitle')}
        onClose={onClose}
      />

      <main className={`${screen.screenContainer} ${styles.content}`}>
        <div className={styles.titleSection}>
          <h1 className={typography.title}>{t('reports.groupReports.title')}</h1>
          <p className={typography.subtitle}>
            {t('reports.groupReports.description')} {activeCommunity?.name || ''}
          </p>
        </div>

        {renderContent()}
      </main>

      <ReportDetailsPage
        isOpen={selectedReport !== null}
        report={selectedReport}
        onBack={handleDetailsBack}
        onClose={handleDetailsClose}
        onReplySuccess={handleReplySuccess}
        map={map}
        vectorLayers={vectorLayers}
        onSearchPanelVisibilityChange={onSearchPanelVisibilityChange}
        onMapPickerActiveChange={onMapPickerActiveChange}
        onTraceDirectionActiveChange={onTraceDirectionActiveChange}
        hasPreviousReport={hasPreviousReport}
        hasNextReport={hasNextReport}
        isReportNavigationLoading={isDetailsNavigationLoading}
        onPreviousReport={hasPreviousReport ? handlePreviousReport : undefined}
        onNextReport={hasNextReport ? () => void handleNextReport() : undefined}
      />

      <ReportFiltersPage
        isOpen={isFiltersOpen}
        filters={filters}
        onApply={handleFiltersApply}
        onClose={handleFiltersClose}
      />
    </SlideUpPage>
  );
}
