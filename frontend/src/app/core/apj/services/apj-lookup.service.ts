import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, map, Observable, of, shareReplay, switchMap, throwError, timer } from 'rxjs';
import { API_BASE_URL } from '../../api/api.config';
import { toApiProblem } from '../../api/api-error';
import { ApiProblem } from '../../api/api.models';
import { SKIP_GLOBAL_LOADING } from '../../api/global-loading.interceptor';
import { LookupMeta } from '../models';

export interface ApjLookupOption {
  value: string;
  label: string;
}

interface EntreeCacheLookup {
  cle: string;
  requete: Observable<readonly ApjLookupOption[]>;
}

@Injectable({ providedIn: 'root' })
export class ApjLookupService {
  private readonly http = inject(HttpClient);
  private cache: EntreeCacheLookup[] = [];

  rechercher(
    lookup: LookupMeta,
    query: string,
  ): Observable<readonly ApjLookupOption[]> {
    const terme = query.trim();
    const minChars = lookup.minChars ?? 2;
    if (!lookup.resource || !lookup.valueField || !lookup.labelField) {
      throw new Error('Description APJ du lookup incomplète.');
    }
    if (
      !lookup.searchFields.length ||
      lookup.searchFields.some((field) => !field.trim())
    ) {
      throw new Error(`Aucun champ de recherche autorisé pour "${lookup.resource}".`);
    }
    if (!Number.isInteger(minChars) || minChars < 0) {
      throw new RangeError('Le minimum de caractères du lookup doit être un entier positif.');
    }
    if (terme.length < minChars) return of([]);

    const limit = lookup.limit ?? 20;
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      throw new RangeError('La limite du lookup doit être entre 1 et 100.');
    }
    const debounceMs = lookup.debounceMs ?? 250;
    if (!Number.isFinite(debounceMs) || debounceMs < 0) {
      throw new RangeError('Le délai du lookup doit être positif.');
    }
    const cacheKey = JSON.stringify([
      lookup.resource,
      terme,
      lookup.valueField,
      lookup.labelField,
      lookup.searchFields,
      limit,
    ]);
    const cached = this.requeteEnCache(cacheKey);
    if (cached) return cached;

    const params = new HttpParams().set('q', terme).set('limit', limit);
    const url = `${API_BASE_URL}/apj/lookups/${encodeURIComponent(lookup.resource)}`;
    const request = timer(debounceMs).pipe(
      switchMap(() => this.http.get<unknown>(url, {
        params,
        context: new HttpContext().set(SKIP_GLOBAL_LOADING, true),
      })),
      map((response) => convertirReponse(response, lookup)),
      catchError((error: unknown) => {
        this.retirerDuCache(cacheKey);
        return throwError((): ApiProblem => toApiProblem(error));
      }),
      shareReplay({ bufferSize: 1, refCount: true }),
    );
    this.cache.push({ cle: cacheKey, requete: request });
    return request;
  }

  viderCache(): void {
    this.cache = [];
  }

  private requeteEnCache(cle: string): Observable<readonly ApjLookupOption[]> | undefined {
    for (const entree of this.cache) {
      if (entree.cle === cle) return entree.requete;
    }
    return undefined;
  }

  private retirerDuCache(cle: string): void {
    const restant: EntreeCacheLookup[] = [];
    for (const entree of this.cache) {
      if (entree.cle !== cle) restant.push(entree);
    }
    this.cache = restant;
  }
}

function convertirReponse(
  response: unknown,
  lookup: LookupMeta,
): readonly ApjLookupOption[] {
  if (
    typeof response !== 'object' ||
    response === null ||
    !('items' in response) ||
    !Array.isArray(response.items)
  ) {
    throw new TypeError('Réponse de lookup APJ invalide : items est attendu.');
  }
  return response.items.map((row: unknown) => {
    if (typeof row !== 'object' || row === null) {
      throw new TypeError('Réponse de lookup APJ invalide : ligne non objet.');
    }
    const value = Reflect.get(row, 'value');
    const label = Reflect.get(row, 'label');
    if (
      (typeof value !== 'string' && typeof value !== 'number') ||
      (typeof label !== 'string' && typeof label !== 'number')
    ) {
      throw new TypeError(`Élément de lookup invalide pour "${lookup.resource}".`);
    }
    return { value: String(value), label: String(label) };
  });
}
