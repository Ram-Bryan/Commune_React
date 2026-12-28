import type { PageResult } from '../../../core/affichage/affichage.models';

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
