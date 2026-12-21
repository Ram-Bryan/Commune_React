import {
  HttpErrorResponse,
  HttpEvent,
  HttpHeaders,
  HttpInterceptorFn,
  HttpRequest,
  HttpResponse,
} from '@angular/common/http';
import { delay, Observable, of, throwError, timer } from 'rxjs';
import { mergeMap } from 'rxjs/operators';
import { API_BASE_URL, USE_MOCK_API } from './api.config';
import { ApiProblem } from './api.models';

/**
 * Intercepteur mock temporaire du module Commune.
 *
 * Il ne répond que lorsque `USE_MOCK_API` vaut `true` et pour les URL sous
 * `API_BASE_URL`. Pour brancher le vrai backend, il suffit de passer
 * `USE_MOCK_API` à `false` dans `api.config.ts`.
 */

const DELAI_MS = 250;
const TAILLES_PAGE_AUTORISEES = [25, 50, 100, 200];
const LONGUEUR_NOM_MAX = 255;

interface CommuneMock {
  id: string;
  nom: string;
}

// Données de sql/5-seed.sql.
const communes: CommuneMock[] = [
  { id: 'COM001', nom: "Commune d'Analamahitsy" },
  { id: 'COM002', nom: "Commune d'Ivandry" },
  { id: 'COM003', nom: "Commune d'Ambatobe" },
  { id: 'COM004', nom: "Commune d'Ankadikely" },
  { id: 'COM005', nom: 'Commune de Talatamaty' },
];

function repondre<T>(response: HttpResponse<T>): Observable<HttpEvent<unknown>> {
  return of(response).pipe(delay(DELAI_MS));
}

function erreur(req: HttpRequest<unknown>, problem: ApiProblem): Observable<HttpEvent<unknown>> {
  const httpError = new HttpErrorResponse({
    error: problem,
    headers: undefined,
    status: problem.status,
    statusText: problem.title,
    url: req.url,
  });
  return timer(DELAI_MS).pipe(mergeMap(() => throwError(() => httpError)));
}

function probleme(
  req: HttpRequest<unknown>,
  status: number,
  title: string,
  detail?: string,
  errors?: Record<string, string[]>,
): Observable<HttpEvent<unknown>> {
  return erreur(req, { status, title, detail, errors });
}

function prochainId(): string {
  const max = communes.reduce((acc, commune) => {
    const suffixe = Number.parseInt(commune.id.replace(/^COM/, ''), 10);
    return Number.isFinite(suffixe) ? Math.max(acc, suffixe) : acc;
  }, 0);
  return `COM${String(max + 1).padStart(3, '0')}`;
}

function echapper(texte: string): string {
  return texte.toLocaleLowerCase('fr').trim();
}

function corpsObjet(req: HttpRequest<unknown>): Record<string, unknown> | null {
  return typeof req.body === 'object' && req.body !== null ? req.body as Record<string, unknown> : null;
}

function erreurNom(req: HttpRequest<unknown>, body: Record<string, unknown> | null): Observable<HttpEvent<unknown>> | null {
  const brut = body?.['nom'];
  if (typeof brut !== 'string' || brut.trim() === '') {
    return probleme(req, 400, 'Erreur de validation', undefined, {
      nom: ['Le nom est obligatoire.'],
    });
  }
  if (brut.trim().length > LONGUEUR_NOM_MAX) {
    return probleme(req, 400, 'Erreur de validation', undefined, {
      nom: [`Le nom ne doit pas dépasser ${LONGUEUR_NOM_MAX} caractères.`],
    });
  }
  return null;
}

function nomDejaUtilise(nom: string, idExclu?: string): boolean {
  const cible = echapper(nom);
  return communes.some(commune => commune.id !== idExclu && echapper(commune.nom) === cible);
}

function creerCommune(req: HttpRequest<unknown>): Observable<HttpEvent<unknown>> {
  const body = corpsObjet(req);
  const erreurValidation = erreurNom(req, body);
  if (erreurValidation) {
    return erreurValidation;
  }
  const nom = (body?.['nom'] as string).trim();
  if (nomDejaUtilise(nom)) {
    return probleme(req, 409, 'Conflit', 'Une commune avec ce nom existe déjà.');
  }
  const commune: CommuneMock = { id: prochainId(), nom };
  communes.push(commune);
  return repondre(new HttpResponse({
    status: 201,
    body: commune,
    url: req.url,
    headers: new HttpHeaders({
      Location: `${API_BASE_URL.replace(/\/$/, '')}/communes/${encodeURIComponent(commune.id)}`,
    }),
  }));
}

