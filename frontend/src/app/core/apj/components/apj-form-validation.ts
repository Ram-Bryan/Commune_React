import { AbstractControl, ValidatorFn, Validators } from '@angular/forms';
import { ChampMeta, ChampVue } from '../models';

export function validateursChamp(meta: ChampMeta, vue: ChampVue): ValidatorFn[] {
  const rules = meta.validations ?? [];
  const validators: ValidatorFn[] = [];
  if (vue.required ?? rules.some((rule) => rule.type === 'required')) {
    validators.push(Validators.required);
  }
  for (const rule of rules) {
    switch (rule.type) {
      case 'required':
        break;
      case 'min':
        validators.push(Validators.min(rule.valeur));
        break;
      case 'max':
        validators.push(Validators.max(rule.valeur));
        break;
      case 'minLength':
        validators.push(Validators.minLength(rule.valeur));
        break;
      case 'maxLength':
        validators.push(Validators.maxLength(rule.valeur));
        break;
      case 'email':
        validators.push(Validators.email);
        break;
      case 'pattern':
        if (rule.valeur) validators.push(Validators.pattern(rule.valeur));
        break;
    }
  }
  return validators;
}

export function erreursChamp(meta: ChampMeta, control: AbstractControl): string[] {
  const result: string[] = [];
  for (const rule of meta.validations ?? []) {
    if (control.hasError(cleErreur(rule.type))) result.push(rule.message);
  }
  if (
    control.hasError('required') &&
    !meta.validations?.some((rule) => rule.type === 'required')
  ) {
    result.push(`${meta.label} est obligatoire.`);
  }
  const server = control.errors?.['server'];
  if (Array.isArray(server)) {
    result.push(...server.filter((item): item is string => typeof item === 'string'));
  }
  return result;
}

export function valeurInitialeChamp(meta: ChampMeta): unknown {
  if (meta.type === 'checkbox') return false;
  if (meta.type === 'number' || meta.type === 'file') return null;
  return '';
}

function cleErreur(type: string): string {
  if (type === 'minLength') return 'minlength';
  if (type === 'maxLength') return 'maxlength';
  return type;
}
