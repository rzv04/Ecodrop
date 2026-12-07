import { CUSTOM_ELEMENTS_SCHEMA, Component } from '@angular/core';
import '@arcgis/map-components/components/arcgis-map';
import '@arcgis/map-components/components/arcgis-zoom';
import esriConfig from '@arcgis/core/config';
import EsriMap from '@arcgis/core/Map';
import { environment } from '../../../../environments/environment';

// An invalid key makes every ArcGIS request fail, so only set it when one is configured.
if (environment.arcgisApiKey) {
  esriConfig.apiKey = environment.arcgisApiKey;
}

/**
 * Base ArcGIS map of Bucharest.
 * TODO (T03): load the collection points from Firebase and draw them on the map.
 * TODO (T04): user geolocation. TODO (T05): routing to the nearest available point.
 */
@Component({
  selector: 'app-map-view',
  template: `
    <arcgis-map
      [map]="map"
      [center]="center"
      [zoom]="zoom"
      (arcgisViewReadyChange)="onViewReady($event)"
    >
      <arcgis-zoom slot="top-left"></arcgis-zoom>
    </arcgis-map>
  `,
  styles: `
    :host { display: block; }
    arcgis-map { width: 100%; height: 100%; }
  `,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class MapView {
  protected readonly map = new EsriMap({ basemap: 'streets-vector' });
  protected readonly center = environment.mapCenter;
  protected readonly zoom = environment.mapZoom;

  /** The <arcgis-map> element, available once the view is ready (gives access to the MapView). */
  protected mapElement?: HTMLArcgisMapElement;

  protected onViewReady(event: Event): void {
    this.mapElement = event.target as HTMLArcgisMapElement;
  }
}
