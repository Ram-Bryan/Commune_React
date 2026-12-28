import { AbstractControl, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { ChampMeta, ChampVue } from '../models';

const DATE_ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

export function validateursChamp(meta: ChampMeta, vue: ChampVue): ValidatorFn[] {
  const rules = meta.validations ?? [];
  const validators: ValidatorFn[] = [];
  if (vue.required ?? meta.required ?? rules.some((rule) => rule.type === 'required')) {
    validators.push(Validators.required);
  }
  if (meta.type === 'date') {
    validators.push(validateurDateIso);
  }
  if (typeof meta.maxLength === 'number' && meta.maxLength > 0) {
    validators.push(Validators.maxLength(meta.maxLength));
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

export function validateurDateIso(control: AbstractControl): ValidationErrors | null {
  const value = control.value;
  if (value == null || value === '') return null;
  if (typeof value !== 'string') return { dateInvalide: true };
  const correspondance = DATE_ISO.exec(value);
  if (!correspondance) return { dateInvalide: true };
  const annee = Number(correspondance[1]);
  const mois = Number(correspondance[2]);
  const jour = Number(correspondance[3]);
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(annee, mois - 1, jour);
  if (
    date.getUTCFullYear() !== annee ||
    date.getUTCMonth() !== mois - 1 ||
    date.getUTCDate() !== jour
  ) {
    return { dateInvalide: true };
  }
  return null;
}

export function erreursChamp(meta: ChampMeta, control: AbstractControl): string[] {
  const result: string[] = [];
  if (meta.type === 'date' && control.hasError('dateInvalide')) {
    result.push('Saisissez une date valide.');
  }
  const rules = meta.validations ?? [];
  for (const rule of rules) {
    if (control.hasError(cleErreur(rule.type))) result.push(rule.message);
  }
  if (
    control.hasError('required') &&
    !rules.some((rule) => rule.type === 'required' && result.includes(rule.message))
  ) {
    result.push(`${meta.label} est obligatoire.`);
  }
  if (
    control.hasError('maxlength') &&
    typeof meta.maxLength === 'number' &&
    meta.maxLength > 0 &&
    !rules.some((rule) => rule.type === 'maxLength' && result.includes(rule.message))
  ) {
    result.push(`${meta.label} ne doit pas dépasser ${meta.maxLength} caractères.`);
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
  if (meta.type === 'geoPoints') return [];
  if (meta.type === 'date') return '';
  return '';
}

function cleErreur(type: string): string {
  if (type === 'minLength') return 'minlength';
  if (type === 'maxLength') return 'maxlength';
  return type;
}
