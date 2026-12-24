import type { ChampType, PageRecherche } from '../affichage.models';

/** Types de champs reconnus par le moteur d'affichage. */
export type TypeChamp =
  | ChampType
  | 'textarea'
  | 'checkbox'
  | 'autocomplete'
  | 'computed'
  | 'compteur'
  | 'upload';

export type ModeEcran = 'creation' | 'modification' | 'consultation';
export type SensTri = 'asc' | 'desc';
export type TonAlerte = 'info' | 'succes' | 'avertissement' | 'erreur';

/** Description déclarative d'une alerte ou notification du moteur. */
export interface AlerteDefinition {
  ton?: TonAlerte;
  titre?: string;
  message: string;
  fermable?: boolean;
}

export interface OptionChamp {
  value: string;
  label: string;
}

/** Contexte transmis aux prédicats et validateurs déclaratifs. */
export interface ContexteChamp {
  valeurs: Readonly<Record<string, unknown>>;
  mode: ModeEcran;
}

export type PredicatChamp = (contexte: ContexteChamp) => boolean;

/** Description déclarative d'un champ de formulaire ou de fiche. */
export interface ChampDefinition {
  nom: string;
  libelle: string;
  type?: TypeChamp;
  requis?: boolean;
  lectureSeule?: boolean;
  visibleSi?: PredicatChamp;
  lectureSeuleSi?: PredicatChamp;
  valeurParDefaut?: unknown;
  options?: readonly OptionChamp[];
  placeholder?: string;
  aide?: string;
  min?: number;
  max?: number;
  /** Expression régulière appliquée à la valeur textuelle. */
  motif?: string;
  /** Formatage d'affichage (fiche, lecture seule). */
  format?: (valeur: unknown) => string;
  /**
   * Lien de consultation associé à la valeur du champ (équivalent
   * `PageConsulteLien`). Retourner `null` ou une chaîne vide pour ne pas
   * afficher de lien.
   */
  lien?: (valeur: unknown, contexte: ContexteChamp) => string | null;
  /** Validation d'ergonomie complémentaire. La validation métier reste côté serveur. */
  valider?: (valeur: unknown, contexte: ContexteChamp) => string | null;
  /** Critère de recherche à deux bornes (min/max), façon `PageRechercheMultiple`. */
  intervalle?: boolean;
  /** Recherche exacte plutôt que partielle (équivalent `ChampCompteRecherchePrecis`). */
  recherchePrecise?: boolean;
  /** Calcul d'un champ `computed` à partir des valeurs courantes. */
  calculer?: (contexte: ContexteChamp) => unknown;
  /** Source asynchrone d'options pour un champ `select` ou `autocomplete`. */
  optionsSource?: (contexte: ContexteChamp) => Promise<readonly OptionChamp[]>;
  /** Source asynchrone de valeur (champ `compteur` ou valeur pré-remplie). */
  sourceValeur?: (contexte: ContexteChamp) => Promise<unknown>;
  /** Champs dont la modification déclenche le rechargement des sources dynamiques. */
  dependDe?: readonly string[];
  /**
   * Envoie la valeur au serveur même lorsque le champ est en lecture seule.
   * Utile pour les formulaires de modification dont l'API attend le corps complet.
   */
  envoyerEnLectureSeule?: boolean;
}

/** Description d'une colonne de tableau. */
export interface ColonneDefinition<T extends object = Record<string, unknown>> {
  cle: string;
  libelle: string;
  format?: (ligne: T) => string;
  /** Lien de consultation appliqué au contenu de la cellule. */
  href?: (ligne: T) => string;
  /** Colonne triable (vrai par défaut). */
  triable?: boolean;
}

export interface ActionDefinition<T extends object = Record<string, unknown>> {
  id: string;
  libelle: string;
  /** Lien de navigation de l'action ; à omettre lorsqu'une action est exécutée sur place. */
  href?: (ligne: T) => string;
  /** Action déclenchée par un bouton sur la ligne (équivalent `PageRechercheUpdate`). */
  executer?: (ligne: T) => void | Promise<void>;
  visibleSi?: (ligne: T) => boolean;
  ton?: 'primaire' | 'secondaire' | 'danger';
}

