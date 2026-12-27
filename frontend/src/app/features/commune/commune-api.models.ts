/** Types TypeScript correspondant aux réponses de l'API REST APJ.
 *
 * Les noms de propriétés suivent les colonnes du backend (minuscules, sans
 * underscore). Les colonnes calculées des vues _LIB sont optionnelles et en
 * lecture seule. Les dates sont des chaînes ISO au format YYYY-MM-DD.
 */
import type { PageResult } from '../../core/affichage/affichage.models';

export type { ApiProblem } from '../../core/api/api.models';

export type EtatFramework = number;

// --- Points géographiques ---------------------------------------------------
export interface GeoPointDto {
  longitude: number;
  latitude: number;
}

// --- Communes ---------------------------------------------------------------
export interface CommuneDto {
  id: string;
  nom: string;
  points?: readonly GeoPointDto[];
}
export interface CommuneWrite {
  nom: string;
}
export type CommunePageResponse = PageResult<CommuneDto>;

// --- Fokontany --------------------------------------------------------------
export interface FokontanyDto {
  id: string;
  idcommune: string;
  nom: string;
  communelib?: string;
  nombrelogements?: number;
  points?: readonly GeoPointDto[];
}
export interface FokontanyWrite {
  idcommune: string;
  nom: string;
}
export type FokontanyPageResponse = PageResult<FokontanyDto>;

// --- Logements --------------------------------------------------------------
export interface LogementDto {
  id: string;
  idfokontany: string;
  nom: string | null;
  longitude: number;
  latitude: number;
  fokontanylib?: string;
  idcommune?: string;
  communelib?: string;
  nombrepersonnes?: number;
  occupants?: readonly OccupantLogementDto[];
  points?: readonly GeoPointDto[];
}
export interface OccupantLogementDto {
  idpersonne: string;
  nom: string;
  prenom: string;
  personne: string;
}
export interface LogementWrite {
  idfokontany: string;
  nom?: string | null;
  longitude?: number;
  latitude?: number;
}
export type LogementPageResponse = PageResult<LogementDto>;

// --- Sexes ------------------------------------------------------------------
export interface SexeDto {
  id: string;
  libelle: string;
}
export interface SexeWrite {
  libelle: string;
}
export type SexePageResponse = PageResult<SexeDto>;

// --- Personnes --------------------------------------------------------------
export interface PersonneDto {
  id: string;
  nom: string;
  prenom: string | null;
  idsexe: string;
  datenaissance: string;
  lieunaissance: string | null;
  idpere: string | null;
  idmere: string | null;
  datedeces: string | null;
  nomcomplet?: string;
  sexelib?: string;
  statutlib?: string;
  idlogement?: string | null;
  logementlib?: string | null;
  longitude?: number;
  latitude?: number;
  idfokontany?: string | null;
  fokontanylib?: string | null;
  idcommune?: string | null;
  communelib?: string | null;
}
export interface PersonneWrite {
  nom: string;
  prenom?: string | null;
  idsexe: string;
  datenaissance: string;
  lieunaissance?: string | null;
  idpere?: string | null;
  idmere?: string | null;
}
export type PersonnePageResponse = PageResult<PersonneDto>;

// --- Residences -------------------------------------------------------------
export interface ResidenceDto {
  id: string;
  idpersonne: string;
  idlogement: string;
  datedebut: string;
  datefin: string | null;
  idactedebut: string | null;
  nom?: string;
  prenom?: string | null;
  personne?: string;
  logementlib?: string;
  idfokontany?: string;
  fokontanylib?: string;
  idcommune?: string;
  communelib?: string;
  longitude?: number;
  latitude?: number;
  typeactelib?: string | null;
}
export interface ResidenceWrite {
  idpersonne: string;
  idlogement: string;
  datedebut: string;
  datefin?: string | null;
  idactedebut?: string | null;
}
export type ResidencePageResponse = PageResult<ResidenceDto>;

