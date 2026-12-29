import { Component, inject, OnInit, signal } from '@angular/core';
import { toApiProblem } from '../../core/api/api-error';
import { ApiProblem } from '../../core/api/api.models';
import {
  DashboardJourDto,
  DashboardOrdre,
  DashboardResponse,
} from './dashboard.models';
import { DashboardService } from './dashboard.service';

@Component({
  selector: 'commune-dashboard-page',
  standalone: true,
  template: `
    <header class="heading">
      <div>
        <h1>Tableau de bord des recettes</h1>
        <p class="subtitle">
          Période sélectionnée : {{ dateAffichage(du()) }} – {{ dateAffichage(au()) }}
        </p>
      </div>
    </header>

    <section class="page-card">
      <form class="filters" (submit)="soumettre($event)">
        <label>
          Date de début
          <input
            type="date"
            name="du"
            [value]="du()"
            (input)="changerDate('du', $event)"
            [attr.aria-invalid]="erreursChamp()['du'] ? 'true' : null"
            aria-describedby="erreur-du"
            required
          />
          @if (erreursChamp()['du']; as messages) {
            <small id="erreur-du" class="field-error" role="alert">{{ messages.join(' ') }}</small>
          }
        </label>
        <label>
          Date de fin
          <input
            type="date"
            name="au"
            [value]="au()"
            (input)="changerDate('au', $event)"
            [attr.aria-invalid]="erreursChamp()['au'] ? 'true' : null"
            aria-describedby="erreur-au"
            required
          />
          @if (erreursChamp()['au']; as messages) {
            <small id="erreur-au" class="field-error" role="alert">{{ messages.join(' ') }}</small>
          }
        </label>
        <label>
          Ordre des communes
          <select [value]="ordre()" (change)="changerOrdre($event)">
            <option value="DESC">Montant décroissant</option>
            <option value="ASC">Montant croissant</option>
          </select>
          @if (erreursChamp()['ordre']; as messages) {
            <small class="field-error" role="alert">{{ messages.join(' ') }}</small>
          }
        </label>
        <button type="submit" [disabled]="chargement()">
          Afficher les recettes
        </button>
      </form>

      @if (chargement()) {
        <p class="status" role="status">Chargement des recettes…</p>
      } @else if (erreur(); as problem) {
        <div class="error" role="alert">
          <strong>{{ problem.title }}</strong>
          @if (problem.detail) {
            <p>{{ problem.detail }}</p>
          }
        </div>
      } @else if (donnees(); as resultat) {
        <section class="kpis" aria-label="Totaux de la période">
          <article class="kpi">
            <span>Actes</span>
            <strong>{{ nombre(resultat.totalActes) }}</strong>
          </article>
          <article class="kpi">
            <span>Montant total</span>
            <strong>{{ montant(resultat.totalMontant) }} Ar</strong>
          </article>
          <article class="kpi">
            <span>Montant moyen par acte</span>
            <strong>{{ montant(resultat.montantMoyen) }} Ar</strong>
          </article>
        </section>

        @if (resultat.totalActes === 0) {
          <p class="empty" role="status">
            Aucun acte enregistré du {{ resultat.du }} au {{ resultat.au }}.
          </p>
        } @else {
          <div class="comparison-grid">
            <section class="data-section">
              <h2>Recettes par type d’acte</h2>
              @if (resultat.parType.length) {
                <div class="table-scroll">
                  <table>
                    <thead><tr><th scope="col">Type d’acte</th><th scope="col">Actes</th><th scope="col">Montant</th></tr></thead>
                    <tbody>
                      @for (ligne of resultat.parType; track ligne.idtypeacte) {
                        <tr>
                          <td>{{ ligne.libelle || ligne.idtypeacte }}</td>
                          <td>{{ nombre(ligne.nb) }}</td>
                          <td>{{ montant(ligne.montant) }} Ar</td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              } @else {
                <p class="empty">Aucun type d’acte pour cette période.</p>
              }
            </section>

            <section class="data-section">
              <h2>Classement des communes</h2>
              @if (resultat.parCommune.length) {
                <div class="table-scroll">
                  <table>
                    <thead><tr><th scope="col">Commune</th><th scope="col">Actes</th><th scope="col">Montant</th></tr></thead>
                    <tbody>
                      @for (ligne of resultat.parCommune; track ligne.idcommune) {
                        <tr>
                          <td>{{ ligne.communelib || ligne.libelle }}</td>
                          <td>{{ nombre(ligne.nb) }}</td>
                          <td>{{ montant(ligne.montant) }} Ar</td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              } @else {
                <p class="empty">Aucune commune pour cette période.</p>
              }
            </section>
          </div>

          <section class="data-section daily-section">
            <h2>Recettes par jour</h2>
            @if (resultat.parJour.length) {
              @let jours = derniersJours(resultat.parJour);
              <div class="chart" role="img" [attr.aria-label]="resumeGraphique(jours)">
                @for (jour of jours; track jour.jour) {
                  <div class="chart-column">
                    <span class="chart-value">{{ montantCourt(jour.montant) }}</span>
                    <div class="chart-track">
                      <div
                        class="chart-bar"
                        [style.height.%]="hauteurBarre(jour.montant, jours)"
                      ></div>
                    </div>
                    <span class="chart-date">{{ dateCourte(jour.jour) }}</span>
                  </div>
                }
              </div>
              <div class="table-scroll">
                <table>
                  <thead><tr><th scope="col">Date</th><th scope="col">Nombre d’actes</th><th scope="col">Recettes du jour</th></tr></thead>
                  <tbody>
                    @for (ligne of resultat.parJour; track ligne.jour) {
                      <tr>
                        <td>{{ dateAffichage(ligne.jour) }}</td>
                        <td>{{ nombre(ligne.nb) }}</td>
                        <td>{{ montant(ligne.montant) }} Ar</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            } @else {
              <p class="empty">Aucune recette par jour pour cette période.</p>
            }
          </section>
        }
      }
    </section>
  `,
  styles: [
    `
      :host {
        display: block;
        padding: var(--page-pad-y) var(--page-pad-x) 48px;
        color: var(--ink);
        background: var(--paper);
      }
      .heading { margin: 0 0 20px; }
      h1 {
        margin: 0;
        font-family: var(--font-display);
        font-size: 1.75rem;
        line-height: 1.15;
      }
      .subtitle {
        margin: 8px 0 0;
        color: var(--muted);
        font-size: 0.9375rem;
      }
      .page-card {
        padding: 24px;
        border: 1px solid var(--separator);
        border-radius: var(--radius-card);
        background: var(--surface);
      }
      .filters {
        display: flex;
        flex-wrap: wrap;
        align-items: end;
        gap: 16px;
        padding-bottom: 20px;
        border-bottom: 1px solid var(--separator);
      }
      label {
        display: grid;
        gap: 6px;
        color: var(--ink);
        font-size: 0.8125rem;
        font-weight: 600;
      }
      input, select {
        min-height: var(--control-height);
        min-width: 180px;
        padding: 0 12px;
        border: 1px solid var(--outline);
        border-radius: var(--radius-control);
        font: inherit;
        font-size: 1rem;
        background: var(--surface);
        color: var(--ink);
      }
      button {
        min-height: var(--control-height);
        padding: 0 20px;
        border: 1px solid transparent;
        border-radius: var(--radius-control);
        background: var(--primary);
        color: var(--primary-contrast);
        font: inherit;
        font-size: 0.9375rem;
        font-weight: 600;
        cursor: pointer;
        transition: background-color 150ms ease;
      }
      button:hover:not(:disabled) {
        background: var(--primary-hover);
        color: var(--primary-hover-contrast);
      }
      button:disabled { opacity: 0.6; cursor: wait; }
      .field-error {
        max-width: 280px;
        color: var(--danger);
        font-size: 0.8125rem;
        font-weight: 400;
        line-height: 1.4;
      }
      .error {
        margin-top: 20px;
        padding: 14px 16px;
        border: 1px solid var(--danger-border);
        border-radius: var(--radius-control);
        background: var(--danger-surface);
        color: var(--danger-ink);
        font-size: 0.9375rem;
      }
      .error p { margin: 8px 0 0; }
      .status, .empty {
        margin: 20px 0 0;
        color: var(--muted);
        font-size: 0.9375rem;
      }
      .kpis {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
        gap: 16px;
        margin-top: 24px;
      }
      .kpi {
        display: grid;
        gap: 8px;
        padding: 20px 24px;
        border: 1px solid var(--separator);
        border-radius: var(--radius-card);
        background: var(--surface-low);
      }
      .kpi span {
        color: var(--muted);
        font-size: 0.875rem;
        font-weight: 600;
      }
      .kpi strong {
        font-family: var(--font-display);
        font-size: 2rem;
        line-height: 1.15;
        font-variant-numeric: tabular-nums;
      }
      .comparison-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 24px;
        margin-top: 28px;
      }
      .data-section { min-width: 0; margin-top: 0; }
      .daily-section { margin-top: 28px; }
      h2 { margin: 0 0 12px; font-size: 1.25rem; }
      .table-scroll {
        overflow-x: auto;
        border: 1px solid var(--separator);
        border-radius: var(--radius-row);
        background: var(--surface);
      }
      table { width: 100%; border-collapse: collapse; text-align: left; }
      th, td {
        padding: 12px 14px;
        border-bottom: 1px solid var(--separator);
        font-size: 0.875rem;
      }
      tbody tr:last-child td { border-bottom: 0; }
      th {
        background: var(--surface-low);
        color: var(--muted);
        font-size: 0.75rem;
        font-weight: 600;
        text-align: left;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        white-space: nowrap;
      }
      td:nth-child(n + 2), th:nth-child(n + 2) { text-align: right; }
      .chart {
        min-height: 220px;
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(44px, 1fr));
        align-items: end;
        gap: 12px;
        margin-bottom: 12px;
        padding: 24px 24px 14px;
        border: 1px solid var(--separator);
        border-radius: var(--radius-control);
        background:
          repeating-linear-gradient(to top, transparent 0, transparent 38px, var(--line) 39px, transparent 40px),
          var(--surface-low);
      }
      .chart-column {
        min-width: 0;
        height: 170px;
        display: grid;
        grid-template-rows: 20px 1fr 20px;
        justify-items: center;
        align-items: end;
      }
      .chart-value,
      .chart-date {
        color: var(--muted);
        font-family: var(--font-family);
        font-size: 0.75rem;
        white-space: nowrap;
      }
      .chart-track {
        width: min(100%, 44px);
        height: 100%;
        display: flex;
        align-items: end;
      }
      .chart-bar {
        width: 100%;
        min-height: 3px;
        border-radius: 6px 6px 0 0;
        background: var(--primary);
      }
      @media (max-width: 760px) {
        :host { padding: 20px 16px 32px; }
        .page-card { padding: 16px; }
        .filters { align-items: stretch; flex-direction: column; }
        input, select, button { width: 100%; }
        .kpis { grid-template-columns: 1fr; }
        .comparison-grid { grid-template-columns: 1fr; }
        .chart { gap: 8px; padding: 20px 12px 10px; }
        .chart-value, .chart-date { font-size: 0.75rem; }
      }
    `,
  ],
})
export class DashboardPageComponent implements OnInit {
  private readonly service = inject(DashboardService);

