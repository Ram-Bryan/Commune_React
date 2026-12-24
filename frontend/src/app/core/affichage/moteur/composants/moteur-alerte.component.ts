import { Component, input, output } from '@angular/core';
import type { AlerteDefinition } from '../modeles';

/**
 * Alerte / notification déclarative du moteur d'affichage.
 *
 * Transposition accessible de `Alert` : tons `info`, `succes`,
 * `avertissement` et `erreur`, titre facultatif, message et fermeture
 * optionnelle. Aucune génération de script ni de HTML en chaîne.
 */
@Component({
  selector: 'apj-moteur-alerte',
  standalone: true,
  template: `
    <div
      [class]="'alerte alerte-' + (definition().ton ?? 'info')"
      [attr.role]="definition().ton === 'erreur' ? 'alert' : 'status'">
      <div class="alerte-contenu">
        @if (definition().titre) {
          <strong class="alerte-titre">{{ definition().titre }}</strong>
        }
        <span class="alerte-message">{{ definition().message }}</span>
      </div>
      @if (definition().fermable !== false) {
        <button
          type="button"
          class="alerte-fermer"
          aria-label="Fermer l’alerte"
          (click)="fermer.emit()">
          ×
        </button>
      }
    </div>
  `,
  styles: [`
    .alerte {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: .75rem;
      padding: .75rem 1rem;
      border: 1px solid transparent;
      border-radius: .45rem;
    }
    .alerte-contenu { display: grid; gap: .2rem; }
    .alerte-titre { font-size: .95rem; }
    .alerte-message { white-space: pre-line; }
    .alerte-info { border-color: #bfdbfe; background: #eff6ff; color: #1e3a8a; }
    .alerte-succes { border-color: #bbf7d0; background: #f0fdf4; color: #166534; }
    .alerte-avertissement { border-color: #fde68a; background: #fffbeb; color: #92400e; }
    .alerte-erreur { border-color: #fecaca; background: #fee2e2; color: #991b1b; }
    .alerte-fermer {
      border: 0;
      background: transparent;
      color: inherit;
      font-size: 1.25rem;
      line-height: 1;
      cursor: pointer;
      padding: .1rem .25rem;
    }
  `],
})
export class MoteurAlerteComponent {
  readonly definition = input.required<AlerteDefinition>();
  readonly fermer = output<void>();
}
