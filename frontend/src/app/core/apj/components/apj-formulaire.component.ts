import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormRecord,
  ReactiveFormsModule,
} from '@angular/forms';
import { ApiProblem } from '../../api/api.models';
import { ChampMeta, ChampVue, ResourceMeta } from '../models';
import { ApjLookupOption } from '../services';
import { ApjChampComponent } from './apj-champ.component';
import {
  appliquerGeneration,
  EtatChampGenere,
  etatApresSaisieGeneree,
  initialiserGeneration,
} from './apj-generation';
import { ApjLookupComponent } from './apj-lookup.component';
import {
  erreursChamp,
  validateursChamp,
  valeurInitialeChamp,
} from './apj-form-validation';

@Component({
  selector: 'apj-formulaire',
  standalone: true,
  imports: [ReactiveFormsModule, ApjChampComponent, ApjLookupComponent],
  template: `
    <form class="apj-form" [formGroup]="form" (ngSubmit)="soumettre()">
      @for (champVue of champs; track champVue.name) {
        @if (meta(champVue.name); as champMeta) {
          @if (champVue.visible !== false) {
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
                (optionChange)="changerOption(champVue.name, $event)"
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
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 14px 16px;
        max-width: 900px;
      }
      .form-field {
        min-width: 0;
      }
      .form-field label,
      .form-field > label {
        color: var(--ink, #191c19);
        font-size: 13px;
        font-weight: 700;
        display: grid;
        gap: 6px;
      }
      .actions {
        grid-column: 1/-1;
        display: flex;
        justify-content: flex-end;
        gap: 0.6rem;
        margin-top: 8px;
        padding-top: 12px;
        border-top: 1px solid var(--line, #c0c9be);
        position: sticky;
        bottom: 0;
        z-index: 5;
        background: var(--surface, #fff);
        padding-bottom: 4px;
      }
      button {
        font: inherit;
        padding: 0.6rem 0.9rem;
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
      .field-errors {
        margin: 0.35rem 0 0;
        padding-left: 1.2rem;
        color: #991b1b;
        font-size: 0.9rem;
      }
      @media (max-width: 760px) {
        .apj-form {
          grid-template-columns: 1fr;
        }
        .actions {
          position: static;
        }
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
  private libelles: Record<string, string> = {};
  private readonly etatsGeneration = new Map<string, EtatChampGenere>();

  ngOnChanges(): void {
    const nomsChamps: string[] = [];
    for (const champ of this.champs) {
      nomsChamps.push(champ.name);
    }
    for (const name of Object.keys(this.form.controls)) {
      if (!nomsChamps.includes(name)) this.form.removeControl(name);
    }
    this.libelles = {};
    this.etatsGeneration.clear();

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
      this.enregistrerLibelleInitial(champVue.name, meta);
    }
    this.initialiserGenerations();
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

  changerOption(name: string, option: ApjLookupOption | null): void {
    if (option) this.libelles[name] = option.label;
    else delete this.libelles[name];
    this.changer(name, option?.value ?? null);
  }

  changer(name: string, value: unknown): void {
    const control = this.form.controls[name];
    if (!control) throw new Error(`Contrôle de formulaire inconnu : ${name}`);
    control.setValue(value);
    if (value == null || value === '') delete this.libelles[name];
    if (control.errors?.['server']) {
      const errors = { ...control.errors };
      delete errors['server'];
      control.setErrors(Object.keys(errors).length ? errors : null);
    }
    const meta = this.meta(name);
    if (meta.generation) {
      const etat = this.etatsGeneration.get(name);
      if (etat) {
        this.etatsGeneration.set(name, etatApresSaisieGeneree(etat, value));
      }
      return;
    }
    this.appliquerGenerations();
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

  private enregistrerLibelleInitial(name: string, meta: ChampMeta): void {
    const champLibelle = meta.lookup?.initialLabelField;
    if (!champLibelle) return;
    const valeur = this.valeurs[champLibelle];
    if (typeof valeur === 'string' || typeof valeur === 'number') {
      this.libelles[name] = String(valeur);
    }
  }

  private initialiserGenerations(): void {
    for (const champVue of this.champs) {
      const meta = this.meta(champVue.name);
      if (!meta.generation) continue;
      const control = this.form.controls[champVue.name];
      if (!control) continue;
      const { valeur, etat } = initialiserGeneration(
        meta,
        control.value,
        this.contexteGeneration(),
      );
      this.etatsGeneration.set(champVue.name, etat);
      if (valeur !== undefined && control.value !== valeur) {
        control.setValue(valeur, { emitEvent: false });
      }
    }
  }

  private appliquerGenerations(): void {
    for (const [name, etat] of this.etatsGeneration) {
      const control = this.form.controls[name];
      if (!control) continue;
      const meta = this.meta(name);
      const resultat = appliquerGeneration(
        meta,
        etat,
        control.value,
        this.contexteGeneration(),
      );
      if (resultat.valeur !== undefined && control.value !== resultat.valeur) {
        control.setValue(resultat.valeur);
      }
      this.etatsGeneration.set(name, resultat.etat);
    }
  }

  private contexteGeneration() {
    return {
      valeurs: this.form.getRawValue(),
      libelles: this.libelles,
      lignes: [],
    };
  }
}
