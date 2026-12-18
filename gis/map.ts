import Basemap from '@arcgis/core/Basemap.js';
import Graphic from '@arcgis/core/Graphic.js';
import Map from '@arcgis/core/Map.js';
import Point from '@arcgis/core/geometry/Point.js';
import FeatureLayer from '@arcgis/core/layers/FeatureLayer.js';
import GraphicsLayer from '@arcgis/core/layers/GraphicsLayer.js';
import CustomContent from '@arcgis/core/popup/content/CustomContent.js';
import type TravelMode from '@arcgis/core/rest/support/TravelMode.js';
import MapView from '@arcgis/core/views/MapView.js';
import {
  isEligible,
  nearestPoint,
  points as collectionPoints,
  wasteLabels,
  type Waste,
  type RecyclingPoint,
} from './points';
import { loadDrivingMode, routeToPoint } from './routing';

const symbols = {
  recyclingCenter: { label: 'Centru de reciclare', color: '#267445', style: 'square' },
  collectionContainer: { label: 'Container de colectare', color: '#a35b14', style: 'diamond' },
  functional: { label: 'SGR funcțional', color: '#1567ad', style: 'circle' },
  full: { label: 'SGR plin', color: '#8a438e', style: 'circle' },
  outOfOrder: { label: 'SGR defect', color: '#b0202b', style: 'circle' },
  sgr: { label: 'SGR cu stare necunoscută', color: '#626970', style: 'circle' },
} as const;

const initialLocationKey = 'ecodrop.locationRequested';
let initialLocationRequested = false;
let routeLocationRequested = false;

function isFirstLocationVisit(): boolean {
  if (initialLocationRequested) return false;
  initialLocationRequested = true;
  try {
    if (localStorage.getItem(initialLocationKey)) return false;
    localStorage.setItem(initialLocationKey, '1');
  } catch {
    // Storage can be disabled. Keep the one-attempt limit for this page.
  }
  return true;
}

