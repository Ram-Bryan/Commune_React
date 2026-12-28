/** Types communs aux réponses de l'API REST APJ du module Commune. */

export type EtatFramework = number;

// --- Points géographiques ---------------------------------------------------
export interface GeoPointDto {
  longitude: number;
  latitude: number;
}
