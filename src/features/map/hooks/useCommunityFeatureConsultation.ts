import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import type OlMap from 'ol/Map';
import type { Coordinate } from 'ol/coordinate';

import type { CommunityLayer } from '@ign/mobile-core';

import { DirectContributionLayerService } from '@/infra/map/directContribution/DirectContributionLayerService';

import type { DirectContributionFeatureCandidate } from '@/features/map/types/directContributionFeatureCandidate';
import type { ReportMapChoiceCandidate } from '@/features/map/hooks/useLocalReportFeatureConsultation';
import { getDirectContributionFeatureCandidatesAtPixel } from '@/features/map/utils/directContributionFeatureCandidates';

import { getCommunityLayerKey } from '@/shared/utils/layerKey';
import {
  COMMUNITY_FEATURE_FRAMING_DURATION_MS,
  LAYER_OBJECT_HIT_TOLERANCE,
} from '@/shared/constants/map';

export interface UseCommunityFeatureConsultationOptions {
  map: OlMap | null;
  vectorLayers: CommunityLayer[];
  disabled?: boolean;
  onCandidatesAtPixel?: (
    pixel: number[],
    candidates: DirectContributionFeatureCandidate[]
  ) => boolean;
  // The reports under the tapped point: they are listed with the objects.
  getReportCandidatesAtPixel: (pixel: number[]) => ReportMapChoiceCandidate[];
}
export interface UseCommunityFeatureConsultationReturn {
  featureCandidates: DirectContributionFeatureCandidate[];
  // The reports under the tapped point, listed with the objects.
  reportCandidates: ReportMapChoiceCandidate[];
  selectedFeatureCandidate: DirectContributionFeatureCandidate | null;
  isFeatureChoiceOpen: boolean;
  selectFeatureCandidate: (candidateKey: string) => void;
  closeFeatureChoice: () => void;
  closeFeatureDetails: () => void;
  goBackFromFeatureDetails: () => void;
  getFeatureCandidatesAtPixel: (pixel: number[]) => DirectContributionFeatureCandidate[];
  openFeatureCandidates: (
    candidates: DirectContributionFeatureCandidate[],
    reportCandidates?: ReportMapChoiceCandidate[]
  ) => void;
}

function getConsultationCandidateContextLabel(
  candidate: DirectContributionFeatureCandidate
): string | undefined {
  const layerTitle = candidate.layer.title
  const secondaryLabel = candidate.secondaryLabel

  if (layerTitle && secondaryLabel) {
    return `${layerTitle} · ${secondaryLabel}`
  }

  return layerTitle || secondaryLabel
}

