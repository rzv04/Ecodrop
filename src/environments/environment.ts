/**
 * Application configuration.
 * Fill in the Firebase web config (Firebase console → Project settings → Your apps)
 * and the ArcGIS API key (ArcGIS Developer dashboard). Leave `arcgisApiKey` empty
 * until you have a real key: an invalid key makes every ArcGIS request fail.
 */
export const environment = {
  firebase: {
    apiKey: '',
    authDomain: '',
    databaseURL: '',
    projectId: '',
    storageBucket: '',
    messagingSenderId: '',
    appId: '',
  },
  arcgisApiKey: '',
  /** Map starts centered on Bucharest. */
  mapCenter: [26.1025, 44.4268] as [number, number],
  mapZoom: 12,
};
