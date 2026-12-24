import { Component, input, output } from '@angular/core';

/**
 * Conteneur modal générique du moteur d'affichage.
 *
 * Il ne porte aucune logique métier : il fournit un dialogue accessible
 * (`role="dialog"`, `aria-modal`), se ferme par le bouton, la touche Échap ou
 * un clic sur le fond, et projette son contenu.
 */
@Component({
  selector: 'apj-moteur-popup',
  standalone: true,
  host: {
    '(document:keydown.escape)': 'surEchap()',
  },
  template: `
    @if (ouvert()) {
      <div class="popup-fond" (click)="surClicFond($event)">
        <section
          class="popup-dialogue"
          role="dialog"
          aria-modal="true"
          [attr.aria-label]="titre()"
          tabindex="-1">
          <header class="popup-entete">
            <h2 class="popup-titre">{{ titre() }}</h2>
            <button
              type="button"
              class="popup-fermer"
              aria-label="Fermer la fenêtre"
              (click)="fermer.emit()">
              ×
            </button>
          </header>
          <div class="popup-corps">
            <ng-content />
          </div>
        </section>
      </div>
    }
  `,
  styles: [`
    .popup-fond {
      position: fixed;
      inset: 0;
      z-index: 1000;
      display: grid;
      place-items: center;
      padding: 1rem;
      background: rgba(15, 23, 42, .55);
      overflow-y: auto;
    }
    .popup-dialogue {
      width: min(100%, 60rem);
      max-height: calc(100vh - 2rem);
      overflow-y: auto;
      border-radius: .7rem;
      background: #fff;
      box-shadow: 0 24px 60px rgba(15, 23, 42, .35);
    }
    .popup-entete {
      position: sticky;
      top: 0;
      z-index: 1;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      padding: .9rem 1.25rem;
      border-bottom: 1px solid #e2e8f0;
      background: #fff;
    }
    .popup-titre { margin: 0; font-size: 1.15rem; color: #172033; }
    .popup-fermer {
      display: inline-grid;
      place-items: center;
      width: 2.2rem;
      height: 2.2rem;
      border: 1px solid #cbd5e1;
      border-radius: .4rem;
      background: #f8fafc;
      color: #334155;
      font-size: 1.35rem;
      line-height: 1;
      cursor: pointer;
    }
    .popup-fermer:hover { background: #e2e8f0; }
  `],
})
export class MoteurPopupComponent {
  readonly ouvert = input(false);
  readonly titre = input('');
  readonly fermer = output<void>();

  surEchap(): void {
    if (this.ouvert()) {
      this.fermer.emit();
    }
  }

  surClicFond(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.fermer.emit();
    }
  }
}
