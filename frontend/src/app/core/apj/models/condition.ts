import type { ChampVue, ConditionChamp } from './apj.models';

/** Indique si un champ est visible dans un écran pour les valeurs courantes. */
export function champVisible(
  champ: ChampVue | undefined,
  valeurs: Readonly<Record<string, unknown>>,
): boolean {
  if (!champ) return true;
  return (
    champ.visible !== false &&
    (!champ.visibleSi || conditionChampVraie(champ.visibleSi, valeurs))
  );
}

/** Vrai si la condition est absente ou satisfaite par les valeurs fournies. */
export function conditionRespectee(
  condition: ConditionChamp | undefined,
  valeurs: Readonly<Record<string, unknown>>,
): boolean {
  return condition === undefined || conditionChampVraie(condition, valeurs);
}

export function conditionChampVraie(
  condition: ConditionChamp,
  valeurs: Readonly<Record<string, unknown>>,
): boolean {
  if (!Object.hasOwn(valeurs, condition.champ)) return false;
  const actuel = valeurs[condition.champ];
  const attendu = condition.valeur;

  switch (condition.operateur) {
    case 'egal':
      return Object.is(actuel, attendu);
    case 'different':
      return !Object.is(actuel, attendu);
    case 'contient':
      return typeof actuel === 'string' && typeof attendu === 'string'
        ? actuel.includes(attendu)
        : Array.isArray(actuel) && actuel.includes(attendu);
    case 'superieur':
    case 'superieurOuEgal':
    case 'inferieur':
    case 'inferieurOuEgal': {
      const comparaison = comparer(actuel, attendu);
      if (comparaison === null) return false;
      if (condition.operateur === 'superieur') return comparaison > 0;
      if (condition.operateur === 'superieurOuEgal') return comparaison >= 0;
      if (condition.operateur === 'inferieur') return comparaison < 0;
      return comparaison <= 0;
    }
  }
  return false;
}

function comparer(gauche: unknown, droite: unknown): number | null {
  if (
    typeof gauche === 'number' &&
    typeof droite === 'number' &&
    Number.isFinite(gauche) &&
    Number.isFinite(droite)
  ) {
    return gauche - droite;
  }
  if (typeof gauche === 'string' && typeof droite === 'string') {
    return gauche.localeCompare(droite);
  }
  return null;
}
