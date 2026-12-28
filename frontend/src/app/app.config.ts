import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter, withViewTransitions } from '@angular/router';

import { csrfInterceptor } from './core/api/csrf.interceptor';
import { globalLoadingInterceptor } from './core/api/global-loading.interceptor';
import { APJ_RESOURCE_REGISTRY } from './core/apj/services';
import { routes } from './app.routes';
import { acteMeta } from './features/commune/acte.meta';
import { actePersonneMeta } from './features/commune/acte-personne.meta';
import { communeMeta } from './features/commune/commune.meta';
import { fokontanyMeta } from './features/commune/fokontany.meta';
import { logementMeta } from './features/commune/logement.meta';
import { mariageMeta } from './features/commune/mariage.meta';
import { personneMeta } from './features/commune/personne.meta';
import { residenceMeta } from './features/commune/residence.meta';
import { sexeMeta } from './features/commune/sexe.meta';
import { typeActeChampMeta } from './features/commune/type-acte-champ.meta';
import { typeActeNecessaireMeta } from './features/commune/type-acte-necessaire.meta';
import { typeActeMeta } from './features/commune/type-acte.meta';

/**
 * Ordre explicite des descriptions de ressources.
 * Les groupes du menu sont définis séparément dans `app-menu.ts`.
 */
export const APJ_RESOURCES = [
  communeMeta,
  fokontanyMeta,
  logementMeta,
  acteMeta,
  actePersonneMeta,
  personneMeta,
  residenceMeta,
  mariageMeta,
  sexeMeta,
  typeActeMeta,
  typeActeChampMeta,
  typeActeNecessaireMeta,
] as const;

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withViewTransitions({ skipInitialTransition: true })),
    provideHttpClient(withInterceptors([globalLoadingInterceptor, csrfInterceptor])),
    {
      provide: APJ_RESOURCE_REGISTRY,
      useValue: APJ_RESOURCES,
    },
  ],
};
