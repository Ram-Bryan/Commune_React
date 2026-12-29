import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
import { AbstractControl, FormRecord, ReactiveFormsModule } from '@angular/forms';
import { ChampMeta, ChampVue, ResourceMeta } from '../models';
import { ApjLookupOption } from '../services';
import { metaDuChamp } from './apj-field-mapping';
import { ApjFormFieldComponent } from './apj-form-field.component';
import {
  champEstObligatoire,
  champSoumis,
  configurerControleChamp,
  creerControleChamp,
  effacerErreurServeur,
  libelleInitialChamp,
  rafraichirValidateursChamp,
} from './apj-form-helpers';
import { SuiviGenerations } from './apj-generation';
import { erreursChamp } from './apj-form-validation';

@Component({
  selector: 'apj-formulaire',
  standalone: true,
  imports: [ReactiveFormsModule, ApjFormFieldComponent],
  template: `
    <form class="apj-form" [formGroup]="form" (ngSubmit)="soumettre()">
      @for (champVue of champs; track champVue.name) {
        @if (meta(champVue.name); as champMeta) {
          <apj-form-field
            [champ]="champMeta"
            [vue]="champVue"
            [valeur]="form.controls[champVue.name]?.value ?? null"
            [valeurs]="form.getRawValue()"
            [libelleInitial]="libelleInitial(champMeta.lookup?.initialLabelField)"
            [obligatoire]="obligatoire(champMeta, champVue)"
            [erreurs]="erreurs(champVue.name)"
            (valeurChange)="changer(champVue.name, $event)"
            (optionChange)="changerOption(champVue.name, $event)"
          />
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
        gap: 16px;
        max-width: 900px;
      }
      .actions {
        grid-column: 1/-1;
        display: flex;
        justify-content: flex-end;
        gap: 8px;
        margin-top: 8px;
        padding: 16px 0 8px;
        border-top: 1px solid var(--separator);
        position: sticky;
        bottom: 0;
        z-index: 5;
        background: var(--surface);
      }
      button {
        font: inherit;
        min-height: var(--control-height);
        padding: 0 18px;
        border: 1px solid transparent;
        border-radius: var(--radius-control);
        background: var(--primary);
        color: var(--primary-contrast);
        font-size: 0.9375rem;
        font-weight: 600;
        cursor: pointer;
        transition: background-color 150ms ease;
      }
      button:hover:not(:disabled) {
        background: var(--primary-hover);
        color: var(--primary-hover-contrast);
      }
      .secondary {
        border-color: var(--outline);
        background: var(--surface);
        color: var(--ink);
      }
      .secondary:hover:not(:disabled) {
        background: var(--surface-low);
        color: var(--ink);
      }
      button:disabled {
        cursor: wait;
        opacity: 0.65;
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
  @Output() valeursChange = new EventEmitter<Readonly<Record<string, unknown>>>();

  readonly form = new FormRecord<AbstractControl<unknown>>({});
  private libelles: Record<string, string> = {};
  private readonly generations = new SuiviGenerations();

  ngOnChanges(): void {
    const nomsChamps: string[] = [];
    for (const champ of this.champs) {
      nomsChamps.push(champ.name);
      const meta = this.meta(champ.name);
      const control = this.form.controls[champ.name];
      if (control) {
        configurerControleChamp(control, meta, champ, this.valeurs);
      } else {
        this.form.addControl(champ.name, creerControleChamp(meta, champ, this.valeurs));
      }
    }
    for (const name of Object.keys(this.form.controls)) {
      if (!nomsChamps.includes(name)) this.form.removeControl(name);
    }
    this.libelles = {};
    for (const champ of this.champs) {
      const meta = this.meta(champ.name);
      const libelle = libelleInitialChamp(meta.lookup?.initialLabelField, this.valeurs);
      if (libelle) this.libelles[champ.name] = libelle;
    }
    this.initialiserGenerations();
    this.rafraichirValidateurs();
    this.effacerErreursServeur();
    for (const [name, messages] of Object.entries(this.serverErrors)) {
      const control = this.form.controls[name];
      if (control && messages.length) {
        control.setErrors({ ...(control.errors ?? {}), server: messages });
      }
    }
  }

  meta(name: string): ChampMeta {
    return metaDuChamp(this.resource, name);
  }

  libelleInitial(fieldName?: string): string {
    return libelleInitialChamp(fieldName, this.valeurs);
  }

  obligatoire(meta: ChampMeta, vue: ChampVue): boolean {
    return champEstObligatoire(meta, vue);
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
    effacerErreurServeur(control);
    const meta = this.meta(name);
    if (meta.generation) {
      this.generations.signalerSaisie(name, value);
      this.rafraichirValidateurs();
      this.valeursChange.emit(this.form.getRawValue());
      return;
    }
    this.generations.appliquer(this.form, (field) => this.meta(field), this.contexteGeneration());
    this.rafraichirValidateurs();
    this.valeursChange.emit(this.form.getRawValue());
  }

  erreurs(name: string): string[] {
    const control = this.form.controls[name];
    if (!control || (!control.touched && !control.dirty && !control.errors?.['server'])) return [];
    return erreursChamp(this.meta(name), control);
  }

  soumettre(): void {
    this.effacerErreursServeur();
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const values = this.form.getRawValue();
    const valeursBrutes = { ...values };
    for (const champ of this.champs) {
      if (
        !champSoumis(champ, valeursBrutes) ||
        (this.meta(champ.name).type === 'hidden' && values[champ.name] === '')
      ) {
        delete values[champ.name];
      }
    }
    this.enregistrer.emit(values);
  }

  private effacerErreursServeur(): void {
    for (const control of Object.values(this.form.controls)) {
      effacerErreurServeur(control);
    }
  }

  private initialiserGenerations(): void {
    this.generations.initialiser(
      this.form,
      this.champs,
      (name) => this.meta(name),
      this.contexteGeneration(),
    );
  }

  private rafraichirValidateurs(): void {
    const valeurs = this.form.getRawValue();
    for (const champ of this.champs) {
      const control = this.form.controls[champ.name];
      if (!control) continue;
      rafraichirValidateursChamp(control, this.meta(champ.name), champ, valeurs);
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
