import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApjFichePageComponent } from '../../core/affichage/apj-fiche-page.component';
import { apiProblemMessage } from '../../core/api/api-error';
import { ApiProblem } from '../../core/api/api.models';
import { communeFiche } from './commune-affichages.config';
import { CommuneDto } from './commune-api.models';
import { CommuneService } from './commune.service';

@Component({
  selector: 'commune-detail-page',
  standalone: true,
  imports: [ApjFichePageComponent, RouterLink],
  template: `
    @if (chargement()) {
      <p class="api-note" role="status">Chargement de la commune…</p>
    } @else if (erreur()) {
      <p class="api-note api-error" role="alert">{{ erreur() }}</p>
    } @else {
      <apj-fiche-page
        titre="Fiche commune"
        description="Détails de la commune sélectionnée."
        [champs]="champs()"
        [modifiable]="true"
        (modifier)="modifier()" />
    }
    <p class="api-note"><a routerLink="/commune/communes">Retour à la liste</a></p>
  `,
  styles: [`
    .api-note { max-width:72rem; margin:0 auto 2rem; padding:0 1.25rem; color:#64748b; font-size:.9rem; }
    .api-error { color:#991b1b; }
    .api-note a { color:#1d4ed8; }
  `],
})
export class CommuneDetailPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly communeService = inject(CommuneService);
  private readonly destroyRef = inject(DestroyRef);

  readonly id = this.route.snapshot.paramMap.get('id') ?? '';
  readonly commune = signal<CommuneDto | null>(null);
  readonly chargement = signal(true);
  readonly erreur = signal('');
  readonly champs = computed(() => communeFiche(this.commune() ?? { id: this.id }));

  constructor() {
    this.charger();
  }

  modifier(): void {
    void this.router.navigate(['/commune/communes', this.id, 'modifier']);
  }

  private charger(): void {
    this.chargement.set(true);
    this.erreur.set('');
    this.communeService
      .obtenir(this.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: commune => {
          this.commune.set(commune);
          this.chargement.set(false);
        },
        error: (probleme: ApiProblem) => {
          this.erreur.set(apiProblemMessage(probleme));
          this.chargement.set(false);
        },
      });
  }
}
