import { Component, HostListener, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { apiProblemMessage, toApiProblem } from './core/api/api-error';
import { AuthService } from './core/api/auth.service';
import { ApjMetaService } from './core/apj/services';
import { construireMenuGroupes, MenuGroup } from './app-menu';

@Component({
  selector: 'commune-layout',
  imports: [RouterLink, RouterOutlet],
  templateUrl: './layout.html',
  styleUrl: './app.css',
})
export class LayoutComponent {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly metadata = inject(ApjMetaService);
  readonly deconnexionEnCours = signal(false);
  readonly erreurDeconnexion = signal('');
  readonly menuMobileOuvert = signal(false);
  readonly menuGroupes: readonly MenuGroup[] = construireMenuGroupes(this.metadata).sort(
    (a, b) => Number(b.label === 'Tableau de bord') - Number(a.label === 'Tableau de bord'),
  );
  readonly menuGroupesOuverts = signal<Record<string, boolean>>({
    Géographie: true,
    Actes: true,
    'Personnes et familles': true,
    Référentiels: false,
    'Tableau de bord': true,
    Préférences: true,
  });

  constructor() {
    this.router.events.pipe(takeUntilDestroyed()).subscribe((event) => {
      if (event instanceof NavigationEnd) {
        this.menuMobileOuvert.set(false);
        const chemin = event.urlAfterRedirects.split(/[?#]/)[0];
        const groupeActif = this.menuGroupes.find(
          (groupe) =>
            groupe.label !== 'Tableau de bord' &&
            groupe.items.some((item) => chemin === item.link || chemin.startsWith(`${item.link}/`)),
        );
        if (groupeActif) {
          this.menuGroupesOuverts.update((groupes) => ({
            ...groupes,
            [groupeActif.label]: true,
          }));
        }
      }
    });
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
    const chemin = this.router.url.split(/[?#]/)[0];
    if (chemin === '/apj/actes/nouvelle') return 'Saisie d’acte';
    const resource = this.metadata.trouver(nom);
    return resource?.pages.recherche?.title ?? resource?.label ?? nom;
  }

  get breadcrumbDedie(): string | null {
    const chemin = this.router.url.split(/[?#]/)[0];
    if (chemin === '/dashboard' || chemin.startsWith('/dashboard/')) {
      return 'Tableau de bord';
    }
    if (chemin === '/carte' || chemin.startsWith('/carte/')) {
      return 'Carte géographique';
    }
    if (chemin === '/apparence' || chemin.startsWith('/apparence/')) {
      return 'Apparence';
    }
    return null;
  }

  get breadcrumbGroup(): string | null {
    const chemin = this.router.url.split(/[?#]/)[0];
    if (chemin === '/carte' || chemin.startsWith('/carte/')) return 'Géographie';
    if (chemin === '/apparence' || chemin.startsWith('/apparence/')) return 'Préférences';
    const nom = this.nomRessource;
    if (!nom || nom === 'erreur') return null;
    const lien = `/apj/${encodeURIComponent(nom)}`;
    return this.menuGroupes.find((groupe) => groupe.items.some((item) => item.link === lien))
      ?.label ?? null;
  }

  estActif(link: string): boolean {
    const chemin = this.router.url.split(/[?#]/)[0];
    if (link === '/apj/actes' && chemin === '/apj/actes/nouvelle') {
      return false;
    }
    return chemin === link || chemin.startsWith(`${link}/`);
  }

  iconeNavigation(link: string): string {
    if (link === '/dashboard') return 'dashboard';
    if (link === '/carte') return 'map';
    const resource = decodeURIComponent(link.split('/')[2] ?? '');
    if (resource === 'communes') return 'city';
    if (resource === 'fokontany') return 'village';
    if (resource === 'logements') return 'home';
    if (resource === 'actes') return link.endsWith('/nouvelle') ? 'edit-document' : 'document';
    if (['personnes', 'residences', 'mariages'].includes(resource)) return 'people';
    return 'settings';
  }

  basculerEtatGroupe(label: string): void {
    this.menuGroupesOuverts.update((groupes) => ({
      ...groupes,
      [label]: !groupes[label],
    }));
  }

  get estTableauDeBord(): boolean {
    const chemin = this.router.url.split(/[?#]/)[0];
    return chemin === '/dashboard' || chemin.startsWith('/dashboard/');
  }

  get breadcrumbAction(): string {
    const url = this.router.url;
    if (url === '/apj/actes/nouvelle') return '';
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

  fermerMenuMobile(): void {
    this.menuMobileOuvert.set(false);
  }

  @HostListener('document:keydown.escape')
  surEchap(): void {
    if (this.menuMobileOuvert()) this.menuMobileOuvert.set(false);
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
