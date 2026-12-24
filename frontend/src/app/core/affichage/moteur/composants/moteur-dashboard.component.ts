import { Component, computed, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import type {
  DefinitionDashboard,
  DefinitionGraphique,
  PeriodeDashboardDefinition,
} from '../modeles';
import { MoteurGraphiqueComponent } from './moteur-graphique.component';

/**
 * Tableau de bord déclaratif (`Dashboard`, `DashboardApj`, `DashCard`,
 * `DashboardGraph`, `DashboardPeriod`) : cartes de synthèse, sélecteur de
 * période et graphiques déclaratifs. Aucune règle métier ni HTML en chaîne.
 */
@Component({
  selector: 'apj-moteur-dashboard',
  standalone: true,
  imports: [MoteurGraphiqueComponent, RouterLink],
  template: `
    <main class="dashboard">
      <header class="dashboard-entete">
        <p class="eyebrow">{{ definition().rubrique ?? 'Tableau de bord' }}</p>
        <h1>{{ definition().titre }}</h1>
        @if (definition().description) {
          <p class="description">{{ definition().description }}</p>
        }
        @if (periodes().length > 0) {
          <div
            class="dashboard-periodes"
            role="group"
            aria-label="Période du tableau de bord">
            @for (periode of periodes(); track periode.id) {
              <button
                type="button"
                [class.actif]="periodeActive() === periode.id"
                [attr.aria-pressed]="periodeActive() === periode.id"
                (click)="choisirPeriode(periode.id)">
                {{ periode.libelle }}
              </button>
            }
          </div>
        }
      </header>

      @if (definition().cartes.length > 0) {
        <div class="dashboard-cartes">
          @for (carte of definition().cartes; track carte.id) {
            <article
              class="dashboard-carte"
              [attr.aria-label]="carte.titre"
              [attr.data-ton]="carte.ton ?? 'neutre'">
              <header class="dashboard-carte-entete">
                @if (carte.icone) {
                  <span class="dashboard-icone" aria-hidden="true">{{ carte.icone }}</span>
                }
                <div>
                  <h2>{{ carte.titre }}</h2>
                  @if (carte.sousTitre) {
                    <p class="dashboard-sous-titre">{{ carte.sousTitre }}</p>
                  }
                </div>
              </header>
              <p class="dashboard-valeur">{{ carte.valeur }}</p>
              @if (carte.detail) {
                <p class="dashboard-detail">{{ carte.detail }}</p>
              }
              @if (carte.indicateurs?.length) {
                <dl class="dashboard-indicateurs">
                  @for (indicateur of carte.indicateurs; track indicateur.libelle) {
                    <div>
                      <dt>{{ indicateur.libelle }}</dt>
                      <dd>{{ indicateur.valeur }}</dd>
                    </div>
                  }
                </dl>
              }
              @if (carte.lien) {
                <a class="dashboard-lien" [routerLink]="carte.lien">Voir le détail</a>
              }
            </article>
          }
        </div>
      }

      @if (graphiquesActifs().length > 0) {
        <div class="dashboard-graphiques">
          @for (graphique of graphiquesActifs(); track graphique.id) {
            <apj-moteur-graphique [definition]="graphique" />
          }
        </div>
      } @else if (definition().cartes.length === 0) {
        <p class="dashboard-vide" role="status">
          {{ definition().messageVide ?? 'Aucune donnée à afficher.' }}
        </p>
      }
    </main>
  `,
  styles: [`
    :host { display: block; }
    .dashboard { max-width: 72rem; margin: 0 auto; padding: 1.5rem 1.25rem 2rem; color: #172033; }
    .eyebrow { margin: 0 0 .35rem; color: #64748b; text-transform: uppercase; font-size: .8rem; letter-spacing: .08em; }
    h1 { margin: 0; font-size: 1.8rem; }
    .description { margin: .45rem 0 0; color: #64748b; }
    .dashboard-periodes { display: flex; flex-wrap: wrap; gap: .35rem; margin-top: .75rem; }
    .dashboard-periodes button {
      padding: .4rem .7rem; border: 1px solid #cbd5e1; border-radius: .4rem; background: #fff; color: #334155; font: inherit; font-size: .85rem; cursor: pointer;
    }
    .dashboard-periodes button.actif { border-color: #93c5fd; background: #eff6ff; color: #1d4ed8; font-weight: 600; }
    .dashboard-cartes { display: grid; grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr)); gap: .9rem; margin-top: 1.25rem; }
    .dashboard-carte { display: flex; flex-direction: column; gap: .4rem; padding: 1rem; border: 1px solid #e2e8f0; border-left: 4px solid #64748b; border-radius: .6rem; background: #fff; }
    .dashboard-carte[data-ton="primaire"] { border-left-color: #1d4ed8; }
    .dashboard-carte[data-ton="succes"] { border-left-color: #16a34a; }
    .dashboard-carte[data-ton="avertissement"] { border-left-color: #d97706; }
    .dashboard-carte-entete { display: flex; align-items: center; gap: .55rem; }
    .dashboard-icone { display: grid; place-items: center; flex: 0 0 auto; width: 2rem; height: 2rem; border-radius: .5rem; background: #f1f5f9; color: #334155; font-size: 1rem; }
    .dashboard-carte h2 { margin: 0; font-size: .9rem; color: #475569; }
    .dashboard-sous-titre { margin: .1rem 0 0; color: #94a3b8; font-size: .72rem; }
    .dashboard-valeur { margin: .15rem 0 0; font-size: 1.8rem; font-weight: 700; line-height: 1.1; }
    .dashboard-detail { margin: 0; color: #64748b; font-size: .8rem; }
    .dashboard-indicateurs { display: grid; gap: .25rem; margin: .25rem 0 0; }
    .dashboard-indicateurs div { display: flex; justify-content: space-between; gap: .5rem; font-size: .78rem; }
    .dashboard-indicateurs dt { color: #64748b; }
    .dashboard-indicateurs dd { margin: 0; color: #172033; font-weight: 600; font-variant-numeric: tabular-nums; }
    .dashboard-lien { margin-top: .25rem; color: #1d4ed8; font-size: .82rem; font-weight: 600; }
    .dashboard-graphiques { display: grid; grid-template-columns: repeat(auto-fit, minmax(22rem, 1fr)); gap: 1rem; margin-top: 1rem; }
    .dashboard-vide { margin-top: 1rem; padding: 1rem; border: 1px dashed #cbd5e1; border-radius: .5rem; color: #64748b; }
    @media (max-width: 480px) {
      .dashboard-graphiques { grid-template-columns: 1fr; }
    }
  `],
})
export class MoteurDashboardComponent {
  readonly definition = input.required<DefinitionDashboard>();

  readonly periodeChoisie = signal<string | null>(null);

  readonly periodes = computed<readonly PeriodeDashboardDefinition[]>(
    () => this.definition().periodes ?? [],
  );

  readonly periodeActive = computed<string>(() => {
    const choisie = this.periodeChoisie();
    if (choisie) {
      return choisie;
    }
    const definition = this.definition();
    return (
      definition.periodeInitiale ??
      definition.periodes?.[0]?.id ??
      ''
    );
  });

  readonly graphiquesActifs = computed<readonly DefinitionGraphique[]>(() => {
    const definition = this.definition();
    const parPeriode = definition.graphiquesParPeriode;
    const active = this.periodeActive();
    if (parPeriode && active && parPeriode[active]) {
      return parPeriode[active];
    }
    return definition.graphiques ?? [];
  });

  choisirPeriode(id: string): void {
    this.periodeChoisie.set(id);
  }
}
