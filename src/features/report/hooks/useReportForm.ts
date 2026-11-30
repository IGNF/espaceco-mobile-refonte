import { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import type Feature from 'ol/Feature';
import type Geometry from 'ol/geom/Geometry';

import type { Position } from '@/platform/device/geolocation';

import { ReportStatus, type Report, type ReportPhoto } from '@ign/mobile-core';

import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Capacitor } from '@capacitor/core';

import { useAuth } from '@/features/auth/hooks/useAuth';
import {
  buildReportObjectKey,
  getReportFeatureKind,
  getReportObjectKey,
  getReportObjectLayerName,
  setReportFeatureKind,
} from '@/features/report/utils/reportObjects';
import { getReportSyncState, setReportSyncState } from '@/features/report/utils/reportSyncState';
import {
  buildDefaultReportAttributeValues,
  extractAvailableReportThemes,
} from '@/features/report/utils/reportAttributes';
import { useCommunity } from '@/features/community/hooks/useCommunity';

import { ReportStorageAdapter } from '@/infra/storage';

import type { CommunityThemeConfig, CommunityThemeAttribute } from '@/domain/community/models';
import type { AppReport, ReportType } from '@/domain/report/models';

import { MAX_REPORT_PHOTOS } from '@/shared/constants/report';

import { useSubmitReport } from './useSubmitReport';

export type ReportFormMode = 'create' | 'edit';

export interface UseReportFormOptions {
  mode: ReportFormMode;
  report?: AppReport | null;
  position: Position | null;
  isOpen?: boolean;
  reportType?: ReportType;
  preselectFirstTheme?: boolean;
  initialComment?: string;
  /** Objects injected by map workflows before the report form opens. */
  initialObjects?: Feature<Geometry>[];
  /** Sketches injected by map workflows before the report form opens. */
  initialSketches?: Feature<Geometry>[];
}

export interface UseReportFormReturn {
  reportType: ReportType;
  themes: CommunityThemeConfig[];
  currentAttributes: CommunityThemeAttribute[];
  selectedTheme: string;
  selectedThemeValue: string;
  comment: string;
  photos: ReportPhoto[];
  objects: Feature<Geometry>[];
  sketches: Feature<Geometry>[];
  photoLimit: number;
  attributeValues: Record<string, string>;
  errors: Record<string, string | undefined>;
  isDirty: boolean;
  isSaving: boolean;
  isAddingPhoto: boolean;
  submitError: Error | null;
  setSelectedTheme: (theme: string) => void;
  setComment: (comment: string) => void;
  setAttributeValue: (name: string, value: string) => void;
  addPhoto: () => Promise<void>;
  removePhoto: (index: number) => void;
  addObject: (feature: Feature<Geometry>) => void;
  removeObject: (index: number) => void;
  addSketches: (features: Feature<Geometry>[]) => void;
  replaceSketches: (features: Feature<Geometry>[]) => void;
  removeSketch: (index: number) => void;
  validate: () => boolean;
  buildDraft: () => Report;
  saveDraft: () => Promise<Report>;
  submit: () => Promise<boolean>;
}

const EMPTY_INITIAL_SKETCHES: Feature<Geometry>[] = [];
const EMPTY_INITIAL_OBJECTS: Feature<Geometry>[] = [];

function getThemeOptionValue(themeConfig: CommunityThemeConfig): string {
  return `${themeConfig.communityId ?? 0}:${themeConfig.theme}`;
}

function mapReportAttributesToFormValues(attributes?: Record<string, any>): Record<string, string> {
  if (!attributes) return {};
  return Object.fromEntries(
    Object.entries(attributes)
      .filter(([key]) => key !== 'themeName')
      .map(([key, value]) => [key, String(value ?? '')])
  );
}

interface SplitReportFeaturesResult {
  objects: Feature<Geometry>[];
  sketches: Feature<Geometry>[];
}

