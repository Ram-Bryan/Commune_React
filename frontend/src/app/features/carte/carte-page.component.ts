import { Component } from '@angular/core';

/** Coquille de l'écran Carte (Leaflet prévu à l'étape 4). */
@Component({
  selector: 'commune-carte-page',
  standalone: true,
  template: `
    <header class="heading">
      <h1>Carte</h1>
    </header>
    <section class="page-card">
      <p>
        La carte des communes, fokontany et logements sera ajoutée à l’étape 4
        avec Leaflet, à partir des champs <code>points</code> de l’API.
      </p>
    </section>
  `,
  styles: [
    `
      :host {
        display: block;
        padding: 28px 28px 46px;
        color: var(--ink, #191c19);
        background: var(--paper, #f8faf4);
      }
      .heading {
        margin: 0 0 16px;
      }
      h1 {
        margin: 0;
        font-size: 32px;
        line-height: 1.2;
        letter-spacing: 0;
      }
      .page-card {
        width: min(900px, 100%);
        padding: 18px 22px;
        border: 1px solid var(--line, #c0c9be);
        border-radius: 7px;
        background: var(--surface, #fff);
      }
      p {
        margin: 0;
      }
    `,
  ],
})
export class CartePageComponent {}
