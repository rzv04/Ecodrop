import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

@Component({
  imports: [RouterLink],
  template: `
    <article class="page">
      @switch (page) {
        @case ('confidentialitate') {
          <h1>Confidențialitate</h1>
          <p>
            Contul folosește adresa de e-mail și numele afișat. Raportările includ punctul ales,
            starea, momentul raportării și observațiile pe care le scrii. Raportările pot fi văzute
            de alți vizitatori. Evită datele personale în observații.
          </p>
          <p>
            Firebase gestionează conturile și raportările. Când calculezi o rută, aplicația trimite
            către Esri coordonatele de plecare și de destinație. Poți alege manual plecarea pe
            hartă.
          </p>
          <p>
            Aplicația stochează local dacă a făcut cererea inițială de localizare și preferința de
            temă când o alegi. Poți șterge datele site-ului sau modifica accesul la locație din
            setările browserului.
          </p>
        }
        @case ('termeni') {
          <h1>Termeni de utilizare</h1>
          <p>
            EcoDrop te ajută să găsești puncte de colectare și să consulți raportările comunității.
            Verifică programul și disponibilitatea punctului înainte de deplasare și urmează
            semnalizarea rutieră.
          </p>
          <p>
            Raportează informații relevante despre punctul de colectare. Păstrează observațiile la
            obiect și evită publicarea datelor personale.
          </p>
        }
        @case ('accesibilitate') {
          <h1>Accesibilitate</h1>
          <p>
            Poți folosi tastatura pentru navigare, formulare și filtre. Indicațiile unei rute sunt
            disponibile și ca listă de pași.
          </p>
          <p>
            Alegerea manuală a unui punct pe hartă depinde de interacțiunea cu harta. Pagina de
            raportări oferă o listă de puncte pentru formularul de raportare.
          </p>
          <p>Evaluarea completă a accesibilității este în curs.</p>
        }
      }
      <a routerLink="/harta">Înapoi la hartă</a>
    </article>
  `,
})
export class SiteInformation {
  protected readonly page = inject(ActivatedRoute).snapshot.routeConfig?.path;
}