  readonly du = signal(premierJourMois());
  readonly au = signal(aujourdHui());
  readonly ordre = signal<DashboardOrdre>('DESC');
  readonly donnees = signal<DashboardResponse | null>(null);
  readonly erreur = signal<ApiProblem | null>(null);
  readonly erreursChamp = signal<Record<string, string[]>>({});
  readonly chargement = signal(false);

  ngOnInit(): void {
    this.charger();
  }

  changerDate(champ: 'du' | 'au', event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) return;
    if (champ === 'du') this.du.set(target.value);
    else this.au.set(target.value);
    this.erreursChamp.update((erreurs) => ({ ...erreurs, [champ]: [] }));
  }

  changerOrdre(event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLSelectElement)) return;
    if (target.value === 'ASC' || target.value === 'DESC') {
      this.ordre.set(target.value);
    }
  }

  soumettre(event: Event): void {
    event.preventDefault();
    this.charger();
  }

  nombre(value: number): string {
    return new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(value);
  }

  montant(value: number): string {
    return new Intl.NumberFormat('fr-FR', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(value);
  }

  derniersJours(jours: readonly DashboardJourDto[]): DashboardJourDto[] {
    return [...jours].sort((a, b) => a.jour.localeCompare(b.jour)).slice(-7);
  }

  hauteurBarre(montant: number, jours: readonly DashboardJourDto[]): number {
    const maximum = Math.max(...jours.map((jour) => jour.montant));
    if (maximum <= 0) return 3;
    return Math.max(3, Math.round((montant / maximum) * 100));
  }

  montantCourt(value: number): string {
    if (value >= 1_000_000) return `${Math.round(value / 1_000_000)}M`;
    if (value >= 1_000) return `${Math.round(value / 1_000)}k`;
    return this.nombre(value);
  }

  dateCourte(value: string): string {
    const [year, month, day] = value.split('-');
    return year && month && day ? `${day}/${month}` : value;
  }

  dateAffichage(value: string): string {
    const [year, month, day] = value.split('-');
    return year && month && day ? `${day}/${month}/${year}` : value;
  }

  resumeGraphique(jours: readonly DashboardJourDto[]): string {
    return `Recettes quotidiennes sur ${jours.length} jours. Valeurs détaillées dans le tableau suivant.`;
  }

  private charger(): void {
    this.chargement.set(true);
    this.erreur.set(null);
    this.erreursChamp.set({});
    this.service.charger(this.du(), this.au(), this.ordre()).subscribe({
      next: (resultat) => {
        this.donnees.set(resultat);
        this.chargement.set(false);
      },
      error: (problem: unknown) => {
        const apiProblem = toApiProblem(problem);
        this.erreur.set(apiProblem);
        this.erreursChamp.set(apiProblem.errors ?? {});
        this.donnees.set(null);
        this.chargement.set(false);
      },
    });
  }
}

function aujourdHui(): string {
  return dateLocaleIso(new Date());
}

function premierJourMois(): string {
  const date = new Date();
  date.setDate(1);
  return dateLocaleIso(date);
}

function dateLocaleIso(date: Date): string {
  const annee = date.getFullYear();
  const mois = String(date.getMonth() + 1).padStart(2, '0');
  const jour = String(date.getDate()).padStart(2, '0');
  return `${annee}-${mois}-${jour}`;
}
