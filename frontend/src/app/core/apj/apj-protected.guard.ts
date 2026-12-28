import { inject } from '@angular/core';
import { CanActivateFn, GuardResult, MaybeAsync, Router, UrlTree } from '@angular/router';
import { Observable, catchError, from, isObservable, map, of, switchMap } from 'rxjs';
import { authGuard } from '../api/auth.guard';
import { verifierAccesRessource } from './apj-resource.guard';
import { ApjMetaService } from './services';

function enObservable(resultat: MaybeAsync<GuardResult>): Observable<GuardResult> {
  if (isObservable(resultat)) return resultat;
  if (resultat instanceof Promise) return from(resultat);
  return of(resultat);
}

function redirectionErreurMetadata(
  metadata: ApjMetaService,
  router: Router,
  returnUrl: string,
): Observable<true | UrlTree> {
  return metadata.charger().pipe(
    map(() => true as const),
    catchError(() =>
      of(
        router.createUrlTree(['/apj/erreur'], {
          queryParams: { cause: 'metadata-indisponible', returnUrl },
        }),
      ),
    ),
  );
}

/**
 * Vérifie la session avant de charger les métadonnées APJ.
 * Angular exécute les guards d'une route en parallèle : ce guard composite
 * garantit qu'aucun appel `/apj/metadata` n'est émis avant authentification.
 */
export const apjProtectedGuard: CanActivateFn = (route, state) => {
  const metadata = inject(ApjMetaService);
  const router = inject(Router);
  return enObservable(authGuard(route, state)).pipe(
    switchMap((resultat) =>
      resultat === true
        ? redirectionErreurMetadata(metadata, router, state.url)
        : of(resultat),
    ),
  );
};

/** Variante pour les routes APJ : vérifie la capacité après chargement des métadonnées. */
export const apjProtectedResourceGuard: CanActivateFn = (route, state) => {
  const metadata = inject(ApjMetaService);
  const router = inject(Router);
  return enObservable(authGuard(route, state)).pipe(
    switchMap((resultat) =>
      resultat === true
        ? metadata.charger().pipe(
            map(() => verifierAccesRessource(route, metadata, router)),
            catchError(() =>
              of(
                router.createUrlTree(['/apj/erreur'], {
                  queryParams: { cause: 'metadata-indisponible', returnUrl: state.url },
                }),
              ),
            ),
          )
        : of(resultat),
    ),
  );
};
