import { Component, inject, OnInit, signal } from '@angular/core';
import { toApiProblem } from '../../core/api/api-error';
import { ApiProblem } from '../../core/api/api.models';
import {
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
        <h1>Tableau de bord</h1>
        @if (donnees()?.libelle) {
          <p class="subtitle">{{ donnees()?.libelle }}</p>
        }
      </div>
    </header>

    <section class="page-card">
      <form class="filters" (submit)="soumettre($event)">
        <label>
          Du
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
          Au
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
          {{ chargement() ? 'Chargement…' : 'Afficher' }}
        </button>
      </form>

      @if (chargement()) {
        <p class="status" role="status">Chargement du tableau de bord…</p>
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
          <section class="data-section">
            <h2>Recettes par jour</h2>
            @if (resultat.parJour.length) {
              <div class="table-scroll">
                <table>
                  <thead><tr><th scope="col">Jour</th><th scope="col">Actes</th><th scope="col">Montant</th></tr></thead>
                  <tbody>
                    @for (ligne of resultat.parJour; track ligne.jour) {
                      <tr>
                        <td>{{ ligne.jour }}</td>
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
        }
      }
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
      .heading { margin: 0 0 16px; }
      h1 { margin: 0; font-size: 32px; line-height: 1.2; }
      .subtitle { margin: 6px 0 0; color: var(--muted, #404941); }
      .page-card {
        padding: 22px;
        border: 1px solid var(--line, #c0c9be);
        border-radius: 7px;
        background: var(--surface, #fff);
      }
      .filters {
        display: flex;
        flex-wrap: wrap;
        align-items: end;
        gap: 14px;
        padding-bottom: 20px;
        border-bottom: 1px solid var(--line, #c0c9be);
      }
      label { display: grid; gap: 5px; font-weight: 600; }
      input, select {
        min-height: 40px;
        padding: 7px 9px;
        border: 1px solid var(--line, #c0c9be);
        border-radius: 5px;
        font: inherit;
        background: #fff;
        color: var(--ink, #191c19);
      }
      button {
        min-height: 40px;
        padding: 7px 14px;
        border: 1px solid transparent;
        border-radius: 5px;
        background: var(--forest, #003b1b);
        color: #fff;
        font: inherit;
        cursor: pointer;
      }
      button:disabled { opacity: 0.6; cursor: wait; }
      .field-error, .error { color: #991b1b; }
      .field-error { max-width: 250px; font-weight: 400; }
      .status, .empty { margin: 22px 0 0; color: var(--muted, #404941); }
      .error { margin-top: 20px; }
      .error p { margin: 8px 0 0; }
      .kpis {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 14px;
        margin-top: 20px;
      }
      .kpi {
        display: grid;
        gap: 8px;
        padding: 18px;
        border: 1px solid var(--line, #c0c9be);
        border-radius: 7px;
        background: #f8faf4;
      }
      .kpi span { color: var(--muted, #404941); }
      .kpi strong { font-size: 24px; }
      .data-section { margin-top: 28px; }
      h2 { margin: 0 0 12px; font-size: 20px; }
      .table-scroll { overflow-x: auto; }
      table { width: 100%; border-collapse: collapse; text-align: left; }
      th, td { padding: 11px 12px; border-bottom: 1px solid var(--line, #c0c9be); }
      th { background: #f1f5ee; }
      td:nth-child(n + 2), th:nth-child(n + 2) { text-align: right; }
      @media (max-width: 760px) {
        :host { padding: 18px 14px 32px; }
        .page-card { padding: 16px; }
        .filters { align-items: stretch; flex-direction: column; }
        input, select, button { width: 100%; }
        .kpis { grid-template-columns: 1fr; }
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
