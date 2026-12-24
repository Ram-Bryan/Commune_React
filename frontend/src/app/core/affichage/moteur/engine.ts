import type {
  ChampAffichage,
  ChampType,
  ColonneAffichage,
  FicheAffichage,
  PageRecherche,
} from '../affichage.models';
import type {
  ActionDefinition,
  ChampDefinition,
  ColonneDefinition,
  ConfigurationTableEnfant,
  ContexteChamp,
  DefinitionFormulaire,
  GroupeLigne,
  GroupementDefinition,
  ModeEcran,
  PageDemande,
  ResultatTableEnfant,
  TableEnfantDefinition,
  TriDefinition,
  TypeChamp,
} from './modeles';

const VALEUR_VIDE = '—';

/** Extrait un message lisible d'une erreur HTTP ou applicative. */
export function messageErreur(error: unknown, defaut = 'Une erreur est survenue.'): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  if (typeof error === 'object' && error !== null) {
    const probleme = error as Record<string, unknown>;
    const detail = probleme['detail'] ?? probleme['message'] ?? probleme['title'];
    if (typeof detail === 'string' && detail.trim() !== '') {
      return detail;
    }
    if (typeof probleme['error'] === 'object' && probleme['error'] !== null) {
      return messageErreur(probleme['error'], defaut);
    }
  }
  return defaut;
}

export interface ErreursServeur {
  global: string;
  champs: Record<string, string>;
}

function corpsErreur(error: unknown): Record<string, unknown> | null {
  if (typeof error !== 'object' || error === null) {
    return null;
  }
  const record = error as Record<string, unknown>;
  if (typeof record['error'] === 'object' && record['error'] !== null) {
    return record['error'] as Record<string, unknown>;
  }
  return record;
}

/** Extrait le message global et les erreurs par champ d'une réponse d'erreur API. */
export function erreursServeur(
  error: unknown,
  defaut = 'Une erreur est survenue.',
): ErreursServeur {
  const global = messageErreur(error, defaut);
  const champs: Record<string, string> = {};
  const errors = corpsErreur(error)?.['errors'];

  if (typeof errors === 'object' && errors !== null && !Array.isArray(errors)) {
    for (const [nom, brut] of Object.entries(errors as Record<string, unknown>)) {
      const messages = Array.isArray(brut)
        ? brut.filter((message): message is string => typeof message === 'string')
        : typeof brut === 'string'
          ? [brut]
          : [];
      if (messages.length > 0) {
        champs[nom] = messages.join(' ');
      }
    }
  }

  return { global, champs };
}

export function creerContexte(
  valeurs: Readonly<Record<string, unknown>>,
  mode: ModeEcran,
): ContexteChamp {
  return { valeurs, mode };
}

export type BorneIntervalle = 'min' | 'max';

/** Clé de critère transmise à la source pour une borne d'intervalle (`nomMin`/`nomMax`). */
export function cleCritereIntervalle(nom: string, borne: BorneIntervalle): string {
  return `${nom}${borne === 'min' ? 'Min' : 'Max'}`;
}

export function champEstVisible(champ: ChampDefinition, contexte: ContexteChamp): boolean {
  return champ.visibleSi ? champ.visibleSi(contexte) : true;
}

export function champEstLectureSeule(champ: ChampDefinition, contexte: ContexteChamp): boolean {
  return (
    champ.type === 'computed' ||
    champ.type === 'compteur' ||
    champ.lectureSeule === true ||
    (champ.lectureSeuleSi?.(contexte) ?? false)
  );
}

/** Aplatit les champs d'un formulaire : champs racine, sections et onglets. */
export function tousChampsFormulaire<T extends object>(
  definition: DefinitionFormulaire<T>,
): ChampDefinition[] {
  const champs: ChampDefinition[] = [];
  const ajouter = (liste: readonly ChampDefinition[] | undefined): void => {
    if (liste) {
      champs.push(...liste);
    }
  };
  ajouter(definition.champs);
  for (const section of definition.sections ?? []) {
    ajouter(section.champs);
  }
  for (const onglet of definition.onglets ?? []) {
    ajouter(onglet.champs);
    for (const section of onglet.sections ?? []) {
      ajouter(section.champs);
    }
  }
  return champs;
}

/** Recalcule les champs `computed` à partir des valeurs courantes. */
export function appliquerChampsCalcules(
  champs: readonly ChampDefinition[],
  valeurs: Readonly<Record<string, unknown>>,
  mode: ModeEcran,
): Record<string, unknown> {
  const resultat: Record<string, unknown> = { ...valeurs };
  for (const champ of champs) {
    if (champ.type !== 'computed' || !champ.calculer) {
      continue;
    }
    resultat[champ.nom] = champ.calculer(creerContexte(resultat, mode));
  }
  return resultat;
}

