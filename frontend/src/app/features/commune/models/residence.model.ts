import type { PageResult } from '../../../core/affichage/affichage.models';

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
