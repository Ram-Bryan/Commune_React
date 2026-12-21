import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ChampAffichage } from './affichage.models';

@Component({
  selector: 'apj-formulaire',
  standalone: true,
  imports: [FormsModule],
  template: `
    <form class="apj-form" (ngSubmit)="soumettre()">
      @for (champ of champs; track champ.name) {
        @if (champ.type === 'hidden') {
          <input type="hidden" [name]="champ.name" [(ngModel)]="brouillon[champ.name]" />
        } @else {
          <label class="apj-field">
            <span>{{ champ.label }}</span>
            @if (champ.type === 'select') {
              <select [name]="champ.name" [(ngModel)]="brouillon[champ.name]" [required]="champ.required ?? false" [disabled]="champ.readonly ?? false">
                <option value="">Sélectionner…</option>
                @for (option of champ.options ?? []; track option.value) {
                  <option [value]="option.value">{{ option.label }}</option>
                }
              </select>
            } @else {
              <input [name]="champ.name" [type]="champ.type ?? 'text'" [(ngModel)]="brouillon[champ.name]"
                     [required]="champ.required ?? false" [readonly]="champ.readonly ?? false" />
            }
          </label>
        }
      }
      <div class="actions">
        <button type="submit" [disabled]="envoiEnCours">{{ envoiEnCours ? 'Enregistrement…' : libelleAction }}</button>
        <button type="button" class="secondary" (click)="annuler.emit()">Annuler</button>
      </div>
    </form>
  `,
  styles: [`
    .apj-form { display:grid; grid-template-columns:repeat(auto-fit,minmax(15rem,1fr)); gap:1rem; }
    .apj-field { display:grid; gap:.35rem; } input, select { font:inherit; padding:.6rem; border:1px solid #cbd5e1; border-radius:.4rem; }
    .actions { grid-column:1/-1; display:flex; gap:.6rem; } button { font:inherit; padding:.6rem .9rem; border:0; border-radius:.4rem; cursor:pointer; }
    .secondary { background:#e2e8f0; }
  `],
})
export class ApjFormulaireComponent {
  @Input() champs: readonly ChampAffichage[] = [];
  brouillon: Record<string, string> = {};
  @Input() set valeurs(valeursInitiales: Record<string, string>) {
    this.brouillon = { ...(valeursInitiales ?? {}) };
  }
  @Input() libelleAction = 'Enregistrer';
  @Input() envoiEnCours = false;
  @Output() enregistrer = new EventEmitter<Record<string, string>>();
  @Output() annuler = new EventEmitter<void>();

  soumettre(): void {
    this.enregistrer.emit({ ...this.brouillon });
  }
}