/** Lit une valeur imbriquée à partir d'un chemin pointé (`commune.nom`). */
export function lireChemin(source: unknown, chemin: string): unknown {
  return chemin.split('.').reduce<unknown>((courant, segment) => {
    if (courant === null || courant === undefined || typeof courant !== 'object') {
      return undefined;
    }
    return (courant as Record<string, unknown>)[segment];
  }, source);
}

function estVide(valeur: unknown): boolean {
  return (
    valeur === null ||
    valeur === undefined ||
    (typeof valeur === 'string' && valeur.trim() === '')
  );
}

function afficherValeur(valeur: unknown): string {
  return estVide(valeur) ? VALEUR_VIDE : String(valeur);
}

export function valeurAffichee<T extends object>(
  ligne: T,
  colonne: ColonneDefinition<T>,
): string {
  if (colonne.format) {
    return colonne.format(ligne);
  }
  return afficherValeur(lireChemin(ligne, colonne.cle));
}

export function versColonnesAffichage<T extends object>(
  colonnes: readonly ColonneDefinition<T>[],
): ColonneAffichage<T>[] {
  return colonnes.map((colonne) => ({
    key: colonne.cle,
    label: colonne.libelle,
    format: colonne.format,
  }));
}

function typeAffichage(type: TypeChamp | undefined): ChampType {
  switch (type) {
    case undefined:
      return 'text';
    case 'textarea':
    case 'autocomplete':
    case 'computed':
    case 'compteur':
    case 'upload':
      return 'text';
    case 'checkbox':
      return 'select';
    default:
      return type;
  }
}

export function versChampAffichage(
  champ: ChampDefinition,
  contexte: ContexteChamp,
): ChampAffichage {
  return {
    name: champ.nom,
    label: champ.libelle,
    type: typeAffichage(champ.type),
    required: champ.requis ?? false,
    readonly: champEstLectureSeule(champ, contexte),
    options: champ.options,
  };
}

export function versChampsAffichage(
  champs: readonly ChampDefinition[],
  contexte: ContexteChamp,
): ChampAffichage[] {
  return champs
    .filter((champ) => champEstVisible(champ, contexte))
    .map((champ) => versChampAffichage(champ, contexte));
}

/** Construit l'état initial d'un formulaire à partir d'un objet métier et des valeurs par défaut. */
export function construireValeursInitiales(
  champs: readonly ChampDefinition[],
  donnees?: Readonly<Record<string, unknown>>,
): Record<string, unknown> {
  const valeurs: Record<string, unknown> = {};
  for (const champ of champs) {
    const valeur = donnees ? lireChemin(donnees, champ.nom) : undefined;
    if (valeur !== undefined) {
      valeurs[champ.nom] = valeur;
    } else if (champ.valeurParDefaut !== undefined) {
      valeurs[champ.nom] = champ.valeurParDefaut;
    } else if (champ.type === 'checkbox') {
      valeurs[champ.nom] = false;
    }
  }
  return valeurs;
}

/** Prépare le corps de requête à envoyer au serveur à partir des valeurs du formulaire. */
export function serialiserValeurs(
  champs: readonly ChampDefinition[],
  valeurs: Readonly<Record<string, unknown>>,
  mode: ModeEcran,
): Record<string, unknown> {
  const contexte = creerContexte(valeurs, mode);
  const resultat: Record<string, unknown> = {};

  for (const champ of champs) {
    if (!champEstVisible(champ, contexte)) {
      continue;
    }
    if (champEstLectureSeule(champ, contexte) && champ.envoyerEnLectureSeule !== true) {
      continue;
    }
    const valeur = valeurs[champ.nom];
    if (champ.type === 'checkbox') {
      resultat[champ.nom] = valeur === true;
      continue;
    }
    if (estVide(valeur)) {
      resultat[champ.nom] = null;
      continue;
    }
    if (champ.type === 'number') {
      const nombre = Number(valeur);
      resultat[champ.nom] = Number.isNaN(nombre) ? valeur : nombre;
      continue;
    }
    resultat[champ.nom] =
      champ.type === undefined ||
      champ.type === 'text' ||
      champ.type === 'email' ||
      champ.type === 'autocomplete'
        ? String(valeur).trim()
        : valeur;
  }

  return resultat;
}

