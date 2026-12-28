/**
 * Point d'entrée historique des types de l'API Commune.
 *
 * Les DTO sont désormais organisés par ressource dans `./models`. Ce fichier
 * reste un barrel de compatibilité pour les imports existants et expose aussi
 * les types du tableau de bord.
 */
export * from './models';
export * from '../dashboard/dashboard.models';

export type { ApiProblem } from '../../core/api/api.models';
