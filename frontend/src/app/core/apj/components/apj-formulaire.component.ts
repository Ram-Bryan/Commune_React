import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormRecord,
  ReactiveFormsModule,
} from '@angular/forms';
import { ApiProblem } from '../../api/api.models';
import { ChampMeta, ChampVue, ResourceMeta } from '../models';
import { ApjChampComponent } from './apj-champ.component';
import { ApjLookupComponent } from './apj-lookup.component';
import { erreursChamp, validateursChamp, valeurInitialeChamp } from './apj-form-validation';

@Component({
  selector: 'apj-formulaire',
  standalone: true,
  imports: [ReactiveFormsModule, ApjChampComponent, ApjLookupComponent],
  template: `
    <form class="apj-form" [formGroup]="form" (ngSubmit)="soumettre()">
      @for (champVue of champs; track champVue.name) {
        @if (meta(champVue.name); as champMeta) {
          <div class="form-field">
            @if (champMeta.lookup; as lookup) {
              <apj-lookup
                [lookup]="lookup"
                [label]="champVue.label ?? champMeta.label"
                [placeholder]="champMeta.placeholder ?? 'Rechercher…'"
                [valeur]="form.controls[champVue.name].value"
                [initialLabel]="libelleInitial(lookup.initialLabelField)"
                [required]="obligatoire(champMeta, champVue)"
                [disabled]="champVue.disabled ?? false"
                [readOnly]="champVue.readonly ?? false"
                (valeurChange)="changer(champVue.name, $event)"
              />
            } @else {
              <apj-champ
                [champ]="champMeta"
                [vue]="champVue"
                [valeur]="form.controls[champVue.name].value"
                [valeurs]="form.getRawValue()"
                (valeurChange)="changer(champVue.name, $event)"
              />
            }
            @if (erreurs(champVue.name).length) {
              <ul class="field-errors" role="alert">
                @for (message of erreurs(champVue.name); track message) {
                  <li>{{ message }}</li>
                }
              </ul>
            }
          </div>
        }
      }
      <div class="actions">
        <button type="submit" [disabled]="envoiEnCours">
          {{ envoiEnCours ? 'Enregistrement…' : libelleAction }}
        </button>
        <button type="button" class="secondary" (click)="annuler.emit()">Annuler</button>
      </div>
    </form>
  `,
  styles: [
    `
      .apj-form {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr));
        gap: 1rem;
      }
      .form-field {
        min-width: 0;
      }
      .actions {
        grid-column: 1/-1;
        display: flex;
        gap: 0.6rem;
      }
      button {
        font: inherit;
        padding: 0.6rem 0.9rem;
        border: 0;
        border-radius: 0.4rem;
        cursor: pointer;
      }
      .secondary {
        background: #e2e8f0;
      }
      .field-errors {
        margin: 0.35rem 0 0;
        padding-left: 1.2rem;
        color: #991b1b;
        font-size: 0.9rem;
      }
    `,
  ],
})
export class ApjFormulaireComponent<T extends object> implements OnChanges {
  @Input({ required: true }) resource!: ResourceMeta<T>;
  @Input() champs: readonly ChampVue[] = [];
  @Input() valeurs: Readonly<Record<string, unknown>> = {};
  @Input() serverErrors: Readonly<Record<string, readonly string[]>> = {};
  @Input() libelleAction = 'Enregistrer';
  @Input() envoiEnCours = false;
  @Output() enregistrer = new EventEmitter<Record<string, unknown>>();
  @Output() annuler = new EventEmitter<void>();

  readonly form = new FormRecord<AbstractControl<unknown>>({});

  ngOnChanges(): void {
    const names = new Set(this.champs.map((champ) => champ.name));
    for (const name of Object.keys(this.form.controls)) {
      if (!names.has(name)) this.form.removeControl(name);
    }

    for (const champVue of this.champs) {
      const meta = this.meta(champVue.name);
      const initial = Object.hasOwn(this.valeurs, champVue.name)
        ? this.valeurs[champVue.name]
        : valeurInitialeChamp(meta);
      const validators = validateursChamp(meta, champVue);
      const control = this.form.controls[champVue.name];
      if (control) {
        control.setValidators(validators);
        control.setValue(initial, { emitEvent: false });
        if (champVue.disabled || champVue.readonly) control.disable({ emitEvent: false });
        else control.enable({ emitEvent: false });
        control.updateValueAndValidity({ emitEvent: false });
      } else {
        this.form.addControl(
          champVue.name,
          new FormControl<unknown>(
            { value: initial, disabled: !!champVue.disabled || !!champVue.readonly },
            { validators },
          ),
        );
      }
    }
    for (const [name, messages] of Object.entries(this.serverErrors)) {
      const control = this.form.controls[name];
      if (control && messages.length) {
        control.setErrors({ ...(control.errors ?? {}), server: messages });
      }
    }
  }

  meta(name: string): ChampMeta {
    const meta = this.resource.fields.find((field) => field.name === name);
    if (!meta) throw new Error(`Champ "${name}" absent de "${this.resource.name}".`);
    return meta;
  }

  libelleInitial(fieldName?: string): string {
    const value = fieldName ? this.valeurs[fieldName] : null;
    return typeof value === 'string' || typeof value === 'number' ? String(value) : '';
  }

  obligatoire(meta: ChampMeta, vue: ChampVue): boolean {
    return (
      vue.required ??
      meta.validations?.some((rule) => rule.type === 'required') ??
      false
    );
  }

  changer(name: string, value: unknown): void {
    const control = this.form.controls[name];
    if (!control) throw new Error(`Contrôle de formulaire inconnu : ${name}`);
    control.setValue(value);
    if (control.errors?.['server']) {
      const errors = { ...control.errors };
      delete errors['server'];
      control.setErrors(Object.keys(errors).length ? errors : null);
    }
  }

  erreurs(name: string): string[] {
    const control = this.form.controls[name];
    if (!control || (!control.touched && !control.dirty && !control.errors?.['server'])) return [];
    return erreursChamp(this.meta(name), control);
  }

  soumettre(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const values = this.form.getRawValue();
    for (const champ of this.champs) {
      if (
        champ.submit === false ||
        (this.meta(champ.name).type === 'hidden' && values[champ.name] === '')
      ) {
        delete values[champ.name];
      }
    }
    this.enregistrer.emit(values);
  }
}
