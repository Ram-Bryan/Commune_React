import type { OptionMeta } from '../../core/apj/models';

/** Retourne le libellé d'une option connue, ou la valeur brute si elle diffère. */
export function libelleOption(
  options: readonly OptionMeta[],
  valeur: unknown,
): string | null {
  if (valeur === null || valeur === undefined || valeur === '') return null;
  const texte = String(valeur);
  return options.find((option) => option.value === texte)?.label ?? texte;
}

/** Formate un indicateur serveur 0/1 en Oui/Non. */
export function libelleBooleen(valeur: unknown): string | null {
  if (valeur === 0 || valeur === '0') return 'Non';
  if (valeur === 1 || valeur === '1') return 'Oui';
  return null;
}