/** Action déclenchée sur un ensemble de lignes sélectionnées. */
export interface ActionGroupeeDefinition<T extends object = Record<string, unknown>> {
  id: string;
  libelle: string;
  executer: (lignes: readonly T[]) => void | Promise<void>;
  visibleSi?: (lignes: readonly T[]) => boolean;
  confirmation?: string | ((lignes: readonly T[]) => string);
  ton?: 'primaire' | 'secondaire' | 'danger';
}

/** Active la sélection multiple dans une liste et déclare ses actions groupées. */
export interface SelectionListeDefinition<T extends object = Record<string, unknown>> {
  actions?: readonly ActionGroupeeDefinition<T>[];
}

/** Filtre d'affichage local appliqué aux lignes déjà chargées. */
export interface FiltreAffichageDefinition {
  colonne: string;
  libelle?: string;
  placeholder?: string;
}

export interface TriDefinition {
  colonne: string;
  direction: SensTri;
}

export interface PaginationDefinition {
  taille: number;
  tailles?: readonly number[];
}

export interface GroupementDefinition {
  champs: readonly string[];
  sommes?: readonly string[];
}

export interface PageDemande {
  page: number;
  pageSize: number;
  tri?: TriDefinition;
}

export interface ResultatPage<T extends object> extends PageRecherche<T> {
  /** Totaux agrégés sur l'ensemble des lignes filtrées (fournis par la source). */
  totaux?: Readonly<Record<string, number>>;
}

/** Données et fichiers d'un formulaire d'upload (`PageUpload`). */
export interface RequeteUpload<T extends object = Record<string, unknown>> {
  /** Champs métier du formulaire, hors fichiers. */
  donnees: Partial<T>;
  /** Fichiers sélectionnés indexés par nom de champ. */
  fichiers: Readonly<Record<string, File>>;
  /** Identifiant pour une mise à jour, absent en création. */
  id?: string;
}

/**
 * Adaptateur entre le moteur et une source de données (REST, mock, etc.).
 * Les méthodes sont optionnelles selon le type d'écran.
 */
export interface SourceDonnees<
  T extends object,
  F extends Record<string, unknown> = Record<string, unknown>,
> {
  rechercher?(critere: F, demande: PageDemande): Promise<ResultatPage<T>>;
  charger?(id: string): Promise<T>;
  enregistrer?(donnees: Partial<T>, id?: string): Promise<T>;
  /** Envoi multipart de champs et fichiers (`PageUpload`). */
  envoyerUpload?(requete: RequeteUpload<T>): Promise<T>;
  supprimer?(id: string): Promise<void>;
}

/** Choix des colonnes affichées dans une liste (`PageRechercheMultiple`). */
export interface ColonnesSelectionDefinition {
  /** Clés des colonnes affichées au départ (toutes par défaut). */
  initiales?: readonly string[];
  /** Clés toujours affichées, non décochables. */
  obligatoires?: readonly string[];
}

/** Récapitulatif global (nombre et sommes) affiché au-dessus des résultats. */
export interface RecapitulatifDefinition {
  titre?: string;
  sommes?: readonly string[];
  libelles?: Readonly<Record<string, string>>;
}

export interface DefinitionListe<T extends object = Record<string, unknown>> {
  type: 'liste';
  id: string;
  titre: string;
  rubrique?: string;
  description?: string;
  source: SourceDonnees<T>;
  criteres?: readonly ChampDefinition[];
  colonnes: readonly ColonneDefinition<T>[];
  actions?: readonly ActionDefinition<T>[];
  pagination?: PaginationDefinition;
  triInitial?: TriDefinition;
  /** Si vrai, le tri est délégué à la source ; sinon il s'applique localement. */
  triServeur?: boolean;
  groupement?: GroupementDefinition;
  /** Sélection multiple + actions groupées ; actif dès que l'objet est fourni. */
  selection?: SelectionListeDefinition<T>;
  /** Filtres d'affichage locaux sur les lignes chargées. */
  filtresAffichage?: readonly FiltreAffichageDefinition[];
  /** Sélecteur de colonnes affichées ; actif dès que l'objet est fourni. */
  colonnesSelection?: ColonnesSelectionDefinition;
  /** Récapitulatif (nombre et sommes) ; actif dès que l'objet est fourni. */
  recapitulatif?: RecapitulatifDefinition;
  creerHref?: string;
  creerLibelle?: string;
  cleLigne?: string;
  messageVide?: string;
}

export interface SectionFormulaire {
  id?: string;
  titre?: string;
  description?: string;
  visibleSi?: PredicatChamp;
  champs: readonly ChampDefinition[];
}

