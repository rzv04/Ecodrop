import Graphic from '@arcgis/core/Graphic.js';
import Point from '@arcgis/core/geometry/Point.js';
import request from '@arcgis/core/request.js';
import { solve as solveRoute } from '@arcgis/core/rest/route.js';
import type DirectionsFeatureSet from '@arcgis/core/rest/support/DirectionsFeatureSet.js';
import FeatureSet from '@arcgis/core/rest/support/FeatureSet.js';
import RouteParameters from '@arcgis/core/rest/support/RouteParameters.js';
import TravelMode from '@arcgis/core/rest/support/TravelMode.js';
import type { RecyclingPoint } from './points';

const simpleService =
  'https://route-api.arcgis.com/arcgis/rest/services/World/Route/NAServer/Route_World';

export async function loadDrivingMode(apiKey: string, signal: AbortSignal): Promise<TravelMode> {
  const { data } = await request<{ supportedTravelModes: Record<string, unknown>[] }>(
    simpleService + '/retrieveTravelModes',
    { query: { f: 'json', token: apiKey }, signal },
  );
  const travelMode = data.supportedTravelModes.find((mode) => mode['name'] === 'Driving Distance');
  if (!travelMode) {
    throw new Error('Modul Driving Distance lipsește din răspunsul ArcGIS.');
  }
  return TravelMode.fromJSON(travelMode);
}

export async function routeToPoint(
  origin: Point,
  destination: RecyclingPoint,
  apiKey: string,
  travelMode: TravelMode,
  signal: AbortSignal,
) {
  const result = await solveRoute(
    simpleService,
    new RouteParameters({
      apiKey,
      travelMode,
      accumulateAttributes: ['Kilometers'],
      outSpatialReference: origin.spatialReference,
      returnRoutes: true,
      returnDirections: true,
      directionsLanguage: 'ro',
      directionsLengthUnits: 'kilometers',
      directionsOutputType: 'instructions-only',
      stops: new FeatureSet({
        spatialReference: { wkid: 4326 },
        features: [
          new Graphic({ geometry: origin }),
          new Graphic({
            geometry: new Point({
              longitude: destination.longitude,
              latitude: destination.latitude,
            }),
          }),
        ],
      }),
    }),
    { signal, method: 'post' },
  );
  const routeResult = result.routeResults[0];
  const route = routeResult?.route;
  if (!route?.geometry) return null;
  const km = route.attributes.Total_Kilometers;
  if (typeof km !== 'number' || !Number.isFinite(km)) {
    throw new Error('ArcGIS nu a returnat distanța rutei.');
  }
  return {
    geometry: route.geometry,
    destination,
    km,
    steps: directionSteps(routeResult.directions),
  };
}

function directionSteps(directions?: DirectionsFeatureSet | null): string[] {
  return (directions?.features ?? []).flatMap(({ attributes }) => {
    const text = attributes?.text;
    return typeof text === 'string' && text.trim() ? [text.trim()] : [];
  });
}
