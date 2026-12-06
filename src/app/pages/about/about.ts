import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

interface SimilarApp {
  name: string;
  url: string;
  summary: string;
  difference: string;
}

@Component({
  selector: 'app-about',
  imports: [RouterLink],
  templateUrl: './about.html',
  styleUrl: './about.css',
})
export class About {
  protected readonly features = [
    {
      icon: '🗺️',
      title: 'O singură hartă',
      text: 'Puncte de colectare selectivă, centre de reciclare (electronice, baterii, ulei, textile) și aparate SGR din București.',
    },
    {
      icon: '🔎',
      title: 'Filtrare după deșeu',
      text: 'Alegi ce vrei să reciclezi și vezi doar locațiile care îl acceptă.',
    },
    {
      icon: '📣',
      title: 'Raportări în timp real',
      text: 'Utilizatorii autentificați raportează dacă un aparat SGR este funcțional, plin sau defect.',
    },
    {
      icon: '🧭',
      title: 'Cel mai apropiat punct disponibil',
      text: 'Ruta optimă până la cel mai apropiat punct care funcționează, calculată cu ArcGIS.',
    },
  ];

  protected readonly similarApps: SimilarApp[] = [
    {
      name: 'SGRapp (RetuRO)',
      url: 'https://returosgr.ro/',
      summary: 'Punctele de returnare a ambalajelor SGR și verificarea eligibilității prin scanarea codului de bare.',
      difference:
        'EcoDrop include și alte categorii de deșeuri și afișează starea aparatelor pe baza raportărilor recente ale comunității.',
    },
    {
      name: 'Harta Reciclării (Viitor Plus)',
      url: 'https://hartareciclarii.ro/',
      summary: 'Hartă a punctelor de colectare selectivă din România, actualizată de utilizatori.',
      difference:
        'EcoDrop pune accent pe starea operațională a aparatelor SGR și pe ruta către un punct disponibil.',
    },
    {
      name: 'ECOTIC',
      url: 'https://www.ecotic.ro/puncte-de-colectare/',
      summary: 'Punctele de predare a deșeurilor de echipamente electrice și electronice.',
      difference:
        'EcoDrop integrează aceste puncte alături de celelalte categorii, ca să nu cauți pe mai multe platforme.',
    },
  ];
}
