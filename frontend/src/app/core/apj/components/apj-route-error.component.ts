import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';

@Component({
  selector: 'apj-route-error',
  standalone: true,
  imports: [RouterLink],
  template: `
    <section class="page-error" aria-labelledby="titre-erreur-apj">
      <h1 id="titre-erreur-apj">Page APJ indisponible</h1>
      <p class="message" role="alert">{{ message }}</p>
      @if (resource()) {
        <p class="ressource">Ressource demandée : {{ resource() }}</p>
      }
      <a routerLink="/">Retour à l’accueil</a>
    </section>
  `,
  styles: [
    `
      :host {
        display: block;
        padding: var(--page-pad-y) var(--page-pad-x) 48px;
        color: var(--ink);
        background: var(--paper);
      }
      .page-error {
        max-width: 560px;
        margin: 24px auto;
        padding: 32px;
        border: 1px solid var(--separator);
        border-radius: var(--radius-card);
        background: var(--surface);
      }
      h1 {
        margin: 0 0 12px;
        font-size: 1.5rem;
      }
      .message {
        margin: 0 0 12px;
        color: var(--danger);
        font-size: 0.9375rem;
      }
      .ressource {
        margin: 0 0 20px;
        color: var(--muted);
        font-size: 0.875rem;
      }
      a {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-height: var(--control-height);
        padding: 0 18px;
        border-radius: var(--radius-control);
        background: var(--primary);
        color: var(--primary-contrast);
        font-size: 0.9375rem;
        font-weight: 600;
        text-decoration: none;
      }
      a:hover {
        background: var(--primary-hover);
        color: var(--primary-hover-contrast);
        text-decoration: none;
      }
      @media (max-width: 640px) {
        :host { padding: 20px 16px 32px; }
        .page-error { padding: 24px; }
      }
    `,
  ],
})
export class ApjRouteErrorComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly cause = toSignal(
    this.route.queryParamMap.pipe(map((params) => params.get('cause') ?? '')),
    { initialValue: this.route.snapshot.queryParamMap.get('cause') ?? '' },
  );
  readonly resource = toSignal(
    this.route.queryParamMap.pipe(map((params) => params.get('resource'))),
    { initialValue: this.route.snapshot.queryParamMap.get('resource') },
  );

  get message(): string {
    switch (this.cause()) {
      case 'ressource-inconnue':
        return 'Cette ressource n’est pas déclarée dans le registre APJ.';
      case 'action-interdite':
        return 'Cette action n’est pas activée pour la ressource demandée.';
      case 'id-invalide':
        return 'L’identifiant demandé est absent ou invalide.';
      case 'route-inconnue':
        return 'Cette adresse ne correspond à aucune route APJ.';
      default:
        return 'La configuration de cette route APJ est invalide.';
    }
  }
}