/** Validation d'ergonomie côté client. Ne remplace pas la validation métier APJ. */
export function validerChamps(
  champs: readonly ChampDefinition[],
  valeurs: Readonly<Record<string, unknown>>,
  mode: ModeEcran,
): Record<string, string> {
  const contexte = creerContexte(valeurs, mode);
  const erreurs: Record<string, string> = {};

  for (const champ of champs) {
    if (!champEstVisible(champ, contexte)) {
      continue;
    }

    const valeur = valeurs[champ.nom];
    if (champ.requis) {
      if (champ.type === 'checkbox') {
        if (valeur !== true) {
          erreurs[champ.nom] = `${champ.libelle} est requis.`;
          continue;
        }
      } else if (estVide(valeur)) {
        erreurs[champ.nom] = `${champ.libelle} est requis.`;
        continue;
      }
    }

    if (estVide(valeur)) {
      continue;
    }

    if (champ.type === 'number') {
      const nombre = Number(valeur);
      if (Number.isNaN(nombre)) {
        erreurs[champ.nom] = `${champ.libelle} doit être un nombre.`;
        continue;
      }
      if (champ.min !== undefined && nombre < champ.min) {
        erreurs[champ.nom] = `${champ.libelle} doit être supérieur ou égal à ${champ.min}.`;
        continue;
      }
      if (champ.max !== undefined && nombre > champ.max) {
        erreurs[champ.nom] = `${champ.libelle} doit être inférieur ou égal à ${champ.max}.`;
        continue;
      }
    }

    if (champ.motif) {
      try {
        if (!new RegExp(champ.motif).test(String(valeur))) {
          erreurs[champ.nom] = `${champ.libelle} n'a pas le format attendu.`;
          continue;
        }
      } catch {
        // Motif invalide : on ignore la règle plutôt que de bloquer le formulaire.
      }
    }

    const message = champ.valider?.(valeur, contexte);
    if (message) {
      erreurs[champ.nom] = message;
    }
  }

  return erreurs;
}

const CHAMPS_TECHNIQUES_SAISIE: ReadonlySet<TypeChamp | undefined> = new Set([
  'computed',
  'compteur',
  'hidden',
]);

/**
 * Indique si une ligne de saisie multiple ne contient aucune valeur
 * exploitable. Les champs calculés, compteurs et masqués sont ignorés ;
 * une ligne vide est volontairement exclue de la validation et de
 * l'enregistrement.
 */
export function ligneSaisieEstVide(
  champs: readonly ChampDefinition[],
  valeurs: Readonly<Record<string, unknown>>,
  communs: Readonly<Record<string, unknown>> = {},
  mode: ModeEcran = 'creation',
): boolean {
  const contexte = creerContexte({ ...communs, ...valeurs }, mode);
  for (const champ of champs) {
    if (CHAMPS_TECHNIQUES_SAISIE.has(champ.type)) {
      continue;
    }
    if (!champEstVisible(champ, contexte)) {
      continue;
    }
    const valeur = valeurs[champ.nom];
    if (champ.type === 'checkbox') {
      if (valeur === true) {
        return false;
      }
      continue;
    }
    if (!estVide(valeur)) {
      return false;
    }
  }
  return true;
}

export interface OptionsLignesSaisie {
  lignesInitiales?: readonly Readonly<Record<string, unknown>>[];
  nombreLignesInitial?: number;
  valeursInitiales?: Readonly<Record<string, unknown>>;
}

/** Construit les lignes initiales d'une saisie multiple (pré-remplies ou vierges). */
export function construireLignesSaisie(
  champs: readonly ChampDefinition[],
  options: OptionsLignesSaisie = {},
): Record<string, unknown>[] {
  const initiales = options.lignesInitiales ?? [];
  const valeursInitiales = options.valeursInitiales ?? {};
  const lignes = initiales.map((donnees) => ({
    ...donnees,
    ...construireValeursInitiales(champs, { ...valeursInitiales, ...donnees }),
  }));

  if (initiales.length === 0) {
    const nombre = Math.max(1, options.nombreLignesInitial ?? 1);
    for (let index = 0; index < nombre; index += 1) {
      lignes.push(construireValeursInitiales(champs, valeursInitiales));
    }
  }
  return lignes;
}

export interface OptionsValidationLignes {
  communs?: Readonly<Record<string, unknown>>;
  /** Force la validation de certaines lignes (par exemple lignes existantes). */
  actives?: readonly boolean[];
}

/**
 * Valide un tableau de lignes de saisie. Par défaut, seules les lignes
 * renseignées sont contrôlées ; les lignes totalement vides sont ignorées.
 */
