import type { ChampType } from '../../affichage/affichage.models';

export type { ChampType };

export interface OptionMeta {
  value: string;
  label: string;
}

export interface LookupMeta {
  resource: string;
  valueField: string;
  labelField: string;
  searchFields: readonly string[];
  minChars?: number;
  limit?: number;
  debounceMs?: number;
  initialLabelField?: string;
}

export type OperateurCondition =
  | 'egal'
  | 'different'
  | 'contient'
  | 'superieur'
  | 'superieurOuEgal'
  | 'inferieur'
  | 'inferieurOuEgal';

export interface ConditionChamp {
  champ: string;
  operateur: OperateurCondition;
  valeur: unknown;
}

export type RegleValidation =
  | { type: 'required'; message: string }
  | { type: 'min' | 'max' | 'minLength' | 'maxLength'; valeur: number; message: string }
  | { type: 'email' | 'pattern'; valeur?: string; message: string };

/** Contexte transmis au calcul d'un champ généré automatiquement. */
export interface ContexteGeneration {
  valeurs: Readonly<Record<string, unknown>>;
  libelles: Readonly<Record<string, string>>;
  lignes: readonly {
    valeurs: Readonly<Record<string, unknown>>;
    libelles: Readonly<Record<string, string>>;
  }[];
}

export interface GenerationChampMeta {
  calculer: (contexte: ContexteGeneration) => string;
}

/** Description canonique d'un champ métier, déclarée une seule fois par ressource. */
export interface ChampMeta {
  name: string;
  label: string;
  type: ChampType;
  placeholder?: string;
  helpText?: string;
  options?: readonly OptionMeta[];
  lookup?: LookupMeta;
  validations?: readonly RegleValidation[];
  generation?: GenerationChampMeta;
  /** Transforme une valeur de lecture (ex. `points`) pour l'affichage en fiche. */
  format?: (valeur: unknown) => string | number | null;
}

/** Options de présentation ou de saisie d'un champ sur un écran donné. */
export interface ChampVue {
  name: string;
  visible?: boolean;
  disabled?: boolean;
  readonly?: boolean;
  required?: boolean;
  submit?: boolean;
  order?: number;
  label?: string;
  visibleSi?: ConditionChamp;
}

export interface Colonne<T extends object = Record<string, unknown>> {
  key: keyof T | string;
  label?: string;
  sortable?: boolean;
  format?: (row: T) => string;
  align?: 'left' | 'center' | 'right';
  width?: string;
  visibleSi?: ConditionChamp;
}

export interface Lien<T extends object = Record<string, unknown>> {
  label: string;
  href: string | ((row: T) => string);
}

export interface ActionMeta<T extends object = Record<string, unknown>> {
  id: string;
  label: string;
  endpoint: string;
  method?: 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  confirmation?: string;
  visibleSi?: ConditionChamp;
  disabledSi?: ConditionChamp;
  tone?: 'primary' | 'secondary' | 'danger';
}

export interface Formulaire {
  fields: readonly ChampVue[];
  sections?: readonly {
    id: string;
    title?: string;
    fields: readonly ChampVue[];
  }[];
}

export interface PageRecherche<T extends object = Record<string, unknown>> {
  title: string;
  criteria?: readonly ChampVue[];
  columns: readonly Colonne<T>[];
  links?: readonly Lien<T>[];
  actions?: readonly ActionMeta<T>[];
  pageSize?: number;
  createHref?: string;
  createLabel?: string;
}

export interface PageConsulte<T extends object = Record<string, unknown>> {
  title: string | ((row: T) => string);
  fields: readonly ChampVue[];
  lists?: readonly ListeConsulte<T>[];
  actions?: readonly ActionMeta<T>[];
  returnHref?: string;
  editHref?: string | ((row: T) => string);
}

export interface ListeConsulte<T extends object = Record<string, unknown>> {
  title: string;
  emptyMessage: string;
  items: (row: T) => readonly { label: string; detail?: string }[];
}

export interface PageInsert {
  title: string;
  editTitle?: string;
  form: Formulaire;
  /** Formulaire spécifique à la modification (champs non modifiables, etc.). */
  editForm?: Formulaire;
  submitLabel?: string;
}

export interface MasterDetailMeta {
  detailResource: string;
  parentLinkField: string;
  minRows?: number;
  maxRows?: number;
}

export interface PageInsertMultiple {
  title: string;
  editTitle?: string;
  parentForm: Formulaire;
  detailTitle: string;
  detailFields: readonly ChampVue[];
  submitLabel?: string;
}

export interface LigneDetail extends Record<string, unknown> {
  id?: string;
}

export interface PayloadMaitreDetail {
  parent: Record<string, unknown>;
  lignesAjoutees: readonly LigneDetail[];
  lignesModifiees: readonly LigneDetail[];
  lignesSupprimees: readonly string[];
}

export interface ReponseMaitreDetail {
  parent: Record<string, unknown>;
  details: readonly Record<string, unknown>[];
}

export type ApjCapability = 'list' | 'read' | 'create' | 'update' | 'delete';

export interface ResourceMeta<T extends object = Record<string, unknown>> {
  name: string;
  label: string;
  endpoint: string;
  capabilities?: Partial<Record<ApjCapability, boolean>>;
  masterDetail?: MasterDetailMeta;
  fields: readonly ChampMeta[];
  pages: {
    recherche?: PageRecherche<T>;
    consulte?: PageConsulte<T>;
    insert?: PageInsert;
    insertMultiple?: PageInsertMultiple;
  };
}
