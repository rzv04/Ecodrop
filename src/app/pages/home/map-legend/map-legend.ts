import { Component } from '@angular/core';

/**
 * Legend container shown over the map (structure only).
 * TODO (T12): list the symbols for each point category and SGR status.
 */
@Component({
  selector: 'app-map-legend',
  template: `
    <h3>Legendă</h3>
    <ul></ul>
  `,
  styles: `
    :host {
      display: block;
      min-width: 200px;
      padding: 0.6rem 0.8rem;
      background: var(--color-surface);
      border-radius: 8px;
      box-shadow: 0 2px 8px rgb(0 0 0 / 0.2);
      font-size: 0.82rem;
    }
    h3 {
      margin: 0;
      font-size: 0.85rem;
    }
    ul {
      margin: 0.4rem 0 0;
      padding: 0;
      list-style: none;
    }
  `,
})
export class MapLegend {}
