import {
  ChampAffichage,
  ColonneAffichage,
  FicheAffichage,
  LienAffichage,
} from '../../core/affichage/affichage.models';

/**
 * Configuration d'affichage des écrans du module Commune.
 *
 * Les noms de champs suivent les colonnes du backend (minuscules, sans
 * underscore), comme le contrat frontend/api/commune-v1.openapi.yaml.
 */
export interface CommuneRow { id: string; nom: string; }
export interface FokotanyRow { id: string; idcommune: string; nom: string; communelib?: string; nombrelogements?: number; }
export interface LogementRow {
  id: string;
  idfokontany: string;
  nom: string | null;
  longitude: number | null;
  latitude: number | null;
  fokontanylib?: string;
  communelib?: string;
  nombrepersonnes?: number;
}
export interface TypeActeRow { id: string; nom: string; operation: string; prix: number; }
export interface DemandeActeRow {
  id: string;
  idtypeacte: string;
  typeactelib?: string;
  iddemandeur: string;
  demandeurlib?: string;
  dateacte: string;
  etat: number;
  etatlib?: string;
}

// --- Communes ---------------------------------------------------------------
export const communeRecherche: readonly ChampAffichage[] = [
  { name: 'nom', label: 'Nom' },
];
export const communeChamps: readonly ChampAffichage[] = [
  { name: 'nom', label: 'Nom', required: true },
];
export const communeColonnes: readonly ColonneAffichage<CommuneRow>[] = [
  { key: 'id', label: 'Identifiant' }, { key: 'nom', label: 'Nom' },
];
export const communeLiens: readonly LienAffichage<CommuneRow>[] = [
  { label: 'Consulter', href: row => `/commune/communes/${encodeURIComponent(row.id)}` },
  { label: 'Modifier', href: row => `/commune/communes/${encodeURIComponent(row.id)}/modifier` },
];
export const communeFiche = (commune: Partial<CommuneRow> = {}): readonly FicheAffichage[] => [
  { label: 'Identifiant', value: commune.id },
  { label: 'Nom', value: commune.nom },
];

// --- Fokontany --------------------------------------------------------------
export const fokotanyRecherche: readonly ChampAffichage[] = [
  { name: 'nom', label: 'Nom' }, { name: 'idcommune', label: 'Commune' },
];
export const fokotanyChamps = (communes: ChampAffichage['options']): readonly ChampAffichage[] => [
  { name: 'idcommune', label: 'Commune', type: 'select', required: true, options: communes },
  { name: 'nom', label: 'Nom', required: true },
];
export const fokotanyColonnes: readonly ColonneAffichage<FokotanyRow>[] = [
  { key: 'id', label: 'Identifiant' },
  { key: 'nom', label: 'Nom' },
  { key: 'communelib', label: 'Commune', format: row => row.communelib ?? row.idcommune },
];

// --- Logements --------------------------------------------------------------
export const logementRecherche: readonly ChampAffichage[] = [{ name: 'nom', label: 'Nom' }];
export const logementChamps = (fokotanys: ChampAffichage['options']): readonly ChampAffichage[] => [
  { name: 'idfokontany', label: 'Fokontany', type: 'select', required: true, options: fokotanys },
  { name: 'nom', label: 'Nom / adresse' },
  { name: 'latitude', label: 'Latitude', type: 'number' },
  { name: 'longitude', label: 'Longitude', type: 'number' },
];
export const logementColonnes: readonly ColonneAffichage<LogementRow>[] = [
  { key: 'id', label: 'Identifiant' },
  { key: 'fokontanylib', label: 'Fokontany', format: row => row.fokontanylib ?? row.idfokontany },
  { key: 'nom', label: 'Nom / adresse', format: row => row.nom ?? '—' },
  { key: 'nombrepersonnes', label: 'Occupants actuels', format: row => String(row.nombrepersonnes ?? 0) },
  {
    key: 'latitude',
    label: 'Coordonnées',
    format: row => row.latitude !== null && row.longitude !== null ? `${row.latitude}, ${row.longitude}` : '—',
  },
];

// --- Types d'actes ----------------------------------------------------------
export const typeActeOperations: readonly { value: string; label: string }[] = [
  { value: 'NAISSANCE', label: 'Naissance' },
  { value: 'DECES', label: 'Décès' },
  { value: 'MARIAGE', label: 'Mariage' },
  { value: 'DIVORCE', label: 'Divorce' },
  { value: 'RESIDENCE', label: 'Certificat de résidence' },
  { value: 'CERTIFICATION', label: 'Certification' },
  { value: 'LEGALISATION', label: 'Légalisation' },
  { value: 'DEMENAGEMENT', label: 'Déménagement' },
  { value: 'CIN', label: 'CIN' },
  { value: 'AUTRE', label: 'Autre' },
];
export const typeActeColonnes: readonly ColonneAffichage<TypeActeRow>[] = [
  { key: 'id', label: 'Identifiant' },
  { key: 'nom', label: 'Type d’acte' },
  { key: 'operation', label: 'Opération' },
  { key: 'prix', label: 'Prix', format: row => String(row.prix) },
];
export const typeActeChamps: readonly ChampAffichage[] = [
  { name: 'nom', label: 'Type d’acte', required: true },
  { name: 'operation', label: 'Opération', type: 'select', required: true, options: typeActeOperations },
  { name: 'prix', label: 'Prix', type: 'number' },
];
export const typeActeRecherche: readonly ChampAffichage[] = [
  { name: 'nom', label: 'Type d’acte' },
  { name: 'operation', label: 'Opération', type: 'select', options: typeActeOperations },
];

// --- Actes (demandes) -------------------------------------------------------
export const demandeActeRecherche: readonly ChampAffichage[] = [
  { name: 'idtypeacte', label: 'Type d’acte' },
  { name: 'iddemandeur', label: 'Demandeur' },
  {
    name: 'etat',
    label: 'État',
    type: 'select',
    options: [
      { value: '1', label: 'Créé' },
      { value: '11', label: 'Visé' },
      { value: '0', label: 'Annulé' },
    ],
  },
];
export const demandeActeColonnes: readonly ColonneAffichage<DemandeActeRow>[] = [
  { key: 'id', label: 'Identifiant' },
  { key: 'typeactelib', label: 'Type d’acte', format: row => row.typeactelib ?? row.idtypeacte },
  { key: 'demandeurlib', label: 'Demandeur', format: row => row.demandeurlib ?? row.iddemandeur },
  { key: 'dateacte', label: 'Date de l’acte' },
  { key: 'etatlib', label: 'État', format: row => row.etatlib ?? String(row.etat) },
];
