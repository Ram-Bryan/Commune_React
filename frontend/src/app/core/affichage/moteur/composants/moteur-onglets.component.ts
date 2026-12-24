import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { OngletActionDefinition } from '../modeles';

/**
 * Barre d'onglets actionnés (`OngletOP`) : chaque onglet expose un lien ou une
 * action sur place, un objectif (`but`), une classe et le marqueur `onePage`.
 * Les onglets de formulaire restent gérés par `apj-moteur-formulaire`.
 */
@Component({
  selector: 'apj-moteur-onglets',
  standalone: true,
  imports: [RouterLink],
  template: `
    <nav class="moteur-onglets" role="tablist" [attr.aria-label]="libelle()">
      @for (onglet of onglets(); track onglet.id) {
        @if (onglet.href) {
          <a
            [class]="'onglet ' + (onglet.classe ?? '')"
            [class.actif]="actifId() === onglet.id"
            role="tab"
            [attr.aria-selected]="actifId() === onglet.id"
            [attr.aria-current]="actifId() === onglet.id ? 'page' : null"
            [attr.title]="onglet.but ?? null"
            [attr.data-one-page]="onglet.onePage ? 'true' : null"
            [routerLink]="onglet.href"
            [queryParams]="onglet.queryParams ?? null"
            (click)="selectionner(onglet)">
            {{ onglet.libelle }}
          </a>
        } @else {
          <button
            type="button"
            [class]="'onglet ' + (onglet.classe ?? '')"
            [class.actif]="actifId() === onglet.id"
            role="tab"
            [attr.aria-selected]="actifId() === onglet.id"
            [attr.title]="onglet.but ?? null"
            [attr.data-one-page]="onglet.onePage ? 'true' : null"
            (click)="selectionner(onglet)">
            {{ onglet.libelle }}
          </button>
        }
      }
    </nav>
  `,
  styles: [`
    .moteur-onglets {
      display: flex;
      flex-wrap: wrap;
      gap: .4rem;
      max-width: 72rem;
      margin: 1rem auto 0;
      padding: 0 1.25rem;
    }
    .onglet {
      padding: .5rem .9rem;
      border: 1px solid transparent;
      border-radius: .4rem;
      background: transparent;
      color: #475569;
      font: inherit;
      text-decoration: none;
      cursor: pointer;
    }
    .onglet.actif {
      border-color: #bfdbfe;
      background: #eff6ff;
      color: #1d4ed8;
      font-weight: 600;
    }
  `],
})
export class MoteurOngletsComponent {
  readonly onglets = input.required<readonly OngletActionDefinition[]>();
  readonly actifId = input<string | null>(null);
  readonly libelle = input('Onglets');
  readonly selectionne = output<OngletActionDefinition>();

  selectionner(onglet: OngletActionDefinition): void {
    this.selectionne.emit(onglet);
    if (!onglet.href) {
      void onglet.executer?.();
    }
  }
}
