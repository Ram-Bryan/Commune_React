import { HttpErrorResponse } from '@angular/common/http';
import { ApiProblem } from './api.models';

/** Libellé par défaut lorsqu'une erreur HTTP ne fournit pas de `title`. */
function titreParDefaut(status: number): string {
  switch (status) {
    case 0:
      return 'Serveur injoignable';
    case 400:
      return 'Requête invalide';
    case 401:
      return 'Authentification requise';
    case 403:
      return 'Accès refusé';
    case 404:
      return 'Ressource introuvable';
    case 409:
      return 'Conflit';
    default:
      return `Erreur HTTP ${status}`;
  }
}

function estObjet(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function estErrors(value: unknown): value is Record<string, string[]> {
  return estObjet(value)
    && Object.values(value).every(messages =>
      Array.isArray(messages) && messages.every(message => typeof message === 'string'));
}

/** Convertit une erreur (HttpClient, Response JSON ou Error) en ApiProblem. */
export function toApiProblem(error: unknown): ApiProblem {
  if (error instanceof HttpErrorResponse) {
    const body: unknown = error.error;
    if (estObjet(body)) {
      const status = typeof body['status'] === 'number' ? body['status'] : error.status;
      const title = typeof body['title'] === 'string' ? body['title'] : titreParDefaut(status);
      const detail = typeof body['detail'] === 'string' ? body['detail'] : undefined;
      const errors = estErrors(body['errors']) ? body['errors'] : undefined;
      return { status, title, detail, errors };
    }
    return {
      status: error.status,
      title: titreParDefaut(error.status),
      detail: error.message || undefined,
    };
  }

  if (estObjet(error) && typeof error['status'] === 'number' && typeof error['title'] === 'string') {
    const status = error['status'];
    const errors = estErrors(error['errors']) ? error['errors'] : undefined;
    return {
      status,
      title: error['title'],
      detail: typeof error['detail'] === 'string' ? error['detail'] : undefined,
      errors,
    };
  }

  return {
    status: 0,
    title: titreParDefaut(0),
    detail: error instanceof Error ? error.message : undefined,
  };
}

/** Message lisible d'un ApiProblem, incluant les erreurs par champ. */
export function apiProblemMessage(problem: ApiProblem): string {
  const details: string[] = [];
  if (problem.detail) {
    details.push(problem.detail);
  }
  if (problem.errors) {
    for (const [champ, messages] of Object.entries(problem.errors)) {
      for (const message of messages) {
        details.push(`${champ} : ${message}`);
      }
    }
  }
  return details.length ? `${problem.title} — ${details.join(' ; ')}` : problem.title;
}
