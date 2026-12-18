import sgrPoints from '../sgr_points.json';

export const wasteLabels = {
  plastic: 'Plastic',
  glass: 'Sticlă',
  paper: 'Hârtie',
  metal: 'Metal',
  electronics: 'Electronice',
  batteries: 'Baterii',
  oil: 'Ulei alimentar uzat',
  textiles: 'Textile',
  sgr: 'Ambalaje SGR',
};

export type Waste = keyof typeof wasteLabels;

export interface RecyclingPoint {
  id: number;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  type: 'recyclingCenter' | 'collectionContainer' | 'sgr';
  acceptedWaste: Waste[];
  openingHours?: string;
  sourceId: string;
  collectionMethod: string;
  status?: 'functional' | 'full' | 'outOfOrder';
}

const collectionMethods: Record<string, string> = {
  RVM: 'Automat (RVM)',
  Manual: 'Preluare manuală',
};

export const points: RecyclingPoint[] = sgrPoints.map((point, index) => ({
  id: index + 1,
  sourceId: point.id,
  name: point.name,
  address: [point.address, point.locality].join(', '),
  latitude: point.lat,
  longitude: point.lng,
  type: 'sgr',
  acceptedWaste: ['sgr'],
  collectionMethod: collectionMethods[point.type] ?? 'Nespecificată',
}));

export function isEligible(point: RecyclingPoint): boolean {
  return point.type !== 'sgr' || (point.status !== 'full' && point.status !== 'outOfOrder');
}

export function nearestPoint(
  latitude: number,
  longitude: number,
  candidates: RecyclingPoint[],
): RecyclingPoint | undefined {
  const radians = Math.PI / 180;
  const originLatitude = latitude * radians;
  let nearest: RecyclingPoint | undefined;
  let smallestHaversine = Infinity;

  for (const point of candidates) {
    const deltaLatitude = (point.latitude - latitude) * radians;
    const deltaLongitude = (point.longitude - longitude) * radians;
    const haversine =
      Math.sin(deltaLatitude / 2) ** 2 +
      Math.cos(originLatitude) *
        Math.cos(point.latitude * radians) *
        Math.sin(deltaLongitude / 2) ** 2;
    if (haversine < smallestHaversine) {
      nearest = point;
      smallestHaversine = haversine;
    }
  }

  return nearest;
}
