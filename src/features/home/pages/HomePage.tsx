import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { createPortal } from "react-dom";
import { MapLocationPointer } from '@/features/map/components/MapLocationPointer';
import { toLonLat } from "ol/proj";
import type OlMap from "ol/Map";
import type Feature from 'ol/Feature';
import type Geometry from 'ol/geom/Geometry';
import type { Report } from '@ign/mobile-core';
import { BottomTabbar, type TabId } from "@/app/components/BottomTabbar";
import { LeftMenu } from "@/app/components/LeftMenu/LeftMenu";
import { ServerOutageBanner } from "@/features/home/components/ServerOutageBanner/ServerOutageBanner";

import { useAuth } from "@/features/auth/hooks/useAuth";
import { useMap } from "@/features/home/hooks/useMap";
import { useGpsSketchActions, type GpsSketchReportDraft } from "@/features/home/hooks/useGpsSketchActions";
import { useGpsSketchTrackingSession } from "@/features/home/hooks/useGpsSketchTrackingSession";
import { useAppSettings } from "@/features/settings/hooks/useAppSettings";

import { useInitialAppLoading } from "@/features/home/hooks/useInitialAppLoading";
import { useOnboarding, type OnboardingStep } from "@/features/onboarding/hooks/useOnboarding";
import { OnboardingModal } from "@/features/onboarding/components/OnboardingModal";
import { SearchPanel } from "@/features/search/components/SearchPanel";
import { useCommunity } from "@/features/community/hooks/useCommunity";
import { useOffline } from "@/features/offline/hooks/useOffline";

// PAGES //
import { MyInformationsPage } from "@/features/auth/pages/MyInformations/MyInformationsPage";
import { SettingsPage } from "@/features/settings/pages/SettingsPage";
import { GroupReportsPage } from "@/features/report/pages/GroupReports/GroupReportsPage";
import { MyReportsPage } from "@/features/report/pages/MyReports/MyReportsPage";
import { ReportDetailsPage } from "@/features/report/pages/ReportDetails/ReportDetailsPage";
import { LogoutPage } from "@/features/auth/pages/Logout/LogoutPage";
import { CreateOrEditReportPage } from "@/features/report/pages/CreateOrEditReport/CreateOrEditReportPage";
import { NewReportPage } from "@/features/report/pages/NewReportChoice/NewReportPage";
import { FastReportGpsOverlay } from "@/features/report/components/FastReport/FastReportGpsOverlay";
import { FastReportThemePicker } from "@/features/report/components/FastReport/FastReportThemePicker";
import { DraftReportsLimitAlerts } from "@/features/report/components/DraftReportsLimitAlerts";
import { useDraftReportsLimitGuard } from "@/features/report/hooks/useDraftReportsLimitGuard";
import { useFastReportFlow } from "@/features/report/hooks/useFastReportFlow";
import { useFastReportThemes, useNonFastReportThemes } from "@/features/report/hooks/useFastReportThemes";
import { applyThemeToReportTemplate } from "@/features/report/utils/reportTemplate";
import { AboutPage } from "@/features/about/pages/AboutPage";
import { HelpPage } from "@/features/help/pages/HelpPage";
import { MyCommunitiesSelectionPage } from "@/features/community/pages/MyCommunitiesSelection/MyCommunitiesSelectionPage";
import { OfflineManagementPage } from "@/features/offline/pages/OfflineManagementPage";
import { AboutCommunityPage } from "@/features/community/pages/AboutCommunity/AboutCommunityPage";
import { AboutReportsPage } from "@/features/report/pages/AboutReports/AboutReportsPage";

import { DirectContributionFeatureFormPage } from "@/features/map/pages/DirectContribution/DirectContributionFeatureFormPage";
import { DirectContributionFeatureDetailsPage } from "@/features/map/pages/DirectContribution/DirectContributionFeatureDetailsPage";

import { LayersPanelFlow } from "@/features/map/components/LayersPanelFlow";
import type { LayerGroupId } from "@/features/map/types/layerGroups";
import { useLayers } from "@/features/map/hooks/useLayers";
import { useCommunityMapLayers } from "@/features/map/hooks/useCommunityMapLayers";
import { useCommunityFeatureConsultation } from "@/features/map/hooks/useCommunityFeatureConsultation";
import { useCommunityFeatureHighlight } from "@/features/map/hooks/useCommunityFeatureHighlight";
import { useDirectContributionLayers } from "@/features/map/hooks/useDirectContributionLayers";
import { useDirectContributionSession } from "@/features/map/hooks/useDirectContributionSession";
import { useOfflineRasterMapLayers } from "@/features/map/hooks/useOfflineRasterMapLayers";
import { useMountedCommunityVectorLayers } from "@/features/map/hooks/useMountedCommunityVectorLayers";
import { useSignalementMapLayers } from "@/features/map/hooks/useSignalementMapLayers";
import {
  useLocalReportFeatureConsultation,
  type ReportMapChoiceCandidate,
} from "@/features/map/hooks/useLocalReportFeatureConsultation";
import { useMapLongPress, type MapLongPressCoordinate } from "@/features/map/hooks/useMapLongPress";
import { useUserLocationMarker } from "@/features/home/hooks/useUserLocationMarker";
import { DirectContributionMapOverlay } from "@/features/map/components/DirectContributionMapOverlay";
import { MapMeasureBar } from "@/features/map/components/MapMeasureBar";
import { useMapMeasureSession } from "@/features/map/hooks/useMapMeasureSession";
import { FeatureChoiceAlert, type FeatureChoiceItem } from "@/features/map/components/FeatureChoiceAlert";
import { DirectContributionConflictAlert } from "@/features/map/components/DirectContributionConflictAlert";
import type { DirectContributionFeatureCandidate } from "@/features/map/types/directContributionFeatureCandidate";
import { frameCommunityFeature } from "@/features/map/utils/communityFeatureFraming";
import { canZoomToSeparateCluster, getRemoteReportMembersAtPixel } from "@/features/map/utils/reportClusters";
import { getCommunityLayerDirectContributionState } from "@/domain/community/directContribution";
import styles from "./HomePage.module.css";
import { overlayRoutes } from "@/app/router/routes";

import IconBurger from "@/shared/assets/icons/icon-burger.svg?react";
import IconSearch from "@/shared/assets/icons/icon-search.svg?react";
import IconGeolocation from "@/shared/assets/icons/icon-geolocation.svg?react";
import IconZoomIn from "@/shared/assets/icons/icon-plus.svg?react";
import IconZoomOut from "@/shared/assets/icons/icon-minus.svg?react";
import IconCompass from "@/shared/assets/icons/icon-compass.svg?react";
import IconPause from "@/shared/assets/icons/icon-pause.svg?react";
import IconPlay from "@/shared/assets/icons/icon-play.svg?react";
import IconClose from "@/shared/assets/icons/icon-close.svg?react";
import IconMeasure from "@/shared/assets/icons/icon-mesure.svg?react";

import { HomeLoadingOverlay } from '@/features/home/components/HomeLoadingOverlay';
import { MapNorthCompass } from '@/features/home/components/MapNorthCompass';
import {
  applyReportObjectMetadata,
  buildReportObjectKey,
} from '@/features/report/utils/reportObjects';
import { getCommunityLayerKey } from '@/shared/utils/layerKey';
import type { ReportType } from "@/domain/report/models";
import type { CommunityThemeConfig } from "@/domain/community/models";
import { CENTER_LOCATION_ORIGIN, GEOLOCATION_DOUBLE_TAP_DELAY_MS } from "@/shared/constants/map";
import { Loading } from "@/shared/ui/Loading";
import { Alert } from "@/shared/ui/Alert";
import { ActionSheet } from "@/shared/ui/ActionSheet";
import { createPositionFromLonLat } from "@/shared/utils/position";
import { useMapPanel } from "@/shared/layout/useMapPanel";
import { SLIDE_UP_ANIMATION_MS } from "@/shared/ui/SlideUpPage";
import { openInMapApp } from "@/platform/device/appLauncher";
import type { Position } from "@/platform/device/geolocation";

