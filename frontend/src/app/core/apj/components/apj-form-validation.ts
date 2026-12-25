import { AbstractControl, ValidatorFn, Validators } from '@angular/forms';
import { ChampMeta, ChampVue } from '../models';

export function validateursChamp(meta: ChampMeta, vue: ChampVue): ValidatorFn[] {
  const rules = meta.validations ?? [];
  const validators: ValidatorFn[] = [];
  if (vue.required ?? rules.some((rule) => rule.type === 'required')) {
    validators.push(Validators.required);
  }
  if (meta.type === 'date') {
    validators.push(Validators.pattern(/^(0[1-9]|[12][0-9]|3[01])\/(0[1-9]|1[0-2])\/\d{4}$/));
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
  if (meta.type === 'date' && control.hasError('pattern')) {
    result.push('Saisissez une date au format jj/mm/aaaa.');
  }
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
  if (meta.type === 'date') return '';
  return '';
}

export function dateVersAffichage(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return iso ? `${iso[3]}/${iso[2]}/${iso[1]}` : value;
}

export function dateVersIso(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const date = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
  if (!date) return value;
  return `${date[3]}-${date[2]}-${date[1]}`;
}

function cleErreur(type: string): string {
  if (type === 'minLength') return 'minlength';
  if (type === 'maxLength') return 'maxlength';
  return type;
}
