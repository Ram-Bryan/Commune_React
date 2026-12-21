/** Types TypeScript correspondant au contrat commune-v1.openapi.yaml. */
import type { PageRecherche } from '../../core/affichage/affichage.models';

export interface CommuneDto {
  id: string;
  nom: string;
}

export interface CommuneWriteRequest {
  nom: string;
}

export type CommunePageResponse = PageRecherche<CommuneDto>;

export interface ApiProblem {
  status: number;
  title: string;
  detail?: string;
  errors?: Record<string, string[]>;
}
