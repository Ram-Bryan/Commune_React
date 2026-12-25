import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ChampAffichage } from './affichage.models';

@Component({
  selector: 'apj-recherche',
  standalone: true,
  imports: [FormsModule],
  template: `
    <form class="apj-search" (ngSubmit)="soumettre()">
      @for (champ of champs; track champ.name) {
        <label class="apj-field">
          <span>{{ champ.label }}</span>
          @if (champ.type === 'select') {
            <select [name]="champ.name" [(ngModel)]="valeurs[champ.name]">
              <option value="">Tous</option>
              @for (option of champ.options ?? []; track option.value) {
                <option [value]="option.value">{{ option.label }}</option>
              }
            </select>
          } @else if (champ.type === 'boolean') {
            <select [name]="champ.name" [(ngModel)]="valeurs[champ.name]">
              <option value="">Tous</option>
              <option value="true">Oui</option>
              <option value="false">Non</option>
            </select>
          } @else {
            <input
              [name]="champ.name"
              [type]="champ.type ?? 'text'"
              [(ngModel)]="valeurs[champ.name]"
            />
          }
        </label>
      }
      <div class="apj-actions">
        <button type="submit">Rechercher</button>
        <button type="button" class="secondary" (click)="effacer()">Réinitialiser</button>
      </div>
    </form>
  `,
  styles: [
    `
      .apj-search {
        display: flex;
        flex-wrap: wrap;
        align-items: end;
        gap: 1rem;
      }
      .apj-field {
        display: grid;
        gap: 0.35rem;
        min-width: 12rem;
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

  soumettre(): void {
    this.rechercher.emit({ ...this.valeurs });
  }
}
