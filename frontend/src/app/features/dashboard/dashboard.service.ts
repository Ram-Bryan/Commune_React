import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, Observable, throwError } from 'rxjs';
import { API_BASE_URL } from '../../core/api/api.config';
import { toApiProblem } from '../../core/api/api-error';
import { ApiProblem } from '../../core/api/api.models';
import { DashboardOrdre, DashboardResponse } from './dashboard.models';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly http = inject(HttpClient);

  charger(
    du: string,
    au: string,
    ordre: DashboardOrdre,
  ): Observable<DashboardResponse> {
    const erreurs: Record<string, string[]> = {};
    if (!estDateIso(du)) {
      erreurs['du'] = ['Le paramètre du doit être une date ISO aaaa-mm-jj.'];
    }
    if (!estDateIso(au)) {
      erreurs['au'] = ['Le paramètre au doit être une date ISO aaaa-mm-jj.'];
    }
    if (estDateIso(du) && estDateIso(au) && du > au) {
      erreurs['au'] = ['La date de fin doit être supérieure ou égale à la date de début.'];
    }
    if (ordre !== 'ASC' && ordre !== 'DESC') {
      erreurs['ordre'] = ['Le paramètre ordre doit valoir ASC ou DESC.'];
    }
    if (Object.keys(erreurs).length) {
      const problem: ApiProblem = {
        status: 400,
        title: 'Requête invalide',
        errors: erreurs,
      };
      return throwError(() => problem);
    }

    const params = new HttpParams()
      .set('du', du)
      .set('au', au)
      .set('ordre', ordre);
    return this.http
      .get<DashboardResponse>(`${API_BASE_URL}/apj/dashboard`, { params })
      .pipe(
        catchError((error: unknown) =>
          throwError((): ApiProblem => toApiProblem(error)),
        ),
      );
  }
}

function estDateIso(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
