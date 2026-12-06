import { Component } from '@angular/core';
import { FilterPanel } from './filter-panel/filter-panel';
import { MapLegend } from './map-legend/map-legend';
import { MapView } from './map-view/map-view';

/**
 * Main page, built around the interactive map: waste type panel,
 * map, legend, "locate me" and "nearest available point" buttons.
 */
@Component({
  selector: 'app-home',
  imports: [FilterPanel, MapLegend, MapView],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home {}
