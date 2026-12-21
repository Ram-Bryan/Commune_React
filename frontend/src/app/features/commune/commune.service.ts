import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, Observable, OperatorFunction, throwError } from 'rxjs';
import { PageRecherche } from '../../core/affichage/affichage.models';
import { API_BASE_URL } from '../../core/api/api.config';
import { toApiProblem } from '../../core/api/api-error';
import { CommuneDto, CommuneWrite } from './commune-api.models';

/** Critères de recherche des communes. */
export interface CommuneQuery {
  nom?: string;
  page?: number;
  pageSize?: number;
}

/** Accès REST aux communes (voir frontend/api/commune-v1.openapi.yaml). */
@Injectable({ providedIn: 'root' })
export class CommuneService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${API_BASE_URL}/communes`;

  rechercher(query: CommuneQuery = {}): Observable<PageRecherche<CommuneDto>> {
    let params = new HttpParams();
    const nom = query.nom?.trim();
    if (nom) {
      params = params.set('nom', nom);
    }
    if (query.page !== undefined) {
      params = params.set('page', query.page);
    }
    if (query.pageSize !== undefined) {
      params = params.set('pageSize', query.pageSize);
    }
    return this.http
      .get<PageRecherche<CommuneDto>>(this.baseUrl, { params })
      .pipe(this.convertirErreurs());
  }

  obtenir(id: string): Observable<CommuneDto> {
    return this.http
      .get<CommuneDto>(this.url(id))
      .pipe(this.convertirErreurs());
  }

  creer(commune: CommuneWrite): Observable<CommuneDto> {
    return this.http
      .post<CommuneDto>(this.baseUrl, commune)
      .pipe(this.convertirErreurs());
  }

  modifier(id: string, commune: CommuneWrite): Observable<CommuneDto> {
    return this.http
      .put<CommuneDto>(this.url(id), commune)
      .pipe(this.convertirErreurs());
  }

  supprimer(id: string): Observable<void> {
    return this.http
      .delete<void>(this.url(id))
      .pipe(this.convertirErreurs());
  }

  private url(id: string): string {
    return `${this.baseUrl}/${encodeURIComponent(id)}`;
  }

  /** Convertit les erreurs HTTP en ApiProblem pour les composants. */
  private convertirErreurs<T>(): OperatorFunction<T, T> {
    return catchError(error => throwError(() => toApiProblem(error)));
  }
}
