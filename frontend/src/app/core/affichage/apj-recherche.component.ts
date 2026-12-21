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
          } @else {
            <input [name]="champ.name" [type]="champ.type ?? 'text'" [(ngModel)]="valeurs[champ.name]" />
          }
        </label>
      }
      <div class="apj-actions">
        <button type="submit">Rechercher</button>
        <button type="button" class="secondary" (click)="effacer()">Réinitialiser</button>
      </div>
    </form>
  `,
  styles: [`
    .apj-search { display:flex; flex-wrap:wrap; align-items:end; gap:1rem; }
    .apj-field { display:grid; gap:.35rem; min-width:12rem; }
    input, select { font:inherit; padding:.55rem .7rem; border:1px solid #cbd5e1; border-radius:.4rem; }
    .apj-actions { display:flex; gap:.5rem; }
    button { font:inherit; padding:.55rem .8rem; border:0; border-radius:.4rem; cursor:pointer; }
    .secondary { background:#e2e8f0; }
  `],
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
