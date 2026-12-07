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
    loadComponent: () => import('./pages/auth/login/login').then((m) => m.Login),
  },
  {
    path: 'inregistrare',
    title: 'EcoDrop – Înregistrare',
    loadComponent: () => import('./pages/auth/register/register').then((m) => m.Register),
  },
  {
    // TODO (modul Auth): protect with an admin guard (canActivate)
    path: 'admin',
    title: 'EcoDrop – Administrare',
    loadComponent: () => import('./pages/admin/admin').then((m) => m.Admin),
  },
  {
    path: '**',
    title: 'EcoDrop – Pagina nu există',
    loadComponent: () => import('./pages/not-found/not-found').then((m) => m.NotFound),
  },
];
