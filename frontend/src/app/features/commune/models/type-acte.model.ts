import type { PageResult } from '../../../core/affichage/affichage.models';
import type { TypeActeChampDto, TypeActeChampNom } from './type-acte-champ.model';
import type { TypeActeNecessaireDto } from './type-acte-necessaire.model';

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

/** Parent transmis à l'action agrégée `enregistrer` (id absent en modification). */
export interface TypeActeParentWrite extends Omit<TypeActeWrite, 'id'> {
  id?: string;
}

export interface TypeActeChampLigneWrite {
  nomchamp: TypeActeChampNom;
  obligatoire: 0 | 1;
}

export interface TypeActeNecessaireLigneWrite {
  idtyperequis: string;
}

/** Payload de l'action `enregistrer` : parent et collections filles remplacées. */
export interface TypeActeConfigurationWrite {
  parent: TypeActeParentWrite;
  champs: readonly TypeActeChampLigneWrite[];
  necessaires: readonly TypeActeNecessaireLigneWrite[];
}

/** Réponse de l'action `enregistrer` : état relu par le serveur. */
export interface TypeActeConfigurationResponse {
  parent: TypeActeDto;
  champs: readonly TypeActeChampDto[];
  necessaires: readonly TypeActeNecessaireDto[];
}
