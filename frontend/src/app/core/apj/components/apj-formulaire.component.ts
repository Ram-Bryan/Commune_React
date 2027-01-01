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
            [libelleInitial]="libelleInitial(champVue.name, champMeta.lookup?.initialLabelField)"
            [obligatoire]="obligatoire(champMeta, champVue)"
            [erreurs]="erreurs(champVue.name)"
            (valeurChange)="changer(champVue.name, $event)"
            (optionChange)="changerOption(champVue.name, $event)"
          />
        }
      }
      @if (afficherActions) {
        <div class="actions">
          <button type="submit" [disabled]="envoiEnCours">
            {{ envoiEnCours ? 'Enregistrement…' : libelleAction }}
          </button>
          <button type="button" class="secondary" (click)="annuler.emit()">Annuler</button>
        </div>
      }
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
      .actions {
        grid-column: 1/-1;
        display: flex;
        justify-content: flex-end;
        gap: 0.6rem;
        margin-top: 8px;
        padding-top: 12px;
        border-top: 1px solid var(--line);
        position: sticky;
        bottom: 0;
        z-index: 5;
        background: var(--surface);
        padding-bottom: 4px;
      }
      button {
        font: inherit;
        min-height: 38px;
        padding: 8px 14px;
        border: 1px solid transparent;
        border-radius: 4px;
        background: var(--forest);
        color: var(--primary-contrast);
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
      }
      .secondary {
        border-color: var(--line);
        background: var(--surface);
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
  @Input() modeEdition = false;
  /** Permet à une page de placer ses propres actions sous des sections supplémentaires. */
  @Input() afficherActions = true;
  @Output() enregistrer = new EventEmitter<Record<string, unknown>>();
  @Output() annuler = new EventEmitter<void>();
  @Output() valeursChange = new EventEmitter<Readonly<Record<string, unknown>>>();

  readonly form = new FormRecord<AbstractControl<unknown>>({});
  private libelles: Record<string, string> = {};
  private readonly generations = new SuiviGenerations();

  ngOnChanges(): void {
    const libellesPrecedents = { ...this.libelles };
    const valeursPrecedentes = this.form.getRawValue();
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
      const valeur = this.valeurs[champ.name];
      const precedent = libellesPrecedents[champ.name];
      const libelle =
        precedent &&
        Object.is(valeursPrecedentes[champ.name], valeur) &&
        valeur !== null &&
        valeur !== undefined &&
        valeur !== ''
          ? precedent
          : libelleInitialChamp(meta.lookup?.initialLabelField, this.valeurs);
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

  libelleInitial(name: string, fieldName?: string): string {
    const libelle = this.libelles[name];
    if (libelle) return libelle;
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
      const meta = this.meta(champ.name);
      const valeur = values[champ.name];
      if (!champSoumis(champ, valeursBrutes) || (meta.type === 'hidden' && valeur === '')) {
        delete values[champ.name];
        continue;
      }
      if (meta.type === 'geoPoints') {
        const vide =
          valeur == null ||
          valeur === '' ||
          (Array.isArray(valeur) && valeur.length === 0);
        if (!this.modeEdition && vide) {
          delete values[champ.name];
        } else if (this.modeEdition && (valeur === '' || valeur == null)) {
          values[champ.name] = [];
        }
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
