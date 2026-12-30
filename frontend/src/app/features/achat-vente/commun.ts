import type {
  ActionSurcharge,
  ChampSurcharge,
  ConditionChamp,
} from '../../core/apj/models';

/** États métier utilisés par les documents achat / vente / stock. */
export const ETAT_ANNULE = 0;
export const ETAT_CREE = 1;
export const ETAT_VALIDE = 11;

/** Condition : document encore modifiable / validable / supprimable (brouillon). */
export const ETAT_CREE_CONDITION: ConditionChamp = {
  champ: 'etat',
  operateur: 'egal',
  valeur: ETAT_CREE,
};

/** Condition : document annulable (brouillon, ou validé si annulation métier). */
export const ETAT_ANNULABLE_BROUILLON: ConditionChamp = ETAT_CREE_CONDITION;
export const ETAT_ANNULABLE_METIER: ConditionChamp = {
  champ: 'etat',
  operateur: 'superieur',
  valeur: ETAT_ANNULE,
};

export function libelleEtat(valeur: unknown): string | null {
  if (valeur === null || valeur === undefined || valeur === '') return null;
  const code = Number(valeur);
  if (!Number.isFinite(code)) return String(valeur);
  if (code === ETAT_ANNULE) return 'Annulé';
  if (code === ETAT_CREE) return 'Créé';
  if (code >= ETAT_VALIDE) return 'Validé';
  return `État ${code}`;
}

export function formaterMontant(valeur: unknown): string | null {
  if (typeof valeur !== 'number' || !Number.isFinite(valeur)) return null;
  return `${new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(valeur)} Ar`;
}

export function formaterNombre(valeur: unknown): string | null {
  if (typeof valeur !== 'number' || !Number.isFinite(valeur)) return null;
  return new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 4,
  }).format(valeur);
}

export function formaterDate(valeur: unknown): string | null {
  if (typeof valeur !== 'string' || !valeur.trim()) return null;
  const date = valeur.length >= 10 ? valeur.slice(0, 10) : valeur;
  const [annee, mois, jour] = date.split('-');
  if (!annee || !mois || !jour) return valeur;
  return `${jour}/${mois}/${annee}`;
}

export const champEtat: ChampSurcharge = {
  name: 'etat',
  label: 'État',
  format: libelleEtat,
};

export const champEtatLib: ChampSurcharge = {
  name: 'etatlib',
  label: 'État',
};

export interface OptionsActionsDocument {
  /** Le modèle backend sait annuler un document validé (mouvement inverse, etc.). */
  annulationMetier?: boolean;
  libelleValider?: string;
  libelleAnnuler?: string;
  libelleSupprimer?: string;
  confirmationValider?: string;
  confirmationAnnuler?: string;
  confirmationSupprimer?: string;
  supprimer?: boolean;
}

/** Actions standard d'un document : valider, annuler, supprimer (brouillon). */
export function actionsDocument(
  options: OptionsActionsDocument = {},
): readonly ActionSurcharge[] {
  const actions: ActionSurcharge[] = [
    {
      name: 'valider',
      label: options.libelleValider ?? 'Valider',
      method: 'POST',
      confirmation:
        options.confirmationValider ?? 'Valider définitivement ce document ?',
      visibleSi: ETAT_CREE_CONDITION,
      tone: 'primary',
    },
    {
      name: 'annuler',
      label: options.libelleAnnuler ?? 'Annuler',
      method: 'POST',
      confirmation:
        options.confirmationAnnuler ?? 'Annuler ce document ?',
      visibleSi: options.annulationMetier
        ? ETAT_ANNULABLE_METIER
        : ETAT_ANNULABLE_BROUILLON,
      tone: 'secondary',
    },
  ];
  if (options.supprimer !== false) {
    actions.push({
      name: 'supprimer',
      label: options.libelleSupprimer ?? 'Supprimer',
      method: 'DELETE',
      confirmation:
        options.confirmationSupprimer ??
        'Supprimer définitivement ce document ?',
      visibleSi: ETAT_CREE_CONDITION,
      tone: 'danger',
    });
  }
  return actions;
}

/** Critère/colonne d'état lisible (préfère etatlib si fourni par le backend). */
export function valeursEtat(
  row: Record<string, unknown>,
): string | null {
  const etatlib = row['etatlib'];
  if (typeof etatlib === 'string' && etatlib.trim()) return etatlib;
  return libelleEtat(row['etat']);
}
