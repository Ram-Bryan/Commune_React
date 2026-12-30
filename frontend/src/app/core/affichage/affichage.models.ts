import type { ConditionChamp } from '../apj/models';

/** Configuration partagée des affichages APJ utilisés par le module Commune. */
export type ChampType =
  | 'text'
  | 'number'
  | 'date'
  | 'email'
  | 'select'
  | 'textarea'
  | 'checkbox'
  | 'file'
  | 'geoPoints'
  | 'hidden';

export interface OptionAffichage {
  value: string;
  label: string;
}

export interface LookupAffichage {
  resource: string;
  valueField: string;
  labelField: string;
  searchFields: readonly string[];
  minChars?: number;
  limit?: number;
  debounceMs?: number;
  initialLabelField?: string;
}

export interface ChampAffichage {
  name: string;
  label: string;
  type?: ChampType;
  placeholder?: string;
  required?: boolean;
  readonly?: boolean;
  options?: readonly OptionAffichage[];
  lookup?: LookupAffichage;
}

export interface ColonneAffichage<T> {
  key: keyof T | string;
  label: string;
  format?: (row: T) => string;
  sortable?: boolean;
  align?: 'left' | 'center' | 'right';
  width?: string;
}

export interface PageResult<T> {
  rows: readonly T[];
  page: number;
  pageSize: number;
  total: number;
}

export interface LienAffichage<T> {
  label: string;
  href: (row: T) => string;
  visibleSi?: ConditionChamp;
}

export interface FicheAffichage {
  label: string;
  value: string | number | null | undefined;
}
