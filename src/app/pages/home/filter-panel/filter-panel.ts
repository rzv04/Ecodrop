import { Component, output } from '@angular/core';
import type { RecyclingPoint, Waste } from '../../../../../gis/points';
import { SGR_STATUSES, type SgrStatus } from '../../../core/models/collection-point.model';
import { WASTE_TYPES, type WasteType } from '../../../core/models/waste-type.model';

const wasteIds: Record<WasteType, Waste> = {
  plastic: 'plastic',
  hartie: 'paper',
  sticla: 'glass',
  metal: 'metal',
  electronice: 'electronics',
  baterii: 'batteries',
  ulei: 'oil',
  textile: 'textiles',
  ambalaje_sgr: 'sgr',
};
const statusIds = { functional: 'functional', full: 'plin', outOfOrder: 'defect' } as const;

@Component({
  selector: 'app-filter-panel',
  templateUrl: './filter-panel.html',
  styleUrl: './filter-panel.css',
})
export class FilterPanel {
  protected readonly wasteTypes = WASTE_TYPES;
  protected readonly sgrStatuses = SGR_STATUSES;
  protected readonly selectedWaste = new Set(WASTE_TYPES.map((type) => type.id));
  protected readonly selectedStatuses = new Set(SGR_STATUSES.map((status) => status.id));
  readonly filtersChange = output<(point: RecyclingPoint) => boolean>();

  protected toggleWaste(id: WasteType, checked: boolean): void {
    if (checked) this.selectedWaste.add(id);
    else this.selectedWaste.delete(id);
    this.emitFilters();
  }

  protected toggleStatus(id: SgrStatus, checked: boolean): void {
    if (checked) this.selectedStatuses.add(id);
    else this.selectedStatuses.delete(id);
    this.emitFilters();
  }

  protected reset(): void {
    this.wasteTypes.forEach((type) => this.selectedWaste.add(type.id));
    this.sgrStatuses.forEach((status) => this.selectedStatuses.add(status.id));
    this.emitFilters();
  }

  private emitFilters(): void {
    const waste = new Set(Array.from(this.selectedWaste, (id) => wasteIds[id]));
    const statuses = new Set(this.selectedStatuses);
    this.filtersChange.emit(
      (point) =>
        point.acceptedWaste.some((type) => waste.has(type)) &&
        (point.type !== 'sgr' ||
          statuses.has(point.status ? statusIds[point.status] : 'necunoscut')),
    );
  }
}