function isFeatureLike(value: unknown): value is Feature<Geometry> {
  if (!value || typeof value !== 'object') return false;

  const candidate = value as {
    get?: unknown;
    getGeometry?: unknown;
    clone?: unknown;
  };

  return typeof candidate.get === 'function' &&
    typeof candidate.getGeometry === 'function' &&
    typeof candidate.clone === 'function';
}

function splitReportFeatures(features?: Feature<Geometry>[]): SplitReportFeaturesResult {
  if (!features || features.length === 0) {
    return { objects: [], sketches: [] };
  }

  const objects: Feature<Geometry>[] = [];
  const sketches: Feature<Geometry>[] = [];

  for (const feature of features) {
    if (!isFeatureLike(feature)) continue;

    const featureKind = getReportFeatureKind(feature);
    if (featureKind === 'object') {
      objects.push(feature);
      continue;
    }
    if (featureKind === 'sketch') {
      sketches.push(feature);
      continue;
    }

    if (getReportObjectKey(feature)) {
      setReportFeatureKind(feature, 'object');
      objects.push(feature);
      continue;
    }

    // Legacy fallback:
    // - selected map objects usually have a stable feature id or layer metadata
    // - user sketches typically have neither
    const hasLegacyObjectHints = feature.getId() !== undefined && feature.getId() !== null ||
      Boolean(getReportObjectLayerName(feature));

    if (hasLegacyObjectHints) {
      setReportFeatureKind(feature, 'object');
      objects.push(feature);
      continue;
    }

    setReportFeatureKind(feature, 'sketch');
    sketches.push(feature);
  }

  return { objects, sketches };
}

const reportStorage = new ReportStorageAdapter();

