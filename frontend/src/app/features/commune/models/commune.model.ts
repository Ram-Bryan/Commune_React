import type { PageResult } from '../../../core/affichage/affichage.models';
import type { GeoPointDto } from './common.model';

export interface CommuneDto {
  id: string;
  nom: string;
  points?: readonly GeoPointDto[];
}
export interface CommuneWrite {
  nom: string;
}
export type CommunePageResponse = PageResult<CommuneDto>;
