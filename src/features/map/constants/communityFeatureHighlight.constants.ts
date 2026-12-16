import { Circle as CircleStyle, Stroke, Style } from 'ol/style';

export const COMMUNITY_FEATURE_HIGHLIGHT_LAYER_NAME = 'CommunityFeatureHighlight';
export const COMMUNITY_FEATURE_HIGHLIGHT_LAYER_TITLE = "Mise en évidence de l'objet";

// Style de la mise en évidence de l'objet consulté : un halo blanc, puis un trait orange, sans remplissage.
// Une surface n'est soulignée que par son contour, et un point par un anneau autour de son symbole.
export const COMMUNITY_FEATURE_HIGHLIGHT_STYLE = [
  new Style({
    stroke: new Stroke({
      color: 'rgba(255, 255, 255, 0.95)',
      width: 9,
      lineCap: 'round',
      lineJoin: 'round',
    }),
    image: new CircleStyle({
      radius: 16,
      stroke: new Stroke({
        color: 'rgba(255, 255, 255, 0.95)',
        width: 7,
      }),
    }),
  }),
  new Style({
    stroke: new Stroke({
      color: '#ff9d00',
      width: 4,
      lineCap: 'round',
      lineJoin: 'round',
    }),
    image: new CircleStyle({
      radius: 16,
      stroke: new Stroke({
        color: '#ff9d00',
        width: 3,
      }),
    }),
  }),
];
