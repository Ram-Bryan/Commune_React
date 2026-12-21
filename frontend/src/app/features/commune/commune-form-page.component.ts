import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { ApjFormPageComponent } from '../../core/affichage/apj-form-page.component';
import { apiProblemMessage } from '../../core/api/api-error';
import { ApiProblem } from '../../core/api/api.models';
import { communeChamps } from './commune-affichages.config';
import { CommuneWrite } from './commune-api.models';
import { CommuneService } from './commune.service';

@Component({
  selector: 'commune-form-page',
  standalone: true,
  imports: [ApjFormPageComponent],
  template: `
    @if (chargement()) {
      <p class="api-note" role="status">Chargement de la commune…</p>
    } @else {
      <apj-form-page
        [titre]="titre"
        description="Renseignez le nom de la commune."
        [champs]="champs"
        [valeursInitiales]="valeursInitiales()"
        [envoiEnCours]="envoiEnCours()"
        [erreur]="erreur()"
        (enregistrer)="enregistrer($event)"
        (annuler)="annuler()" />
    }
  `,
  styles: [`
    .api-note { max-width:72rem; margin:2rem auto; padding:0 1.25rem; color:#64748b; font-size:.9rem; }
  `],
})
export class CommuneFormPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly communeService = inject(CommuneService);
  private readonly destroyRef = inject(DestroyRef);

  readonly champs = communeChamps;
  readonly modifierMode = this.route.snapshot.paramMap.has('id');
  readonly id = this.route.snapshot.paramMap.get('id') ?? '';
  readonly titre = this.modifierMode ? 'Modifier une commune' : 'Nouvelle commune';

  readonly valeursInitiales = signal<Record<string, string>>({});
  readonly chargement = signal(this.modifierMode);
  readonly envoiEnCours = signal(false);
  readonly erreur = signal('');

  constructor() {
    if (this.modifierMode) {
      this.charger();
    }
  }

  enregistrer(valeurs: Record<string, string>): void {
    const nom = (valeurs['nom'] ?? '').trim();
    if (!nom) {
      this.erreur.set('Le nom est obligatoire.');
      return;
    }

    const commune: CommuneWrite = { nom };
    this.envoiEnCours.set(true);
    this.erreur.set('');

    const requete = this.modifierMode
      ? this.communeService.modifier(this.id, commune)
      : this.communeService.creer(commune);

    requete
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: enregistree => {
          this.envoiEnCours.set(false);
          void this.router.navigate(['/commune/communes', enregistree.id]);
        },
        error: (probleme: ApiProblem) => {
          this.envoiEnCours.set(false);
          this.erreur.set(apiProblemMessage(probleme));
        },
      });
  }

  annuler(): void {
    const destination = this.modifierMode
      ? ['/commune/communes', this.id]
      : ['/commune/communes'];
    void this.router.navigate(destination);
  }

  private charger(): void {
    this.chargement.set(true);
    this.erreur.set('');
    this.communeService
      .obtenir(this.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: commune => {
          this.valeursInitiales.set({ nom: commune.nom });
          this.chargement.set(false);
        },
        error: (probleme: ApiProblem) => {
          this.erreur.set(apiProblemMessage(probleme));
          this.chargement.set(false);
        },
      });
  }
}
