import type { PageResult } from '../../../core/affichage/affichage.models';
import type { EtatFramework } from './common.model';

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