export interface OngletFormulaire {
  id: string;
  titre: string;
  description?: string;
  visibleSi?: PredicatChamp;
  champs?: readonly ChampDefinition[];
  sections?: readonly SectionFormulaire[];
}

/** Onglet actionné (`OngletOP`) : lien ou action sur place avec but et classe. */
export interface OngletActionDefinition {
  id: string;
  libelle: string;
  href?: string;
  queryParams?: Readonly<Record<string, string>>;
  /** Objectif de l'onglet, exposé en infobulle (`but`). */
  but?: string;
  /** Classe CSS additionnelle (`classe`). */
  classe?: string;
  /** Onglet de page unique (`onePage`). */
  onePage?: boolean;
  executer?: () => void | Promise<void>;
}

/** Contexte transmis aux actions secondaires d'un formulaire (suppression, clôture…). */
export interface ContexteActionFormulaire<T extends object = Record<string, unknown>> {
  valeurs: Partial<T>;
  id?: string;
}

/** Action secondaire d'un formulaire, affichée à côté de l'enregistrement. */
export interface ActionFormulaire<T extends object = Record<string, unknown>> {
  id: string;
  libelle: string;
  ton?: 'primaire' | 'secondaire' | 'danger';
  visibleSi?: PredicatChamp;
  confirmation?: string;
  executer?: (contexte: ContexteActionFormulaire<T>) => void | Promise<void>;
}

export interface DefinitionFormulaire<T extends object = Record<string, unknown>> {
  type: 'formulaire';
  id: string;
  titre: string;
  rubrique?: string;
  description?: string;
  source: SourceDonnees<T>;
  champs?: readonly ChampDefinition[];
  sections?: readonly SectionFormulaire[];
  onglets?: readonly OngletFormulaire[];
  mode?: ModeEcran;
  libelleEnregistrer?: string;
  valeursInitiales?: Partial<T>;
  actions?: readonly ActionFormulaire<T>[];
}

/**
 * Saisie multi-lignes / tableau : chaque ligne est un enregistrement.
 * Les champs communs (entête ou parent) sont saisis une seule fois et
 * fusionnés dans chaque ligne lors de l'enregistrement.
 */
export interface DefinitionSaisieMultiple<T extends object = Record<string, unknown>> {
  type: 'saisie-multiple';
  id: string;
  titre: string;
  rubrique?: string;
  description?: string;
  source: SourceDonnees<T>;
  /** Champs saisis sur chaque ligne du tableau. */
  champs: readonly ChampDefinition[];
  /** Champs saisis une seule fois (entête / parent) et fusionnés dans chaque ligne. */
  champsCommuns?: readonly ChampDefinition[];
  titreCommuns?: string;
  titreLignes?: string;
  /** Lignes pré-remplies pour l'édition multiple. */
  lignesInitiales?: readonly Partial<T>[];
  nombreLignesInitial?: number;
  valeursInitiales?: Partial<T>;
  mode?: ModeEcran;
  /** Champ identifiant une ligne existante (mis à jour via PUT). */
  cleLigne?: string;
  libelleEnregistrer?: string;
  libelleAjouterLigne?: string;
  messageVide?: string;
}

export interface SectionFiche<T extends object = Record<string, unknown>> {
  id?: string;
  titre?: string;
  description?: string;
  visibleSi?: (donnee: T) => boolean;
  champs: readonly ChampDefinition[];
}

export interface ActionFiche<T extends object = Record<string, unknown>> {
  id: string;
  libelle: string;
  href?: (donnee: T) => string;
  executer?: (donnee: T) => void | Promise<void>;
  visibleSi?: (donnee: T) => boolean;
  confirmer?: string;
  ton?: 'primaire' | 'secondaire' | 'danger';
}

export interface DefinitionFiche<T extends object = Record<string, unknown>> {
  type: 'fiche';
  id: string;
  titre: string | ((donnee: T) => string);
  rubrique?: string;
  description?: string;
  source: SourceDonnees<T>;
  champs?: readonly ChampDefinition[];
  sections?: readonly SectionFiche<T>[];
  actions?: readonly ActionFiche<T>[];
  modifiable?: boolean;
}

export interface ResultatTableEnfant {
  rows: readonly Record<string, unknown>[];
  total: number;
}