export function mountGis(
  root: HTMLElement,
  configuredKey = '',
  reportPoint?: (point: RecyclingPoint) => void,
) {
  const points = collectionPoints.map((point) => ({ ...point }));
  const credentials = root.querySelector<HTMLFormElement>('#credentials');
  const keyInput = root.querySelector<HTMLInputElement>('#key');
  const waste = root.querySelector<HTMLSelectElement>('#waste')!;
  const available = root.querySelector<HTMLInputElement>('#available')!;
  const locate = root.querySelector<HTMLButtonElement>('#locate');
  const manual = root.querySelector<HTMLButtonElement>('#manual')!;
  const routeButton = root.querySelector<HTMLButtonElement>('#route')!;
  const cancelRouteButton = root.querySelector<HTMLButtonElement>('#cancel-route')!;
  const mapStatus = root.querySelector<HTMLParagraphElement>('#map-status')!;
  const routingStatus = root.querySelector<HTMLParagraphElement>('#routing-status')!;
  const status = root.querySelector<HTMLParagraphElement>('#status')!;
  const directionsPanel = root.querySelector<HTMLElement>('#directions')!;
  const directionsSummary = root.querySelector<HTMLParagraphElement>('#directions-summary')!;
  const directionsSteps = root.querySelector<HTMLOListElement>('#directions-steps')!;
  const directionsEmpty = root.querySelector<HTMLParagraphElement>('#directions-empty')!;
  const legend = root.querySelector<HTMLUListElement>('#legend')!;
  const mapContainer = root.querySelector<HTMLDivElement>('#map')!;

  for (const [value, label] of Object.entries(wasteLabels)) {
    waste.add(new Option(label, value));
  }

  for (const { label, color, style } of Object.values(symbols)) {
    const item = document.createElement('li');
    const swatch = document.createElement('span');
    swatch.className = 'swatch';
    swatch.style.backgroundColor = color;
    if (style === 'circle') swatch.style.borderRadius = '50%';
    if (style === 'diamond') swatch.style.transform = 'rotate(45deg)';
    item.append(swatch, label);
    legend.append(item);
  }

  const collectionLayer = new FeatureLayer({
    title: 'Puncte de colectare',
    geometryType: 'point',
    spatialReference: { wkid: 4326 },
    objectIdField: 'ObjectID',
    fields: [
      { name: 'ObjectID', type: 'oid' },
      ...[
        'name',
        'address',
        'category',
        'categoryLabel',
        'materials',
        'hours',
        'sourceId',
        'collectionMethod',
      ].map((name) => ({ name, type: 'string' as const })),
    ],
    source: points.map((point) => {
      const category = point.type === 'sgr' ? (point.status ?? point.type) : point.type;
      return new Graphic({
        geometry: new Point({ longitude: point.longitude, latitude: point.latitude }),
        attributes: {
          ObjectID: point.id,
          name: point.name,
          address: point.address,
          category,
          categoryLabel: symbols[category].label,
          materials: point.acceptedWaste.map((type) => wasteLabels[type]).join(', '),
          hours: point.openingHours ?? 'Program nepublicat în setul local',
          sourceId: point.sourceId,
          collectionMethod: point.collectionMethod,
        },
      });
    }),
    renderer: {
      type: 'unique-value',
      field: 'category',
      uniqueValueInfos: Object.entries(symbols).map(([value, { label, color, style }]) => ({
        value,
        label,
        symbol: {
          type: 'simple-marker',
          color,
          style,
          size: 12,
          outline: { color: 'white', width: 1 },
        },
      })),
    },
    popupTemplate: {
      title: '{name}',
      content: [
        {
          type: 'fields',
          fieldInfos: [
            { fieldName: 'address', label: 'Adresă' },
            { fieldName: 'sourceId', label: 'ID punct SGR' },
            { fieldName: 'collectionMethod', label: 'Preluare' },
            { fieldName: 'categoryLabel', label: 'Categorie / stare' },
            { fieldName: 'materials', label: 'Materiale' },
            { fieldName: 'hours', label: 'Program' },
          ],
        },
        new CustomContent({
          outFields: ['ObjectID'],
          creator: ({ graphic }) => {
            const point = points.find((item) => item.id === graphic.attributes.ObjectID);
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'btn btn-solid';
            button.textContent = 'Calculează ruta către acest punct';
            button.disabled = !point || !isEligible(point);
            if (point) button.addEventListener('click', () => void calculateRoute(point));
            if (!point || !reportPoint) return button;
            const report = document.createElement('button');
            report.type = 'button';
            report.className = 'btn btn-outline';
            report.textContent = 'Raportează starea';
            report.addEventListener('click', () => reportPoint(point));
            const actions = document.createElement('div');
            actions.className = 'map-toolbar';
            actions.append(button, report);
            return actions;
          },
        }),
      ],
    },
  });

  const routeLayer = new GraphicsLayer({ title: 'Traseu' });
  const originLayer = new GraphicsLayer({ title: 'Poziția de plecare' });
  const map = new Map({
    basemap: 'streets-vector',
    layers: [routeLayer, collectionLayer, originLayer],
  });
  const view = new MapView({ container: mapContainer, map, center: [26.103, 44.429], zoom: 11 });
  void view
    .when(() => {
      if (!apiKey) mapStatus.textContent = 'Hartă publică disponibilă.';
    })
    .catch(() => {
      mapStatus.textContent = 'Harta nu a pornit. Verifică WebGL și conexiunea la internet.';
    });

  let apiKey = '';
  let keyCheck: AbortController | undefined;
  let simpleMode: TravelMode | undefined;
  let origin: Point | undefined;
  let picking = false;
  let locationAttempt = 0;
  let routeRequest: AbortController | undefined;
  let filters: ((point: RecyclingPoint) => boolean) | undefined;
  let edits = Promise.resolve();
  let destroyed = false;

  credentials?.addEventListener('submit', (event) => {
    event.preventDefault();
    const key = keyInput?.value.trim();
    if (!key || !keyInput) return;
    keyInput.value = '';
    activateKey(key);
  });

  function activateKey(key: string) {
    apiKey = key;
    simpleMode = undefined;
    clearRoute();
    keyCheck?.abort();
    const check = new AbortController();
    keyCheck = check;
    void checkBasemap(key, check.signal);
    void checkRouting(key, check.signal);
  }

  async function checkBasemap(key: string, signal: AbortSignal) {
    const basemap = new Basemap({ style: { id: 'arcgis/streets', apiKey: key } });
    mapStatus.textContent = 'Se verifică harta de bază ArcGIS…';
    try {
      await basemap.loadAll();
      if (signal.aborted) return;
      map.basemap = basemap;
      mapStatus.textContent = 'Hartă de bază ArcGIS activă.';
    } catch {
      if (signal.aborted) return;
      map.basemap = Basemap.fromId('streets-vector');
      mapStatus.textContent = 'Hartă publică activă. Harta de bază configurată este indisponibilă.';
    }
  }

  async function checkRouting(key: string, signal: AbortSignal) {
    routingStatus.textContent = 'Se verifică accesul la serviciul de rutare…';
    try {
      const mode = await loadDrivingMode(key, signal);
      if (signal.aborted) return;
      simpleMode = mode;
      routingStatus.textContent = 'Rutare ArcGIS disponibilă.';
    } catch {
      if (signal.aborted) return;
      routingStatus.textContent = 'Rutare indisponibilă. Încearcă din nou mai târziu.';
    }
  }

  function clearRoute() {
    routeRequest?.abort();
    routeRequest = undefined;
    routeButton.disabled = false;
    cancelRouteButton.disabled = true;
    routeLayer.removeAll();
    directionsPanel.hidden = true;
  }

  function filteredPoints() {
    return points.filter(
      (point) =>
        filters?.(point) ?? (!waste.value || point.acceptedWaste.includes(waste.value as Waste)),
    );
  }

  function applyFilters() {
    clearRoute();
    refreshVisibility(true);
  }

  function refreshVisibility(announce = false) {
    const visible = filteredPoints().filter((point) => !available.checked || isEligible(point));
    collectionLayer.definitionExpression =
      visible.length === points.length
        ? null
        : visible.length
          ? `ObjectID IN (${visible.map((point) => point.id).join(',')})`
          : '1 = 0';
    if (!announce) return;
    if (view.popup) view.closePopup();
    status.textContent = visible.length
      ? `Puncte afișate: ${visible.length}.`
      : 'Filtrul nu găsește puncte în setul local.';
  }

  waste.addEventListener('change', applyFilters);
  available.addEventListener('change', applyFilters);

  function setPicking(value: boolean) {
    picking = value;
    manual.setAttribute('aria-pressed', String(value));
    mapContainer.classList.toggle('picking', value);
    view.popupEnabled = !value;
    if (value && view.popup) view.closePopup();
  }

  function setOrigin(point: Point) {
    origin = point;
    clearRoute();
    originLayer.removeAll();
    originLayer.add(
      new Graphic({
        geometry: point,
        symbol: {
          type: 'simple-marker',
          style: 'x',
          color: '#181818',
          size: 14,
          outline: { width: 2 },
        },
      }),
    );
    status.textContent =
      'Plecare marcată cu X. Deschide un punct SGR și apasă „Calculează ruta către acest punct” sau alege „Ruta către cel mai apropiat punct”.';
  }

  manual.addEventListener('click', () => {
    locationAttempt++;
    setPicking(!picking);
    status.textContent = picking
      ? 'Alege pe hartă un loc de plecare în București.'
      : 'Selectarea manuală a fost închisă.';
  });

  view.on('click', (event) => {
    if (!picking) return;
    const { longitude, latitude } = event.mapPoint ?? {};
    if (longitude == null || latitude == null) return;
    setOrigin(new Point({ longitude, latitude }));
    setPicking(false);
  });

  let pendingLocation: Promise<void> | undefined;
  const locationUnavailable = 'Poziția nu este disponibilă. Alege manual plecarea pe hartă.';

  function requestLocation(): Promise<void> {
    if (pendingLocation) return pendingLocation;
    if (!navigator.geolocation) return Promise.resolve();

    const attempt = ++locationAttempt;
    pendingLocation = new Promise<void>((resolve) => {
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
          if (attempt === locationAttempt) {
            const point = new Point({ longitude: coords.longitude, latitude: coords.latitude });
            setOrigin(point);
            void view.goTo({ target: point, zoom: 14 }).catch(() => {});
          }
          resolve();
        },
        () => resolve(),
        { enableHighAccuracy: true, timeout: 10000 },
      );
    }).finally(() => {
      pendingLocation = undefined;
    });
    return pendingLocation;
  }

  locate?.addEventListener('click', async () => {
    setPicking(false);
    status.textContent = 'Se caută poziția…';
    await requestLocation();
    if (!destroyed && !origin && !picking) status.textContent = locationUnavailable;
  });

  routeButton.addEventListener('click', () => void calculateRoute());
  cancelRouteButton.addEventListener('click', () => {
    clearRoute();
    status.textContent = 'Ruta a fost anulată. Poziția de plecare este marcată cu X.';
    routeButton.focus({ preventScroll: true });
  });

  async function calculateRoute(destination?: RecyclingPoint) {
    if (!origin && destination && !locate && !routeLocationRequested) {
      routeLocationRequested = true;
      view.closePopup();
      status.textContent = 'Se caută poziția…';
      const location = requestLocation();
      const attempt = locationAttempt;
      await location;
      if (destroyed || attempt !== locationAttempt) return;
    }

    const { latitude, longitude } = origin ?? {};
    if (!origin || latitude == null || longitude == null) {
      status.textContent = destination
        ? locationUnavailable
        : 'Alege mai întâi poziția de plecare.';
      if (destination) view.closePopup();
      return;
    }

    const target =
      destination ?? nearestPoint(latitude, longitude, filteredPoints().filter(isEligible));
    if (!target) {
      status.textContent = 'Nu există puncte eligibile pentru filtrul ales.';
      return;
    }

    if (destination) view.closePopup();
    clearRoute();
    if (!simpleMode) {
      status.textContent = destination
        ? 'Rutarea este indisponibilă momentan.'
        : `Cel mai apropiat în linie dreaptă este ${target.name}, ${target.address}. Rutarea este indisponibilă momentan.`;
      return;
    }

    const request = new AbortController();
    routeRequest = request;
    routeButton.disabled = true;
    cancelRouteButton.disabled = false;
    status.textContent = `Se calculează ruta către ${target.name}…`;
    try {
      const result = await routeToPoint(origin, target, apiKey, simpleMode, request.signal);
      if (request.signal.aborted) return;
      if (!result) {
        status.textContent = 'ArcGIS nu a găsit o rută rutieră din poziția aleasă.';
        return;
      }
      const route = new Graphic({
        geometry: result.geometry,
        symbol: { type: 'simple-line', width: 4, color: '#0053bd' },
      });
      routeLayer.add(route);
      const distance = new Intl.NumberFormat('ro-RO', { maximumFractionDigits: 2 }).format(
        result.km,
      );
      status.textContent = `${result.destination.name}, ${result.destination.address} · ${distance} km`;
      directionsSummary.textContent = status.textContent;
      directionsSteps.replaceChildren(
        ...result.steps.map((step) => {
          const item = document.createElement('li');
          item.textContent = step;
          return item;
        }),
      );
      directionsSteps.hidden = result.steps.length === 0;
      directionsEmpty.hidden = result.steps.length > 0;
      directionsPanel.hidden = false;
      directionsPanel.scrollTop = 0;
      void view.goTo(route).catch(() => {});
    } catch {
      if (!request.signal.aborted) {
        status.textContent = 'Rutarea a eșuat. Verifică conexiunea și încearcă din nou.';
      }
    } finally {
      if (routeRequest === request) {
        routeRequest = undefined;
        routeButton.disabled = false;
        cancelRouteButton.disabled = routeLayer.graphics.length === 0;
      }
    }
  }

  if (!locate && isFirstLocationVisit()) void requestLocation();

  if (configuredKey.trim()) {
    if (credentials) credentials.hidden = true;
    activateKey(configuredKey.trim());
  }

  return {
    filterPoints(filter: (point: RecyclingPoint) => boolean) {
      filters = filter;
      applyFilters();
    },
    updateStatuses(statuses: ReadonlyMap<string, RecyclingPoint['status']>) {
      const updates: Graphic[] = [];
      for (const point of points) {
        const status = statuses.get(point.sourceId);
        if (point.status === status) continue;
        point.status = status;
        const category = status ?? point.type;
        updates.push(
          new Graphic({
            attributes: { ObjectID: point.id, category, categoryLabel: symbols[category].label },
          }),
        );
      }
      if (!updates.length) return;
      edits = edits
        .then(async () => {
          if (destroyed) return;
          await collectionLayer.applyEdits({ updateFeatures: updates });
          if (!destroyed) refreshVisibility();
        })
        .catch(() => {
          if (!destroyed) status.textContent = 'Starea punctelor nu a putut fi actualizată.';
        });
    },
    destroy() {
      destroyed = true;
      locationAttempt++;
      keyCheck?.abort();
      clearRoute();
      view.destroy();
    },
  };
}
