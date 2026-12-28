import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ChampAffichage } from './affichage.models';
import { ApjLookupComponent } from '../apj/components/apj-lookup.component';

@Component({
  selector: 'apj-recherche',
  standalone: true,
  imports: [FormsModule, ApjLookupComponent],
  template: `
    <form class="apj-search" (ngSubmit)="soumettre()">
      @for (champ of champs; track champ.name) {
        <div class="apj-field">
          @if (champ.lookup) {
            <apj-lookup
              [lookup]="champ.lookup"
              [label]="champ.label"
              [placeholder]="champ.placeholder ?? 'Rechercher…'"
              [valeur]="valeurs[champ.name]"
              [initialLabel]="valeurs[champ.name] || ''"
              (valeurChange)="mettreAJour(champ.name, $event)"
            />
          } @else {
            <label>
              <span>{{ champ.label }}</span>
              @if (champ.type === 'select') {
                <select [name]="champ.name" [(ngModel)]="valeurs[champ.name]">
                  <option value="">Tous</option>
                  @for (option of champ.options ?? []; track option.value) {
                    <option [value]="option.value">{{ option.label }}</option>
                  }
                </select>
              } @else if (champ.type === 'checkbox') {
                <select [name]="champ.name" [(ngModel)]="valeurs[champ.name]">
                  <option value="">Tous</option>
                  <option value="true">Oui</option>
                  <option value="false">Non</option>
                </select>
              } @else {
                <input
                  [name]="champ.name"
                  [type]="champ.type ?? 'text'"
                  [placeholder]="champ.placeholder ?? ''"
                  [(ngModel)]="valeurs[champ.name]"
                />
              }
            </label>
          }
        </div>
      }
      <div class="apj-actions">
        <div class="apj-actions-buttons">
          <button type="submit">Rechercher</button>
          <button type="button" class="secondary" (click)="effacer()">Réinitialiser</button>
        </div>
      </div>
    </form>
  `,
  styles: [
    `
      .apj-search {
        display: flex;
        flex-wrap: wrap;
        align-items: start;
        gap: 12px 16px;
      }
      .apj-field {
        display: grid;
        gap: 6px;
        min-width: 12rem;
        flex: 1 1 180px;
      }
      .apj-field label {
        display: grid;
        gap: 6px;
        color: var(--ink);
        font-size: 12px;
        font-weight: 600;
      }
      .apj-field apj-lookup {
        display: block;
      }
      input,
      select {
        min-height: 38px;
        font: inherit;
        padding: 8px 12px;
        border: 1px solid var(--line);
        border-radius: 4px;
        background: var(--surface);
        color: var(--ink);
        font-size: 13px;
      }
      .apj-actions {
        display: grid;
        gap: 6px;
        align-self: start;
        margin-left: auto;
      }
      .apj-actions::before {
        content: '\\00a0';
        visibility: hidden;
        line-height: normal;
      }
      .apj-actions-buttons {
        display: flex;
        gap: 8px;
      }
      button {
        font: inherit;
        min-height: 38px;
        padding: 8px 14px;
        border: 1px solid var(--forest);
        border-radius: 4px;
        background: var(--forest);
        color: var(--primary-contrast);
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
      }
      .secondary {
        border-color: var(--line);
        background: var(--surface);
        color: var(--ink);
      }
      button:hover {
        background: var(--forest-dark);
        color: var(--primary-hover-contrast);
      }
      .secondary:hover {
        background: var(--surface-low);
        color: var(--ink);
      }

      @media (max-width: 640px) {
        .apj-actions {
          margin-left: 0;
        }
      }
    `,
  ],
})
export class ApjRechercheComponent {
  @Input() champs: readonly ChampAffichage[] = [];
  @Input() set criteres(value: Readonly<Record<string, string>> | null) {
    this.valeurs = { ...(value ?? {}) };
  }
  @Output() rechercher = new EventEmitter<Record<string, string>>();

  valeurs: Record<string, string> = {};

  effacer(): void {
    this.valeurs = {};
    this.rechercher.emit({});
  }

  mettreAJour(champ: string, valeur: unknown): void {
    if (valeur == null || valeur === '') {
      delete this.valeurs[champ];
      return;
    }
    if (typeof valeur !== 'string' && typeof valeur !== 'number' && typeof valeur !== 'boolean') {
      throw new TypeError('Valeur de critère de recherche invalide.');
    }
    this.valeurs[champ] = String(valeur);
  }

  soumettre(): void {
    this.rechercher.emit({ ...this.valeurs });
  }
}