export function useReportForm({
  mode,
  report,
  position,
  isOpen,
  reportType,
  preselectFirstTheme = false,
  initialComment = '',
  initialObjects = EMPTY_INITIAL_OBJECTS,
  initialSketches = EMPTY_INITIAL_SKETCHES,
}: UseReportFormOptions): UseReportFormReturn {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { activeCommunity } = useCommunity();

  const themes = useMemo(
    () => extractAvailableReportThemes(user?.communities_member, activeCommunity?.id, user?.shared_themes),
    [user?.communities_member, activeCommunity?.id, user?.shared_themes]
  );
  const resolvedReportType: ReportType = reportType ?? 'standard';
  const initialTheme = mode === 'create' && preselectFirstTheme
    ? themes[0]?.theme ?? ''
    : '';
  const initialThemeCommunityId = initialTheme
    ? themes[0]?.communityId ?? activeCommunity?.id
    : undefined;
  const initialAttributeValues = initialTheme
    ? buildDefaultReportAttributeValues(themes[0]?.attributes ?? [])
    : {};

  const [selectedTheme, setSelectedThemeRaw] = useState<string>(initialTheme);
  const [selectedThemeCommunityId, setSelectedThemeCommunityId] = useState<number | undefined>(initialThemeCommunityId);
  const [attributeValues, setAttributeValues] = useState<Record<string, string>>(initialAttributeValues);
  const [comment, setComment] = useState<string>(mode === 'create' ? initialComment : report?.comment ?? '');
  const [photos, setPhotos] = useState<ReportPhoto[]>(report?.photos ?? []);
  const [objects, setObjects] = useState<Feature<Geometry>[]>(() => {
    if (mode === 'create' && initialObjects.length > 0) {
      return splitReportFeatures(initialObjects).objects;
    }

    return splitReportFeatures(report?.features).objects;
  });
  const [sketches, setSketches] = useState<Feature<Geometry>[]>(() => {
    if (mode === 'create' && initialSketches.length > 0) {
      return splitReportFeatures(initialSketches).sketches;
    }

    return splitReportFeatures(report?.features).sketches;
  });
  const [reportId, setReportId] = useState<number>(() => report?.id ?? Date.now());
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isAddingPhoto, setIsAddingPhoto] = useState(false);

  const resetFormState = useCallback((nextReport?: AppReport | null) => {
    if (mode === 'edit' && nextReport) {
      setReportId(nextReport.id);
      setSelectedThemeRaw(nextReport.attributes?.themeName ? String(nextReport.attributes.themeName) : '');
      setSelectedThemeCommunityId(nextReport.communityId);
      setAttributeValues(mapReportAttributesToFormValues(nextReport.attributes));
      setComment(nextReport.comment ?? '');
      setPhotos(nextReport.photos ?? []);
      const { objects: nextObjects, sketches: nextSketches } = splitReportFeatures(nextReport.features);
      setObjects(nextObjects);
      setSketches(nextSketches);
    } else {
      setReportId(Date.now());
      const nextTheme = preselectFirstTheme
        ? themes[0]?.theme ?? ''
        : '';
      setSelectedThemeRaw(nextTheme);
      setSelectedThemeCommunityId(nextTheme ? themes[0]?.communityId ?? activeCommunity?.id : undefined);
      setAttributeValues(nextTheme ? buildDefaultReportAttributeValues(themes[0]?.attributes ?? []) : {});
      setComment(initialComment);
      setPhotos([]);
      setObjects(splitReportFeatures(initialObjects).objects);
      setSketches(splitReportFeatures(initialSketches).sketches);
    }
    setErrors({});
    setIsDirty(false);
  }, [activeCommunity?.id, initialComment, initialObjects, initialSketches, mode, preselectFirstTheme, themes]);

  // Reset form state when the report prop changes (e.g. opening a different draft)
  const previousReportRef = useRef(report);
  useEffect(() => {
    if (report === previousReportRef.current) return;
    previousReportRef.current = report;
    resetFormState(report);
  }, [report, resetFormState]);

  // Initialize form when page opens (component stays mounted between sessions)
  const wasOpenRef = useRef(Boolean(isOpen));
  useEffect(() => {
    const wasOpen = wasOpenRef.current;

    if (isOpen && !wasOpen) {
      resetFormState(report);
    }

    wasOpenRef.current = Boolean(isOpen);
  }, [isOpen, report, resetFormState]);

  const currentThemeConfig = useMemo(
    () => themes.find(t => t.theme === selectedTheme && t.communityId === selectedThemeCommunityId),
    [themes, selectedTheme, selectedThemeCommunityId]
  );

  const selectedThemeValue = currentThemeConfig ? getThemeOptionValue(currentThemeConfig) : '';

  const currentAttributes = useMemo(
    () => currentThemeConfig?.attributes ?? [],
    [currentThemeConfig]
  );

  const setSelectedTheme = useCallback((themeValue: string) => {
    const config = themes.find(t => getThemeOptionValue(t) === themeValue);
    const theme = config?.theme ?? '';
    setSelectedThemeRaw(theme);
    setSelectedThemeCommunityId(config?.communityId);
    setIsDirty(true);
    // Reset attribute values to defaults for the new theme
    if (config) {
      setAttributeValues(buildDefaultReportAttributeValues(config.attributes));
    } else {
      setAttributeValues({});
    }
    // Clear theme error
    setErrors(prev => ({ ...prev, theme: undefined }));
  }, [themes]);

  const setAttributeValue = useCallback((name: string, value: string) => {
    setAttributeValues(prev => ({ ...prev, [name]: value }));
    setIsDirty(true);
    // Clear field error
    setErrors(prev => ({ ...prev, [name]: undefined }));
  }, []);

  const handleSetComment = useCallback((value: string) => {
    setComment(value);
    setIsDirty(true);
  }, []);

  const addPhoto = useCallback(async () => {
    if (isAddingPhoto) return;
    if (photos.length >= MAX_REPORT_PHOTOS) return;

    setIsAddingPhoto(true);
    try {
      const isWebPlatform = Capacitor.getPlatform() === 'web';
      const capturedPhoto = await Camera.getPhoto({
        source: isWebPlatform ? CameraSource.Photos : CameraSource.Prompt,
        resultType: CameraResultType.DataUrl,
        quality: 85,
        webUseInput: true,
        promptLabelPhoto: t('reports.createOrEdit.form.photoPromptFromAlbum'),
        promptLabelPicture: t('reports.createOrEdit.form.photoPromptTakePicture'),
      });

      if (!capturedPhoto.dataUrl) return;
      const blob = await fetch(capturedPhoto.dataUrl).then(response => response.blob());
      const photoPath = await reportStorage.savePhotoBlob(reportId, Date.now(), blob);

      setPhotos(prev => [
        ...prev,
        {
          localPath: photoPath,
          thumbnail: capturedPhoto.dataUrl ?? undefined,
          uploaded: false,
        },
      ]);
      setIsDirty(true);
    } catch (error) {
      // Ignore user-cancelled camera/gallery actions.
      if (error instanceof Error && /cancel/i.test(error.message)) {
        return;
      }
      console.error('Failed to add report photo', error);
    } finally {
      setIsAddingPhoto(false);
    }
  }, [isAddingPhoto, photos.length, reportId, t]);

  const removePhoto = useCallback((index: number) => {
    setPhotos(prev => prev.filter((_, itemIndex) => itemIndex !== index));
    setIsDirty(true);
  }, []);

  const getObjectUniqueKey = useCallback((feature: Feature<Geometry>): string => {
    const layerName = getReportObjectLayerName(feature) ?? 'layer';
    return buildReportObjectKey(feature, layerName);
  }, []);

  const addObject = useCallback((feature: Feature<Geometry>) => {
    const featureForForm = feature.clone();
    const featureId = feature.getId();
    if (featureId !== undefined) {
      featureForForm.setId(featureId);
    }
    setReportFeatureKind(featureForForm, 'object');

    const nextObjectKey = getObjectUniqueKey(featureForForm);
    let hasAdded = false;

    setObjects(prev => {
      const duplicate = prev.some((existingFeature) => {
        return getObjectUniqueKey(existingFeature) === nextObjectKey;
      });

      if (duplicate) return prev;

      hasAdded = true;
      return [...prev, featureForForm];
    });

    if (hasAdded) {
      setIsDirty(true);
    }
  }, [getObjectUniqueKey]);

  const removeObject = useCallback((index: number) => {
    let hasRemoved = false;

    setObjects(prev => {
      if (index < 0 || index >= prev.length) return prev;
      hasRemoved = true;
      return prev.filter((_, itemIndex) => itemIndex !== index);
    });

    if (hasRemoved) {
      setIsDirty(true);
    }
  }, []);

  const addSketches = useCallback((features: Feature<Geometry>[]) => {
    const nextFeatures = features.filter(isFeatureLike);
    if (nextFeatures.length === 0) return;

    for (const feature of nextFeatures) {
      setReportFeatureKind(feature, 'sketch');
    }

    setSketches(prev => [
      ...prev,
      ...nextFeatures,
    ]);
    setErrors(prev => ({ ...prev, trace: undefined }));
    setIsDirty(true);
  }, []);

  const replaceSketches = useCallback((features: Feature<Geometry>[]) => {
    const nextFeatures = features.filter(isFeatureLike);

    for (const feature of nextFeatures) {
      setReportFeatureKind(feature, 'sketch');
    }

    setSketches(nextFeatures);
    setErrors(prev => ({ ...prev, trace: undefined }));
    setIsDirty(true);
  }, []);

  const removeSketch = useCallback((index: number) => {
    let hasRemoved = false;

    setSketches(prev => {
      if (index < 0 || index >= prev.length) return prev;
      hasRemoved = true;
      return prev.filter((_, itemIndex) => itemIndex !== index);
    });

    if (hasRemoved) {
      setIsDirty(true);
    }
  }, []);

  const validate = useCallback((): boolean => {
    const newErrors: Record<string, string | undefined> = {};
    let valid = true;

    if (!position) {
      valid = false;
    }

    // Theme is required
    if (!selectedTheme) {
      newErrors.theme = t('reports.createOrEdit.form.validation.themeRequired');
      valid = false;
    }

    // Validate mandatory attributes
    for (const attr of currentAttributes) {
      if (!attr.mandatory) continue;
      const value = attributeValues[attr.name] ?? '';
      if (!value.trim()) {
        newErrors[attr.name] = t('reports.createOrEdit.form.validation.fieldRequired');
        valid = false;
        continue;
      }

      if (attr.type === 'integer' && !/^-?\d+$/.test(value)) {
        newErrors[attr.name] = t('reports.createOrEdit.form.validation.invalidInteger');
        valid = false;
      }
      if (attr.type === 'double' && !/^-?\d+(\.\d+)?$/.test(value)) {
        newErrors[attr.name] = t('reports.createOrEdit.form.validation.invalidDecimal');
        valid = false;
      }
    }

    setErrors(newErrors);
    return valid;
  }, [attributeValues, currentAttributes, position, selectedTheme, t]);

  const buildReport = useCallback((status: ReportStatus): Report => {
    if (!position) {
      throw new Error('Missing report position');
    }

    const lon = position.coords.longitude;
    const lat = position.coords.latitude;

    return {
      id: reportId,
      communityId: currentThemeConfig?.communityId ?? activeCommunity?.id ?? report?.communityId ?? 0,
      themeId: report?.themeId ?? 0,
      geometry: `POINT(${lon} ${lat})`,
      comment,
      attributes: { ...attributeValues, themeName: selectedTheme },
      status,
      createdAt: report?.createdAt ?? new Date(),
      modifiedAt: new Date(),
      photos,
      features: [...objects, ...sketches],
    };
  }, [
    position,
    reportId,
    activeCommunity,
    currentThemeConfig,
    report?.communityId,
    report?.themeId,
    report?.createdAt,
    comment,
    attributeValues,
    selectedTheme,
    photos,
    objects,
    sketches,
  ]);

  const { submitReport: apiSubmit, isSubmitting, error: submitError, clearError } = useSubmitReport();

  // Use refs to guarantee data stability
  const buildReportRef = useRef(buildReport);
  const validateRef = useRef(validate);
  useEffect(() => {
    buildReportRef.current = buildReport;
    validateRef.current = validate;
  }, [buildReport, validate]);

  const saveDraft = useCallback(async () => {
    setIsSaving(true);
    try {
      const draft = buildReportRef.current(ReportStatus.Draft);
      await reportStorage.saveReport(draft);
      setIsDirty(false);
      return draft;
    } finally {
      setIsSaving(false);
    }
  }, []);

  const buildDraft = useCallback(() => {
    return buildReportRef.current(ReportStatus.Draft);
  }, []);

  const submitForm = useCallback(async (): Promise<boolean> => {
    if (!validateRef.current()) return false;
    clearError();
    setIsSaving(true);
    try {
      const submitted = buildReportRef.current(ReportStatus.Submit);
      const storedReport = await reportStorage.getReport(submitted.id);
      const storedSyncState = storedReport ? getReportSyncState(storedReport) : {};
      const reportToSubmit = (storedSyncState.serverId || storedSyncState.photosToSend)
        ? setReportSyncState(submitted, storedSyncState)
        : submitted;

      // Save locally as fallback in case the API call fails
      await reportStorage.saveReport(reportToSubmit);

      const result = await apiSubmit(reportToSubmit);
      if (result) {
        // API succeeded — draft was already deleted by useSubmitReport
        setIsDirty(false);
        return true;
      }
      // API failed — draft is preserved in local storage
      return false;
    } finally {
      setIsSaving(false);
    }
  }, [apiSubmit, clearError]);

  return {
    reportType: resolvedReportType,
    themes,
    currentAttributes,
    selectedTheme,
    selectedThemeValue,
    comment,
    photos,
    objects,
    sketches,
    photoLimit: MAX_REPORT_PHOTOS,
    attributeValues,
    errors,
    isDirty,
    isSaving: isSaving || isSubmitting,
    isAddingPhoto,
    submitError,
    setSelectedTheme,
    setComment: handleSetComment,
    setAttributeValue,
    addPhoto,
    removePhoto,
    addObject,
    removeObject,
    addSketches,
    replaceSketches,
    removeSketch,
    validate,
    buildDraft,
    saveDraft,
    submit: submitForm,
  };
}
