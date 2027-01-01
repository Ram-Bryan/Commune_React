import { Component, EventEmitter, Input, Output } from '@angular/core';
import { ChampMeta, ChampVue, champVisible } from '../models';

@Component({
  selector: 'apj-champ',
  standalone: true,
  template: `
    @if (visible) {
      @if (champ.type === 'hidden') {
        <input type="hidden" [value]="texteValeur" (input)="emettreValeur($event)" />
      } @else if (champ.type === 'geoPoints') {
        <!-- Les points géographiques sont édités par la carte dédiée. -->
      } @else {
        <label class="field">
          <span>{{ vue?.label ?? champ.label }}@if (obligatoire) { <span class="required">*</span> }</span>
          @if (champ.type === 'select') {
            <select
              [required]="obligatoire"
              [disabled]="desactive || lectureSeule"
              (change)="emettreValeur($event)"
            >
              <option value="" [selected]="texteValeur === ''">Sélectionner…</option>
              @for (option of champ.options ?? []; track option.value) {
                <option [value]="option.value" [selected]="option.value === texteValeur">
                  {{ option.label }}
                </option>
              }
            </select>
          } @else if (champ.type === 'textarea') {
            <textarea
              [value]="texteValeur"
              [placeholder]="champ.placeholder ?? ''"
              [required]="obligatoire"
              [attr.minlength]="minLength"
              [attr.maxlength]="maxLength"
              [attr.pattern]="pattern"
              [disabled]="desactive"
              [readOnly]="lectureSeule"
              (input)="emettreValeur($event)"
            ></textarea>
          } @else if (champ.type === 'checkbox') {
            <input
              type="checkbox"
              [checked]="valeur === true"
              [required]="obligatoire"
              [disabled]="desactive || lectureSeule"
              (change)="emettreCase($event)"
            />
          } @else if (champ.type === 'file') {
            <input
              type="file"
              [required]="obligatoire"
              [disabled]="desactive"
              (change)="emettreFichier($event)"
            />
          } @else if (champ.type === 'date') {
            <input
              type="date"
              [value]="texteValeur"
              [required]="obligatoire"
              [disabled]="desactive"
              [readOnly]="lectureSeule"
              (input)="emettreDate($event)"
              (change)="emettreDate($event)"
            />
          } @else {
            <input
              [type]="champ.type"
              [value]="texteValeur"
              [placeholder]="champ.placeholder ?? ''"
              [required]="obligatoire"
              [attr.min]="min"
              [attr.max]="max"
              [attr.minlength]="minLength"
              [attr.maxlength]="maxLength"
              [attr.pattern]="pattern"
              [disabled]="desactive"
              [readOnly]="lectureSeule"
              (input)="emettreValeur($event)"
            />
          }
          @if (champ.helpText) {
            <small>{{ champ.helpText }}</small>
          }
        </label>
      }
    }
  `,
  styles: [
    `
      .field {
        display: grid;
        gap: 6px;
        min-width: 0;
        color: var(--ink);
        font-size: 12px;
        font-weight: 600;
      }
      input,
      select,
      textarea {
        min-width: 0;
        min-height: 38px;
        font: inherit;
        padding: 8px 12px;
        border: 1px solid var(--line);
        border-radius: 4px;
        background: var(--surface);
        color: var(--ink);
        font-size: 13px;
        font-weight: 400;
      }
      input:not([type='checkbox']),
      select,
      textarea {
        width: 100%;
      }
      textarea {
        min-height: 96px;
        resize: vertical;
      }
      input[type='checkbox'] {
        justify-self: start;
      }
      .required {
        margin-left: 0.25rem;
        color: var(--danger);
      }
      small {
        color: var(--muted);
        font-size: 11px;
        font-weight: 400;
      }
    `,
  ],
})
export class ApjChampComponent {
  @Input({ required: true }) champ!: ChampMeta;
  @Input() vue?: ChampVue;
  @Input() valeur: unknown = null;
  @Input() valeurs: Readonly<Record<string, unknown>> = {};
  @Output() valeurChange = new EventEmitter<unknown>();

  get visible(): boolean {
    return champVisible(this.vue, this.valeurs);
  }

  get obligatoire(): boolean {
    return this.vue?.required ?? this.champ.required ?? false;
  }

  get desactive(): boolean {
    return this.vue?.disabled ?? false;
  }

  get lectureSeule(): boolean {
    return this.vue?.readonly ?? false;
  }

  get min(): number | null {
    return this.valeurNumerique('min');
  }

  get max(): number | null {
    return this.valeurNumerique('max');
  }

  get minLength(): number | null {
    return this.valeurNumerique('minLength');
  }

  get maxLength(): number | null {
    if (typeof this.champ.maxLength === 'number' && this.champ.maxLength > 0) {
      return this.champ.maxLength;
    }
    return this.valeurNumerique('maxLength');
  }

  get pattern(): string | null {
    const rule = this.champ.validations?.find((item) => item.type === 'pattern');
    return rule?.type === 'pattern' && typeof rule.valeur === 'string' ? rule.valeur : null;
  }

  get texteValeur(): string {
    return typeof this.valeur === 'string' || typeof this.valeur === 'number'
      ? String(this.valeur)
      : '';
  }

  emettreValeur(event: Event): void {
    const target = event.target;
    if (
      !(target instanceof HTMLInputElement) &&
      !(target instanceof HTMLSelectElement) &&
      !(target instanceof HTMLTextAreaElement)
    ) {
      throw new TypeError('Événement de champ invalide.');
    }
    if (this.champ.type === 'number' && target instanceof HTMLInputElement) {
      this.valeurChange.emit(target.value === '' ? null : target.valueAsNumber);
      return;
    }
    this.valeurChange.emit(target.value);
  }

  emettreCase(event: Event): void {
    if (!(event.target instanceof HTMLInputElement)) {
      throw new TypeError('Événement de case à cocher invalide.');
    }
    this.valeurChange.emit(event.target.checked);
  }

  emettreFichier(event: Event): void {
    if (!(event.target instanceof HTMLInputElement)) {
      throw new TypeError('Événement de fichier invalide.');
    }
    this.valeurChange.emit(event.target.files?.item(0) ?? null);
  }

  emettreDate(event: Event): void {
    if (!(event.target instanceof HTMLInputElement)) {
      throw new TypeError('Événement de date invalide.');
    }
    this.valeurChange.emit(event.target.value);
  }

  private valeurNumerique(type: 'min' | 'max' | 'minLength' | 'maxLength'): number | null {
    const rule = this.champ.validations?.find((item) => item.type === type);
    return rule && 'valeur' in rule && typeof rule.valeur === 'number' ? rule.valeur : null;
  }
}
