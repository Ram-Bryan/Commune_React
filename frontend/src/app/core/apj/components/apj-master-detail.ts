import type {
  ChampVue,
  LigneDetail,
  PayloadMaitreDetail,
  ReponseMaitreDetail,
} from '../models';
import { champSoumis } from './apj-form-helpers';

export interface SnapshotLigneDetail {
  id: string;
  empreinte: string;
}

/** Empreinte stable d'une ligne, indépendante de l'ordre des clés. */
export function empreinteValeurs(valeurs: Readonly<Record<string, unknown>>): string {
  return JSON.stringify(
    Object.keys(valeurs)
      .sort()
      .map((cle) => [cle, valeurs[cle]]),
  );
}

export function creerSnapshotLigne(
  ligne: Readonly<Record<string, unknown>>,
): SnapshotLigneDetail | null {
  const id = ligne['id'];
  if (typeof id !== 'string' || !id) return null;
  return { id, empreinte: empreinteValeurs(ligne) };
}

export function creerSnapshotsLignes(
  lignes: readonly Readonly<Record<string, unknown>>[],
): SnapshotLigneDetail[] {
  const snapshots: SnapshotLigneDetail[] = [];
  for (const ligne of lignes) {
    const snapshot = creerSnapshotLigne(ligne);
    if (snapshot) snapshots.push(snapshot);
  }
  return snapshots;
}

export interface OptionsPayloadMaitreDetail {
  parent: Readonly<Record<string, unknown>>;
  champsParent: readonly ChampVue[];
  lignes: readonly Readonly<Record<string, unknown>>[];
  champsDetail: readonly ChampVue[];
  parentLinkField: string;
  snapshots: readonly SnapshotLigneDetail[];
  lignesSupprimees: readonly string[];
}

/** Construit le payload métier séparant parent, ajouts, modifications et suppressions. */
export function construirePayloadMaitreDetail(
  options: OptionsPayloadMaitreDetail,
): PayloadMaitreDetail {
  const lignesAjoutees: LigneDetail[] = [];
  const lignesModifiees: LigneDetail[] = [];
  for (const ligne of options.lignes) {
    const id = ligne['id'];
    const valeurs: LigneDetail = { ...ligne };
    for (const champ of options.champsDetail) {
      if (!champSoumis(champ, ligne)) delete valeurs[champ.name];
    }
    delete valeurs[options.parentLinkField];
    if (typeof id !== 'string' || !id) {
      delete valeurs['id'];
      lignesAjoutees.push(valeurs);
    } else if (empreinteSnapshot(options.snapshots, id) !== empreinteValeurs(ligne)) {
      delete valeurs['id'];
      lignesModifiees.push({ ...valeurs, id });
    }
  }

  const parent = { ...options.parent };
  for (const champ of options.champsParent) {
    if (!champSoumis(champ, options.parent)) delete parent[champ.name];
  }
  return {
    parent,
    lignesAjoutees,
    lignesModifiees,
    lignesSupprimees: options.lignesSupprimees.slice(),
  };
}

export function verifierReponseMaitreDetail(value: unknown): ReponseMaitreDetail {
  if (
    typeof value !== 'object' ||
    value === null ||
    !('parent' in value) ||
    !('details' in value) ||
    typeof value.parent !== 'object' ||
    value.parent === null ||
    !Array.isArray(value.details) ||
    !value.details.every((detail) => typeof detail === 'object' && detail !== null)
  ) {
    throw new TypeError('Réponse maître/détail invalide.');
  }
  return value as ReponseMaitreDetail;
}

function empreinteSnapshot(
  snapshots: readonly SnapshotLigneDetail[],
  id: string,
): string | undefined {
  for (const snapshot of snapshots) {
    if (snapshot.id === id) return snapshot.empreinte;
  }
  return undefined;
}
