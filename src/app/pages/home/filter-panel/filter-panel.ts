import { Component } from '@angular/core';
import { SGR_STATUSES } from '../../../core/models/collection-point.model';
import { WASTE_TYPES } from '../../../core/models/waste-type.model';

/**
 * Panel for selecting waste types (structure only).
 * TODO (T12): keep the selection in shared state, filter the map points, reset button.
 */
@Component({
  selector: 'app-filter-panel',
  templateUrl: './filter-panel.html',
  styleUrl: './filter-panel.css',
})
export class FilterPanel {
  protected readonly wasteTypes = WASTE_TYPES;
  protected readonly sgrStatuses = SGR_STATUSES;
}
