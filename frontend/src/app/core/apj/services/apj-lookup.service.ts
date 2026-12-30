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
  values?: Readonly<Record<string, unknown>>;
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
    contextValues: Readonly<Record<string, unknown>> = {},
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

    const contexte: [string, string][] = [];
    for (const [parametre, champ] of Object.entries(lookup.contextFields ?? {})) {
      if (!parametre.trim() || !champ.trim()) {
        throw new Error(`Contexte de lookup invalide pour "${lookup.resource}".`);
      }
      const valeur = contextValues[champ];
      if (
        (typeof valeur !== 'string' && typeof valeur !== 'number') ||
        !String(valeur).trim()
      ) {
        return of([]);
      }
      contexte.push([parametre, String(valeur)]);
    }
    contexte.sort(([a], [b]) => a.localeCompare(b));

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
      contexte,
    ]);
    const cached = this.requeteEnCache(cacheKey);
    if (cached) return cached;

    let params = new HttpParams().set('q', terme).set('limit', limit);
    for (const [parametre, valeur] of contexte) {
      params = params.set(parametre, valeur);
    }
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
    const rawValues = Reflect.get(row, 'values');
    if (
      (typeof value !== 'string' && typeof value !== 'number') ||
      (typeof label !== 'string' && typeof label !== 'number')
    ) {
      throw new TypeError(`Élément de lookup invalide pour "${lookup.resource}".`);
    }
    let values: Record<string, unknown> | undefined;
    if (rawValues !== undefined) {
      if (typeof rawValues !== 'object' || rawValues === null || Array.isArray(rawValues)) {
        throw new TypeError(`Valeurs d'option invalides pour "${lookup.resource}".`);
      }
      values = {};
      for (const [name, item] of Object.entries(rawValues)) {
        if (
          item !== null &&
          typeof item !== 'string' &&
          typeof item !== 'number' &&
          typeof item !== 'boolean'
        ) {
          throw new TypeError(`Valeur "${name}" invalide pour "${lookup.resource}".`);
        }
        values[name] = item;
      }
    }
    return {
      value: String(value),
      label: String(label),
      ...(values ? { values } : {}),
    };
  });
}
