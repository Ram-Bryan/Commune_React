import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { toApiProblem, apiProblemMessage } from './api-error';
import { AuthService } from './auth.service';

@Component({
  selector: 'commune-login-page',
  standalone: true,
  imports: [FormsModule],
  template: `
    <main class="login">
      <h1>Connexion</h1>
      <form (ngSubmit)="connecter()">
        <label>
          Identifiant
          <input name="identifiant" [(ngModel)]="identifiant" autocomplete="username" required />
        </label>
        <label>
          Mot de passe
          <input name="motdepasse" [(ngModel)]="motdepasse" type="password"
            autocomplete="current-password" required />
        </label>
        @if (erreur()) {
          <p role="alert">{{ erreur() }}</p>
        }
        <button type="submit" [disabled]="chargement()">
          {{ chargement() ? 'Connexion…' : 'Se connecter' }}
        </button>
      </form>
    </main>
  `,
  styles: [`
    .login { max-width: 28rem; margin: 3rem auto; padding: 1.5rem; }
    form, label { display: grid; gap: .75rem; }
    form { gap: 1rem; }
    input { box-sizing: border-box; width: 100%; padding: .65rem; }
    button { justify-self: start; padding: .65rem 1rem; }
    [role="alert"] { color: #991b1b; }
  `],
})
export class LoginPageComponent {
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  identifiant = '';
  motdepasse = '';
  readonly chargement = signal(false);
  readonly erreur = signal('');

  constructor() {
    if (this.route.snapshot.queryParamMap.get('backendIncompatible') === 'true') {
      this.erreur.set('Le backend doit être reconstruit et redéployé : sa réponse ne contient pas csrfToken.');
    }
  }

  connecter(): void {
    if (this.chargement()) {
      return;
    }
    this.chargement.set(true);
    this.erreur.set('');
    this.auth.connecter(this.identifiant, this.motdepasse).subscribe({
      next: () => {
        this.chargement.set(false);
        const cible = this.route.snapshot.queryParamMap.get('returnUrl');
        const retourInterne = cible?.startsWith('/') && !cible.startsWith('//') ? cible : '/commune/communes';
        void this.router.navigateByUrl(retourInterne);
      },
      error: error => {
        this.chargement.set(false);
        this.erreur.set(apiProblemMessage(toApiProblem(error)));
      },
    });
  }
}
