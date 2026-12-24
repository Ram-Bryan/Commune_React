import type {
  ChampType,
  ChampAffichage,
  FicheAffichage,
  ColonneAffichage,
} from '../../affichage/affichage.models';
import type { ChampMeta, ChampMetaType, ChampVue, Colonne, Lien, ResourceMeta } from '../models';

export function champsDuMeta<T extends object>(
  resource: ResourceMeta<T>,
  champs: readonly ChampVue[],
): ChampAffichage[] {
  return champs
    .filter((champ) => champ.visible !== false)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .map((champ) => {
      const meta = metaDuChamp(resource, champ.name);
      return {
        name: champ.name,
        label: champ.label ?? meta.label,
        type: typeAffichage(meta.type),
        required:
          champ.required ?? meta.validations?.some((rule) => rule.type === 'required') ?? false,
        readonly: champ.readonly ?? champ.disabled ?? false,
        options: meta.options,
      };
    });
}

export function colonnesAffichage<T extends object>(
  colonnes: readonly Colonne<T>[],
): ColonneAffichage<T>[] {
  return colonnes.map((colonne) => ({
    key: colonne.key,
    label: colonne.label,
    format: colonne.format,
  }));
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

export function ficheAffichage<T extends object>(
  resource: ResourceMeta<T>,
  row: T,
  champs: readonly ChampVue[],
): FicheAffichage[] {
  return champs
    .filter((champ) => champ.visible !== false)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .map((champ) => {
      const meta = metaDuChamp(resource, champ.name);
      const value: unknown = Reflect.get(row, champ.name);
      return {
        label: champ.label ?? meta.label,
        value: typeof value === 'string' || typeof value === 'number' ? value : null,
      };
    });
}

export function formulaireValeurs<T extends object>(
  row: T | null,
  champs: readonly ChampVue[],
): Record<string, string> {
  if (!row) return {};
  return Object.fromEntries(
    champs.map((champ) => {
      const value: unknown = Reflect.get(row, champ.name);
      return [champ.name, value === null || value === undefined ? '' : String(value)];
    }),
  );
}

export function champsFormulaire<T extends object>(
  resource: ResourceMeta<T>,
  champs: readonly ChampVue[],
): ChampAffichage[] {
  return champsDuMeta(resource, champs);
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
      return type;
    default:
      throw new Error(`Type de champ "${type}" non pris en charge par les composants APJ actuels.`);
  }
}
