import type { PageResult } from '../../../core/affichage/affichage.models';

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
