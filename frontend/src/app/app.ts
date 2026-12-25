import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { apiProblemMessage, toApiProblem } from './core/api/api-error';
import { AuthService } from './core/api/auth.service';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly title = signal('commune');
  readonly deconnexionEnCours = signal(false);
  readonly erreurDeconnexion = signal('');
  readonly menuMobileOuvert = signal(false);

  get breadcrumbLabel(): string {
    const url = this.router.url;
    if (url.includes('/apj/fokontany')) return 'Fokontany';
    if (url.includes('/apj/actes')) return 'Actes';
    if (url.includes('/apj/logements')) return 'Logements';
    if (url.includes('/apj/commune')) return 'Communes';
    return 'Commune';
  }

  get breadcrumbAction(): string {
    const url = this.router.url;
    if (url.includes('/nouvelle')) {
      if (url.includes('/apj/actes')) return 'Nouvel';
      if (url.includes('/apj/logements')) return 'Nouveau';
      return 'Nouvelle';
    }
    if (url.includes('/modifier')) return 'Modification';
    if (/\/apj\/[^/]+\/[^/]+$/.test(url)) return 'Détail';
    return '';
  }

  get breadcrumbSectionLink(): string {
    const url = this.router.url;
    if (url.includes('/apj/fokontany')) return '/apj/fokontany';
    if (url.includes('/apj/actes')) return '/apj/actes';
    if (url.includes('/apj/logements')) return '/apj/logements';
    return '/apj/commune';
  }

  get breadcrumbLabelSingulier(): string {
    const url = this.router.url;
    if (url.includes('/apj/fokontany')) return 'fokontany';
    if (url.includes('/apj/actes')) return 'acte';
    if (url.includes('/apj/logements')) return 'logement';
    return 'commune';
  }

  basculerMenuMobile(): void {
    this.menuMobileOuvert.update((ouvert) => !ouvert);
  }

  deconnecter(): void {
    if (this.deconnexionEnCours()) return;

    this.deconnexionEnCours.set(true);
    this.erreurDeconnexion.set('');
    this.auth.deconnecter().subscribe({
      next: () => {
        this.deconnexionEnCours.set(false);
        void this.router.navigate(['/login']);
      },
      error: (error: unknown) => {
        this.deconnexionEnCours.set(false);
        this.erreurDeconnexion.set(apiProblemMessage(toApiProblem(error)));
      },
    });
  }
}
