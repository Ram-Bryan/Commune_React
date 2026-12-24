import { Component, computed, input, output, signal, viewChild } from '@angular/core';
import { lireChemin } from '../engine';
import type {
  ActionDefinition,
  DefinitionFormulaire,
  DefinitionListe,
} from '../modeles';
import { MoteurFormulairePopupComponent } from './moteur-formulaire-popup.component';
import { MoteurListeComponent } from './moteur-liste.component';

/**
 * Recherche avec mise à jour (`PageRechercheUpdate`) : chaque ligne de la
 * liste propose une action d'édition qui ouvre le formulaire déclaratif de la
 * ligne dans une popup, puis rafraîchit les résultats après enregistrement.
 */
@Component({
  selector: 'apj-moteur-recherche-update',
  standalone: true,
  imports: [MoteurListeComponent, MoteurFormulairePopupComponent],
  template: `
    <apj-moteur-liste [definition]="definitionEffective()" />
    <apj-moteur-formulaire-popup
      [definition]="definitionEdition()"
      [id]="editionId()"
      [ouvert]="editionOuverte()"
      [titre]="titreEdition()"
      (enregistrer)="enregistrerEdition($event)"
      (annuler)="fermerEdition()" />
  `,
})
export class MoteurRechercheUpdateComponent<T extends object> {
  readonly definition = input.required<DefinitionListe<T>>();
  readonly definitionEdition = input.required<DefinitionFormulaire<T>>();
  readonly libelleEditer = input('Modifier la ligne');
  readonly titreEdition = input<string | null>(null);
  readonly enregistre = output<T | Partial<T>>();

  readonly editionId = signal<string | null>(null);
  readonly editionOuverte = signal(false);
  private readonly liste = viewChild(MoteurListeComponent);

  readonly definitionEffective = computed<DefinitionListe<T>>(() => {
    const definition = this.definition();
    const cle = definition.cleLigne ?? 'id';
    const action: ActionDefinition<T> = {
      id: 'edition-ligne',
      libelle: this.libelleEditer(),
      ton: 'primaire',
      executer: (ligne) => {
        const valeur = lireChemin(ligne, cle);
        if (valeur === null || valeur === undefined || String(valeur).trim() === '') {
          return;
        }
        this.editionId.set(String(valeur));
        this.editionOuverte.set(true);
      },
    };
    return {
      ...definition,
      actions: [...(definition.actions ?? []), action],
    };
  });

  enregistrerEdition(donnees: T | Partial<T>): void {
    this.fermerEdition();
    this.liste()?.rafraichir();
    this.enregistre.emit(donnees);
  }

  fermerEdition(): void {
    this.editionOuverte.set(false);
    this.editionId.set(null);
  }
}
