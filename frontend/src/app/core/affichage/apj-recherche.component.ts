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
        gap: 1rem;
      }
      .apj-field {
        display: grid;
        gap: 0.35rem;
        min-width: 12rem;
      }
      .apj-field label {
        display: grid;
        gap: 0.35rem;
      }
      .apj-field apj-lookup {
        display: block;
      }
      input,
      select {
        font: inherit;
        padding: 0.55rem 0.7rem;
        border: 1px solid var(--line, #c0c9be);
        border-radius: 4px;
        background: var(--surface, #fff);
        color: var(--ink, #191c19);
      }
      .apj-actions {
        display: grid;
        gap: 0.35rem;
        align-self: start;
      }
      .apj-actions::before {
        content: '\\00a0';
        visibility: hidden;
        line-height: normal;
      }
      .apj-actions-buttons {
        display: flex;
        gap: 0.5rem;
      }
      button {
        font: inherit;
        padding: 0.55rem 0.8rem;
        border: 1px solid transparent;
        border-radius: 5px;
        background: var(--forest, #003b1b);
        color: #fff;
        cursor: pointer;
      }
      .secondary {
        border-color: var(--line, #c0c9be);
        background: var(--surface, #fff);
        color: var(--ink, #191c19);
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
