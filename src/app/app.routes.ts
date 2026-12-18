import { Routes } from '@angular/router';

/** Pages are lazy loaded so the ArcGIS library is downloaded only with the map page. */
export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'harta' },
  {
    path: 'harta',
    title: 'EcoDrop – Harta punctelor de reciclare',
    loadComponent: () => import('./pages/home/home').then((m) => m.Home),
  },
  {
    path: 'despre',
    title: 'EcoDrop – Despre',
    loadComponent: () => import('./pages/about/about').then((m) => m.About),
  },
  {
    path: 'autentificare',
    title: 'EcoDrop – Autentificare',
    loadComponent: () => import('./components/login/login').then((m) => m.Login),
  },
  {
    path: 'inregistrare',
    title: 'EcoDrop – Înregistrare',
    loadComponent: () => import('./components/register/register').then((m) => m.Register),
  },
  { path: 'login', redirectTo: 'autentificare', pathMatch: 'full' },
  { path: 'register', redirectTo: 'inregistrare', pathMatch: 'full' },
  {
    path: 'reports',
    title: 'EcoDrop – Raportări SGR',
    loadComponent: () => import('./components/sgr-reports/sgr-reports').then((m) => m.SgrReports),
  },
  {
    // TODO (modul Auth): protect with an admin guard (canActivate)
    path: 'admin',
    title: 'EcoDrop – Administrare',
    loadComponent: () => import('./pages/admin/admin').then((m) => m.Admin),
  },
  {
    path: 'confidentialitate',
    title: 'EcoDrop – Confidențialitate',
    loadComponent: () => import('./pages/site-information').then((m) => m.SiteInformation),
  },
  {
    path: 'termeni',
    title: 'EcoDrop – Termeni de utilizare',
    loadComponent: () => import('./pages/site-information').then((m) => m.SiteInformation),
  },
  {
    path: 'accesibilitate',
    title: 'EcoDrop – Accesibilitate',
    loadComponent: () => import('./pages/site-information').then((m) => m.SiteInformation),
  },
  {
    path: '**',
    title: 'EcoDrop – Pagina nu există',
    loadComponent: () => import('./pages/not-found/not-found').then((m) => m.NotFound),
  },
];
