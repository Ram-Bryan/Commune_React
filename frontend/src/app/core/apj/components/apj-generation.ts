import { ChampMeta, ContexteGeneration } from '../models';

export interface EtatChampGenere {
  derniereValeurAuto: string;
  manuel: boolean;
}

export interface ResultatGeneration {
  valeur?: string;
  etat: EtatChampGenere;
}

/** Prépare l'état d'un champ généré à partir de la valeur chargée. */
export function initialiserGeneration(
  meta: ChampMeta,
  valeur: unknown,
  contexte: ContexteGeneration,
): ResultatGeneration {
  if (!meta.generation) {
    throw new Error(`Le champ "${meta.name}" ne déclare pas de génération automatique.`);
  }
  const candidat = meta.generation.calculer(contexte);
  const actuelle =
    typeof valeur === 'string' ? valeur : typeof valeur === 'number' ? String(valeur) : '';
  if (actuelle.trim() === '') {
    return {
      valeur: candidat !== actuelle ? candidat : undefined,
      etat: { derniereValeurAuto: candidat, manuel: false },
    };
  }
  return {
    etat: { derniereValeurAuto: candidat, manuel: actuelle !== candidat },
  };
}

/** Met à jour l'état après une saisie manuelle dans le champ généré. */
export function etatApresSaisieGeneree(
  etat: EtatChampGenere,
  valeur: unknown,
): EtatChampGenere {
  const texte = typeof valeur === 'string' ? valeur : '';
  if (texte.trim() === '') {
    return { derniereValeurAuto: etat.derniereValeurAuto, manuel: false };
  }
  return {
    derniereValeurAuto: etat.derniereValeurAuto,
    manuel: texte !== etat.derniereValeurAuto,
  };
}

/** Recalcule un champ généré sauf si l'utilisateur l'a modifié manuellement. */
export function appliquerGeneration(
  meta: ChampMeta,
  etat: EtatChampGenere,
  valeurCourante: unknown,
  contexte: ContexteGeneration,
): ResultatGeneration {
  if (!meta.generation) return { etat };
  const candidat = meta.generation.calculer(contexte);
  const actuelle = typeof valeurCourante === 'string' ? valeurCourante : '';
  const prochainEtat: EtatChampGenere = {
    derniereValeurAuto: candidat,
    manuel: etat.manuel,
  };
  if (etat.manuel || actuelle === candidat) {
    return { etat: prochainEtat };
  }
  return { valeur: candidat, etat: prochainEtat };
}
