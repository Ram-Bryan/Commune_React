import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable, InjectionToken } from '@angular/core';
import { catchError, Observable, OperatorFunction, Subscription, throwError } from 'rxjs';
import { PageResult } from '../../affichage/affichage.models';
import { ApiProblem } from '../../api/api.models';
import { API_BASE_URL } from '../../api/api.config';
import { toApiProblem } from '../../api/api-error';
import { MasterDetailMeta, PayloadMaitreDetail, ReponseMaitreDetail, ResourceMeta } from '../models';

const TAILLE_PAGE_RECHERCHER_TOUT = 200;
const MAX_PAGES_RECHERCHER_TOUT = 10_000;

export interface ApjEndpointResource {
  endpoint: string;
}

export interface ApjMasterDetailResource extends ApjEndpointResource {
  name: string;
  masterDetail?: MasterDetailMeta;
}

export interface ApjEndpointAdapter {
  collectionUrl(resource: ApjEndpointResource): string;
  itemUrl(resource: ApjEndpointResource, id: string): string;
}

const restEndpointAdapter: ApjEndpointAdapter = {
  collectionUrl: (resource) => {
    const endpoint = resource.endpoint.replace(/\/+$/, '');
    if (!endpoint) {
      throw new Error('Endpoint manquant dans la description de ressource APJ.');
    }
    if (
      /^https?:\/\//.test(endpoint) ||
      endpoint === API_BASE_URL ||
      endpoint.startsWith(`${API_BASE_URL}/`)
    ) {
      return endpoint;
    }
    return `${API_BASE_URL}/${endpoint.replace(/^\/+/, '')}`;
  },
  itemUrl: (resource, id) =>
    `${restEndpointAdapter.collectionUrl(resource)}/${encodeURIComponent(id)}`,
};

/** Point d'adaptation entre les descriptions de ressources et les routes REST. */
export const APJ_ENDPOINT_ADAPTER = new InjectionToken<ApjEndpointAdapter>('APJ_ENDPOINT_ADAPTER', {
  providedIn: 'root',
  factory: () => restEndpointAdapter,
});

/** Accès REST générique aux ressources décrites côté TypeScript. */
@Injectable({ providedIn: 'root' })
export class ApjResourceService {
  private readonly http = inject(HttpClient);
  private readonly endpoints = inject(APJ_ENDPOINT_ADAPTER);

  rechercher<T extends object>(
    resource: ResourceMeta<T>,
    criteres: Readonly<Record<string, unknown>> = {},
    page = 1,
    pageSize = 25,
    sort?: string,
    order?: 'asc' | 'desc',
  ): Observable<PageResult<T>> {
    if (!Number.isInteger(page) || page < 1) {
      throw new RangeError('Le numéro de page doit être un entier positif.');
    }
    if (!Number.isInteger(pageSize) || pageSize < 1) {
      throw new RangeError('La taille de page doit être un entier positif.');
    }

    let params = new HttpParams().set('page', page).set('pageSize', pageSize);
    if (sort) params = params.set('sort', sort);
    if (order) params = params.set('order', order);
    for (const [name, value] of Object.entries(criteres)) {
      if (value === null || value === undefined) continue;
      if (typeof value !== 'string' && typeof value !== 'number' && typeof value !== 'boolean') {
        throw new TypeError(`Critère de recherche non pris en charge : ${name}`);
      }
      if (typeof value === 'number' && !Number.isFinite(value)) {
        throw new TypeError(`Critère numérique invalide : ${name}`);
      }
      if (typeof value === 'string' && !value.trim()) continue;
      params = params.set(name, typeof value === 'string' ? value.trim() : String(value));
    }

    return this.http
      .get<PageResult<T>>(this.endpoints.collectionUrl(resource), { params })
      .pipe(this.convertirErreurs<PageResult<T>>());
  }