/**
 * Table enfant d'une consultation multi-tables (`PageConsulteMultiple`).
 * La source est déjà liée au parent via `critereParent` par `tableEnfant`.
 */
export interface TableEnfantDefinition<TParent extends object = Record<string, unknown>> {
  id: string;
  titre: string;
  description?: string;
  charger: (parent: TParent) => Promise<ResultatTableEnfant>;
  colonnes: readonly ColonneDefinition<Record<string, unknown>>[];
  actions?: readonly ActionDefinition<Record<string, unknown>>[];
  messageVide?: string;
}

export interface ConfigurationTableEnfant<
  TParent extends object,
  TEnfant extends object,
> {
  id: string;
  titre: string;
  description?: string;
  source: SourceDonnees<TEnfant>;
  critereParent: (parent: TParent) => Record<string, unknown>;
  colonnes: readonly ColonneDefinition<TEnfant>[];
  actions?: readonly ActionDefinition<TEnfant>[];
  messageVide?: string;
}

/** Consultation d'un enregistrement parent et de plusieurs tables liées. */
export interface DefinitionConsultationMultiple<TParent extends object = Record<string, unknown>> {
  type: 'consultation-multiple';
  id: string;
  titre: string | ((donnee: TParent) => string);
  rubrique?: string;
  description?: string;
  source: SourceDonnees<TParent>;
  champs?: readonly ChampDefinition[];
  sections?: readonly SectionFiche<TParent>[];
  tables: readonly TableEnfantDefinition<TParent>[];
}

/** Vue divisée (`ApjSplitView`) : liste à gauche et fiche en panneau redimensionnable. */
export interface DefinitionSplitView<T extends object = Record<string, unknown>> {
  type: 'split-view';
  id: string;
  liste: DefinitionListe<T>;
  fiche: DefinitionFiche<T>;
  /** Clé de ligne servant d'identifiant à la fiche (défaut : `cleLigne` de la liste). */
  cleDetail?: string;
  libelleOuvrir?: string;
  titrePanneau?: string;
  hrefFiche?: (ligne: T) => string;
  /** Largeur initiale du panneau en pourcentage (25 à 60). */
  largeurInitiale?: number;
}

/** Événement du calendrier (`Calendrier`, `CalendrierElement`). */
export interface EvenementCalendrier {
  id: string;
  /** Date locale au format `AAAA-MM-JJ`. */
  date: string;
  titre: string;
  /** Heure de début au format `HH:MM` ; absente si l'événement dure toute la journée. */
  heureDebut?: string;
  heureFin?: string;
  touteLaJournee?: boolean;
  /** Couleur d'accent de l'événement (thème ou statut). */
  couleur?: string;
  statut?: string;
  statutLibelle?: string;
  description?: string;
  /** Lien de consultation associé à l'événement. */
  lien?: string;
}

export type VueCalendrier = 'jour' | 'semaine' | 'mois';

export interface LegendeCalendrier {
  theme: string;
  libelle: string;
  couleur?: string;
}

/** Calendrier déclaratif (`Calendrier`, `PageCalendrier`) en vues jour, semaine et mois. */
export interface DefinitionCalendrier {
  type: 'calendrier';
  id: string;
  titre: string;
  rubrique?: string;
  description?: string;
  evenements: readonly EvenementCalendrier[];
  legendes?: readonly LegendeCalendrier[];
  vueInitiale?: VueCalendrier;
  /** Date initiale au format `AAAA-MM-JJ` (par défaut aujourd'hui). */
  dateInitiale?: string;
  /** Première heure affichée dans les vues jour et semaine (0 à 23). */
  heureDebut?: number;
  /** Dernière heure affichée dans les vues jour et semaine (0 à 23). */
  heureFin?: number;
  messageVide?: string;
}

export interface ColonneKanbanDefinition {
  id: string;
  libelle: string;
  couleur?: string;
}

