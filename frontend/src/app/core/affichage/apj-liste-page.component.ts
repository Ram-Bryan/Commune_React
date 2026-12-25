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
      <h2 id="recherche-title">Recherche</h2>
      <apj-recherche
        [champs]="criteres"
        [criteres]="criteresActuels"
        (rechercher)="recherche.emit($event)"
      />
    </section>

    <section class="page-card" aria-labelledby="resultats-title">
      <h2 id="resultats-title">
        Résultats <span class="count">({{ page.total }})</span>
      </h2>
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
        padding: 28px 28px 46px;
        color: var(--ink, #191c19);
        background: var(--paper, #f8faf4);
      }
      .page-heading {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 1.5rem;
      }
      .eyebrow {
        margin: 0 0 0.35rem;
        color: var(--forest, #003b1b);
        font-size: 0.8rem;
        text-transform: uppercase;
        letter-spacing: 0.08em;
      }
      h1 {
        margin: 0;
        font-size: 1.8rem;
      }
      .description {
        margin: 0.45rem 0 0;
        color: var(--muted, #404941);
      }
      .page-card {
        margin: 1rem 0;
        padding: 22px;
        border: 1px solid var(--line, #c0c9be);
        border-radius: 7px;
        background: var(--surface, #fff);
      }
      h2 {
        margin: 0 0 1rem;
        font-size: 1.1rem;
      }
      .count {
        color: var(--muted, #404941);
        font-weight: 400;
      }
      .create-link {
        padding: 0.65rem 0.9rem;
        border-radius: 5px;
        background: var(--forest, #003b1b);
        color: white;
        text-decoration: none;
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
  @Input() cleLigne: keyof T | null = null;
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
