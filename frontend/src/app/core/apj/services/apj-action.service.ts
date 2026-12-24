import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, Observable, throwError } from 'rxjs';
import { API_BASE_URL } from '../../api/api.config';
import { toApiProblem } from '../../api/api-error';
import { ApiProblem } from '../../api/api.models';
import { ActionMeta } from '../models';

/** Exécute uniquement l’endpoint explicite déclaré dans l’action. */
@Injectable({ providedIn: 'root' })
export class ApjActionService {
  private readonly http = inject(HttpClient);

  executer(action: ActionMeta, id: string): Observable<unknown> {
    const url = this.url(action.endpoint, id);
    return this.http
      .request(action.method ?? 'POST', url)
      .pipe(catchError((error: unknown) => throwError((): ApiProblem => toApiProblem(error))));
  }

  private url(endpoint: string, id: string): string {
    if (!endpoint || endpoint.startsWith('//') || /^https?:\/\//i.test(endpoint)) {
      throw new Error('Une action APJ doit cibler un endpoint REST local explicite.');
    }
    if (endpoint.includes('{') && !endpoint.includes('{id}')) {
      throw new Error('Seul le paramètre explicite {id} est pris en charge.');
    }
    if (endpoint.includes('{id}') && !id) {
      throw new Error('Un identifiant est requis pour cet endpoint d’action.');
    }
    const path = endpoint.replaceAll('{id}', encodeURIComponent(id));
    if (path.includes('{') || path.includes('}')) {
      throw new Error('Paramètre non résolu dans l’endpoint de l’action APJ.');
    }
    return path.startsWith(`${API_BASE_URL}/`) || path === API_BASE_URL
      ? path
      : `${API_BASE_URL}/${path.replace(/^\/+/, '')}`;
  }
}
