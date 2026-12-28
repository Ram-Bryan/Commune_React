import type { PageResult } from '../../../core/affichage/affichage.models';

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
