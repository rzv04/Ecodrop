/**
 * Waste categories accepted by EcoDrop collection points.
 * The ids are the values stored in Firebase (`wasteTypes` array of a point).
 */
export type WasteType =
  | 'plastic'
  | 'hartie'
  | 'sticla'
  | 'metal'
  | 'electronice'
  | 'baterii'
  | 'ulei'
  | 'textile'
  | 'ambalaje_sgr';

export interface WasteTypeInfo {
  id: WasteType;
  label: string;
  description: string;
  icon: string;
}

export const WASTE_TYPES: readonly WasteTypeInfo[] = [
  { id: 'ambalaje_sgr', label: 'Ambalaje SGR', description: 'PET, doze și sticle cu garanție', icon: '♻️' },
  { id: 'plastic', label: 'Plastic', description: 'Ambalaje din plastic', icon: '🧴' },
  { id: 'hartie', label: 'Hârtie și carton', description: 'Ziare, cutii, carton', icon: '📦' },
  { id: 'sticla', label: 'Sticlă', description: 'Borcane și sticle fără garanție', icon: '🍾' },
  { id: 'metal', label: 'Metal', description: 'Conserve, capace, folie de aluminiu', icon: '🥫' },
  { id: 'electronice', label: 'Electronice (DEEE)', description: 'Electrocasnice, IT, telefoane', icon: '🔌' },
  { id: 'baterii', label: 'Baterii', description: 'Baterii și acumulatori uzați', icon: '🔋' },
  { id: 'ulei', label: 'Ulei uzat', description: 'Ulei alimentar folosit', icon: '🛢️' },
  { id: 'textile', label: 'Textile', description: 'Haine, încălțăminte, materiale', icon: '👕' },
];

export const WASTE_TYPE_BY_ID: Record<WasteType, WasteTypeInfo> = Object.fromEntries(
  WASTE_TYPES.map((t) => [t.id, t]),
) as Record<WasteType, WasteTypeInfo>;
