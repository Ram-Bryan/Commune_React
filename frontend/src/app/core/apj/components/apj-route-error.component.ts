import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { ApjMetaService } from '../services';

@Component({
  selector: 'apj-route-error',
  standalone: true,
  imports: [RouterLink],
  template: `
    <main>
      <h1>Page APJ indisponible</h1>
      <p role="alert">{{ message }}</p>
      @if (cause() === 'metadata-indisponible') {
        @if (metadata.erreur(); as detail) {
          <p class="detail">{{ detail }}</p>
        }
        <button type="button" [disabled]="metadata.chargementEnCours()" (click)="reessayer()">
          {{ metadata.chargementEnCours() ? 'Chargement…' : 'Réessayer' }}
        </button>
      }
      @if (resource()) {
        <p>Ressource demandée : {{ resource() }}</p>
      }
      <a routerLink="/">Retour à l’accueil</a>
    </main>
  `,
  styles: [
    `
      main {
        max-width: 48rem;
        margin: 3rem auto;
        padding: 1.5rem;
      }
      [role='alert'] {
        color: var(--danger);
      }
      .detail {
        color: var(--muted);
      }
      button {
        margin: 0 0.75rem 0.75rem 0;
        padding: 0.55rem 0.85rem;
        border: 1px solid transparent;
        border-radius: 5px;
        background: var(--forest);
        color: var(--primary-contrast);
        font: inherit;
        cursor: pointer;
      }
      button:disabled {
        cursor: wait;
        opacity: 0.65;
      }
    `,
  ],
})
export class ApjRouteErrorComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly metadata = inject(ApjMetaService);
  readonly cause = toSignal(
    this.route.queryParamMap.pipe(map((params) => params.get('cause') ?? '')),
    { initialValue: this.route.snapshot.queryParamMap.get('cause') ?? '' },
  );
  readonly resource = toSignal(
    this.route.queryParamMap.pipe(map((params) => params.get('resource'))),
    { initialValue: this.route.snapshot.queryParamMap.get('resource') },
  );
  private readonly returnUrl = toSignal(
    this.route.queryParamMap.pipe(map((params) => params.get('returnUrl'))),
    { initialValue: this.route.snapshot.queryParamMap.get('returnUrl') },
  );
  readonly chargement = signal(false);

  get message(): string {
    switch (this.cause()) {
      case 'metadata-indisponible':
        return 'Les métadonnées APJ n’ont pas pu être chargées. Vérifiez votre connexion puis réessayez.';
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

  reessayer(): void {
    if (this.chargement()) return;
    this.chargement.set(true);
    this.metadata.reessayer().subscribe({
      next: () => {
        this.chargement.set(false);
        const cible = this.returnUrl();
        if (cible && cible.startsWith('/') && !cible.startsWith('//')) {
          void this.router.navigateByUrl(cible);
        } else {
          void this.router.navigateByUrl('/');
        }
      },
      error: () => {
        this.chargement.set(false);
      },
    });
  }
}