// Routes that should open as slide-up overlays instead of navigating
type OverlayRoute = typeof overlayRoutes[number];

function isOverlayRoute(route: string): route is OverlayRoute {
  return overlayRoutes.includes(route as OverlayRoute);
}

function ReportPlacementPointer({ map }: { map: OlMap }) {
  return createPortal(
    <MapLocationPointer />,
    map.getViewport(),
  );
}

interface PendingMapWorkChoice {
  sketch: Feature<Geometry>;
  featureCandidates: DirectContributionFeatureCandidate[];
  reportCandidates: ReportMapChoiceCandidate[];
}

export function HomePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, logout, restorePendingSession } = useAuth();
  const { activeCommunity, setActiveCommunity } = useCommunity();
  const { mode: offlineMode, activeCommunityCache, rasterMaps, refresh: refreshOffline, network, isNetworkAlertOpen } = useOffline();
  const { mapSettings, displayMode, traceRecordingSettings } = useAppSettings();
  const fastReportThemes = useFastReportThemes();
  const nonFastReportThemes = useNonFastReportThemes();
  // A GNSS report started from the report form favours regular themes, unlike the fast report.
  const gnssReportThemes = useMemo(
    () => [...nonFastReportThemes, ...fastReportThemes],
    [fastReportThemes, nonFastReportThemes]
  );
  const fastReportFlow = useFastReportFlow();
  const draftReportsLimit = useDraftReportsLimitGuard();
  const draftReportsCount = draftReportsLimit.draftCount;
  const [skipGeolocationTracking, setSkipGeolocationTracking] = useState(false);
  const [isTraceDirectionActive, setIsTraceDirectionActive] = useState(false);
  const {
    mapElementRef,
    mapRef,
    map,
    centerOnUserLocation,
    lockUserLocationOnMap,
    isLockedUserLocation,
    isLocating,
    isMapReady,
    hasInitialCenterCompleted,
    hasInitialLocationAttemptSettled,
    userFollowingMode,
    setUserFollowingMode,
    setIsGeolocationRecenterActive,
    onUserViewportChange,
  } = useMap({
    centerOnUserLocation: offlineMode !== 'offline',
    skipGeoportailCapabilities: offlineMode === 'offline',
    isRotationEnabled: mapSettings.isRotationEnabled ?? false,
    skipGeolocationTracking,
  });
  const {
    isActive: isMeasureActive,
    mode: measureMode,
    isValidated: isMeasureValidated,
    summary: measureSummary,
    canUndo: canUndoMeasure,
    canValidate: canValidateMeasure,
    open: openMeasure,
    close: closeMeasure,
    undo: undoMeasure,
    validate: validateMeasure,
    setMode: setMeasureMode,
  } = useMapMeasureSession(map);
  const {
    layers,
    geoportailLayers,
    vectorLayers,
    mesCartesLayers,
    lockedByLayerKey,
    groupVisibility,
    groupOrder,
    geoportailLayerState,
    signalementLayerState,
    isLoading: isLayersLoading,
    setLayerVisibility,
    setLayerOpacity,
    setLayerStyle,
    setGroupLayerOrder,
    setLayerGroupVisibility,
    setLayerGroupOrder,
    setLayerDirectContributionLock,
    loadRemoteWmsLayers,
    addUserWmsLayer,
    removeUserWmsLayer,
    refetch: refetchLayers,
  } = useLayers(offlineMode, activeCommunityCache);
  useSignalementMapLayers(
    mapRef,
    signalementLayerState,
    groupVisibility.signalements,
    isMapReady,
    offlineMode,
    hasInitialCenterCompleted,
  );
  const {
    pendingChangesCountByLayerKey,
    submittingByLayerKey,
    activeConflict,
    clearActiveConflict,
    confirmConflictResolutions,
    sendLayerDirectContributions,
    resetLayerDirectContributions,
  } = useDirectContributionLayers({
    map,
    isMapReady,
    vectorLayers,
  });
  const {
    activeLayer: activeDirectContributionLayer,
    isSessionActive: isDirectContributionSessionActive,
    toolbarItems: directContributionToolbarItems,
    toolbarStatusText: directContributionToolbarStatusText,
    toolbarMeasureText: directContributionToolbarMeasureText,
    featureFormState: directContributionFeatureFormState,
    featureCandidates: directContributionFeatureCandidates,
    isFeatureChoiceOpen: isDirectContributionFeatureChoiceOpen,
    startSession: startDirectContributionSession,
    startFeatureEdition: startDirectContributionFeatureEdition,
    triggerToolbarAction: triggerDirectContributionToolbarAction,
    saveFeatureAttributes: saveDirectContributionFeatureAttributes,
    cancelFeatureForm: cancelDirectContributionFeatureForm,
    selectFeatureCandidate: selectDirectContributionFeatureCandidate,
    closeFeatureChoice: closeDirectContributionFeatureChoice,
    closeSession: closeDirectContributionSession,
  } = useDirectContributionSession({
    map,
    isMapReady,
    vectorLayers,
  });
  const mountableVectorLayers = hasInitialCenterCompleted ? vectorLayers : [];
  const mountableGeoportailLayers = hasInitialCenterCompleted ? geoportailLayers : [];
  const mountableMesCartesLayers = hasInitialCenterCompleted ? mesCartesLayers : [];
  const mountedVectorLayers = useMountedCommunityVectorLayers({
    vectorLayers: mountableVectorLayers,
    pendingChangesCountByLayerKey,
    activeLayer: activeDirectContributionLayer,
  });
  const { isVectorLayersLoading } = useCommunityMapLayers(
    mapRef,
    mountableGeoportailLayers,
    geoportailLayerState,
    groupVisibility,
    groupOrder,
    mountableMesCartesLayers,
    mountedVectorLayers,
    isMapReady,
    offlineMode,
    mapSettings.isOnlineVectorCacheEnabled,
    activeCommunityCache
  );
  useOfflineRasterMapLayers(mapRef, rasterMaps, isMapReady, offlineMode, hasInitialCenterCompleted);

  // When the app opened offline, the session is restored once the network is back, then the layers are reloaded.
  useEffect(() => {
    if (!network.connected || offlineMode === 'offline') {
      return;
    }

    void restorePendingSession().then((sessionRestored) => {
      if (sessionRestored) {
        void refetchLayers();
      }
    });
  }, [network.connected, offlineMode, refetchLayers, restorePendingSession]);

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isLayersPanelOpen, setIsLayersPanelOpen] = useState(false);
  const [isReportMapPickerActive, setIsReportMapPickerActive] = useState(false);
  const [initialLayerGroupId, setInitialLayerGroupId] = useState<LayerGroupId | null>(null);
  const [initialLayerGroupRequestKey, setInitialLayerGroupRequestKey] = useState(0);
  const [activeOverlay, setActiveOverlay] = useState<OverlayRoute | null>(null);
  const [displayedOverlay, setDisplayedOverlay] = useState<OverlayRoute | null>(null);
  if (activeOverlay !== null && displayedOverlay !== activeOverlay) {
    setDisplayedOverlay(activeOverlay);
  }

  useEffect(() => {
    if (activeOverlay !== null || displayedOverlay === null) return;
    const timer = window.setTimeout(() => setDisplayedOverlay(null), SLIDE_UP_ANIMATION_MS);
    return () => window.clearTimeout(timer);
  }, [activeOverlay, displayedOverlay]);

  const [offlineOverlayKey, setOfflineOverlayKey] = useState(0);
  const [isOfflineZoneEditorOpen, setIsOfflineZoneEditorOpen] = useState(false);
  const [newReportType, setReportType] = useState<ReportType>('standard');
  const [newReportInitialPosition, setNewReportInitialPosition] = useState<Position | null>(null);
  const [newReportInitialObjects, setNewReportInitialObjects] = useState<Feature<Geometry>[]>([]);
  const [newReportInitialSketches, setNewReportInitialSketches] = useState<Feature<Geometry>[]>([]);
  const [isNewReportThemePreselected, setIsNewReportThemePreselected] = useState(false);
  const [isNewReportGnssDraftSetup, setIsNewReportGnssDraftSetup] = useState(false);
  const [gnssReportTemplate, setGnssReportTemplate] = useState<Report | null>(null);
  const [isGnssThemePickerOpen, setIsGnssThemePickerOpen] = useState(false);
  const [longPressMapAction, setLongPressMapAction] = useState<MapLongPressCoordinate | null>(null);
  const [pendingMapWorkChoice, setPendingMapWorkChoice] = useState<PendingMapWorkChoice | null>(null);
  // A report chosen in the list of what is under the tapped point: going back from it shows the list again.
  const [isReportChosenInFeatureChoice, setIsReportChosenInFeatureChoice] = useState(false);
  const [isCommunitySwitchLoading, setIsCommunitySwitchLoading] = useState(false);
  const [hasObservedCommunitySwitchLoading, setHasObservedCommunitySwitchLoading] = useState(false);
  const { hasMapPanel, insetRight, insetBottom } = useMapPanel();
  const tabbarRef = useRef<HTMLDivElement>(null);
  const geolocationTapTimeoutRef = useRef<number | null>(null);
  const geolocationLastTapRef = useRef(0);
  const getGpsSketchesAtPixelRef = useRef<(pixel: number[]) => Feature<Geometry>[]>(() => []);
  const getCommunityCandidatesAtPixelRef = useRef<
    (pixel: number[]) => DirectContributionFeatureCandidate[]
  >(() => []);
  const getReportCandidatesAtPixelRef = useRef<
    (pixel: number[]) => ReportMapChoiceCandidate[]
  >(() => []);
  const isFastReportFlowActive = fastReportFlow.isActive || gnssReportTemplate !== null;
  const {
    featureCandidates: consultationFeatureCandidates,
    reportCandidates: consultationReportCandidates,
    selectedFeatureCandidate: consultedFeatureCandidate,
    isFeatureChoiceOpen: isConsultationFeatureChoiceOpen,
    selectFeatureCandidate: selectConsultedFeatureCandidate,
    closeFeatureChoice: closeConsultationFeatureChoice,
    closeFeatureDetails: closeConsultedFeatureDetails,
    goBackFromFeatureDetails: goBackFromConsultedFeatureDetails,
    getFeatureCandidatesAtPixel: getConsultationFeatureCandidatesAtPixel,
    openFeatureCandidates: openConsultationFeatureCandidates,
  } = useCommunityFeatureConsultation({
    map,
    vectorLayers,
    disabled:
      isMeasureActive ||
      isDirectContributionSessionActive ||
      isReportMapPickerActive ||
      isFastReportFlowActive ||
      pendingMapWorkChoice !== null ||
      activeConflict !== null ||
      activeOverlay === '/offline' ||
      hasMapPanel,
    onCandidatesAtPixel: (pixel, featureCandidates) => {
      if (canZoomToSeparateCluster(map!, getRemoteReportMembersAtPixel(map!, pixel))) {
        // The map zooms in on the group of reports: the objects wait for the next tap.
        return true;
      }

      const sketches = getGpsSketchesAtPixelRef.current(pixel);
      if (sketches.length === 0) {
        return false;
      }

      setPendingMapWorkChoice({
        sketch: sketches[0],
        featureCandidates,
        reportCandidates: getReportCandidatesAtPixelRef.current(pixel),
      });
      return true;
    },
    getReportCandidatesAtPixel: (pixel) => getReportCandidatesAtPixelRef.current(pixel),
  });
  useEffect(() => {
    getCommunityCandidatesAtPixelRef.current = getConsultationFeatureCandidatesAtPixel;
  }, [getConsultationFeatureCandidatesAtPixel]);

  const {
    showModal: showOnboarding,
    isTourMode,
    currentStep,
    currentStepIndex,
    totalSteps,
    startTour,
    skipOnboarding,
    nextStep,
    previousStep,
    closeOnboarding,
  } = useOnboarding();

  const getHighlightedTab = (): TabId | null => {
    if (!isTourMode || !currentStep) return null;
    if (currentStep === "signalement" || currentStep === "guichet" || currentStep === "couches") {
      return currentStep;
    }
    return null;
  };

  const isHighlighted = (target: OnboardingStep): boolean => {
    return isTourMode && currentStep === target;
  };

  /**
   * A single tap centers the map. A second tap inside the delay toggles location lock.
   */
  const handleGeolocationButtonClick = (event: MouseEvent<HTMLButtonElement>) => {
    const now = event.timeStamp;

    if (geolocationTapTimeoutRef.current !== null && now - geolocationLastTapRef.current <= GEOLOCATION_DOUBLE_TAP_DELAY_MS) {
      window.clearTimeout(geolocationTapTimeoutRef.current);
      geolocationTapTimeoutRef.current = null;
      lockUserLocationOnMap();
      return;
    }

    geolocationLastTapRef.current = now;
    geolocationTapTimeoutRef.current = window.setTimeout(() => {
      geolocationTapTimeoutRef.current = null;
      void centerOnUserLocation(undefined, CENTER_LOCATION_ORIGIN.SIMPLE_TAP);
    }, GEOLOCATION_DOUBLE_TAP_DELAY_MS);
  };

  useEffect(() => {
    return () => {
      if (geolocationTapTimeoutRef.current !== null) {
        window.clearTimeout(geolocationTapTimeoutRef.current);
      }
    };
  }, []);

  const handleBurgerClick = () => {
    setIsMenuOpen(true);
    closeDirectContributionSession();
  };

  const handleMenuClose = () => {
    setIsMenuOpen(false);
  };

  const handleMenuNavigate = (route: string) => {
    if (isOverlayRoute(route)) {
      if (route === '/offline') {
        setOfflineOverlayKey((value) => value + 1);
      }
      setActiveOverlay(route);

    } else {
      navigate(route);
    }
  };

  const handleCloseOverlay = () => {
    setActiveOverlay(null);
  };

  const handleConfirmCommunityChange = async (communityId: number) => {
    setHasObservedCommunitySwitchLoading(false);
    setIsCommunitySwitchLoading(true);
    setActiveOverlay(null);

    try {
      await setActiveCommunity(communityId);
    } catch {
      setIsCommunitySwitchLoading(false);
    }
  };

  const handleNewReportStandard = () => {
    const center = map?.getView().getCenter();
    const [longitude, latitude] = center ? toLonLat(center) : [undefined, undefined];
    setReportType('standard');
    setNewReportInitialPosition(
      longitude !== undefined && latitude !== undefined
        ? createPositionFromLonLat(longitude, latitude)
        : null,
    );
    setNewReportInitialObjects([]);
    setNewReportInitialSketches([]);
    setIsNewReportThemePreselected(false);
    setIsNewReportGnssDraftSetup(false);
    setActiveOverlay(null);
    setIsSearchOpen(false);
    setTimeout(() => {
      setActiveOverlay('/create-or-edit-report');
    }, SLIDE_UP_ANIMATION_MS);
  };

  const handleNewReportTrace = () => {
    setReportType('trace');
    setNewReportInitialPosition(null);
    setNewReportInitialObjects([]);
    setNewReportInitialSketches([]);
    setIsNewReportThemePreselected(true);
    setIsNewReportGnssDraftSetup(true);
    setActiveOverlay(null);
    setIsSearchOpen(false);
    setTimeout(() => {
      setActiveOverlay('/create-or-edit-report');
    }, SLIDE_UP_ANIMATION_MS);
  };

  const handleFastReportTabClick = () => {
    setActiveOverlay(null);
    setIsLayersPanelOpen(false);
    setIsSearchOpen(false);
    clearGpsSketchSelection();
    fastReportFlow.openFromTab();
  };

  const handleSearchClick = () => {
    setIsSearchOpen((prev) => !prev);
  };

  const handleMeasureClick = () => {
    if (isMeasureActive) {
      closeMeasure();
      return;
    }

    setIsSearchOpen(false);
    setIsLayersPanelOpen(false);
    setIsMenuOpen(false);
    openMeasure();
  };

  const handleTabClick = (tab: TabId) => {
    if (tab === "couches" && !isLayersPanelOpen) {
      setInitialLayerGroupId(null);
      setIsLayersPanelOpen(true);
    }
    else if (tab === "signalement") {
      setActiveOverlay('/new-report-choice');
      closeDirectContributionSession();
    }
    else if (tab === "guichet") {
      setActiveOverlay(null);
      setInitialLayerGroupId('guichet');
      setInitialLayerGroupRequestKey((value) => value + 1);
      setIsLayersPanelOpen(true);
    }
    else if (tab === "signalementRapide") {
      handleFastReportTabClick();
      closeDirectContributionSession();
    }
  };

  const handleCloseLongPressMapAction = useCallback(() => {
    console.log('handleCloseLongPressMapAction');
    setLongPressMapAction(null);
  }, []);

  const handleCreateReportFromLongPress = () => {
    if (!longPressMapAction) return;

    const { longitude, latitude } = longPressMapAction;
    setLongPressMapAction(null);

    draftReportsLimit.requestCreate(() => {
      setReportType('standard');
      setNewReportInitialPosition(createPositionFromLonLat(longitude, latitude));
      setNewReportInitialObjects([]);
      setNewReportInitialSketches([]);
      setIsNewReportThemePreselected(true);
      setIsNewReportGnssDraftSetup(false);
      console.log('handleCreateReportFromLongPress');
      setIsSearchOpen(false);
      setActiveOverlay('/create-or-edit-report');
    });
  };

  const handleOpenLongPressInMapApp = async () => {
    if (!longPressMapAction) return;

    const { latitude, longitude } = longPressMapAction;
    setLongPressMapAction(null);
    console.log('handleOpenLongPressInMapApp');
    try {
      await openInMapApp(latitude, longitude);
    } catch (error) {
      console.error('Failed to open map app', error);
    }
  };

  const prepareLayerEdition = (layerKey: string) => {
    setIsLayersPanelOpen(false);
    setIsSearchOpen(false);

    const layer = vectorLayers.find(
      (candidateLayer) => getCommunityLayerKey(candidateLayer) === layerKey
    );
    if (layer?.visible === false) {
      // Editing a hidden layer is confusing and would keep it outside the normal visible-layer mount set.
      setLayerVisibility(layerKey, true);
    }
  };

  const handleEditLayer = (layerKey: string) => {
    prepareLayerEdition(layerKey);
    startDirectContributionSession(layerKey);
  };

  const handleEditConsultedFeature = () => {
    const candidate = consultedFeatureCandidate!;

    closeConsultedFeatureDetails();
    prepareLayerEdition(getCommunityLayerKey(candidate.layer));
    startDirectContributionFeatureEdition(candidate);
  };

  const handleReportConsultedFeature = () => {
    const candidate = consultedFeatureCandidate!;

    const layerKey = getCommunityLayerKey(candidate.layer);
    const feature = candidate.feature.clone();
    const featureId = candidate.feature.getId();
    if (featureId !== undefined) {
      feature.setId(featureId);
    }

    applyReportObjectMetadata(feature, {
      key: buildReportObjectKey(candidate.feature, layerKey),
      label: candidate.label,
      layerName: layerKey,
      layerTitle: candidate.layer.title,
    });

    setReportType('standard');
    setNewReportInitialPosition(null);
    setNewReportInitialObjects([feature]);
    setNewReportInitialSketches([]);
    setIsNewReportThemePreselected(true);
    setIsNewReportGnssDraftSetup(false);
    closeConsultedFeatureDetails();
    setIsSearchOpen(false);
    setActiveOverlay('/create-or-edit-report');
  };

  const consultedFeatureCanEdit = useMemo(() => {
    if (!consultedFeatureCandidate) {
      return false;
    }

    const layerKey = getCommunityLayerKey(consultedFeatureCandidate.layer);
    const directContributionState = getCommunityLayerDirectContributionState(
      consultedFeatureCandidate.layer,
      {
        pendingChangesCount: pendingChangesCountByLayerKey[layerKey] ?? 0,
        locked: lockedByLayerKey[layerKey],
        isSubmitting: submittingByLayerKey[layerKey],
      }
    );

    return Boolean(
      directContributionState?.editable &&
      !directContributionState.locked &&
      !directContributionState.isSubmitting
    );
  }, [
    consultedFeatureCandidate,
    lockedByLayerKey,
    pendingChangesCountByLayerKey,
    submittingByLayerKey,
  ]);

  const handleLogout = async () => {
    setActiveOverlay(null);

    try {
      await logout();
    } finally {
      navigate("/login", { replace: true });
    }
  };

  const isAppDataLoading =
    isLayersLoading ||
    (offlineMode !== 'offline' && isVectorLayersLoading);

  const { showInitialLoadingOverlay } = useInitialAppLoading({
    isMapReady,
    hasInitialCenterCompleted,
    hasInitialLocationAttemptSettled,
    isAppDataLoading,
    isEnabled: network.connected,
  });

  const isHomeLoadingOverlayVisible =
    network.connected && (showInitialLoadingOverlay || isCommunitySwitchLoading);

  const shouldShowOnboarding = showOnboarding && !isHomeLoadingOverlayVisible && !isNetworkAlertOpen;

  const {
    selectedReport: selectedLocalReport,
    reportCandidates: localReportCandidates,
    isReportChoiceOpen: isLocalReportChoiceOpen,
    selectReportCandidate: selectLocalReportCandidate,
    closeReportChoice: closeLocalReportChoice,
    closeReportDetails: closeLocalReportDetails,
    goBackFromReportDetails: goBackFromLocalReportDetails,
    getReportCandidatesAtPixel,
    openReportDetails: openLocalReportDetails,
  } = useLocalReportFeatureConsultation({
    map,
    disabled:
      isMeasureActive ||
      isDirectContributionSessionActive ||
      isReportMapPickerActive ||
      isFastReportFlowActive ||
      activeConflict !== null ||
      pendingMapWorkChoice !== null ||
      activeOverlay !== null ||
      isLayersPanelOpen ||
      hasMapPanel ||
      directContributionFeatureFormState !== null ||
      consultedFeatureCandidate !== null ||
      isDirectContributionFeatureChoiceOpen ||
      isConsultationFeatureChoiceOpen ||
      isHomeLoadingOverlayVisible ||
      shouldShowOnboarding,
    onReportCandidatesAtPixel: (pixel) => {
      // Objects are under the reports too: the consultation of the objects lists the reports with them.
      return getCommunityCandidatesAtPixelRef.current(pixel).length > 0;
    },
  });
  useEffect(() => {
    getReportCandidatesAtPixelRef.current = getReportCandidatesAtPixel;
  }, [getReportCandidatesAtPixel]);

  // The consultation keeps its list after it is closed: it only matters while that list is the one shown.
  const hasConsultationReportCandidates =
    !isDirectContributionFeatureChoiceOpen && consultationReportCandidates.length > 0;

  // The reports under the tapped point come first, with a tag that sets them apart from the objects.
  const consultationChoiceCandidates: FeatureChoiceItem[] = [
    ...consultationReportCandidates.map((candidate) => ({
      ...candidate,
      tag: t('layers.directContribution.objectChoice.reportTag'),
    })),
    ...consultationFeatureCandidates,
  ];

  const activeFeatureChoiceCandidates = isDirectContributionFeatureChoiceOpen
    ? directContributionFeatureCandidates
    : consultationChoiceCandidates;

  const handleSelectFeatureCandidate = (candidateKey: string) => {
    if (isDirectContributionFeatureChoiceOpen) {
      selectDirectContributionFeatureCandidate(candidateKey);
      return;
    }

    const reportCandidate = consultationReportCandidates.find(
      (candidate) => candidate.key === candidateKey
    );
    if (reportCandidate) {
      setIsReportChosenInFeatureChoice(true);
      closeConsultationFeatureChoice();
      openLocalReportDetails(reportCandidate);
      return;
    }

    selectConsultedFeatureCandidate(candidateKey);
  };

  const handleCloseFeatureChoice = () => {
    if (isDirectContributionFeatureChoiceOpen) {
      closeDirectContributionFeatureChoice();
      return;
    }

    closeConsultationFeatureChoice();
  };

  const handleReportDetailsBack = () => {
    if (isReportChosenInFeatureChoice) {
      setIsReportChosenInFeatureChoice(false);
      closeLocalReportDetails();
      goBackFromConsultedFeatureDetails();
      return;
    }

    goBackFromLocalReportDetails();
  };

  const handleReportDetailsClose = () => {
    setIsReportChosenInFeatureChoice(false);
    closeLocalReportDetails();
    closeConsultedFeatureDetails();
  };

  useEffect(() => {
    if (!isCommunitySwitchLoading || !hasObservedCommunitySwitchLoading || isAppDataLoading) {
      if (isAppDataLoading) {
        setHasObservedCommunitySwitchLoading(true);
      }
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setIsCommunitySwitchLoading(false);
      setHasObservedCommunitySwitchLoading(false);
    }, 400);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [
    hasObservedCommunitySwitchLoading,
    isAppDataLoading,
    isCommunitySwitchLoading,
  ]);

  const isGpsSketchSelectionEnabled =
    isMapReady &&
    !isMeasureActive &&
    userFollowingMode === 'none' &&
    pendingMapWorkChoice === null &&
    activeOverlay === null &&
    !isLayersPanelOpen &&
    !isFastReportFlowActive &&
    !isDirectContributionSessionActive &&
    activeConflict === null &&
    directContributionFeatureFormState === null &&
    consultedFeatureCandidate === null &&
    selectedLocalReport === null &&
    !isDirectContributionFeatureChoiceOpen &&
    !isConsultationFeatureChoiceOpen &&
    !isLocalReportChoiceOpen &&
    !isHomeLoadingOverlayVisible &&
    !shouldShowOnboarding;

  const {
    isRecording: isGpsSketchRecording,
    isPaused: isGpsSketchPaused,
    selectedSketch: selectedGpsSketch,
    pointCount: gpsSketchPointCount,
    distanceMeters: gpsSketchDistanceMeters,
    startRecording: startGpsSketchRecording,
    togglePause: toggleGpsSketchPause,
    stopRecording: stopGpsSketchRecording,
    cancelRecording: cancelGpsSketchRecording,
    clearSelection: clearGpsSketchSelection,
    selectSketch: selectGpsSketch,
    getSketchesAtPixel: getGpsSketchesAtPixel,
  } = useGpsSketchTrackingSession({
    map,
    enabled: isMapReady,
    selectionEnabled: isGpsSketchSelectionEnabled,
    onSelectSketch: (sketch, pixel) => {
      const featureCandidates = getCommunityCandidatesAtPixelRef.current(pixel);
      if (featureCandidates.length === 0) {
        return false;
      }

      setPendingMapWorkChoice({
        sketch,
        featureCandidates,
        reportCandidates: getReportCandidatesAtPixelRef.current(pixel),
      });
      return true;
    },
  });
  useEffect(() => {
    getGpsSketchesAtPixelRef.current = getGpsSketchesAtPixel;
  }, [getGpsSketchesAtPixel]);
  useUserLocationMarker({
    map,
    isMapReady,
    showMovementDirection:
      userFollowingMode === 'tracking' ||
      isGpsSketchRecording ||
      fastReportFlow.isGpsOpen ||
      gnssReportTemplate !== null ||
      isTraceDirectionActive,
    minAccuracy: traceRecordingSettings.minAccuracy,
  });

  useEffect(() => {
    setIsGeolocationRecenterActive(
      isGpsSketchRecording ||
      fastReportFlow.isGpsOpen ||
      gnssReportTemplate !== null
    );
  }, [
    fastReportFlow.isGpsOpen,
    gnssReportTemplate,
    isGpsSketchRecording,
    setIsGeolocationRecenterActive,
  ]);

  useEffect(() => {
    // Keep the map where the user is editing, instead of snapping back to the GPS fix.
    setSkipGeolocationTracking(
      isReportMapPickerActive ||
      hasMapPanel ||
      isDirectContributionSessionActive ||
      isOfflineZoneEditorOpen ||
      isGpsSketchRecording ||
      fastReportFlow.isGpsOpen ||
      gnssReportTemplate !== null
    );
  }, [
    fastReportFlow.isGpsOpen,
    gnssReportTemplate,
    hasMapPanel,
    isDirectContributionSessionActive,
    isGpsSketchRecording,
    isOfflineZoneEditorOpen,
    isReportMapPickerActive,
  ]);

  useEffect(() => {
    const element = tabbarRef.current;
    if (!element) return;

    const publishTabbarHeight = () => {
      document.documentElement.style.setProperty('--app-tabbar-height', `${element.offsetHeight}px`);
      window.requestAnimationFrame(() => mapRef.current?.updateSize());
    };

    publishTabbarHeight();
    const observer = new ResizeObserver(publishTabbarHeight);
    observer.observe(element);
    return () => observer.disconnect();
  }, [mapRef]);

  useEffect(() => {
    if (!map) return;
    const frame = window.requestAnimationFrame(() => map.updateSize());
    return () => window.cancelAnimationFrame(frame);
  }, [map, insetRight, insetBottom]);

  const framedFeature =
    directContributionFeatureFormState?.feature ??
    consultedFeatureCandidate?.feature ??
    null;

  useEffect(() => {
    if (!map || !framedFeature) return;
    const extent = framedFeature.getGeometry()?.getExtent();
    if (!extent || extent.some((value) => !Number.isFinite(value))) return;

    const frame = window.requestAnimationFrame(() => {
      map.updateSize();
      frameCommunityFeature(map.getView(), extent);
    });

    return () => window.cancelAnimationFrame(frame);
  }, [framedFeature, insetBottom, insetRight, map]);

  useCommunityFeatureHighlight(map, consultedFeatureCandidate?.feature ?? null);

  const openReportFromGpsSketch = useCallback((draft: GpsSketchReportDraft) => {
    setReportType('standard');
    setNewReportInitialPosition(draft.position);
    setNewReportInitialObjects([]);
    setNewReportInitialSketches(draft.sketches);
    setIsNewReportThemePreselected(true);
    setIsNewReportGnssDraftSetup(false);
    setActiveOverlay('/create-or-edit-report');
  }, []);

  const {
    isExporting: isGpsSketchExporting,
    createReportFromSketch,
    exportSketchAsGpx,
  } = useGpsSketchActions({
    map,
    selectedSketch: selectedGpsSketch,
    clearSelection: clearGpsSketchSelection,
    onCreateReport: openReportFromGpsSketch,
  });

  const handleCloseMapWorkChoice = () => {
    setPendingMapWorkChoice(null);
  };

  const handleChooseGuichetWork = () => {
    const choice = pendingMapWorkChoice;
    if (!choice) return;

    setPendingMapWorkChoice(null);
    openConsultationFeatureCandidates(choice.featureCandidates, choice.reportCandidates);
  };

  const handleChooseTraceWork = () => {
    const choice = pendingMapWorkChoice;
    if (!choice) return;

    setPendingMapWorkChoice(null);
    selectGpsSketch(choice.sketch);
  };

  const handleZoomClick = (zoomDelta: number) => {
    onUserViewportChange();
    const view = map?.getView();
    view?.setZoom((view.getZoom() ?? 0) + zoomDelta);
  };

  const handleUserFollowingButtonClick = () => {
    setUserFollowingMode((mode) => {
      if (mode === 'tracking') {
        stopGpsSketchRecording();
        return 'none';
      }

      clearGpsSketchSelection();
      return 'tracking';
    });
  };

  const handleBackToNewReportChoice = useCallback(() => {
    setActiveOverlay('/new-report-choice');
  }, []);

  const handleStartGnssReportRecording = useCallback((draftTemplate: Report) => {
    setGnssReportTemplate(draftTemplate);
    setActiveOverlay(null);
    setIsSearchOpen(false);
    clearGpsSketchSelection();
  }, [clearGpsSketchSelection]);

  const handleCloseGnssReport = useCallback(() => {
    setIsGnssThemePickerOpen(false);
    setGnssReportTemplate(null);
  }, []);

  const handleSelectGnssReportTheme = useCallback((theme: CommunityThemeConfig) => {
    setIsGnssThemePickerOpen(false);
    // The trace in progress is kept: the next validated trace uses the new theme.
    setGnssReportTemplate((template) => template && applyThemeToReportTemplate(template, theme));
  }, []);

  const isMapBusy =
    activeOverlay !== null ||
    hasMapPanel ||
    isDirectContributionSessionActive ||
    isFastReportFlowActive ||
    isGpsSketchRecording ||
    selectedGpsSketch !== null ||
    pendingMapWorkChoice !== null ||
    activeConflict !== null ||
    directContributionFeatureFormState !== null ||
    consultedFeatureCandidate !== null ||
    selectedLocalReport !== null ||
    isDirectContributionFeatureChoiceOpen ||
    isConsultationFeatureChoiceOpen ||
    isLocalReportChoiceOpen ||
    isHomeLoadingOverlayVisible ||
    shouldShowOnboarding;

  const isMeasureInterrupted =
    isMapBusy ||
    longPressMapAction !== null ||
    isReportMapPickerActive;

  useEffect(() => {
    if (!isMeasureActive) {
      return;
    }
    if (
      isMenuOpen ||
      isSearchOpen ||
      isLayersPanelOpen ||
      isMeasureInterrupted ||
      !mapSettings.isMeasureEnabled ||
      displayMode === 'beginner'
    ) {
      closeMeasure();
    }
  }, [
    closeMeasure,
    displayMode,
    isLayersPanelOpen,
    isMeasureActive,
    isMeasureInterrupted,
    isMenuOpen,
    isSearchOpen,
    mapSettings.isMeasureEnabled,
  ]);

  const isMapLongPressEnabled =
    isMapReady &&
    !isMeasureActive &&
    !isLayersPanelOpen &&
    !isMapBusy;

  useMapLongPress({
    map,
    enabled: isMapLongPressEnabled,
    onLongPress: setLongPressMapAction,
  });

  return (
    <div className={styles.container}>
      <LeftMenu
        isOpen={isMenuOpen}
        onClose={handleMenuClose}
        user={user ?? undefined}
        draftReportsCount={draftReportsCount}
        requestCreate={draftReportsLimit.requestCreate}
        onNavigate={handleMenuNavigate}
      />
      <header className={styles.header}>
        <button
          className={`${styles.burgerButton} ${isHighlighted("menu") ? styles.highlighted : ""}`}
          onClick={handleBurgerClick}
          aria-label="Menu"
          data-onboarding-target="menu"
        >
          <IconBurger className={styles.burgerIcon} />
        </button>
        <div className={styles.titleBlock}>
          <h1 className={styles.title}>{t("home.title")}</h1>
          {offlineMode === 'offline' && (
            <p className={styles.offlineModeLabel}>{t('home.offlineModeActive')}</p>
          )}
        </div>
        {mapSettings.isMeasureEnabled && displayMode !== 'beginner' && (
          <button
            type="button"
            className={`${styles.measureButton} ${isMeasureActive ? styles.measureButtonActive : ""}`}
            onClick={handleMeasureClick}
            disabled={!isMeasureActive && isMeasureInterrupted}
            aria-label={t("home.measure.open")}
            aria-pressed={isMeasureActive}
          >
            <IconMeasure className={styles.measureIcon} />
          </button>
        )}
        {mapSettings.isSearchEnabled && (
          <button
            className={`${styles.searchButton} ${isHighlighted("search") ? styles.highlighted : ""}`}
            onClick={handleSearchClick}
            aria-label="Search"
            data-onboarding-target="search"
          >
            <IconSearch className={styles.searchIcon} />
          </button>
        )}
      </header>
      <ServerOutageBanner />

      <main className={styles.main}>
        <div className={styles.map} ref={mapElementRef} />
        <MapNorthCompass
          map={map}
          isMapReady={isMapReady}
          isRotationEnabled={mapSettings.isRotationEnabled ?? false}
        />
        {/* Stays visible while the choice sheet is closing. */}
        {(activeOverlay === '/new-report-choice' || displayedOverlay === '/new-report-choice') && map && (
          <ReportPlacementPointer map={map} />
        )}
        <SearchPanel
          isOpen={isSearchOpen}
          onClose={() => setIsSearchOpen(false)}
          map={map}
        />
        <div className={styles.mapControls}>
          {displayMode !== 'beginner' && (
            <button
              className={`${styles.mapActionButton} ${styles.userFollowingButton} ${userFollowingMode === 'tracking' ? styles.locked : ""}`}
              onClick={handleUserFollowingButtonClick}
              disabled={isLocating && userFollowingMode === 'none'}
              aria-label="Follow my position"
              data-onboarding-target="userFollowing"
            >
              <IconCompass
                className={styles.userFollowingIcon}
              />
            </button>
          )}

          {displayMode !== 'beginner' && userFollowingMode === 'tracking' && (
            <div className={styles.gpsSketchControls}>
              <button
                type="button"
                className={`${styles.mapActionButton} ${styles.gpsSketchActionButton} ${isGpsSketchRecording && !isGpsSketchPaused ? styles.recording : ''}`}
                onClick={isGpsSketchRecording ? stopGpsSketchRecording : startGpsSketchRecording}
                aria-label={isGpsSketchRecording
                  ? t('home.gpsSketch.stop')
                  : t('home.gpsSketch.record')}
              >
                <span className={isGpsSketchRecording ? styles.gpsSketchStopSquare : styles.gpsSketchRecordDot} />
              </button>

              {isGpsSketchRecording && (
                <>
                  <button
                    type="button"
                    className={`${styles.mapActionButton} ${styles.gpsSketchActionButton}`}
                    onClick={cancelGpsSketchRecording}
                    aria-label={t('home.gpsSketch.cancel')}
                  >
                    <IconClose className={styles.gpsSketchActionIcon} />
                  </button>

                  <button
                    type="button"
                    className={`${styles.mapActionButton} ${styles.gpsSketchActionButton} ${isGpsSketchPaused ? styles.recording : ''}`}
                    onClick={toggleGpsSketchPause}
                    aria-label={isGpsSketchPaused
                      ? t('home.gpsSketch.resume')
                      : t('home.gpsSketch.pause')}
                  >
                    {isGpsSketchPaused ? (
                      <IconPlay className={styles.gpsSketchActionIcon} />
                    ) : (
                      <IconPause className={styles.gpsSketchActionIcon} />
                    )}
                  </button>
                </>
              )}
            </div>
          )}

          <button
            className={`${styles.mapActionButton} ${styles.geolocationButton} ${isHighlighted("geolocation") ? styles.highlighted : ""} ${isLockedUserLocation ? styles.locked : ""}`}
            onClick={handleGeolocationButtonClick}
            disabled={isLocating && userFollowingMode === 'none'}
            aria-label="Center on my position"
            data-onboarding-target="geolocation"
          >
            {
              !isLocating
                ? <IconGeolocation className={styles.geolocationIcon} />
                : <Loading size="small" className={styles.geolocationLoading} />
            }
          </button>
        </div>
      </main>

      {/* <p className={styles.copyright}>
				{t("home.copyright")}
			</p> */}

      {/* Zoom in/out buttons */}

      {mapSettings.isZoomEnabled && (
        <div className={styles.zoomButtonGroup}>
          <button
            type="button"
            className={styles.zoomInButton}
            onClick={() => handleZoomClick(1)}
            aria-label="Zoom in"
          >
            <IconZoomIn className={styles.zoomInIcon} />
          </button>

          <button
            type="button"
            className={styles.zoomOutButton}
            onClick={() => handleZoomClick(-1)}
            aria-label="Zoom out"
          >
            <IconZoomOut className={styles.zoomOutIcon} />
          </button>
        </div>
      )}

      {isMeasureActive && (
        <MapMeasureBar
          mode={measureMode}
          isValidated={isMeasureValidated}
          summary={measureSummary}
          canUndo={canUndoMeasure}
          canValidate={canValidateMeasure}
          onModeChange={setMeasureMode}
          onUndo={undoMeasure}
          onValidate={validateMeasure}
          onClose={closeMeasure}
        />
      )}

      <div ref={tabbarRef}>
        <BottomTabbar
          onTabClick={handleTabClick}
          highlightedTab={getHighlightedTab()}
          activeTab={isFastReportFlowActive ? "signalementRapide" : isLayersPanelOpen ? "couches" : null}
          disabled={isOfflineZoneEditorOpen}
          requestCreate={draftReportsLimit.requestCreate}
        />
      </div>

      <LayersPanelFlow
        isOpen={isLayersPanelOpen}
        onClose={() => setIsLayersPanelOpen(false)}
        initialLayerGroupId={initialLayerGroupId}
        initialLayerGroupRequestKey={initialLayerGroupRequestKey}
        layers={layers}
        geoportailLayers={geoportailLayers}
        vectorLayers={vectorLayers}
        groupVisibility={groupVisibility}
        groupOrder={groupOrder}
        geoportailLayerState={geoportailLayerState}
        lockedByLayerKey={lockedByLayerKey}
        signalementLayerState={signalementLayerState}
        pendingChangesCountByLayerKey={pendingChangesCountByLayerKey}
        submittingByLayerKey={submittingByLayerKey}
        isLoading={isLayersLoading}
        draftReportsCount={draftReportsCount}
        onSetLayerVisibility={setLayerVisibility}
        onSetLayerOpacity={setLayerOpacity}
        onSetLayerStyle={setLayerStyle}
        onSetGroupVisibility={setLayerGroupVisibility}
        onSetGroupOrder={setLayerGroupOrder}
        onSetGroupLayerOrder={setGroupLayerOrder}
        onLoadRemoteWmsLayers={loadRemoteWmsLayers}
        onAddUserWmsLayer={addUserWmsLayer}
        onRemoveUserWmsLayer={removeUserWmsLayer}
        onEditLayer={handleEditLayer}
        onSendLayerDirectContributions={sendLayerDirectContributions}
        onResetLayerDirectContributions={resetLayerDirectContributions}
        onToggleLayerDirectContributionLock={setLayerDirectContributionLock}
      />

      <DirectContributionMapOverlay
        isOpen={isDirectContributionSessionActive && directContributionFeatureFormState === null}
        isBehind={isSearchOpen || isLayersPanelOpen}
        items={directContributionToolbarItems}
        statusText={directContributionToolbarStatusText}
        measureText={directContributionToolbarMeasureText}
        onItemClick={triggerDirectContributionToolbarAction}
        onClose={closeDirectContributionSession}
      />

      <DirectContributionFeatureFormPage
        isOpen={directContributionFeatureFormState !== null}
        mode={directContributionFeatureFormState?.mode ?? 'edit'}
        table={directContributionFeatureFormState?.table ?? null}
        feature={directContributionFeatureFormState?.feature ?? null}
        onSave={saveDirectContributionFeatureAttributes}
        onCancel={cancelDirectContributionFeatureForm}
      />

      <DirectContributionFeatureDetailsPage
        isOpen={consultedFeatureCandidate !== null}
        candidate={consultedFeatureCandidate}
        canEdit={consultedFeatureCanEdit}
        onEdit={handleEditConsultedFeature}
        onReport={handleReportConsultedFeature}
        onBack={
          consultationChoiceCandidates.length > 1
            ? goBackFromConsultedFeatureDetails
            : undefined
        }
        onClose={closeConsultedFeatureDetails}
      />

      <ReportDetailsPage
        isOpen={selectedLocalReport !== null}
        report={selectedLocalReport}
        onBack={handleReportDetailsBack}
        onClose={handleReportDetailsClose}
        onDraftSentOrDeleted={handleReportDetailsClose}
        map={map}
        vectorLayers={vectorLayers}
        onSearchPanelVisibilityChange={setIsSearchOpen}
        onMapPickerActiveChange={setIsReportMapPickerActive}
        onTraceDirectionActiveChange={setIsTraceDirectionActive}
      />

      <FeatureChoiceAlert
        isOpen={isDirectContributionFeatureChoiceOpen || isConsultationFeatureChoiceOpen}
        title={
          hasConsultationReportCandidates
            ? t('layers.directContribution.objectChoice.titleWithReports')
            : t('layers.directContribution.objectChoice.title')
        }
        subtitle={
          hasConsultationReportCandidates
            ? t('layers.directContribution.objectChoice.subtitleWithReports', {
              count: activeFeatureChoiceCandidates.length,
            })
            : t('layers.directContribution.objectChoice.subtitle', {
              count: activeFeatureChoiceCandidates.length,
            })
        }
        cancelLabel={t('layers.directContribution.objectChoice.actions.cancel')}
        candidates={activeFeatureChoiceCandidates}
        onSelectCandidate={handleSelectFeatureCandidate}
        onClose={handleCloseFeatureChoice}
      />

      <FeatureChoiceAlert
        isOpen={isLocalReportChoiceOpen}
        title={t('reports.mapChoice.title')}
        subtitle={t('reports.mapChoice.subtitle', {
          count: localReportCandidates.length,
        })}
        cancelLabel={t('common.cancel')}
        candidates={localReportCandidates}
        onSelectCandidate={selectLocalReportCandidate}
        onClose={closeLocalReportChoice}
      />

      <DirectContributionConflictAlert
        key={
          activeConflict
            ? `${activeConflict.layerKey}-${activeConflict.conflicts
              .map((conflict) => conflict.key)
              .join('-')}`
            : 'direct-contribution-conflict'
        }
        isOpen={activeConflict !== null}
        conflict={activeConflict}
        onClose={clearActiveConflict}
        onConfirmResolutions={confirmConflictResolutions}
      />

      <DraftReportsLimitAlerts {...draftReportsLimit} />

      <ActionSheet
        isOpen={longPressMapAction !== null}
        onClose={handleCloseLongPressMapAction}
        title={t('home.mapLongPressAction.title')}
        buttons={[
          {
            label: t('home.mapLongPressAction.createReport'),
            onClick: handleCreateReportFromLongPress,
          },
          {
            label: t('home.mapLongPressAction.goTo'),
            onClick: () => void handleOpenLongPressInMapApp(),
            variant: 'outline',
          },
        ]}
      />

      <Alert
        isOpen={pendingMapWorkChoice !== null}
        onClose={handleCloseMapWorkChoice}
        title={t('home.mapWorkChoice.title')}
        buttons={[
          {
            label: t('home.mapWorkChoice.guichet'),
            onClick: handleChooseGuichetWork,
          },
          {
            label: t('home.mapWorkChoice.traces'),
            onClick: handleChooseTraceWork,
            variant: 'outline',
          },
        ]}
      />

      <Alert
        isOpen={selectedGpsSketch !== null}
        onClose={clearGpsSketchSelection}
        title={t('home.gpsSketch.selectionTitle')}
        subtitle={t('home.gpsSketch.selectionSubtitle', {
          count: gpsSketchPointCount,
          distance: gpsSketchDistanceMeters,
        })}
        buttons={[
          {
            label: t('home.gpsSketch.createReport'),
            onClick: createReportFromSketch,
          },
          {
            label: t('home.gpsSketch.exportGpx'),
            onClick: () => void exportSketchAsGpx(),
            variant: 'outline',
            loading: isGpsSketchExporting,
          },
        ]}
      />

      <OnboardingModal
        isOpen={shouldShowOnboarding}
        isTourMode={isTourMode}
        currentStep={currentStep}
        currentStepIndex={currentStepIndex}
        totalSteps={totalSteps}
        onStartTour={startTour}
        onSkip={skipOnboarding}
        onNext={nextStep}
        onPrevious={previousStep}
        onClose={closeOnboarding}
      />

      <FastReportThemePicker
        isOpen={fastReportFlow.isThemePickerOpen}
        themes={fastReportThemes}
        onSelectTheme={fastReportFlow.openGps}
        otherThemes={nonFastReportThemes}
        onClose={fastReportFlow.closeThemePicker}
      />

      {map && fastReportFlow.selectedTheme && (
        <FastReportGpsOverlay
          isOpen={fastReportFlow.isGpsOpen}
          map={map}
          theme={fastReportFlow.selectedTheme}
          onClose={fastReportFlow.closeGps}
          onChooseTheme={fastReportFlow.chooseAnotherTheme}
        />
      )}

      {map && gnssReportTemplate && (
        <FastReportGpsOverlay
          isOpen
          map={map}
          reportTemplate={gnssReportTemplate}
          onClose={handleCloseGnssReport}
          onChooseTheme={() => setIsGnssThemePickerOpen(true)}
        />
      )}

      <FastReportThemePicker
        isOpen={isGnssThemePickerOpen}
        title={t('reports.fastReport.themePicker.gnssTitle')}
        subtitle={t('reports.fastReport.themePicker.gnssSubtitle')}
        themes={gnssReportThemes}
        onSelectTheme={handleSelectGnssReportTheme}
        onClose={() => setIsGnssThemePickerOpen(false)}
      />

      {/* Overlay pages stay mounted through the close animation. */}
      {displayedOverlay === '/my-informations' && (
        <MyInformationsPage
          isOpen={activeOverlay === '/my-informations'}
          onClose={handleCloseOverlay}
        />
      )}
      {displayedOverlay === '/settings' && (
        <SettingsPage
          isOpen={activeOverlay === '/settings'}
          onClose={handleCloseOverlay}
          onLayerPreferencesImported={async () => {
            await Promise.all([refetchLayers(), refreshOffline()]);
          }}
        />
      )}
      {displayedOverlay === '/logout-verification' && (
        <LogoutPage
          isOpen={activeOverlay === '/logout-verification'}
          onClose={handleCloseOverlay}
          handleLogout={handleLogout}
        />
      )}
      {displayedOverlay === '/group-reports' && (
        <GroupReportsPage
          isOpen={activeOverlay === '/group-reports'}
          onClose={handleCloseOverlay}
          map={map}
          vectorLayers={vectorLayers}
          onSearchPanelVisibilityChange={setIsSearchOpen}
          onMapPickerActiveChange={setIsReportMapPickerActive}
          onTraceDirectionActiveChange={setIsTraceDirectionActive}
        />
      )}
      {displayedOverlay === '/my-reports' && (
        <MyReportsPage
          isOpen={activeOverlay === '/my-reports'}
          onClose={handleCloseOverlay}
          map={map}
          vectorLayers={vectorLayers}
          onSearchPanelVisibilityChange={setIsSearchOpen}
          onMapPickerActiveChange={setIsReportMapPickerActive}
          onTraceDirectionActiveChange={setIsTraceDirectionActive}
        />
      )}
      {displayedOverlay === '/new-report-choice' && (
        <NewReportPage
          isOpen={activeOverlay === '/new-report-choice'}
          onClose={handleCloseOverlay}
          onSelectStandard={handleNewReportStandard}
          onSelectTrace={handleNewReportTrace}
        />
      )}
      {displayedOverlay === '/create-or-edit-report' && (
        <CreateOrEditReportPage
          isOpen={activeOverlay === '/create-or-edit-report'}
          onClose={handleCloseOverlay}
          mode="create"
          reportType={newReportType}
          initialPosition={newReportInitialPosition}
          initialObjects={newReportInitialObjects}
          initialSketches={newReportInitialSketches}
          preselectFirstTheme={isNewReportThemePreselected}
          initialComment={isNewReportGnssDraftSetup ? activeCommunity?.default_comment ?? '' : ''}
          isGnssDraftSetup={isNewReportGnssDraftSetup}
          onStartGnssRecording={handleStartGnssReportRecording}
          onBack={isNewReportGnssDraftSetup ? handleBackToNewReportChoice : undefined}
          map={map}
          vectorLayers={vectorLayers}
          onSearchPanelVisibilityChange={setIsSearchOpen}
          onMapPickerActiveChange={setIsReportMapPickerActive}
          onTraceDirectionActiveChange={setIsTraceDirectionActive}
        />
      )}
      {displayedOverlay === '/my-communities' && (
        <MyCommunitiesSelectionPage
          isOpen={activeOverlay === '/my-communities'}
          onClose={handleCloseOverlay}
          onConfirmCommunityChange={handleConfirmCommunityChange}
        />
      )}
      {displayedOverlay === '/offline' && (
        <OfflineManagementPage
          key={offlineOverlayKey}
          isOpen={activeOverlay === '/offline'}
          onClose={handleCloseOverlay}
          map={map}
          vectorLayers={vectorLayers}
          pendingChangesCountByLayerKey={pendingChangesCountByLayerKey}
          onSetLayerVisibility={setLayerVisibility}
          onCenterOnUserLocation={() => centerOnUserLocation(undefined, CENTER_LOCATION_ORIGIN.OFFLINE_MODE)}
          onZoneEditorOpenChange={setIsOfflineZoneEditorOpen}
          isLocating={isLocating}
        />
      )}
      {displayedOverlay === '/about-community' && (
        <AboutCommunityPage
          isOpen={activeOverlay === '/about-community'}
          onClose={handleCloseOverlay}
          layers={vectorLayers}
        />
      )}
      {displayedOverlay === '/about' && (
        <AboutPage
          isOpen={activeOverlay === '/about'}
          onClose={handleCloseOverlay}
        />
      )}
      {displayedOverlay === '/help' && (
        <HelpPage
          isOpen={activeOverlay === '/help'}
          onClose={handleCloseOverlay}
        />
      )}
      {displayedOverlay === '/about-reports' && (
        <AboutReportsPage
          isOpen={activeOverlay === '/about-reports'}
          onClose={handleCloseOverlay}
        />
      )}
      <HomeLoadingOverlay isVisible={isHomeLoadingOverlayVisible} />
    </div>
  );
}
