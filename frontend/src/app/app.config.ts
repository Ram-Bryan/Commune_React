import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter } from '@angular/router';

import { mockApiInterceptor } from './core/api/mock-api.interceptor';
import { csrfInterceptor } from './core/api/csrf.interceptor';
import { APJ_RESOURCE_REGISTRY } from './core/apj/services';
import { routes } from './app.routes';
import { communeMeta } from './features/commune/commune.meta';
import { fokontanyMeta } from './features/commune/fokontany.meta';
import { acteMeta } from './features/commune/acte.meta';
import { actePersonneMeta } from './features/commune/acte-personne.meta';
import { logementMeta } from './features/commune/logement.meta';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(withInterceptors([mockApiInterceptor, csrfInterceptor])),
    {
      provide: APJ_RESOURCE_REGISTRY,
      useValue: [communeMeta, fokontanyMeta, acteMeta, actePersonneMeta, logementMeta],
    },
  ],
};