  /**
   * Parcourt toutes les pages d'une ressource avec la taille de page maximale
   * acceptée par l'API (200) et s'arrête dès que la fin est atteinte.
   */
  rechercherTout<T extends object>(
    resource: ResourceMeta<T>,
    criteres: Readonly<Record<string, unknown>> = {},
    sort?: string,
    order?: 'asc' | 'desc',
  ): Observable<T[]> {
    const pageSize = TAILLE_PAGE_RECHERCHER_TOUT;
    return new Observable<T[]>((subscriber) => {
      let souscription: Subscription | undefined;
      let annule = false;
      const lignes: T[] = [];

      const charger = (page: number): void => {
        if (annule) return;
        souscription = this.rechercher(resource, criteres, page, pageSize, sort, order)
          .subscribe({
            next: (reponse) => {
              if (annule) return;
              const rows = Array.isArray(reponse.rows) ? reponse.rows : [];
              lignes.push(...rows);
              const total = typeof reponse.total === 'number' && Number.isFinite(reponse.total)
                ? Math.max(reponse.total, lignes.length)
                : lignes.length;
              const terminee =
                rows.length === 0 ||
                rows.length < pageSize ||
                lignes.length >= total ||
                page >= MAX_PAGES_RECHERCHER_TOUT;
              if (terminee) {
                subscriber.next(lignes.slice());
                subscriber.complete();
                return;
              }
              charger(page + 1);
            },
            error: (error) => {
              if (!annule) subscriber.error(error);
            },
          });
      };

      charger(1);
      return () => {
        annule = true;
        souscription?.unsubscribe();
      };
    });
  }

  obtenir<T extends object>(resource: ResourceMeta<T>, id: string): Observable<T> {
    return this.http.get<T>(this.endpoints.itemUrl(resource, id)).pipe(this.convertirErreurs<T>());
  }

  creer<T extends object, TWrite extends object>(
    resource: ResourceMeta<T>,
    donnees: TWrite,
  ): Observable<T> {
    return this.http
      .post<T>(this.endpoints.collectionUrl(resource), donnees)
      .pipe(this.convertirErreurs<T>());
  }

  modifier<T extends object, TWrite extends object>(
    resource: ResourceMeta<T>,
    id: string,
    donnees: TWrite,
  ): Observable<T> {
    return this.http
      .put<T>(this.endpoints.itemUrl(resource, id), donnees)
      .pipe(this.convertirErreurs<T>());
  }

  supprimer(resource: ResourceMeta, id: string): Observable<void> {
    return this.http
      .delete<void>(this.endpoints.itemUrl(resource, id))
      .pipe(this.convertirErreurs<void>());
  }

  /**
   * Exécute une action métier explicite avec un corps JSON.
   * `id` vaut `null` pour une action de collection (création) et l'identifiant
   * de la ressource pour une action portant sur un élément existant.
   */
  executerAction<TReponse>(
    resource: ApjEndpointResource,
    nom: string,
    corps: unknown,
    id: string | null = null,
  ): Observable<TReponse> {
    const nomAction = nom.trim();
    if (!nomAction) throw new Error('Nom d’action APJ requis.');
    if (id !== null && !id) throw new Error('Identifiant de ressource invalide.');
    const parent = id === null
      ? this.endpoints.collectionUrl(resource)
      : this.endpoints.itemUrl(resource, id);
    return this.http
      .post<TReponse>(`${parent}/actions/${encodeURIComponent(nomAction)}`, corps)
      .pipe(this.convertirErreurs<TReponse>());
  }

  obtenirMaitreDetail(
    resource: ApjMasterDetailResource,
    id: string,
  ): Observable<ReponseMaitreDetail> {
    this.verifierRelationMaitreDetail(resource);
    if (!id) throw new Error('Un identifiant maître/détail est requis.');
    return this.http
      .get<ReponseMaitreDetail>(this.urlRessourceMaitreDetail(resource, id))
      .pipe(this.convertirErreurs<ReponseMaitreDetail>());
  }

  sauvegarderMaitreDetail(
    resource: ApjMasterDetailResource,
    id: string | null,
    payload: PayloadMaitreDetail,
  ): Observable<ReponseMaitreDetail> {
    this.verifierRelationMaitreDetail(resource);
    return this.http
      .post<ReponseMaitreDetail>(this.urlActionMaitreDetail(resource, id), payload)
      .pipe(this.convertirErreurs<ReponseMaitreDetail>());
  }

  private verifierRelationMaitreDetail(resource: ApjMasterDetailResource): void {
    if (!resource.masterDetail) {
      throw new Error(`Relation maître/détail absente pour "${resource.name}".`);
    }
  }

  private urlRessourceMaitreDetail(resource: ApjMasterDetailResource, id: string): string {
    return this.endpoints.itemUrl(resource, id);
  }

  private urlActionMaitreDetail(resource: ApjMasterDetailResource, id: string | null): string {
    if (id !== null && !id) {
      throw new Error('Identifiant maître/détail invalide.');
    }
    const base = this.endpoints.collectionUrl(resource);
    const parent = id === null ? base : this.endpoints.itemUrl(resource, id);
    return `${parent}/actions/save-with-details`;
  }

  private convertirErreurs<T>(): OperatorFunction<T, T> {
    return catchError((error: unknown) => throwError((): ApiProblem => toApiProblem(error)));
  }
}