/** Tableau kanban déclaratif (`Kanban`, `IKanban`) : colonnes et cartes regroupées. */
export interface DefinitionKanban<T extends object = Record<string, unknown>> {
  type: 'kanban';
  id: string;
  titre: string;
  rubrique?: string;
  description?: string;
  colonnes: readonly ColonneKanbanDefinition[];
  cartes: readonly T[];
  /** Clé de regroupement d'une carte (identifiant de colonne). */
  colonne: (carte: T) => string;
  titreCarte: (carte: T) => string;
  descriptionCarte?: (carte: T) => string;
  /** Lien de consultation de la carte (titre cliquable). */
  lienCarte?: (carte: T) => string | null;
  /** Date de la carte au format `AAAA-MM-JJ`, utilisée par le filtre de période. */
  dateCarte?: (carte: T) => string | null;
  afficherCompteur?: boolean;
  afficherContenu?: boolean;
  couleursDifferentes?: boolean;
  /** Active le filtre de période sur `dateCarte`. */
  filtreDates?: boolean;
  actions?: readonly ActionDefinition<T>[];
  hauteurSection?: string;
  largeurSection?: string;
  messageVide?: string;
}

export interface CategorieCarte {
  id: string;
  libelle: string;
  couleur: string;
}

/** Point géographique d'une carte déclarative (`Carte`, `ElementCarte`). */
export interface ElementCarte {
  id: string;
  libelle: string;
  longitude: number;
  latitude: number;
  /** Identifiant de catégorie (`categorie`) ou couleur directe. */
  couleur?: string;
  categorie?: string;
  description?: string;
  lien?: string;
}

/** Carte géographique déclarative sans dépendance cartographique externe. */
export interface DefinitionCarte {
  type: 'carte';
  id: string;
  titre: string;
  rubrique?: string;
  description?: string;
  elements: readonly ElementCarte[];
  categories?: readonly CategorieCarte[];
  /** Hauteur de la zone de carte en pixels (défaut 360). */
  hauteur?: number;
  messageVide?: string;
}

export type TypeGraphique = 'barres' | 'lignes' | 'camembert' | 'anneau';

export interface SerieGraphique {
  nom: string;
  valeurs: readonly number[];
  couleur?: string;
}

/** Graphique déclaratif (`PageGraph`, `Graphe`, `Charts`, `ChartOption`, `GraphJS`). */
export interface DefinitionGraphique {
  type: 'graphique';
  id: string;
  titre: string;
  rubrique?: string;
  description?: string;
  typeGraphique: TypeGraphique;
  categories: readonly string[];
  series: readonly SerieGraphique[];
  hauteur?: number;
  /** Barres horizontales (types `barres` uniquement). */
  horizontal?: boolean;
  afficherLegende?: boolean;
  afficherValeurs?: boolean;
  unite?: string;
  messageVide?: string;
}

export interface IndicateurDashboardDefinition {
  libelle: string;
  valeur: string;
}

/** Carte de synthèse du tableau de bord (`DashCard`, `Dashboard`). */
export interface CarteDashboardDefinition {
  id: string;
  titre: string;
  valeur: string;
  sousTitre?: string;
  icone?: string;
  ton?: 'primaire' | 'succes' | 'avertissement' | 'neutre';
  detail?: string;
  indicateurs?: readonly IndicateurDashboardDefinition[];
  lien?: string;
}

/** Période de tableau de bord (`DashboardPeriod`). */
export interface PeriodeDashboardDefinition {
  id: string;
  libelle: string;
}

/** Tableau de bord déclaratif (`Dashboard`, `DashboardApj`, `DashboardGraph`). */
export interface DefinitionDashboard {
  type: 'dashboard';
  id: string;
  titre: string;
  rubrique?: string;
  description?: string;
  cartes: readonly CarteDashboardDefinition[];
  /** Graphiques affichés par défaut (ou pour toutes les périodes non surchargées). */
  graphiques?: readonly DefinitionGraphique[];
  /** Jeux de graphiques par période (`DashboardPeriod` / `DashboardGraphType`). */
  graphiquesParPeriode?: Readonly<Record<string, readonly DefinitionGraphique[]>>;
  periodes?: readonly PeriodeDashboardDefinition[];
  periodeInitiale?: string;
  messageVide?: string;
}

export type DefinitionEcran<T extends object = Record<string, unknown>> =
  | DefinitionListe<T>
  | DefinitionFormulaire<T>
  | DefinitionSaisieMultiple<T>
  | DefinitionFiche<T>
  | DefinitionConsultationMultiple<T>
  | DefinitionCalendrier
  | DefinitionKanban<T>
  | DefinitionCarte
  | DefinitionGraphique
  | DefinitionDashboard;

export interface GroupeLigne<T extends object> {
  valeur: string;
  lignes: readonly T[];
  effectif: number;
  sommes: Readonly<Record<string, number>>;
}
