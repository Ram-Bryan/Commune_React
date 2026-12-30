import type {
  ChampAffichage,
  FicheAffichage,
  ColonneAffichage,
} from '../../affichage/affichage.models';
import type {
  ActionMeta,
  ChampMeta,
  ChampVue,
  Colonne,
  Lien,
  ResourceMeta,
} from '../models';
import { champVisible, conditionChampVraie } from '../models';

export function champsDuMeta<T extends object>(
  resource: ResourceMeta<T>,
  champs: readonly ChampVue[],
  valeurs: Readonly<Record<string, unknown>> = {},
): ChampAffichage[] {
  const resultat: ChampAffichage[] = [];
  const visibles: ChampVue[] = [];
  for (const champ of champs) {
    if (champVisible(champ, valeurs)) {
      visibles.push(champ);
    }
  }
  ordonnerChamps(visibles);
  for (const champ of visibles) {
    const meta = metaDuChamp(resource, champ.name);
    resultat.push({
      name: champ.name,
      label: champ.label ?? meta.label,
      type: meta.type,
      placeholder: meta.placeholder,
      required: champ.required ?? meta.required ?? false,
      readonly: champ.readonly ?? champ.disabled ?? false,
      options: meta.options,
      lookup: meta.lookup,
    });
  }
  return resultat;
}

export function colonnesAffichage<T extends object>(
  resource: ResourceMeta<T>,
  colonnes: readonly Colonne<T>[],
  valeurs: Readonly<Record<string, unknown>> = {},
): ColonneAffichage<T>[] {
  return colonnes
    .filter(
      (colonne) =>
        !colonne.visibleSi || conditionChampVraie(colonne.visibleSi, valeurs),
    )
    .map((colonne) => {
      const label = colonne.label ?? metaDuChamp(resource, String(colonne.key)).label;
      return {
        key: colonne.key,
        label,
        format: colonne.format,
        sortable: colonne.sortable,
        align: colonne.align,
        width: colonne.width,
      };
    });
}

export function liensAffichage<T extends object>(
  liens: readonly Lien<T>[] = [],
): { label: string; href: (row: T) => string; visibleSi?: Lien<T>['visibleSi'] }[] {
  return liens.map((lien) => {
    if (typeof lien.href === 'string') {
      const href = lien.href;
      return {
        label: lien.label,
        href: () => href,
        ...(lien.visibleSi ? { visibleSi: lien.visibleSi } : {}),
      };
    }
    return {
      label: lien.label,
      href: lien.href,
      ...(lien.visibleSi ? { visibleSi: lien.visibleSi } : {}),
    };
  });
}

export function actionsSelonCapacites<T extends object>(
  resource: ResourceMeta<T>,
  actions: readonly ActionMeta<T>[] = [],
): ActionMeta<T>[] {
  return actions.filter(
    (action) => action.method !== 'DELETE' || resource.capabilities?.delete === true,
  );
}

function ordonnerChamps(champs: ChampVue[]): void {
  for (let i = 1; i < champs.length; i++) {
    const courant = champs[i];
    const ordreCourant = courant.order ?? 0;
    let position = i;
    while (position > 0 && (champs[position - 1].order ?? 0) > ordreCourant) {
      champs[position] = champs[position - 1];
      position -= 1;
    }
    champs[position] = courant;
  }
}

/**
 * Valeur lisible d'un champ en consultation : le libellé initial du lookup est
 * préféré à l'identifiant lorsqu'il est présent dans la ligne, puis `format`
 * est appliqué s'il est déclaré.
 */
export function valeurAffichageChamp(
  meta: ChampMeta,
  valeurs: Readonly<Record<string, unknown>>,
): string | number | null {
  const brut = Reflect.get(valeurs, meta.name);
  const champLibelle = meta.lookup?.initialLabelField;
  const libelle = champLibelle ? Reflect.get(valeurs, champLibelle) : undefined;
  const source = typeof libelle === 'string' && libelle.trim()
    ? libelle
    : typeof libelle === 'number' && Number.isFinite(libelle)
      ? libelle
      : brut;
  if (meta.format) return meta.format(source);
  return typeof source === 'string' || typeof source === 'number' ? source : null;
}

export function ficheAffichage<T extends object>(
  resource: ResourceMeta<T>,
  row: T,
  champs: readonly ChampVue[],
): FicheAffichage[] {
  const valeurs: Record<string, unknown> = {};
  for (const champ of resource.fields) {
    valeurs[champ.name] = Reflect.get(row, champ.name);
  }
  const visibles: ChampVue[] = [];
  for (const champ of champs) {
    if (champVisible(champ, valeurs)) {
      visibles.push(champ);
    }
  }
  ordonnerChamps(visibles);
  const resultat: FicheAffichage[] = [];
  for (const champ of visibles) {
    const meta = metaDuChamp(resource, champ.name);
    resultat.push({
      label: champ.label ?? meta.label,
      value: valeurAffichageChamp(meta, row as unknown as Record<string, unknown>),
    });
  }
  return resultat;
}

export function formulaireValeurs<T extends object>(
  row: T | null,
  champs: readonly ChampVue[],
): Record<string, unknown> {
  if (!row) return {};
  const valeurs: Record<string, unknown> = { ...(row as Record<string, unknown>) };
  for (const champ of champs) {
    const value: unknown = Reflect.get(row, champ.name);
    valeurs[champ.name] = value ?? null;
  }
  return valeurs;
}

export function metaDuChamp<T extends object>(resource: ResourceMeta<T>, name: string): ChampMeta {
  const meta = resource.fields.find((champ) => champ.name === name);
  if (!meta) {
    throw new Error(`Champ "${name}" absent de la ressource "${resource.name}".`);
  }
  return meta;
}