export function validerLignesSaisie(
  champs: readonly ChampDefinition[],
  lignes: readonly Readonly<Record<string, unknown>>[],
  mode: ModeEcran,
  options: OptionsValidationLignes = {},
): Record<number, Record<string, string>> {
  const communs = options.communs ?? {};
  const erreurs: Record<number, Record<string, string>> = {};

  lignes.forEach((ligne, index) => {
    const active =
      options.actives?.[index] ??
      !ligneSaisieEstVide(champs, ligne, communs, mode);
    if (!active) {
      return;
    }
    const erreursLigne = validerChamps(champs, { ...communs, ...ligne }, mode);
    if (Object.keys(erreursLigne).length > 0) {
      erreurs[index] = erreursLigne;
    }
  });

  return erreurs;
}

export interface LigneSaisieSerialisee<T extends object> {
  index: number;
  donnees: Partial<T>;
}

export interface OptionsSerialisationLignes {
  communs?: Readonly<Record<string, unknown>>;
  communsSerialises?: Readonly<Record<string, unknown>>;
  actives?: readonly boolean[];
}

/** Sérialise les lignes actives d'une saisie multiple et fusionne les champs communs. */
export function serialiserLignesSaisie<T extends object>(
  champs: readonly ChampDefinition[],
  lignes: readonly Readonly<Record<string, unknown>>[],
  mode: ModeEcran,
  options: OptionsSerialisationLignes = {},
): LigneSaisieSerialisee<T>[] {
  const communs = options.communs ?? {};
  const resultats: LigneSaisieSerialisee<T>[] = [];

  lignes.forEach((ligne, index) => {
    const active =
      options.actives?.[index] ??
      !ligneSaisieEstVide(champs, ligne, communs, mode);
    if (!active) {
      return;
    }
    resultats.push({
      index,
      donnees: {
        ...(options.communsSerialises ?? {}),
        ...serialiserValeurs(champs, { ...communs, ...ligne }, mode),
      } as Partial<T>,
    });
  });

  return resultats;
}

export function pageVide<T extends object>(pageSize = 25): PageRecherche<T> {
  return { rows: [], page: 1, pageSize, total: 0 };
}

export function nombrePages(page: Pick<PageRecherche<object>, 'pageSize' | 'total'>): number {
  return Math.max(1, Math.ceil(page.total / Math.max(1, page.pageSize)));
}

export function demandePage(
  page: number,
  pageSize: number,
  tri?: PageDemande['tri'],
): PageDemande {
  return tri ? { page, pageSize, tri } : { page, pageSize };
}

export interface ChampFicheRendu extends FicheAffichage {
  href?: string | null;
}

export function champsDeFiche(
  champs: readonly ChampDefinition[],
  donnees: Readonly<Record<string, unknown>>,
  mode: ModeEcran = 'consultation',
): ChampFicheRendu[] {
  const contexte = creerContexte(donnees, mode);
  return champs
    .filter((champ) => champEstVisible(champ, contexte))
    .map((champ) => {
      const valeur = lireChemin(donnees, champ.nom);
      const href = champ.lien?.(valeur, contexte) ?? null;
      return {
        label: champ.libelle,
        value: champ.format ? champ.format(valeur) : (valeur as string | number | null | undefined),
        href: href && href.trim() !== '' ? href : null,
      };
    });
}

/**
 * Déclare une table enfant liée à un parent (`PageConsulteMultiple`) à partir
 * d'une source paginée REST ou mock. Toutes les pages sont chargées pour
 * restituer l'intégralité des lignes liées au parent.
 */
export function tableEnfant<
  TParent extends object,
  TEnfant extends object,
>(
  config: ConfigurationTableEnfant<TParent, TEnfant>,
): TableEnfantDefinition<TParent> {
  return {
    id: config.id,
    titre: config.titre,
    description: config.description,
    messageVide: config.messageVide,
    colonnes: config.colonnes as unknown as readonly ColonneDefinition<Record<string, unknown>>[],
    actions: config.actions as unknown as
      | readonly ActionDefinition<Record<string, unknown>>[]
      | undefined,
    async charger(parent: TParent): Promise<ResultatTableEnfant> {
      if (!config.source.rechercher) {
        throw new Error('Source de recherche non configurée pour cette table liée.');
      }
      const critere = config.critereParent(parent);
      const lignes: Record<string, unknown>[] = [];
      let page = 1;
      let total = Number.POSITIVE_INFINITY;
      while (lignes.length < total && page <= 50) {
        const reponse = await config.source.rechercher(critere, {
          page,
          pageSize: 200,
        });
        const rows = (reponse.rows ?? []) as unknown as Record<string, unknown>[];
        lignes.push(...rows);
        total = reponse.total ?? lignes.length;
        if (rows.length === 0) {
          break;
        }
        page += 1;
      }
      return {
        rows: lignes,
        total: Number.isFinite(total) ? Math.max(total, lignes.length) : lignes.length,
      };
    },
  };
}

