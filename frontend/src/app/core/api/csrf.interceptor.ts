import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { throwError } from 'rxjs';
import { AuthService } from './auth.service';

export const csrfInterceptor: HttpInterceptorFn = (request, next) => {
  const estMutation = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method);
  const estConnexion = request.url.endsWith('/auth/login');
  if (!estMutation || estConnexion) {
    return next(request);
  }

  const jeton = inject(AuthService).lireJetonCsrf();
  if (typeof jeton !== 'string' || jeton.trim() === '') {
    return throwError(() => ({
      status: 500,
      title: 'Version du backend incompatible',
      detail: 'Le serveur n’a pas fourni csrfToken. Reconstruisez et redéployez le backend.',
    }));
  }
  return next(request.clone({ setHeaders: { 'X-CSRF-Token': jeton } }));
};
