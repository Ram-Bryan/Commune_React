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

export function ligneEstAjoutee(ligne: Readonly<Record<string, unknown>>): boolean {
  const id = ligne['id'];
  return typeof id !== 'string' || !id;
}

export function ligneEstModifiee(
  ligne: Readonly<Record<string, unknown>>,
  snapshots: readonly SnapshotLigneDetail[],
): boolean {
  const id = ligne['id'];
  return typeof id === 'string'
    && id.length > 0
    && empreinteSnapshot(snapshots, id) !== empreinteValeurs(ligne);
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
    if (ligneEstAjoutee(ligne)) {
      delete valeurs['id'];
      lignesAjoutees.push(valeurs);
    } else if (ligneEstModifiee(ligne, options.snapshots)) {
      delete valeurs['id'];
      lignesModifiees.push({ ...valeurs, id: id as string });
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

export type CibleErreurMaitreDetail =
  | { type: 'parent'; champ: string; messages: readonly string[] }
  | { type: 'ajout'; indice: number; champ?: string; messages: readonly string[] }
  | { type: 'modification'; indice: number; champ?: string; messages: readonly string[] }
  | { type: 'global'; cle: string; messages: readonly string[] };

/**
 * Répartit les clés `ApiProblem.errors` d'un maître/détail selon le contrat
 * backend : champs parent sans préfixe, lignes `lignesAjoutees[i].champ` et
 * `lignesModifiees[i].champ`, et clés structurelles/globales.
 */
export function repartirErreursMaitreDetail(
  erreurs: Readonly<Record<string, readonly string[]>>,
  champsParent: readonly string[],
): CibleErreurMaitreDetail[] {
  const cibles: CibleErreurMaitreDetail[] = [];
  for (const [cle, messages] of Object.entries(erreurs)) {
    if (!messages?.length) continue;
    const correspondance = /^(lignesAjoutees|lignesModifiees)\[(\d+)\](?:\.(.+))?$/.exec(cle);
    if (correspondance) {
      const indice = Number(correspondance[2]);
      const champ = correspondance[3];
      if (Number.isInteger(indice) && indice >= 0) {
        cibles.push({
          type: correspondance[1] === 'lignesAjoutees' ? 'ajout' : 'modification',
          indice,
          ...(champ ? { champ } : {}),
          messages,
        });
        continue;
      }
    }
    if (champsParent.includes(cle)) {
      cibles.push({ type: 'parent', champ: cle, messages });
    } else {
      cibles.push({ type: 'global', cle, messages });
    }
  }
  return cibles;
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
