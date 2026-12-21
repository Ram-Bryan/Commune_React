import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ApjListePageComponent } from '../../core/affichage/apj-liste-page.component';
import { PageRecherche } from '../../core/affichage/affichage.models';
import { USE_MOCK_API } from '../../core/api/api.config';
import { apiProblemMessage } from '../../core/api/api-error';
import { ApiProblem } from '../../core/api/api.models';
import {
  CommuneRow,
  communeColonnes,
  communeLiens,
  communeRecherche,
} from './commune-affichages.config';
import { CommuneService } from './commune.service';

@Component({
  selector: 'commune-communes-page',
  standalone: true,
  imports: [ApjListePageComponent],
  template: `
    <apj-liste-page
      titre="Communes"
      description="Recherche et consultation des communes."
      [criteres]="criteres"
      [criteresActuels]="criteresActuels()"
      [colonnes]="colonnes"
      [liens]="liens"
      creerHref="/commune/communes/nouvelle"
      [page]="page()"
      [cleLigne]="'id'"
      messageVide="Aucune commune reçue du serveur."
      (recherche)="rechercher($event)"
      (pageDemandee)="changerPage($event)" />
    @if (modeMock) {
      <p class="api-note">Mode démonstration : les données proviennent du mock local.</p>
    }
    @if (chargement()) {
      <p class="api-note" role="status">Chargement des communes…</p>
    }
    @if (erreur()) {
      <p class="api-note api-error" role="alert">{{ erreur() }}</p>
    }
  `,
  styles: [`
    .api-note { max-width:72rem; margin:0 auto 2rem; padding:0 1.25rem; color:#64748b; font-size:.9rem; }
    .api-error { color:#991b1b; }
  `],
})
export class CommunesPageComponent {
  private readonly communeService = inject(CommuneService);
  private readonly destroyRef = inject(DestroyRef);

  readonly criteres = communeRecherche;
  readonly colonnes = communeColonnes;
  readonly liens = communeLiens;
  readonly modeMock = USE_MOCK_API;

  readonly page = signal<PageRecherche<CommuneRow>>({
    rows: [],
    page: 1,
    pageSize: 25,
    total: 0,
  });
  readonly criteresActuels = signal<Record<string, string>>({});
  readonly chargement = signal(false);
  readonly erreur = signal('');

  private numeroRequete = 0;

  constructor() {
    this.charger(1, {});
  }

  rechercher(criteres: Record<string, string>): void {
    this.criteresActuels.set({ ...criteres });
    this.charger(1, criteres);
  }

  changerPage(page: number): void {
    this.charger(page, this.criteresActuels());
  }

  private charger(page: number, criteres: Record<string, string>): void {
    const requete = ++this.numeroRequete;
    this.chargement.set(true);
    this.erreur.set('');

    this.communeService
      .rechercher({
        nom: criteres['nom'] ?? '',
        page,
        pageSize: this.page().pageSize,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: resultat => {
          if (requete !== this.numeroRequete) {
            return;
          }
          this.page.set(resultat);
          this.chargement.set(false);
        },
        error: (probleme: ApiProblem) => {
          if (requete !== this.numeroRequete) {
            return;
          }
          this.erreur.set(apiProblemMessage(probleme));
          this.chargement.set(false);
        },
      });
  }
}