export const mockApiInterceptor: HttpInterceptorFn = (req, next) => {
  if (!USE_MOCK_API) {
    return next(req);
  }

  const base = API_BASE_URL.replace(/\/$/, '');
  const url = new URL(req.urlWithParams, 'http://mock.local');
  if (url.pathname !== base && !url.pathname.startsWith(`${base}/`)) {
    return next(req);
  }

  const segments = url.pathname.slice(base.length).split('/').filter(Boolean).map(decodeURIComponent);
  const [ressource, id] = segments;

  if (ressource !== 'communes' || segments.length > 2) {
    return probleme(req, 404, 'Ressource introuvable', `La ressource mockée "${url.pathname}" n'existe pas.`);
  }

  // --- Collection /api/v1/communes -----------------------------------------
  if (id === undefined) {
    if (req.method === 'GET') {
      const pageBrute = url.searchParams.get('page');
      const pageSizeBrute = url.searchParams.get('pageSize');
      const page = pageBrute === null ? 1 : Number(pageBrute);
      const pageSize = pageSizeBrute === null ? 25 : Number(pageSizeBrute);
      if (!Number.isInteger(page) || page < 1) {
        return probleme(req, 400, 'Requête invalide', 'Le paramètre page doit être un entier supérieur ou égal à 1.');
      }
      if (!Number.isInteger(pageSize) || !TAILLES_PAGE_AUTORISEES.includes(pageSize)) {
        return probleme(req, 400, 'Requête invalide', `Le paramètre pageSize doit valoir ${TAILLES_PAGE_AUTORISEES.join(', ')}.`);
      }
      const nom = url.searchParams.get('nom')?.trim() ?? '';
      const filtrees = (nom === '' ? [...communes] : communes.filter(commune => echapper(commune.nom).includes(echapper(nom))))
        .sort((a, b) => a.nom.localeCompare(b.nom, 'fr') || a.id.localeCompare(b.id));
      const debut = (page - 1) * pageSize;
      return repondre(new HttpResponse({
        status: 200,
        body: {
          rows: filtrees.slice(debut, debut + pageSize),
          page,
          pageSize,
          total: filtrees.length,
        },
        url: req.url,
      }));
    }
    if (req.method === 'POST') {
      return creerCommune(req);
    }
  }

  // --- Ressource /api/v1/communes/{id} -------------------------------------
  if (req.method === 'GET') {
    const commune = communes.find(item => item.id === id);
    if (!commune) {
      return probleme(req, 404, 'Ressource introuvable', `La commune "${id}" est introuvable.`);
    }
    return repondre(new HttpResponse({ status: 200, body: commune, url: req.url }));
  }

  if (req.method === 'PUT') {
    const index = communes.findIndex(item => item.id === id);
    if (index < 0) {
      return probleme(req, 404, 'Ressource introuvable', `La commune "${id}" est introuvable.`);
    }
    const body = corpsObjet(req);
    const erreurValidation = erreurNom(req, body);
    if (erreurValidation) {
      return erreurValidation;
    }
    const nom = (body?.['nom'] as string).trim();
    if (nomDejaUtilise(nom, id)) {
      return probleme(req, 409, 'Conflit', 'Une commune avec ce nom existe déjà.');
    }
    const commune: CommuneMock = { id, nom };
    communes[index] = commune;
    return repondre(new HttpResponse({ status: 200, body: commune, url: req.url }));
  }

  if (req.method === 'DELETE') {
    const index = communes.findIndex(item => item.id === id);
    if (index < 0) {
      return probleme(req, 404, 'Ressource introuvable', `La commune "${id}" est introuvable.`);
    }
    communes.splice(index, 1);
    return repondre(new HttpResponse({ status: 204, body: null, url: req.url }));
  }

  return probleme(req, 405, 'Méthode non autorisée', `La méthode ${req.method} n'est pas supportée par le mock.`);
};
