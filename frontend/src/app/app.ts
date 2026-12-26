import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { apiProblemMessage, toApiProblem } from './core/api/api-error';
import { AuthService } from './core/api/auth.service';
import { ApjMetaService, ApjResourceDefinition } from './core/apj/services';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly metadata = inject(ApjMetaService);
  protected readonly title = signal('commune');
  readonly deconnexionEnCours = signal(false);
  readonly erreurDeconnexion = signal('');
  readonly menuMobileOuvert = signal(false);

  get ressourcesMenu(): ApjResourceDefinition[] {
    return this.metadata.ressourcesListables();
  }

  private get nomRessource(): string | null {
    const correspondance = /^\/apj\/([^/?#]+)/.exec(this.router.url);
    return correspondance ? decodeURIComponent(correspondance[1]) : null;
  }

  get nomRessourceVisible(): string | null {
    const nom = this.nomRessource;
    return nom && nom !== 'erreur' ? nom : null;
  }

  get breadcrumbLabel(): string {
    const nom = this.nomRessourceVisible;
    if (!nom) return 'APJ';
    return this.metadata.trouver(nom)?.label ?? nom;
  }

  get breadcrumbAction(): string {
    const url = this.router.url;
    if (url.includes('/nouvelle')) return 'Création';
    if (url.includes('/modifier')) return 'Modification';
    if (/\/apj\/[^/]+\/[^/]+$/.test(url)) return 'Détail';
    return '';
  }

  get breadcrumbSectionLink(): string {
    const nom = this.nomRessource;
    return nom && nom !== 'erreur' ? `/apj/${encodeURIComponent(nom)}` : '/';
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
