import { Component, computed, input, output } from '@angular/core';
import { lireChemin } from '../engine';
import type { ActionDefinition, DefinitionListe } from '../modeles';
import { MoteurListeComponent } from './moteur-liste.component';

/** Résultat d'un choix de ligne : ligne sélectionnée et valeur du champ retour. */
export interface ChoixLigne<T extends object> {
  ligne: T;
  champ: string;
  valeur: unknown;
}

/**
 * Recherche avec choix (`PageRechercheChoix`) : ajoute une action « Choisir »
 * à chaque ligne de la liste et émet la ligne ainsi que la valeur du champ
 * retour demandé (`champReturn`), sans logique métier propre.
 */
@Component({
  selector: 'apj-moteur-recherche-choix',
  standalone: true,
  imports: [MoteurListeComponent],
  template: `<apj-moteur-liste [definition]="definitionEffective()" />`,
})
export class MoteurRechercheChoixComponent<T extends object> {
  readonly definition = input.required<DefinitionListe<T>>();
  /** Chemin du champ renvoyé à l'appelant ; par défaut la clé de ligne. */
  readonly champRetour = input<string | null>(null);
  readonly libelleChoisir = input('Choisir');
  readonly choisi = output<ChoixLigne<T>>();

  readonly definitionEffective = computed<DefinitionListe<T>>(() => {
    const definition = this.definition();
    const champ = this.champRetour() ?? definition.cleLigne ?? 'id';
    const action: ActionDefinition<T> = {
      id: 'choisir-ligne',
      libelle: this.libelleChoisir(),
      ton: 'primaire',
      executer: (ligne) => {
        this.choisi.emit({ ligne, champ, valeur: lireChemin(ligne, champ) });
      },
    };
    return {
      ...definition,
      actions: [...(definition.actions ?? []), action],
    };
  });
}
