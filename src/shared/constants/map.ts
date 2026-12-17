import type { LayerGroupId, LayerGroupVisibility } from "@/features/map/types/layerGroups";

export const GEOLOCATION_DOUBLE_TAP_DELAY_MS = 300;
export const GEOLOCATION_TRACKING_RECENTER_INTERVAL_MS = 1000;
export const GEOLOCATION_LOCK_RECENTER_INTERVAL_MS = 30000;
export const GEOLOCATION_LOCK_RECENTER_ANIMATION_DURATION_MS = 1000;
export const GEOLOCATION_RECENTER_AFTER_MOVEMENT_MS = 10000;
export const GEOLOCATION_WATCH_TIMEOUT_MS = 15000;
// The first centering accepts a position the system already knows, up to this age, instead of waiting for a new GPS fix.
// Kept short because the app needs an accurate position. Only used on Android: the iOS plugin ignores maximumAge.
export const INITIAL_LOCATION_MAXIMUM_AGE_MS = 30000;

export const DEFAULT_MAP_CENTER_LON_LAT: [number, number] = [2.3522, 48.8566];
export const DEFAULT_MAP_ZOOM = 11;
export const DEFAULT_MAP_FOCUS_ZOOM = 13;
export const DEFAULT_MAP_FOCUS_ZOOM_ON_USER_LOCATION = 16;
export const DEFAULT_MAP_SEARCH_ZOOM = 16;
export const DEFAULT_MAP_SHOW_SCALELINE = true;

export const REPORT_CLUSTER_RADIUS = 22;
// OpenLayers Cluster grouping distance, also used to detect coincident reports.
export const REPORT_CLUSTER_DISTANCE = 30;
export const REPORT_CLUSTER_FIT_PADDING = [80, 48, 80, 48] as const;
// Max zoom levels applied on a single cluster click.
export const REPORT_CLUSTER_ZOOM_STEP = 2;
export const REPORT_CLUSTER_FIT_DURATION_MS = 500;

export const COMMUNITY_FEATURE_CONSULTATION_HIT_TOLERANCE = 16;

// Framing of a community layer object chosen on the map.
export const COMMUNITY_FEATURE_FRAMING_PADDING = [48, 48, 48, 48] as const;
// A small object stops at this zoom, with the streets around it, instead of the maximum zoom of the map.
export const COMMUNITY_FEATURE_FRAMING_MAX_ZOOM = 19;
export const COMMUNITY_FEATURE_FRAMING_DURATION_MS = 250;

// Finger-sized radius for picking a community layer object on a touch screen.
export const LAYER_OBJECT_HIT_TOLERANCE = 32;

export const CENTER_LOCATION_ORIGIN = {
  INITIAL: 'initial',
  SIMPLE_TAP: 'simple-tap',
  LOCKED_LOCATION: 'locked-location',
  TRACE_MODE: 'trace-mode',
  LEVE_MODE: 'leve-mode',
  OFFLINE_MODE: 'offline-mode',
} as const;

export type CenterLocationOrigin = (typeof CENTER_LOCATION_ORIGIN)[keyof typeof CENTER_LOCATION_ORIGIN];

/**
 * Geoportail API key for public services
 * @see https://geoservices.ign.fr/services-web-experts
 */
export const GEOPORTAIL_API_KEY = 'essentiels';

/**
 * Geoportail layer identifiers
 * @see https://geoservices.ign.fr/services-web-experts
 */
export const GEOPORTAIL_LAYERS = {
	MAPS: 'GEOGRAPHICALGRIDSYSTEMS.MAPS',
	PLAN_IGN: 'GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2',
	PLAN_J1: 'GEOGRAPHICALGRIDSYSTEMS.MAPS.BDUNI.J1',
	ORTHOPHOTOS: 'ORTHOIMAGERY.ORTHOPHOTOS',
} as const;

export const DEFAULT_GEOPORTAIL_LAYERS = [
	GEOPORTAIL_LAYERS.PLAN_IGN,
	GEOPORTAIL_LAYERS.ORTHOPHOTOS,
	GEOPORTAIL_LAYERS.MAPS,
] as const;

export const OFFLINE_GEOPORTAIL_LAYERS = [
	GEOPORTAIL_LAYERS.PLAN_IGN,
	GEOPORTAIL_LAYERS.PLAN_J1,
	GEOPORTAIL_LAYERS.ORTHOPHOTOS,
	GEOPORTAIL_LAYERS.MAPS,
] as const;

export const DEFAULT_GEOPORTAIL_LAYER_VISIBILITY: Record<string, boolean> = {
	[GEOPORTAIL_LAYERS.PLAN_IGN]: true,
	[GEOPORTAIL_LAYERS.ORTHOPHOTOS]: false,
	[GEOPORTAIL_LAYERS.MAPS]: false,
};

export const DEFAULT_GEOPORTAIL_LAYER_OPACITY: Record<string, number> = {
	[GEOPORTAIL_LAYERS.PLAN_IGN]: 1,
	[GEOPORTAIL_LAYERS.ORTHOPHOTOS]: 1,
	[GEOPORTAIL_LAYERS.MAPS]: 1,
};

export const GEOPORTAIL_LAYER_TITLES: Record<string, string> = {
	[GEOPORTAIL_LAYERS.MAPS]: 'Cartes IGN',
	[GEOPORTAIL_LAYERS.PLAN_IGN]: 'Plan IGN',
	[GEOPORTAIL_LAYERS.PLAN_J1]: 'Plan J+1',
	[GEOPORTAIL_LAYERS.ORTHOPHOTOS]: 'Photographies aériennes',
};

export const DEFAULT_LAYER_GROUP_VISIBILITY: LayerGroupVisibility = {
  signalements: true,
  guichet: true,
  mesCartes: true,
  geoservices: true,
};

/**
 * Order of the groups of the "Mes couches" panel, the first one on top of the map.
 * "Signalements" always stays first.
 */
export const DEFAULT_LAYER_GROUP_ORDER: LayerGroupId[] = [
  'signalements',
  'guichet',
  'mesCartes',
  'geoservices',
];

export function isDefaultGeoportailLayerName(layerName: string): boolean {
	return DEFAULT_GEOPORTAIL_LAYERS.some(
		(defaultLayerName) => defaultLayerName === layerName
	);
}

/**
 * Geoportail server configuration
 */
export const GEOPORTAIL_SERVER = 'https://data.geopf.fr/wmts';

/**
 * Layer metadata cache freshness duration (in ms).
 * Used to decide when community layers should be refreshed from API.
 */
export const LAYER_CACHE_TTL_MS = 5 * 60 * 1000;

/**
 * Layer metadata cache key prefix
 */
export const LAYER_CACHE_KEY_PREFIX = 'community-layers:';

/**
 * Maximum duration for initial app/map loading before showing an error toast.
 */
export const APP_LOADING_TIMEOUT_MS = 20 * 1000;

export const USER_LOCATION_LAYER_NAME = 'UserLocationMarker';
export const USER_LOCATION_MARKER_RADIUS = 10;
export const USER_LOCATION_MARKER_STROKE_WIDTH = 2;
export const USER_LOCATION_MARKER_Z_INDEX = Infinity;