export function useCommunityFeatureConsultation({
  map,
  vectorLayers,
  disabled = false,
  onCandidatesAtPixel,
  getReportCandidatesAtPixel,
}: UseCommunityFeatureConsultationOptions): UseCommunityFeatureConsultationReturn {
  const { t } = useTranslation();
  const [featureCandidates, setFeatureCandidates] = useState<
    DirectContributionFeatureCandidate[]
  >([]);
  const [reportCandidates, setReportCandidates] = useState<ReportMapChoiceCandidate[]>([]);
  const [selectedFeatureCandidate, setSelectedFeatureCandidate] = useState<
    DirectContributionFeatureCandidate | null
  >(null);
  const [isFeatureChoiceOpen, setIsFeatureChoiceOpen] = useState(false);
  // The view of the map when the user tapped several objects: going back to their list shows it again.
  const viewAtTapRef = useRef<{ center?: Coordinate; resolution?: number }>({});

  const layerService = useMemo(() => {
    return map ? new DirectContributionLayerService(map) : null;
  }, [map]);

  const closeFeatureChoice = useCallback(() => {
    setIsFeatureChoiceOpen(false);
  }, []);

  const closeFeatureDetails = useCallback(() => {
    setSelectedFeatureCandidate(null);
    setFeatureCandidates([]);
    setReportCandidates([]);
    setIsFeatureChoiceOpen(false);
  }, []);

  const openFeatureDetails = useCallback(
    (candidate: DirectContributionFeatureCandidate) => {
      setSelectedFeatureCandidate(candidate);
      setIsFeatureChoiceOpen(false);
    },
    []
  );

  const selectFeatureCandidate = useCallback((candidateKey: string) => {
      const candidate = featureCandidates.find(
        (currentCandidate) => currentCandidate.key === candidateKey
      )!;

      openFeatureDetails(candidate);
    },
    [featureCandidates, openFeatureDetails]
  );

  const goBackFromFeatureDetails = useCallback(() => {
    if (featureCandidates.length + reportCandidates.length > 1) {
      // The map was framed on the chosen object or report: show again everything in the list.
      const { center, resolution } = viewAtTapRef.current;
      map!.getView().animate({ center, resolution, duration: COMMUNITY_FEATURE_FRAMING_DURATION_MS });
      setSelectedFeatureCandidate(null);
      setIsFeatureChoiceOpen(true);
      return;
    }

    closeFeatureDetails();
  }, [closeFeatureDetails, featureCandidates.length, map, reportCandidates.length]);

  const getFeatureCandidatesAtPixel = useCallback((pixel: number[]) => {
    if (!map || !layerService) return [];

    const nextCandidatesByKey = new Map<string, DirectContributionFeatureCandidate>();

    for (const communityLayer of vectorLayers) {
      if (!communityLayer.visible || !communityLayer.table) {
        continue;
      }

      const layerKey = getCommunityLayerKey(communityLayer);
      const collabLayer = layerService.getCollabLayer(layerKey);
      const collabSource = layerService.getCollabSource(layerKey);
      if (!collabLayer || !collabSource) {
        continue;
      }

      const layerCandidates = getDirectContributionFeatureCandidatesAtPixel({
        map,
        pixel,
        layer: collabLayer,
        source: collabSource,
        communityLayer,
        table: communityLayer.table,
        hitTolerance: LAYER_OBJECT_HIT_TOLERANCE,
        fallbackLabel: t('layers.directContribution.objectChoice.defaultObjectName'),
      });

      for (const candidate of layerCandidates) {
        nextCandidatesByKey.set(
          candidate.key,
          {
            ...candidate,
            secondaryLabel: getConsultationCandidateContextLabel(candidate),
          }
        );
      }
    }

    return Array.from(nextCandidatesByKey.values());
  }, [layerService, map, t, vectorLayers]);

  const openFeatureCandidates = useCallback((
    candidates: DirectContributionFeatureCandidate[],
    nextReportCandidates: ReportMapChoiceCandidate[] = []
  ) => {
    setFeatureCandidates(candidates);
    setReportCandidates(nextReportCandidates);

    if (candidates.length === 1 && nextReportCandidates.length === 0) {
      openFeatureDetails(candidates[0]);
      return;
    }

    const view = map!.getView();
    viewAtTapRef.current = { center: view.getCenter(), resolution: view.getResolution() };
    setSelectedFeatureCandidate(null);
    setIsFeatureChoiceOpen(true);
  }, [map, openFeatureDetails]);

  useEffect(() => {
    if (
      !map ||
      !layerService ||
      disabled ||
      isFeatureChoiceOpen ||
      selectedFeatureCandidate
    ) {
      return;
    }

    const handleMapSingleClick = (event: { pixel: number[] }) => {
      const nextCandidates = getFeatureCandidatesAtPixel(event.pixel);
      if (nextCandidates.length === 0) {
        return;
      }

      if (onCandidatesAtPixel?.(event.pixel, nextCandidates)) {
        return;
      }

      openFeatureCandidates(nextCandidates, getReportCandidatesAtPixel(event.pixel));
    };

    map.on('singleclick', handleMapSingleClick);

    return () => {
      map.un('singleclick', handleMapSingleClick);
    };
  }, [
    disabled,
    getFeatureCandidatesAtPixel,
    getReportCandidatesAtPixel,
    isFeatureChoiceOpen,
    layerService,
    map,
    onCandidatesAtPixel,
    openFeatureCandidates,
    selectedFeatureCandidate,
  ]);

  return {
    featureCandidates,
    reportCandidates,
    selectedFeatureCandidate,
    isFeatureChoiceOpen,
    selectFeatureCandidate,
    closeFeatureChoice,
    closeFeatureDetails,
    goBackFromFeatureDetails,
    getFeatureCandidatesAtPixel,
    openFeatureCandidates,
  };
}
