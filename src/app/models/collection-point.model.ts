export interface CollectionPoint {
  id?: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  currentStatus: 'functional' | 'plin' | 'defect';
  lastUpdated: Date;
}
