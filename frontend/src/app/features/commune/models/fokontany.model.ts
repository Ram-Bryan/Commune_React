import type { PageResult } from '../../../core/affichage/affichage.models';
import type { GeoPointDto } from './common.model';

export interface FokontanyDto {
  id: string;
  idcommune: string;
  nom: string;
  communelib?: string;
  nombrelogements?: number;
  points?: readonly GeoPointDto[];
}
export interface FokontanyWrite {
  idcommune: string;
  nom: string;
}
export type FokontanyPageResponse = PageResult<FokontanyDto>;
