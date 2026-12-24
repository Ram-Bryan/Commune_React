import { Component, computed, input, output } from '@angular/core';
import type { DefinitionFormulaire } from '../modeles';
import { MoteurFormulaireComponent } from './moteur-formulaire.component';
import { MoteurPopupComponent } from './moteur-popup.component';

/**
 * Formulaire déclaratif présenté dans une popup (`PageInsertPopup`).
 *
 * L'enregistrement et l'annulation sont émis vers l'écran appelant, qui
 * décide de la fermeture et du retour (rafraîchissement, navigation, etc.).
 * Le formulaire est détruit à la fermeture : sa prochaine ouverture repart
 * d'un état vierge.
 */
@Component({
  selector: 'apj-moteur-formulaire-popup',
  standalone: true,
  imports: [MoteurPopupComponent, MoteurFormulaireComponent],
  template: `
    @if (ouvert()) {
      <apj-moteur-popup [ouvert]="true" [titre]="titreEffectif()" (fermer)="annuler.emit()">
        <apj-moteur-formulaire
          [definition]="definition()"
          [id]="id()"
          [afficherEntete]="false"
          (enregistrer)="enregistrer.emit($event)"
          (annuler)="annuler.emit()" />
      </apj-moteur-popup>
    }
  `,
})
export class MoteurFormulairePopupComponent<T extends object> {
  readonly definition = input.required<DefinitionFormulaire<T>>();
  readonly id = input<string | null>(null);
  readonly ouvert = input(false);
  readonly titre = input<string | null>(null);
  readonly enregistrer = output<T | Partial<T>>();
  readonly annuler = output<void>();

  readonly titreEffectif = computed(() => this.titre() ?? this.definition().titre);
}
