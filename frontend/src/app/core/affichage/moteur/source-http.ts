import { HttpClient, HttpParams } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import type {
  PageDemande,
  ResultatPage,
  SourceDonnees,
  TriDefinition,
} from './modeles';

export interface ConfigurationSourceHttp<
  T extends object,
  F extends Record<string, unknown> = Record<string, unknown>,
> {
  /** URL collection, par exemple `/api/v1/communes`. */
  baseUrl: string;
  /** Construit l'URL d'un élément ; par défaut `${baseUrl}/${id}`. */
  urlElement?: (id: string) => string;
  /** Transforme les critères du moteur en paramètres de requête. */
  serialiserCritere?: (critere: F) => Record<string, string | number | boolean>;
  /** Transforme le tri du moteur en paramètres de requête (tri serveur). */
  serialiserTri?: (tri: TriDefinition) => Record<string, string | number | boolean>;
  /** Transforme le corps envoyé par le formulaire en JSON attendu par l'API. */
  serialiserDonnees?: (donnees: Partial<T>) => unknown;
  /** Adapte une réponse de recherche au format du moteur. */
  mapperPage?: (reponse: unknown, demande: PageDemande) => ResultatPage<T>;
  /** Adapte un élément renvoyé par l'API. */
  mapperElement?: (reponse: unknown) => T;
}

/** Crée une source de données REST générique pour le moteur d'affichage. */
export function creerSourceHttp<
  T extends object,
  F extends Record<string, unknown> = Record<string, unknown>,
>(
  http: HttpClient,
  config: ConfigurationSourceHttp<T, F>,
): SourceDonnees<T, F> {
  const urlElement =
    config.urlElement ??
    ((id: string) => `${config.baseUrl}/${encodeURIComponent(id)}`);

  const serialiserCritere =
    config.serialiserCritere ??
    ((critere: F) =>
      critere as unknown as Record<string, string | number | boolean>);

  const lireElement = (reponse: unknown): T =>
    config.mapperElement ? config.mapperElement(reponse) : (reponse as T);

  return {
    async rechercher(critere: F, demande: PageDemande): Promise<ResultatPage<T>> {
      let params = new HttpParams()
        .set('page', demande.page)
        .set('pageSize', demande.pageSize);

      for (const [nom, valeur] of Object.entries(serialiserCritere(critere))) {
        if (valeur === null || valeur === undefined) {
          continue;
        }
        if (typeof valeur === 'string' && valeur.trim() === '') {
          continue;
        }
        params = params.set(nom, String(valeur));
      }

      if (demande.tri && config.serialiserTri) {
        for (const [nom, valeur] of Object.entries(config.serialiserTri(demande.tri))) {
          if (valeur === null || valeur === undefined || valeur === '') {
            continue;
          }
          params = params.set(nom, String(valeur));
        }
      }

      const reponse = await firstValueFrom(
        http.get<unknown>(config.baseUrl, { params }),
      );
      return config.mapperPage
        ? config.mapperPage(reponse, demande)
        : (reponse as ResultatPage<T>);
    },

    async charger(id: string): Promise<T> {
      const reponse = await firstValueFrom(http.get<unknown>(urlElement(id)));
      return lireElement(reponse);
    },

    async enregistrer(donnees: Partial<T>, id?: string): Promise<T> {
      const corps = config.serialiserDonnees
        ? config.serialiserDonnees(donnees)
        : donnees;
      const reponse = id
        ? await firstValueFrom(http.put<unknown>(urlElement(id), corps))
        : await firstValueFrom(http.post<unknown>(config.baseUrl, corps));
      return lireElement(reponse);
    },

    async supprimer(id: string): Promise<void> {
      await firstValueFrom(http.delete<void>(urlElement(id)));
    },
  };
}
