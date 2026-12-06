import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  template: `
    <div class="page center">
      <h1>Pagina nu există</h1>
      <p class="muted">Adresa accesată nu corespunde niciunei secțiuni EcoDrop.</p>
      <a class="btn btn-solid" routerLink="/harta">Înapoi la hartă</a>
    </div>
  `,
  styles: `
    .center { text-align: center; }
  `,
})
export class NotFound {}
