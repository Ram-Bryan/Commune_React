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
      <section class="intro">
        <div class="brand">
          <span class="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" focusable="false">
              <path d="M3 9h18M5 9V20m4-11V20m6-11V20m4-11V20M3 20h18M12 3 2 8h20L12 3Z" />
            </svg>
          </span>
          <span><strong>Commune Civique</strong><small>État civil &amp; territoire</small></span>
        </div>
        <div class="intro-copy">
          <span class="eyebrow">Portail des agents</span>
          <h2>Gestion unifiée de l’état civil communal</h2>
          <p>Enregistrez les actes, consultez les fiches des résidents et suivez les recettes par commune depuis un espace unique.</p>
          <ul>
            <li>Saisie contrôlée et registre complet des actes</li>
            <li>Dossiers des personnes, logements et filiations</li>
            <li>Visualisation géographique des communes et fokontany</li>
          </ul>
        </div>
        <small class="intro-footer">Plateforme interne d’état civil</small>
      </section>
      <section class="login-panel">
        <div class="login-card">
          <header>
            <h1>Connexion</h1>
            <p>Saisissez vos identifiants d’agent pour ouvrir votre session.</p>
          </header>
          <form (ngSubmit)="connecter()">
            <label>
              Identifiant ou e-mail <span aria-hidden="true">*</span>
              <input name="identifiant" [(ngModel)]="identifiant" autocomplete="username" required />
            </label>
            <label>
              Mot de passe <span aria-hidden="true">*</span>
              <input name="motdepasse" [(ngModel)]="motdepasse" type="password"
                autocomplete="current-password" required />
            </label>
            @if (erreur()) {
              <p class="login-error" role="alert">{{ erreur() }}</p>
            }
            <button type="submit" [disabled]="chargement()">
              {{ chargement() ? 'Connexion…' : 'Se connecter' }}
            </button>
          </form>
          <footer>Accès réservé aux agents habilités.</footer>
        </div>
      </section>
    </main>
  `,
  styles: [`
    :host { display: block; min-height: 100vh; background: var(--paper); }
    .login {
      min-height: 100vh;
      display: grid;
      grid-template-columns: 5fr 7fr;
      view-transition-name: commune-route;
    }
    .intro {
      position: relative;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: 32px;
      background: var(--forest);
      color: var(--primary-contrast);
    }
    .intro::before,
    .intro::after {
      position: absolute;
      width: 420px;
      height: 420px;
      border: 1px solid color-mix(in srgb, var(--primary-contrast) 12%, transparent);
      border-radius: 50%;
      content: "";
      pointer-events: none;
    }
    .intro::before { top: -220px; right: -100px; }
    .intro::after { bottom: -290px; left: -170px; }
    .brand {
      display: flex;
      align-items: center;
      gap: 10px;
      z-index: 1;
    }
    .brand-mark {
      width: 40px;
      height: 40px;
      display: grid;
      place-items: center;
      border-radius: 4px;
      background: var(--gold);
      color: var(--gold-ink);
    }
    .brand-mark svg {
      width: 22px;
      height: 22px;
      fill: none;
      stroke: currentColor;
      stroke-linecap: round;
      stroke-linejoin: round;
      stroke-width: 1.8;
    }
    .brand span:last-child { display: grid; gap: 2px; }
    .brand strong { font-size: 16px; }
    .brand small, .intro-footer { color: var(--primary-contrast); font-size: 11px; }
    .intro-copy {
      position: relative;
      z-index: 1;
      max-width: 520px;
      margin: 56px 0;
    }
    .eyebrow {
      display: inline-block;
      padding: 4px 10px;
      border-radius: 999px;
      background: var(--gold);
      color: var(--gold-ink);
      font-size: 11px;
      font-weight: 600;
    }
    h2 {
      margin: 12px 0;
      font-family: var(--font-display);
      font-size: 36px;
      line-height: 1.2;
    }
    .intro-copy p { color: var(--primary-contrast); line-height: 1.6; }
    .intro-copy ul {
      display: grid;
      gap: 16px;
      margin: 24px 0 0;
      padding: 20px 0 0;
      border-top: 1px solid color-mix(in srgb, var(--primary-contrast) 20%, transparent);
      list-style: none;
      font-size: 13px;
    }
    .intro-footer { z-index: 1; }
    .login-panel {
      display: grid;
      place-items: center;
      padding: 32px;
    }
    .login-card {
      width: min(100%, 448px);
      padding: 32px;
      border: 1px solid var(--line);
      border-radius: 8px;
      background: var(--surface);
    }
    h1 {
      margin: 0;
      font-family: var(--font-display);
      font-size: 28px;
      line-height: 34px;
    }
    .login-card header p { margin: 6px 0 24px; color: var(--muted); font-size: 13px; }
    form, label { display: grid; gap: 8px; }
    form { gap: 16px; }
    label { font-size: 12px; font-weight: 600; }
    input {
      box-sizing: border-box;
      width: 100%;
      min-height: 40px;
      padding: 9px 12px;
      border: 1px solid var(--line);
      border-radius: 4px;
      background: var(--surface);
      color: var(--ink);
      font: inherit;
      font-size: 13px;
    }
    button {
      min-height: 40px;
      padding: 9px 16px;
      border: 1px solid var(--forest);
      border-radius: 4px;
      background: var(--forest);
      color: var(--primary-contrast);
      font: inherit;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
    }
    button:disabled { cursor: wait; opacity: .65; }
    .login-error {
      margin: 0;
      padding: 10px 12px;
      border: 1px solid var(--danger);
      border-radius: 4px;
      background: var(--danger-login-surface);
      color: var(--danger-login-ink);
      font-size: 12px;
    }
    .login-card footer {
      margin-top: 20px;
      padding-top: 16px;
      border-top: 1px solid var(--line);
      color: var(--muted);
      font-size: 11px;
    }
    @media (max-width: 760px) {
      .login { grid-template-columns: 1fr; }
      .intro { min-height: 280px; padding: 24px; }
      .intro-copy { margin: 48px 0 24px; }
      h2 { font-size: 28px; }
      .intro-footer { display: none; }
      .login-panel { padding: 24px 16px; }
      .login-card { padding: 24px; }
    }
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
        const retourInterne = cible?.startsWith('/') && !cible.startsWith('//') ? cible : '/';
        void this.router.navigateByUrl(retourInterne);
      },
      error: error => {
        this.chargement.set(false);
        this.erreur.set(apiProblemMessage(toApiProblem(error)));
      },
    });
  }
}
