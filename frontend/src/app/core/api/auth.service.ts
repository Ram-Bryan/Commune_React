import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { ApjLookupService, ApjMetaService } from '../apj/services';
import { API_BASE_URL } from './api.config';

export interface AuthUser {
  id?: string;
  loginuser: string;
  nomuser?: string;
  idrole?: string;
  rang?: number;
  superutilisateur: boolean;
  roles: readonly unknown[];
  csrfToken: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly metadata = inject(ApjMetaService);
  private readonly lookups = inject(ApjLookupService);
  private readonly baseUrl = `${API_BASE_URL}/auth`;

  readonly utilisateur = signal<AuthUser | null>(null);
  private jetonCsrf = '';

  connecter(identifiant: string, motdepasse: string): Observable<AuthUser> {
    return this.http
      .post<AuthUser>(`${this.baseUrl}/login`, { identifiant, motdepasse })
      .pipe(tap(utilisateur => {
        this.viderCaches();
        this.enregistrer(utilisateur);
      }));
  }

  verifierSession(): Observable<AuthUser> {
    return this.http
      .get<AuthUser>(`${this.baseUrl}/me`)
      .pipe(tap(utilisateur => {
        const ancien = this.utilisateur();
        if (ancien && identite(ancien) !== identite(utilisateur)) {
          this.viderCaches();
        }
        this.enregistrer(utilisateur);
      }));
  }

  deconnecter(): Observable<void> {
    return this.http
      .post<void>(`${this.baseUrl}/logout`, {})
      .pipe(tap(() => {
        this.jetonCsrf = '';
        this.utilisateur.set(null);
        this.viderCaches();
      }));
  }

  lireJetonCsrf(): string {
    return this.jetonCsrf;
  }

  private viderCaches(): void {
    this.metadata.reinitialiser();
    this.lookups.viderCache();
  }

  private enregistrer(utilisateur: AuthUser): void {
    if (typeof utilisateur?.csrfToken !== 'string' || utilisateur.csrfToken.trim() === '') {
      this.jetonCsrf = '';
      this.utilisateur.set(null);
      throw {
        status: 500,
        title: 'Version du backend incompatible',
        detail: 'La réponse de connexion ne contient pas csrfToken. Reconstruisez et redéployez le backend.',
      };
    }
    this.jetonCsrf = utilisateur.csrfToken;
    this.utilisateur.set(utilisateur);
  }
}

function identite(utilisateur: AuthUser): string {
  return `${utilisateur.id ?? ''}:${utilisateur.loginuser}`;
}
