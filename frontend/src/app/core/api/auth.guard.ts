import { HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of, throwError } from 'rxjs';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.verifierSession().pipe(
    map(() => true),
    catchError(error => {
      const status = error instanceof HttpErrorResponse ? error.status : undefined;
      const sessionAbsente =
        status === 0 ||
        status === 401 ||
        status === 404 ||
        (typeof error === 'object' &&
          error !== null &&
          'status' in error &&
          (error.status === 0 || error.status === 401 || error.status === 404));
      const backendIncompatible = typeof error === 'object' && error !== null
        && 'title' in error && error.title === 'Version du backend incompatible';
      if (sessionAbsente || backendIncompatible) {
        return of(router.createUrlTree(['/login'], {
          queryParams: {
            returnUrl: state.url,
            ...(backendIncompatible ? { backendIncompatible: 'true' } : {}),
          },
        }));
      }
      return throwError(() => error);
    }),
  );
};
