import type {
  ChampType,
  ChampAffichage,
  FicheAffichage,
  ColonneAffichage,
} from '../../affichage/affichage.models';
import type {
  ActionMeta,
  ChampMeta,
  ChampMetaType,
  ChampVue,
  Colonne,
  Lien,
  ResourceMeta,
} from '../models';
import { conditionChampVraie } from '../models';

export function champsDuMeta<T extends object>(
  resource: ResourceMeta<T>,
  champs: readonly ChampVue[],
  valeurs: Readonly<Record<string, unknown>> = {},
): ChampAffichage[] {
  const resultat: ChampAffichage[] = [];
  const visibles: ChampVue[] = [];
  for (const champ of champs) {
    if (
      champ.visible !== false &&
      (!champ.visibleSi || conditionChampVraie(champ.visibleSi, valeurs))
    ) {
      visibles.push(champ);
    }
  }
  ordonnerChamps(visibles);
  for (const champ of visibles) {
    const meta = metaDuChamp(resource, champ.name);
    resultat.push({
      name: champ.name,
      label: champ.label ?? meta.label,
      type: typeAffichage(meta.type),
      placeholder: meta.placeholder,
      required:
        champ.required ?? meta.validations?.some((rule) => rule.type === 'required') ?? false,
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
): ColonneAffichage<T>[] {
  return colonnes.map((colonne) => {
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
): { label: string; href: (row: T) => string }[] {
  return liens.map((lien) => {
    if (typeof lien.href === 'string') {
      const href = lien.href;
      return { label: lien.label, href: () => href };
    }
    return { label: lien.label, href: lien.href };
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
    if (
      champ.visible !== false &&
      (!champ.visibleSi || conditionChampVraie(champ.visibleSi, valeurs))
    ) {
      visibles.push(champ);
    }
  }
  ordonnerChamps(visibles);
  const resultat: FicheAffichage[] = [];
  for (const champ of visibles) {
    const meta = metaDuChamp(resource, champ.name);
    const value: unknown = Reflect.get(row, champ.name);
    resultat.push({
      label: champ.label ?? meta.label,
      value: typeof value === 'string' || typeof value === 'number' ? value : null,
    });
  }
  return resultat;
}

export function formulaireValeurs<T extends object>(
  row: T | null,
  champs: readonly ChampVue[],
): Record<string, unknown> {
  if (!row) return {};
  return Object.fromEntries(
    champs.map((champ) => {
      const value: unknown = Reflect.get(row, champ.name);
      return [champ.name, value ?? null];
    }),
  );
}

export function champsFormulaire<T extends object>(
  resource: ResourceMeta<T>,
  champs: readonly ChampVue[],
  valeurs: Readonly<Record<string, unknown>> = {},
): ChampAffichage[] {
  return champsDuMeta(resource, champs, valeurs);
}

export function metaDuChamp<T extends object>(resource: ResourceMeta<T>, name: string): ChampMeta {
  const meta = resource.fields.find((champ) => champ.name === name);
  if (!meta) {
    throw new Error(`Champ "${name}" absent de la ressource "${resource.name}".`);
  }
  return meta;
}

function typeAffichage(type: ChampMetaType): ChampType {
  switch (type) {
    case 'text':
    case 'number':
    case 'date':
    case 'email':
    case 'select':
    case 'hidden':
    case 'boolean':
      return type;
    default:
      throw new Error(`Type de champ "${type}" non pris en charge par les composants APJ actuels.`);
  }
}
