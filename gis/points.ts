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
