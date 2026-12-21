import { Component } from '@angular/core';
import { ApjListePageComponent } from '../../core/affichage/apj-liste-page.component';
import { PageRecherche } from '../../core/affichage/affichage.models';
import {
  CommuneRow,
  communeColonnes,
  communeLiens,
  communeRecherche,
} from './commune-affichages.config';

@Component({
  selector: 'commune-communes-page',
  standalone: true,
  imports: [ApjListePageComponent],
  template: `
    <apj-liste-page
      titre="Communes"
      description="Recherche et consultation des communes."
      [criteres]="criteres"
      [criteresActuels]="criteresActuels"
      [colonnes]="colonnes"
      [liens]="liens"
      creerHref="/commune/communes/nouvelle"
      [page]="page"
      [cleLigne]="'id'"
      messageVide="Aucune commune reçue du serveur."
      (recherche)="rechercher($event)"
      (pageDemandee)="changerPage($event)" />
    <p class="api-note">L’écran est prêt. Le chargement des données attend le contrat REST du backend Java.</p>
  `,
  styles: [`
    .api-note { max-width:72rem; margin:0 auto 2rem; padding:0 1.25rem; color:#64748b; font-size:.9rem; }
  `],
})
export class CommunesPageComponent {
  readonly criteres = communeRecherche;
  readonly colonnes = communeColonnes;
  readonly liens = communeLiens;
  readonly page: PageRecherche<CommuneRow> = {
    rows: [],
    page: 1,
    pageSize: 25,
    total: 0,
  };
  criteresActuels: Record<string, string> = {};
  pageDemandee = 1;

  rechercher(criteres: Record<string, string>): void {
    this.criteresActuels = { ...criteres };
    this.pageDemandee = 1;
  }

  changerPage(page: number): void {
    this.pageDemandee = page;
  }
}
