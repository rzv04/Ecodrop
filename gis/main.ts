import Basemap from '@arcgis/core/Basemap.js';
import Graphic from '@arcgis/core/Graphic.js';
import Map from '@arcgis/core/Map.js';
import Point from '@arcgis/core/geometry/Point.js';
import FeatureLayer from '@arcgis/core/layers/FeatureLayer.js';
import GraphicsLayer from '@arcgis/core/layers/GraphicsLayer.js';
import CustomContent from '@arcgis/core/popup/content/CustomContent.js';
import type TravelMode from '@arcgis/core/rest/support/TravelMode.js';
import MapView from '@arcgis/core/views/MapView.js';
import { isEligible, points, wasteLabels, type Waste, type RecyclingPoint } from './points';
import { closestPoint, loadDrivingMode, routeToPoint } from './routing';

const symbols = {
  recyclingCenter: { label: 'Centru de reciclare', color: '#267445', style: 'square' },
  collectionContainer: { label: 'Container de colectare', color: '#a35b14', style: 'diamond' },
  functional: { label: 'SGR funcțional', color: '#1567ad', style: 'circle' },
  full: { label: 'SGR plin', color: '#8a438e', style: 'circle' },
  outOfOrder: { label: 'SGR defect', color: '#b0202b', style: 'circle' },
  sgr: { label: 'SGR cu stare necunoscută', color: '#626970', style: 'circle' },
} as const;

const credentials = document.querySelector<HTMLFormElement>('#credentials')!;
const keyInput = document.querySelector<HTMLInputElement>('#key')!;
const waste = document.querySelector<HTMLSelectElement>('#waste')!;
const available = document.querySelector<HTMLInputElement>('#available')!;
const locate = document.querySelector<HTMLButtonElement>('#locate')!;
const manual = document.querySelector<HTMLButtonElement>('#manual')!;
const routeButton = document.querySelector<HTMLButtonElement>('#route')!;
const cancelRouteButton = document.querySelector<HTMLButtonElement>('#cancel-route')!;
const mapStatus = document.querySelector<HTMLParagraphElement>('#map-status')!;
const routingStatus = document.querySelector<HTMLParagraphElement>('#routing-status')!;
const status = document.querySelector<HTMLParagraphElement>('#status')!;
const directionsPanel = document.querySelector<HTMLElement>('#directions')!;
const directionsSummary = document.querySelector<HTMLParagraphElement>('#directions-summary')!;
const directionsSteps = document.querySelector<HTMLOListElement>('#directions-steps')!;
const directionsEmpty = document.querySelector<HTMLParagraphElement>('#directions-empty')!;
const legend = document.querySelector<HTMLUListElement>('#legend')!;
const mapContainer = document.querySelector<HTMLDivElement>('#map')!;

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
          button.textContent = 'Calculează ruta către acest punct';
          button.disabled = !point || !isEligible(point);
          if (point) button.addEventListener('click', () => void calculateRoute(point));
          return button;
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
    if (!apiKey) mapStatus.textContent = 'Hartă publică. Activează cheia ArcGIS pentru rutare.';
  })
  .catch(() => {
    mapStatus.textContent = 'Harta nu a pornit. Verifică WebGL și conexiunea la internet.';
  });

let apiKey = '';
let keyCheck: AbortController | undefined;
let simpleMode: TravelMode | undefined;
let closestMode: TravelMode | undefined;
let origin: Point | undefined;
let picking = false;
let locationAttempt = 0;
let routeRequest: AbortController | undefined;

credentials.addEventListener('submit', (event) => {
  event.preventDefault();
  const key = keyInput.value.trim();
  if (!key) return;
  keyInput.value = '';
  apiKey = key;
  simpleMode = undefined;
  closestMode = undefined;
  clearRoute();
  keyCheck?.abort();
  const check = new AbortController();
  keyCheck = check;
  void checkBasemap(key, check.signal);
  void checkRouting(key, check.signal);
});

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
    mapStatus.textContent = 'Hartă publică activă. Verifică permisiunea Basemap styles service.';
  }
}

