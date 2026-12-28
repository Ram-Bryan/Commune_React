import type { PageResult } from '../../../core/affichage/affichage.models';
import type { GeoPointDto } from './common.model';

export interface LogementDto {
  id: string;
  idfokontany: string;
  nom: string | null;
  longitude: number;
  latitude: number;
  fokontanylib?: string;
  idcommune?: string;
  communelib?: string;
  nombrepersonnes?: number;
  occupants?: readonly OccupantLogementDto[];
  points?: readonly GeoPointDto[];
}
export interface OccupantLogementDto {
  idpersonne: string;
  nom: string;
  prenom: string;
  personne: string;
}
export interface LogementWrite {
  idfokontany: string;
  nom?: string | null;
  longitude?: number;
  latitude?: number;
}
export type LogementPageResponse = PageResult<LogementDto>;
