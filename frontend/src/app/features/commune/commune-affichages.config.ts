import { ChampAffichage, ColonneAffichage, FicheAffichage, LienAffichage } from '../../core/affichage/affichage.models';

export interface CommuneRow { id: string; nom: string; }
export interface FokotanyRow { id: string; idCommune: string; nom: string; code: string; }
export interface LogementRow { id: string; fokotany: string; adresse: string; occupants: number; latitude?: string; longitude?: string; }
export interface TypeActeRow { id: string; libelle: string; description?: string; }
export interface DemandeActeRow { id: string; typeActe: string; demandeur: string; dateDemande: string; etat: string; }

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

export const fokotanyRecherche: readonly ChampAffichage[] = [
  { name: 'Nom', label: 'Nom' }, { name: 'Code', label: 'Code' }, { name: 'IdCommune', label: 'Commune' },
];
export const fokotanyChamps = (communes: ChampAffichage['options']): readonly ChampAffichage[] => [
  { name: 'IdCommune', label: 'Commune', type: 'select', required: true, options: communes },
  { name: 'Nom', label: 'Nom', required: true }, { name: 'Code', label: 'Code', required: true },
];
export const fokotanyColonnes: readonly ColonneAffichage<FokotanyRow>[] = [
  { key: 'id', label: 'Identifiant' }, { key: 'idCommune', label: 'Commune' }, { key: 'nom', label: 'Nom' }, { key: 'code', label: 'Code' },
];

export const logementRecherche: readonly ChampAffichage[] = [{ name: 'Adresse', label: 'Adresse' }];
export const logementChamps = (fokotanys: ChampAffichage['options']): readonly ChampAffichage[] => [
  { name: 'IdFokotany', label: 'Fokontany', type: 'select', required: true, options: fokotanys },
  { name: 'Adresse', label: 'Adresse', required: true }, { name: 'Latitude', label: 'Latitude', type: 'number' },
  { name: 'Longitude', label: 'Longitude', type: 'number' },
];
export const logementColonnes: readonly ColonneAffichage<LogementRow>[] = [
  { key: 'id', label: 'Identifiant' }, { key: 'fokotany', label: 'Fokontany' }, { key: 'adresse', label: 'Adresse' },
  { key: 'occupants', label: 'Occupants actuels', format: row => String(row.occupants) },
  { key: 'latitude', label: 'Coordonnées', format: row => row.latitude && row.longitude ? `${row.latitude}, ${row.longitude}` : '—' },
];

export const typeActeColonnes: readonly ColonneAffichage<TypeActeRow>[] = [
  { key: 'id', label: 'Identifiant' }, { key: 'libelle', label: 'Type d’acte' }, { key: 'description', label: 'Description' },
];
export const typeActeChamps: readonly ChampAffichage[] = [
  { name: 'Libelle', label: 'Type d’acte', required: true }, { name: 'Description', label: 'Description' },
];
export const typeActeRecherche: readonly ChampAffichage[] = [
  { name: 'Libelle', label: 'Type d’acte' },
];
export const demandeActeRecherche: readonly ChampAffichage[] = [
  { name: 'IdTypeActe', label: 'Type d’acte' }, { name: 'IdDemandeur', label: 'Demandeur' },
  { name: 'Etat', label: 'État', type: 'select', options: [
    { value: 'EN_ATTENTE', label: 'En attente' }, { value: 'VALIDEE', label: 'Validée' }, { value: 'REFUSEE', label: 'Refusée' },
  ] },
];
export const demandeActeColonnes: readonly ColonneAffichage<DemandeActeRow>[] = [
  { key: 'id', label: 'Identifiant' }, { key: 'typeActe', label: 'Type d’acte' }, { key: 'demandeur', label: 'Demandeur' },
  { key: 'dateDemande', label: 'Date de demande' }, { key: 'etat', label: 'État' },
];
