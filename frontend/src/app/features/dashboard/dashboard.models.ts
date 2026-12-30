/** Types de la réponse `GET /api/v1/apj/dashboard`. */

export type DashboardOrdre = 'ASC' | 'DESC';

export interface DashboardJourDto {
  jour: string;
  nb: number;
  montant: number;
}

export interface DashboardTypeDto {
  idtypeacte: string;
  libelle: string;
  nb: number;
  montant: number;
}

export interface DashboardCommuneDto {
  idcommune: string;
  communelib: string;
  libelle: string;
  nb: number;
  montant: number;
}

export interface DashboardResponse {
  libelle: string | null;
  du: string;
  au: string;
  totalActes: number;
  totalMontant: number;
  montantMoyen: number;
  nbVentes: number;
  totalVentes: number;
  nbAchats: number;
  totalAchats: number;
  nbLignesStock: number;
  valeurStock: number;
  parJour: readonly DashboardJourDto[];
  parType: readonly DashboardTypeDto[];
  parCommune: readonly DashboardCommuneDto[];
}
