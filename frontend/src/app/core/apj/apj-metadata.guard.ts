import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { ApjMetaService } from './services';

/** Charge les métadonnées APJ avant d'autoriser une page protégée. */
export const apjMetadataGuard: CanActivateFn = (_route, state) => {
  const metadata = inject(ApjMetaService);
  const router = inject(Router);
  return metadata.charger().pipe(
    map(() => true),
    catchError(() =>
      of(
        router.createUrlTree(['/apj/erreur'], {
          queryParams: { cause: 'metadata-indisponible', returnUrl: state.url },
        }),
      ),
    ),
  );
};
