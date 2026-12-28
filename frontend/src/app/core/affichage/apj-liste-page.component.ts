import { Component, EventEmitter, Input, Output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ChampAffichage, ColonneAffichage, LienAffichage, PageResult } from './affichage.models';
import { ApjRechercheComponent } from './apj-recherche.component';
import { ApjTableauComponent } from './apj-tableau.component';
import { ActionMeta } from '../apj/models';

/** Assemble une recherche et son tableau, comme le flux de recherche APJ. */
@Component({
  selector: 'apj-liste-page',
  standalone: true,
  imports: [ApjRechercheComponent, ApjTableauComponent, RouterLink],
  template: `
    <header class="page-heading">
      <div>
        <p class="eyebrow">{{ rubrique }}</p>
        <h1>{{ titre }}</h1>
        @if (description) {
          <p class="description">{{ description }}</p>
        }
      </div>
      @if (creerHref) {
        <a class="create-link" [routerLink]="creerHref">{{ creerLibelle }}</a>
      }
    </header>

    <section class="page-card" aria-labelledby="recherche-title">
    <h2 id="recherche-title" class="visually-hidden">Recherche</h2>
      <apj-recherche
        [champs]="criteres"
        [criteres]="criteresActuels"
        (rechercher)="recherche.emit($event)"
      />
    </section>

    <section class="page-card table-card" aria-labelledby="resultats-title">
    <h2 id="resultats-title" class="visually-hidden">Résultats</h2>
      <apj-tableau
        [page]="page"
        [colonnes]="colonnes"
        [liens]="liens"
        [cleLigne]="cleLigne"
        [messageVide]="messageVide"
        [chargement]="chargement"
        [erreur]="erreur"
        [actions]="actions"
        (actionSuccess)="actionSuccess.emit($event)"
        [triColonne]="triColonne"
        [sensTri]="sensTri"
        [taillesPage]="taillesPage"
        (pageChange)="pageDemandee.emit($event)"
        (triChange)="triChange.emit($event)"
        (taillePageChange)="taillePageChange.emit($event)"
      />
    </section>
  `,
  styles: [
    `
      :host {
        display: block;
        max-width: none;
        margin: 0;
        padding: 28px 24px 46px;
        color: var(--ink);
        background: var(--paper);
      }
      .page-heading {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 1.5rem;
      }
      .eyebrow {
        display: none;
      }
      h1 {
        margin: 0;
        font-family: var(--font-display);
        font-size: 28px;
        line-height: 34px;
      }
      .description {
        margin: 0.45rem 0 0;
        color: var(--muted);
      }
      .page-card {
        margin: 16px 0;
        padding: 16px;
        border: 1px solid var(--line);
        border-radius: 6px;
        background: var(--surface);
      }
      .page-card.table-card {
        padding: 0;
        overflow: hidden;
      }
      .visually-hidden {
        position: absolute;
        width: 1px;
        height: 1px;
        padding: 0;
        margin: -1px;
        overflow: hidden;
        clip: rect(0, 0, 0, 0);
        white-space: nowrap;
        border: 0;
      }
      .create-link {
        padding: 10px 16px;
        border-radius: 4px;
        background: var(--forest);
        color: var(--primary-contrast);
        font-size: 13px;
        font-weight: 600;
        text-decoration: none;
      }
      .create-link:hover {
        background: var(--forest-dark);
        color: var(--primary-hover-contrast);
      }

      @media (max-width: 640px) {
        :host {
          padding: 20px 16px 32px;
        }
        .page-heading {
          align-items: flex-start;
          gap: 16px;
        }
      }
    `,
  ],
})
export class ApjListePageComponent<T extends object> {
  @Input() rubrique = 'Registres';
  @Input({ required: true }) titre!: string;
  @Input() description = '';
  @Input() criteres: readonly ChampAffichage[] = [];
  @Input() criteresActuels: Readonly<Record<string, string>> = {};
  @Input({ required: true }) colonnes: readonly ColonneAffichage<T>[] = [];
  @Input({ required: true }) page!: PageResult<T>;
  @Input() liens: readonly LienAffichage<T>[] = [];
  @Input() creerHref = '';
  @Input() creerLibelle = 'Nouvelle entrée';
  @Input() cleLigne: keyof T | null = 'id' as keyof T;
  @Input() messageVide = 'Aucun résultat.';
  @Input() triColonne: string | null = null;
  @Input() sensTri: 'asc' | 'desc' = 'asc';
  @Input() taillesPage: readonly number[] = [25, 50, 100, 200];
  @Input() taillePage = 25;
  @Input() chargement = false;
  @Input() erreur = '';
  @Input() actions: readonly ActionMeta<T>[] = [];

  @Output() recherche = new EventEmitter<Record<string, string>>();
  @Output() pageDemandee = new EventEmitter<number>();
  @Output() triChange = new EventEmitter<string>();
  @Output() taillePageChange = new EventEmitter<number>();
  @Output() actionSuccess = new EventEmitter<ActionMeta<T>>();
}
