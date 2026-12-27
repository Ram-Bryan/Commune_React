import { AbstractControl, FormControl, FormRecord } from '@angular/forms';
import { ChampMeta, ChampVue } from '../models';
import { validateursChamp, valeurInitialeChamp } from './apj-form-validation';

export type ApjFormRecord = FormRecord<AbstractControl<unknown>>;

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
    { validators: validateursChamp(meta, vue) },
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
  control.setValidators(validateursChamp(meta, vue));
  control.setValue(initial, { emitEvent: false });
  if (vue.disabled || vue.readonly) control.disable({ emitEvent: false });
  else control.enable({ emitEvent: false });
  control.updateValueAndValidity({ emitEvent: false });
}

export function effacerErreurServeur(control: AbstractControl<unknown>): void {
  if (!control.errors?.['server']) return;
  const errors = { ...control.errors };
  delete errors['server'];
  control.setErrors(Object.keys(errors).length ? errors : null);
}
