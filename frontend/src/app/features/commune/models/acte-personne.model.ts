import type { PageResult } from '../../../core/affichage/affichage.models';
import type { EtatFramework } from './common.model';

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