// --- Mariages ---------------------------------------------------------------
export interface MariageDto {
  id: string;
  idconjoint1: string;
  idconjoint2: string;
  datedebut: string;
  idactedebut: string | null;
  idactefin: string | null;
}
export interface MariageWrite {
  idconjoint1: string;
  idconjoint2: string;
  datedebut: string;
  idactedebut?: string | null;
  idactefin?: string | null;
}
export type MariagePageResponse = PageResult<MariageDto>;

// --- Actes ------------------------------------------------------------------
export interface ActeDto {
  id: string;
  idtypeacte: string;
  idcommune: string;
  iddemandeur: string;
  dateacte: string;
  dateevenement: string | null;
  idlogement: string | null;
  montant: number;
  etat: EtatFramework;
  dateexpiration: string | null;
  idacteprecedent: string | null;
  idactecible: string | null;
  designation: string | null;
  iduser?: string;
  typeactelib?: string;
  communelib?: string;
  demandeurlib?: string;
  etatlib?: string;
}
export interface ActeWrite {
  idtypeacte: string;
  idcommune: string;
  iddemandeur: string;
  dateacte: string;
  dateevenement?: string | null;
  idlogement?: string | null;
  montant?: number;
  dateexpiration?: string | null;
  idacteprecedent?: string | null;
  idactecible?: string | null;
  designation?: string | null;
}
export type ActePageResponse = PageResult<ActeDto>;

// --- Actes-personnes --------------------------------------------------------
export interface ActePersonneDto {
  id: string;
  idacte: string;
  idpersonne: string;
  etat?: EtatFramework;
  iduser?: string;
  idtypeacte?: string;
  typeactelib?: string;
  dateacte?: string;
  montant?: number;
  iddemandeur?: string;
  demandeurlib?: string;
  communelib?: string;
  etatlib?: string;
}
export interface ActePersonneWrite {
  idacte: string;
  idpersonne: string;
}
export type ActePersonnePageResponse = PageResult<ActePersonneDto>;

// --- Types d'actes ----------------------------------------------------------
export type TypeActeOperation =
  | 'NAISSANCE'
  | 'DECES'
  | 'MARIAGE'
  | 'DIVORCE'
  | 'RESIDENCE'
  | 'CERTIFICATION'
  | 'LEGALISATION'
  | 'DEMENAGEMENT'
  | 'CIN'
  | 'AUTRE';

export interface TypeActeDto {
  id: string;
  nom: string;
  operation: TypeActeOperation;
  prix: number;
  dureevaliditemois: number | null;
  personnesmin: number;
  personnesmax: number | null;
  ageminimum: number | null;
  ciblepossible: 0 | 1;
}
export interface TypeActeWrite {
  id: string;
  nom: string;
  operation: TypeActeOperation;
  prix?: number;
  dureevaliditemois?: number | null;
  personnesmin?: number;
  personnesmax?: number | null;
  ageminimum?: number | null;
  ciblepossible?: 0 | 1;
}
export type TypeActeUpdate = Omit<TypeActeWrite, 'id'>;
export type TypeActePageResponse = PageResult<TypeActeDto>;

// --- Champs des types d'actes -----------------------------------------------
export type TypeActeChampNom =
  | 'dateevenement'
  | 'idlogement'
  | 'idacteprecedent'
  | 'idactecible'
  | 'designation';

export interface TypeActeChampDto {
  id: string;
  idtypeacte: string;
  nomchamp: TypeActeChampNom;
  obligatoire: 0 | 1;
}
export interface TypeActeChampWrite {
  idtypeacte: string;
  nomchamp: TypeActeChampNom;
  obligatoire?: 0 | 1;
}
export type TypeActeChampPageResponse = PageResult<TypeActeChampDto>;

// --- Actes nécessaires ------------------------------------------------------
export interface TypeActeNecessaireDto {
  id: string;
  idtypemere: string;
  idtyperequis: string;
}
export interface TypeActeNecessaireWrite {
  idtypemere: string;
  idtyperequis: string;
}
export type TypeActeNecessairePageResponse = PageResult<TypeActeNecessaireDto>;
