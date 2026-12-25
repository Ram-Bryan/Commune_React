import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';

@Component({
  selector: 'apj-route-error',
  standalone: true,
  imports: [RouterLink],
  template: `
    <main>
      <h1>Page APJ indisponible</h1>
      <p role="alert">{{ message }}</p>
      @if (resource()) {
        <p>Ressource demandée : {{ resource() }}</p>
      }
      <a routerLink="/apj/commune">Retour aux communes</a>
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
        color: #991b1b;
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
