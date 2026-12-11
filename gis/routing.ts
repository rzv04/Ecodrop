import Graphic from '@arcgis/core/Graphic.js';
import Point from '@arcgis/core/geometry/Point.js';
import request from '@arcgis/core/request.js';
import { solve } from '@arcgis/core/rest/closestFacility.js';
import { solve as solveRoute } from '@arcgis/core/rest/route.js';
import ClosestFacilityParameters from '@arcgis/core/rest/support/ClosestFacilityParameters.js';
import type DirectionsFeatureSet from '@arcgis/core/rest/support/DirectionsFeatureSet.js';
import FeatureSet from '@arcgis/core/rest/support/FeatureSet.js';
import RouteParameters from '@arcgis/core/rest/support/RouteParameters.js';
import TravelMode from '@arcgis/core/rest/support/TravelMode.js';
import type { RecyclingPoint } from './points';

const closestFacilityService =
  'https://route-api.arcgis.com/arcgis/rest/services/World/ClosestFacility/NAServer/ClosestFacility_World';

const closestFacilityRequestLimit = 100;

const simpleService =
  'https://route-api.arcgis.com/arcgis/rest/services/World/Route/NAServer/Route_World';

export async function loadDrivingMode(
  apiKey: string,
  kind: 'simple' | 'closest',
  signal: AbortSignal,
): Promise<TravelMode> {
  const { data } = await request<{ supportedTravelModes: Record<string, unknown>[] }>(
    (kind === 'simple' ? simpleService : closestFacilityService) + '/retrieveTravelModes',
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

export async function closestPoint(
  origin: Point,
  candidates: RecyclingPoint[],
  apiKey: string,
  travelMode: TravelMode,
  signal: AbortSignal,
) {
  let best: Awaited<ReturnType<typeof solveBatch>> = null;
  for (let offset = 0; offset < candidates.length; offset += closestFacilityRequestLimit) {
    signal.throwIfAborted();
    const batch = candidates.slice(offset, offset + closestFacilityRequestLimit);
    const route = await solveBatch(origin, batch, apiKey, signal, travelMode);
    if (route && (!best || route.km < best.km)) best = route;
  }
  return best;
}

async function solveBatch(
  origin: Point,
  candidates: RecyclingPoint[],
  apiKey: string,
  signal: AbortSignal,
  travelMode: TravelMode,
) {
  const result = await solve(
    closestFacilityService,
    new ClosestFacilityParameters({
      apiKey,
      travelMode,
      ignoreInvalidLocations: true,
      accumulateAttributes: ['Kilometers'],
      outSpatialReference: origin.spatialReference,
      defaultTargetFacilityCount: 1,
      travelDirection: 'to-facility',
      outputLines: 'true-shape',
      returnRoutes: true,
      returnDirections: true,
      directionsLanguage: 'ro',
      directionsLengthUnits: 'kilometers',
      directionsOutputType: 'instructions-only',
      preserveObjectID: true,
      incidents: new FeatureSet({
        spatialReference: { wkid: 4326 },
        features: [new Graphic({ geometry: origin, attributes: { ObjectID: 1 } })],
      }),
      facilities: new FeatureSet({
        spatialReference: { wkid: 4326 },
        features: candidates.map(
          (point) =>
            new Graphic({
              geometry: new Point({ longitude: point.longitude, latitude: point.latitude }),
              attributes: { ObjectID: point.id, Name: point.name },
            }),
        ),
      }),
    }),
    { signal, method: 'post' },
  );

  const route = result.routes?.features[0];
  if (!route?.geometry) return null;

  const destination = candidates.find((point) => point.id === route.attributes.FacilityID);
  const km = route.attributes.Total_Kilometers;
  if (!destination || typeof km !== 'number' || !Number.isFinite(km)) {
    throw new Error('ArcGIS nu a returnat destinația sau distanța rutei.');
  }
  return {
    geometry: route.geometry,
    destination,
    km,
    steps: directionSteps(result.directions?.[0]),
  };
}

function directionSteps(directions?: DirectionsFeatureSet | null): string[] {
  return (directions?.features ?? []).flatMap(({ attributes }) => {
    const text = attributes?.text;
    return typeof text === 'string' && text.trim() ? [text.trim()] : [];
  });
}
