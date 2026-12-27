import { AbstractControl, FormControl, FormRecord, ValidatorFn } from '@angular/forms';
import { ChampMeta, ChampVue, champVisible } from '../models';
import { validateursChamp, valeurInitialeChamp } from './apj-form-validation';

export type ApjFormRecord = FormRecord<AbstractControl<unknown>>;

export function champSoumis(
  vue: ChampVue,
  valeurs: Readonly<Record<string, unknown>>,
): boolean {
  return (
    vue.submit !== false &&
    (vue.visibleSi === undefined || champVisible(vue, valeurs))
  );
}

export function champEstObligatoire(meta: ChampMeta, vue: ChampVue): boolean {
  return (
    vue.required ??
    meta.validations?.some((rule) => rule.type === 'required') ??
    false
  );
}

export function libelleInitialChamp(
  fieldName: string | undefined,
  valeurs: Readonly<Record<string, unknown>>,
): string {
  const value = fieldName ? valeurs[fieldName] : null;
  return typeof value === 'string' || typeof value === 'number' ? String(value) : '';
}

export function validateursControleChamp(
  meta: ChampMeta,
  vue: ChampVue,
  valeurs: Readonly<Record<string, unknown>>,
): ValidatorFn[] {
  return champVisible(vue, valeurs) ? validateursChamp(meta, vue) : [];
}

export function creerControleChamp(
  meta: ChampMeta,
  vue: ChampVue,
  valeurs: Readonly<Record<string, unknown>> = {},
): FormControl<unknown> {
  const initial = Object.hasOwn(valeurs, vue.name)
    ? valeurs[vue.name]
    : valeurInitialeChamp(meta);
  return new FormControl<unknown>(
    { value: initial, disabled: !!vue.disabled || !!vue.readonly },
    { validators: validateursControleChamp(meta, vue, valeurs) },
  );
}

export function configurerControleChamp(
  control: AbstractControl<unknown>,
  meta: ChampMeta,
  vue: ChampVue,
  valeurs: Readonly<Record<string, unknown>>,
): void {
  const initial = Object.hasOwn(valeurs, vue.name)
    ? valeurs[vue.name]
    : valeurInitialeChamp(meta);
  control.setValidators(validateursControleChamp(meta, vue, valeurs));
  control.setValue(initial, { emitEvent: false });
  if (vue.disabled || vue.readonly) control.disable({ emitEvent: false });
  else control.enable({ emitEvent: false });
  control.updateValueAndValidity({ emitEvent: false });
}

export function rafraichirValidateursChamp(
  control: AbstractControl<unknown>,
  meta: ChampMeta,
  vue: ChampVue,
  valeurs: Readonly<Record<string, unknown>>,
): void {
  control.setValidators(validateursControleChamp(meta, vue, valeurs));
  control.updateValueAndValidity({ emitEvent: false });
}

export function construireFormRecord(
  form: ApjFormRecord,
  champs: readonly ChampVue[],
  metaDe: (name: string) => ChampMeta,
  valeurs: Readonly<Record<string, unknown>> = {},
): Record<string, string> {
  for (const name of Object.keys(form.controls)) form.removeControl(name);
  const libelles: Record<string, string> = {};
  for (const champ of champs) {
    const meta = metaDe(champ.name);
    form.addControl(champ.name, creerControleChamp(meta, champ, valeurs));
    const champLibelle = meta.lookup?.initialLabelField;
    if (champLibelle) {
      const libelle = libelleInitialChamp(champLibelle, valeurs);
      if (libelle) libelles[champ.name] = libelle;
    }
  }
  const valeursEffectives = form.getRawValue();
  for (const champ of champs) {
    const control = form.controls[champ.name];
    if (control) {
      rafraichirValidateursChamp(control, metaDe(champ.name), champ, valeursEffectives);
    }
  }
  return libelles;
}

export function effacerErreurServeur(control: AbstractControl<unknown>): void {
  if (!control.errors?.['server']) return;
  const errors = { ...control.errors };
  delete errors['server'];
  control.setErrors(Object.keys(errors).length ? errors : null);
}
