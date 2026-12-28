import type { PageResult } from '../../../core/affichage/affichage.models';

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