function sommeColonne<T extends object>(lignes: readonly T[], colonne: string): number {
  return lignes.reduce((total, ligne) => {
    const valeur = Number(lireChemin(ligne, colonne));
    return Number.isFinite(valeur) ? total + valeur : total;
  }, 0);
}

/** Action affichable pour une ligne donnée (prédicat `visibleSi`). */
export function actionEstVisible<T extends object>(
  action: ActionDefinition<T>,
  ligne: T,
): boolean {
  return action.visibleSi ? action.visibleSi(ligne) : true;
}

const COLLATEUR = new Intl.Collator('fr', { numeric: true, sensitivity: 'base' });

function comparerValeurs(a: unknown, b: unknown): number {
  const aVide = estVide(a);
  const bVide = estVide(b);
  if (aVide || bVide) {
    return aVide && bVide ? 0 : aVide ? 1 : -1;
  }
  if (typeof a === 'number' && typeof b === 'number') {
    return a - b;
  }
  if (typeof a === 'boolean' && typeof b === 'boolean') {
    return Number(a) - Number(b);
  }
  return COLLATEUR.compare(String(a), String(b));
}

/** Trie une copie des lignes selon un chemin de colonne (valeurs vides en dernier). */
export function trierLignes<T extends object>(
  lignes: readonly T[],
  tri: TriDefinition | null | undefined,
): T[] {
  if (!tri) {
    return [...lignes];
  }
  const facteur = tri.direction === 'desc' ? -1 : 1;
  return [...lignes].sort((a, b) => {
    const va = lireChemin(a, tri.colonne);
    const vb = lireChemin(b, tri.colonne);
    const aVide = estVide(va);
    const bVide = estVide(vb);
    if (aVide || bVide) {
      return aVide && bVide ? 0 : aVide ? 1 : -1;
    }
    return facteur * comparerValeurs(va, vb);
  });
}

/** Somme les colonnes demandées sur un ensemble de lignes. */
export function totaliserColonnes<T extends object>(
  lignes: readonly T[],
  colonnes: readonly string[] | undefined,
): Record<string, number> {
  const totaux: Record<string, number> = {};
  for (const colonne of colonnes ?? []) {
    totaux[colonne] = sommeColonne(lignes, colonne);
  }
  return totaux;
}

function normaliserTexte(valeur: string): string {
  return valeur
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('fr');
}

/**
 * Filtre localement des lignes déjà chargées selon des termes de recherche
 * par colonne (insensible à la casse et aux accents). Plusieurs filtres se
 * combinent en ET.
 */
export function filtrerLignes<T extends object>(
  lignes: readonly T[],
  filtres: Readonly<Record<string, string>>,
  colonnes: readonly ColonneDefinition<T>[],
): T[] {
  const actifs: { colonne: ColonneDefinition<T>; terme: string }[] = [];
  for (const [cle, valeur] of Object.entries(filtres)) {
    const terme = valeur.trim();
    if (terme === '') {
      continue;
    }
    const colonne = colonnes.find((candidate) => candidate.cle === cle) ?? {
      cle,
      libelle: cle,
    };
    actifs.push({ colonne, terme: normaliserTexte(terme) });
  }
  if (actifs.length === 0) {
    return [...lignes];
  }
  return lignes.filter((ligne) =>
    actifs.every(({ colonne, terme }) =>
      normaliserTexte(valeurAffichee(ligne, colonne)).includes(terme),
    ),
  );
}

export function grouperLignes<T extends object>(
  lignes: readonly T[],
  groupement: GroupementDefinition,
): GroupeLigne<T>[] {
  const groupes = new Map<string, T[]>();

  for (const ligne of lignes) {
    const cle = groupement.champs
      .map((champ) => String(lireChemin(ligne, champ) ?? ''))
      .join(' / ');
    const groupe = groupes.get(cle);
    if (groupe) {
      groupe.push(ligne);
    } else {
      groupes.set(cle, [ligne]);
    }
  }

  return [...groupes.entries()]
    .map(([valeur, lignesGroupe]) => {
      const sommes: Record<string, number> = {};
      for (const colonne of groupement.sommes ?? []) {
        sommes[colonne] = sommeColonne(lignesGroupe, colonne);
      }
      return {
        valeur: valeur === '' ? VALEUR_VIDE : valeur,
        lignes: lignesGroupe,
        effectif: lignesGroupe.length,
        sommes,
      };
    })
    .sort((a, b) => a.valeur.localeCompare(b.valeur, 'fr'));
}
