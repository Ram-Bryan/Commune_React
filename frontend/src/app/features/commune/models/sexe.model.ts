import type { PageResult } from '../../../core/affichage/affichage.models';

export interface SexeDto {
  id: string;
  libelle: string;
}
export interface SexeWrite {
  libelle: string;
}
export type SexePageResponse = PageResult<SexeDto>;
