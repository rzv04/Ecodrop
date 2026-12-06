import { WasteType } from './waste-type.model';

/** Kind of location shown on the map. */
export type PointCategory = 'colectare_selectiva' | 'centru_reciclare' | 'aparat_sgr';

/** Operational status of an SGR (RetuRO) machine, derived from recent community reports. */
export type SgrStatus = 'functional' | 'plin' | 'defect' | 'necunoscut';

export interface CollectionPoint {
  id: string;
  name: string;
  category: PointCategory;
  wasteTypes: WasteType[];
  latitude: number;
  longitude: number;
  address: string;
  schedule?: string;
  /** Only for `aparat_sgr` points. */
  status?: SgrStatus;
  /** Timestamp (ms) of the most recent status report, if any. */
  lastReportAt?: number;
}

export interface CategoryInfo {
  id: PointCategory;
  label: string;
  color: string;
  /** Marker shape used on the map and in the legend. */
  shape: 'circle' | 'square' | 'diamond';
}

export const POINT_CATEGORIES: readonly CategoryInfo[] = [
  { id: 'colectare_selectiva', label: 'Punct de colectare selectivă', color: '#2e9e5b', shape: 'circle' },
  { id: 'centru_reciclare', label: 'Centru de reciclare', color: '#2b6cb0', shape: 'square' },
  { id: 'aparat_sgr', label: 'Aparat SGR (RetuRO)', color: '#0f9d8a', shape: 'diamond' },
];

export interface SgrStatusInfo {
  id: SgrStatus;
  label: string;
  color: string;
}

export const SGR_STATUSES: readonly SgrStatusInfo[] = [
  { id: 'functional', label: 'Funcțional', color: '#1f9d55' },
  { id: 'plin', label: 'Plin', color: '#e08a00' },
  { id: 'defect', label: 'Defect', color: '#d64545' },
  { id: 'necunoscut', label: 'Fără raportări recente', color: '#8a94a6' },
];

export const CATEGORY_BY_ID: Record<PointCategory, CategoryInfo> = Object.fromEntries(
  POINT_CATEGORIES.map((c) => [c.id, c]),
) as Record<PointCategory, CategoryInfo>;

export const SGR_STATUS_BY_ID: Record<SgrStatus, SgrStatusInfo> = Object.fromEntries(
  SGR_STATUSES.map((s) => [s.id, s]),
) as Record<SgrStatus, SgrStatusInfo>;