async function checkRouting(key: string, signal: AbortSignal) {
  routingStatus.textContent = 'Se verifică accesul la serviciul de rutare…';
  const [simple, closest] = await Promise.allSettled([
    loadDrivingMode(key, 'simple', signal),
    loadDrivingMode(key, 'closest', signal),
  ]);
  if (signal.aborted) return;
  simpleMode = simple.status === 'fulfilled' ? simple.value : undefined;
  closestMode = closest.status === 'fulfilled' ? closest.value : undefined;
  routingStatus.textContent = closestMode
    ? 'Rutare ArcGIS disponibilă.'
    : simpleMode
      ? 'Rutare disponibilă către punctul ales. Căutarea automată necesită Closest facility.'
      : 'Rutare indisponibilă. Verifică cheia, permisiunea Simple routing și referrerul localhost.';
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
    (point) => !waste.value || point.acceptedWaste.includes(waste.value as Waste),
  );
}

function applyFilters() {
  clearRoute();
  const visible = filteredPoints().filter((point) => !available.checked || isEligible(point));
  collectionLayer.definitionExpression =
    visible.length === points.length
      ? null
      : visible.length
        ? `ObjectID IN (${visible.map((point) => point.id).join(',')})`
        : '1 = 0';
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

locate.addEventListener('click', () => {
  setPicking(false);
  const attempt = ++locationAttempt;
  if (!navigator.geolocation) {
    status.textContent = 'Geolocalizarea este indisponibilă. Alege plecarea pe hartă.';
    return;
  }
  status.textContent = 'Se caută poziția…';
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => {
      if (attempt !== locationAttempt) return;
      const point = new Point({ longitude: coords.longitude, latitude: coords.latitude });
      setOrigin(point);
      void view.goTo({ target: point, zoom: 14 }).catch(() => {});
    },
    () => {
      if (attempt !== locationAttempt) return;
      status.textContent = 'Poziția este indisponibilă. Alege plecarea pe hartă.';
    },
    { enableHighAccuracy: true, timeout: 10000 },
  );
});

routeButton.addEventListener('click', () => void calculateRoute());
cancelRouteButton.addEventListener('click', () => {
  clearRoute();
  status.textContent = 'Ruta a fost anulată. Poziția de plecare este marcată cu X.';
  routeButton.focus({ preventScroll: true });
});

async function calculateRoute(destination?: RecyclingPoint) {
  const candidates = destination ? [destination] : filteredPoints().filter(isEligible);
  const mode = destination ? (simpleMode ?? closestMode) : closestMode;
  if (!origin || !candidates.length || !mode) {
    status.textContent = !origin
      ? 'Alege mai întâi poziția de plecare.'
      : !candidates.length
        ? 'Nu există puncte eligibile pentru filtrul ales.'
        : !destination && simpleMode
          ? 'Căutarea automată necesită Closest facility. Alege un punct SGR pe hartă.'
          : 'Activează cheia ArcGIS și așteaptă confirmarea pentru rutare.';
    if (destination) view.closePopup();
    return;
  }

  if (destination) view.closePopup();
  clearRoute();
  const request = new AbortController();
  routeRequest = request;
  routeButton.disabled = true;
  cancelRouteButton.disabled = false;
  status.textContent = destination
    ? `Se calculează ruta către ${destination.name}…`
    : 'Se caută cel mai apropiat punct eligibil…';
  try {
    const result =
      destination && simpleMode
        ? await routeToPoint(origin, destination, apiKey, simpleMode, request.signal)
        : await closestPoint(origin, candidates, apiKey, mode, request.signal);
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
    const distance = new Intl.NumberFormat('ro-RO', { maximumFractionDigits: 2 }).format(result.km);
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
      status.textContent =
        'Rutarea a eșuat. Verifică permisiunile de rutare ale cheii și conexiunea.';
    }
  } finally {
    if (routeRequest === request) {
      routeRequest = undefined;
      routeButton.disabled = false;
      cancelRouteButton.disabled = routeLayer.graphics.length === 0;
    }
  }
}
