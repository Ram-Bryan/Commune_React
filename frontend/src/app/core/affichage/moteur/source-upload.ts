import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import type { RequeteUpload, SourceDonnees } from './modeles';

export interface ConfigurationSourceUpload<T extends object> {
  /** URL d'envoi, ou fonction construisant l'URL à partir de l'identifiant. */
  url: string | ((id?: string) => string);
  /** Adapte la réponse JSON de l'API à l'objet métier du moteur. */
  mapperReponse?: (reponse: unknown) => T;
  /** Convertit une valeur non textuelle en champ `FormData` (JSON par défaut). */
  serialiserChamp?: (valeur: unknown) => string;
}

/**
 * Crée un adaptateur d'envoi multipart (`PageUpload`) pour toute source REST :
 * les champs métier et les fichiers sont transmis dans un `FormData`.
 */
export function creerEnvoiUploadMultipart<T extends object>(
  http: HttpClient,
  config: ConfigurationSourceUpload<T>,
): NonNullable<SourceDonnees<T>['envoyerUpload']> {
  const serialiserChamp =
    config.serialiserChamp ??
    ((valeur: unknown) =>
      typeof valeur === 'object' && valeur !== null
        ? JSON.stringify(valeur)
        : String(valeur));

  return async ({ donnees, fichiers, id }: RequeteUpload<T>): Promise<T> => {
    const formulaire = new FormData();
    for (const [nom, valeur] of Object.entries(donnees)) {
      if (valeur === null || valeur === undefined) {
        continue;
      }
      formulaire.append(nom, serialiserChamp(valeur));
    }
    for (const [nom, fichier] of Object.entries(fichiers)) {
      formulaire.append(nom, fichier, fichier.name);
    }
    const url = typeof config.url === 'function' ? config.url(id) : config.url;
    const reponse = await firstValueFrom(http.post<unknown>(url, formulaire));
    return config.mapperReponse ? config.mapperReponse(reponse) : (reponse as T);
  };
}
