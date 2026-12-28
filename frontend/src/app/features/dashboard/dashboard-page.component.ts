import { Component } from '@angular/core';

/** Coquille de l'écran Tableau de bord (écran complet prévu à l'étape 5). */
@Component({
  selector: 'commune-dashboard-page',
  standalone: true,
  template: `
    <header class="heading">
      <h1>Tableau de bord</h1>
    </header>
    <section class="page-card">
      <p>
        Le tableau de bord des recettes sera construit à l’étape 5 à partir de
        l’endpoint <code>GET /api/v1/apj/dashboard</code>.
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
export class DashboardPageComponent {}
