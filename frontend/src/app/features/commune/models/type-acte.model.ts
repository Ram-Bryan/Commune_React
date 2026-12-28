import type { PageResult } from '../../../core/affichage/affichage.models';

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
