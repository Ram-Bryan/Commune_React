/** Configuration de l'accès HTTP à l'API du module Commune. */

/** Préfixe des ressources REST (voir frontend/api/commune-v1.openapi.yaml). */
export const API_BASE_URL = '/api/v1';

/**
 * Interrupteur du mock local.
 *
 * - `true` : les requêtes vers /api/v1/... sont interceptées par
 *   `mockApiInterceptor` (données en mémoire, aucun backend requis).
 * - `false` : les requêtes partent vers le vrai backend, via le proxy de
 *   développement (`proxy.conf.json`) ou la même origine en production.
 */
export const USE_MOCK_API = true;
