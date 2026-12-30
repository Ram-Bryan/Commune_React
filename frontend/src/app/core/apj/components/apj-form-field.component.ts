import { Component, EventEmitter, Input, Output } from '@angular/core';
import { ChampMeta, ChampVue, champVisible } from '../models';
import { ApjLookupOption } from '../services';
import { ApjChampComponent } from './apj-champ.component';
import { ApjLookupComponent } from './apj-lookup.component';

/** Rendu commun d'un champ de formulaire : lookup ou input, label et erreurs. */
@Component({
  selector: 'apj-form-field',
  standalone: true,
  imports: [ApjChampComponent, ApjLookupComponent],
  template: `
    @if (visible) {
      <div class="form-field">
        @if (champ.lookup; as lookup) {
          <apj-lookup
            [lookup]="lookup"
            [label]="vue.label ?? champ.label"
            [placeholder]="champ.placeholder ?? lookupPlaceholder"
            [valeur]="valeur"
            [initialLabel]="libelleInitial"
            [contextValues]="contextValues"
            [required]="obligatoire"
            [disabled]="vue.disabled ?? false"
            [readOnly]="vue.readonly ?? false"
            (optionChange)="optionChange.emit($event)"
          />
        } @else {
          <apj-champ
            [champ]="champ"
            [vue]="vue"
            [valeur]="valeur"
            [valeurs]="valeurs"
            (valeurChange)="valeurChange.emit($event)"
          />
        }
        @if (erreurs.length) {
          <ul class="field-errors" role="alert">
            @for (message of erreurs; track message) {
              <li>{{ message }}</li>
            }
          </ul>
        }
      </div>
    }
  `,
  styles: [
    `
      :host {
        display: contents;
        min-width: 0;
      }
      .form-field {
        min-width: 0;
      }
      .field-errors {
        margin: 0.35rem 0 0;
        padding-left: 1.2rem;
        color: var(--danger);
        font-size: 0.9rem;
      }
    `,
  ],
})
export class ApjFormFieldComponent {
  @Input({ required: true }) champ!: ChampMeta;
  @Input({ required: true }) vue!: ChampVue;
  @Input() valeur: unknown = null;
  @Input() valeurs: Readonly<Record<string, unknown>> = {};
  @Input() contextValues: Readonly<Record<string, unknown>> = {};
  @Input() libelleInitial = '';
  @Input() obligatoire = false;
  @Input() erreurs: readonly string[] = [];
  @Input() lookupPlaceholder = 'Rechercher…';
  @Output() valeurChange = new EventEmitter<unknown>();
  @Output() optionChange = new EventEmitter<ApjLookupOption | null>();

  get visible(): boolean {
    return champVisible(this.vue, this.valeurs);
  }
}
