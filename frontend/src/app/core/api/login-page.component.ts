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
      <section class="intro" aria-label="Présentation du portail">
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
          <p class="headline">Gestion unifiée de l’état civil communal</p>
          <p class="lead">Enregistrez les actes, consultez les fiches des résidents et suivez les recettes par commune depuis un espace unique.</p>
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
              Identifiant ou e-mail <span class="required" aria-hidden="true">*</span>
              <input
                name="identifiant"
                [(ngModel)]="identifiant"
                autocomplete="username"
                autocapitalize="none"
                spellcheck="false"
                required
              />
            </label>
            <label>
              Mot de passe <span class="required" aria-hidden="true">*</span>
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
    :host {
      display: block;
      min-height: 100vh;
      background: var(--paper);
      color: var(--ink);
    }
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
      padding: 40px;
      background: var(--primary);
      color: var(--primary-contrast);
    }
    .intro::before,
    .intro::after {
      position: absolute;
      width: 420px;
      height: 420px;
      border: 1px solid color-mix(in srgb, var(--primary-contrast) 14%, transparent);
      border-radius: 50%;
      content: "";
      pointer-events: none;
    }
    .intro::before { top: -220px; right: -100px; }
    .intro::after { bottom: -290px; left: -170px; }
    .brand {
      display: flex;
      align-items: center;
      gap: 12px;
      z-index: 1;
    }
    .brand-mark {
      width: 40px;
      height: 40px;
      display: grid;
      place-items: center;
      flex: 0 0 40px;
      border-radius: 10px;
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
    .brand strong { font-family: var(--font-display); font-size: 1.0625rem; font-weight: 600; line-height: 1.25; }
    .brand small,
    .intro-footer {
      color: color-mix(in srgb, var(--primary-contrast) 80%, transparent);
      font-size: 0.75rem;
      line-height: 1.35;
    }
    .intro-copy {
      position: relative;
      z-index: 1;
      max-width: 540px;
      margin: 48px 0;
    }
    .eyebrow {
      display: inline-flex;
      align-items: center;
      padding: 6px 12px;
      border-radius: 999px;
      background: var(--gold);
      color: var(--gold-ink);
      font-size: 0.75rem;
      font-weight: 600;
      line-height: 1.25;
    }
    .headline {
      margin: 16px 0 12px;
      font-family: var(--font-display);
      font-size: clamp(1.75rem, 2.6vw, 2.25rem);
      font-weight: 600;
      line-height: 1.16;
      letter-spacing: -0.02em;
    }
    .lead {
      margin: 0;
      color: var(--primary-contrast);
      font-size: 1rem;
      line-height: 1.6;
    }
    .intro-copy ul {
      display: grid;
      gap: 12px;
      margin: 24px 0 0;
      padding: 20px 0 0;
      border-top: 1px solid color-mix(in srgb, var(--primary-contrast) 22%, transparent);
      list-style: none;
      font-size: 0.9375rem;
      line-height: 1.45;
    }
    .intro-copy li {
      display: flex;
      align-items: flex-start;
      gap: 10px;
    }
    .intro-copy li::before {
      width: 6px;
      height: 6px;
      margin-top: 8px;
      flex: 0 0 6px;
      border-radius: 50%;
      background: var(--gold);
      content: "";
    }
    .intro-footer { z-index: 1; }
    .login-panel {
      display: grid;
      place-items: center;
      padding: 40px 32px;
      background: var(--paper);
    }
    .login-card {
      width: min(100%, 460px);
      padding: 36px;
      border: 1px solid var(--separator);
      border-radius: var(--radius-card);
      background: var(--surface);
      box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
    }
    h1 {
      margin: 0;
      font-family: var(--font-display);
      font-size: 1.75rem;
      font-weight: 600;
      line-height: 1.2;
      letter-spacing: -0.02em;
    }
    .login-card header p {
      margin: 8px 0 28px;
      color: var(--muted);
      font-size: 0.9375rem;
      line-height: 1.5;
    }
    form, label { display: grid; gap: 8px; }
    form { gap: 20px; }
    label { font-size: 0.8125rem; font-weight: 600; color: var(--ink); }
    .required { color: var(--danger); }
    input {
      width: 100%;
      min-height: var(--control-height);
      padding: 10px 14px;
      border: 1px solid var(--outline);
      border-radius: var(--radius-control);
      background: var(--surface);
      color: var(--ink);
      font: inherit;
      font-size: 1rem;
      line-height: 1.3;
      transition: border-color 0.15s ease;
    }
    input:hover { border-color: var(--muted); }
    button {
      min-height: var(--control-height);
      padding: 0 20px;
      border: 1px solid var(--primary);
      border-radius: var(--radius-control);
      background: var(--primary);
      color: var(--primary-contrast);
      font: inherit;
      font-size: 1rem;
      font-weight: 600;
      cursor: pointer;
      transition: background-color 0.15s ease, color 0.15s ease, transform 0.15s ease;
    }
    button:hover {
      background: var(--primary-hover);
      color: var(--primary-hover-contrast);
    }
    button:active:not(:disabled) { transform: scale(0.98); }
    button:disabled { cursor: not-allowed; opacity: 0.55; }
    .login-error {
      margin: 0;
      padding: 12px 14px;
      border: 1px solid var(--danger-border);
      border-radius: 12px;
      background: var(--danger-login-surface);
      color: var(--danger-login-ink);
      font-size: 0.875rem;
      line-height: 1.45;
    }
    .login-card footer {
      margin-top: 24px;
      padding-top: 20px;
      border-top: 1px solid var(--separator);
      color: var(--muted);
      font-size: 0.8125rem;
    }
    @media (max-width: 820px) {
      .login { grid-template-columns: 1fr; }
      .intro { min-height: auto; padding: 24px 20px 28px; }
      .intro-copy { margin: 24px 0 0; }
      .intro-copy .lead,
      .intro-copy ul,
      .intro-footer { display: none; }
      .headline { margin: 12px 0 0; font-size: 1.5rem; }
      .login-panel { padding: 24px 16px 32px; align-items: start; }
      .login-card { padding: 24px 20px; }
    }
    @media (prefers-reduced-motion: reduce) {
      input, button { transition: none; }
      button:active:not(:disabled) { transform: none; }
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
