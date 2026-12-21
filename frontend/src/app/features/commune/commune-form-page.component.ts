import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApjFormPageComponent } from '../../core/affichage/apj-form-page.component';
import { communeChamps } from './commune-affichages.config';

@Component({
  selector: 'commune-form-page',
  standalone: true,
  imports: [ApjFormPageComponent],
  template: `
    <apj-form-page
      [titre]="titre"
      description="Renseignez le nom de la commune."
      [champs]="champs"
      [valeursInitiales]="valeursInitiales"
      (enregistrer)="enregistrer($event)"
      (annuler)="annuler()" />
    <p class="api-note" role="status">{{ message || noteApi }}</p>
  `,
  styles: [`
    .api-note { max-width:72rem; margin:0 auto 2rem; padding:0 1.25rem; color:#64748b; font-size:.9rem; }
  `],
})
export class CommuneFormPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly champs = communeChamps;
  readonly modifierMode = this.route.snapshot.paramMap.has('id');
  readonly titre = this.modifierMode ? 'Modifier une commune' : 'Nouvelle commune';
  readonly valeursInitiales: Record<string, string> = {};
  readonly noteApi = this.modifierMode
    ? 'Le chargement de la commune à modifier attend le service REST Java.'
    : 'Le formulaire est prêt; son enregistrement attend le service REST Java.';
  message = '';

  enregistrer(_valeurs: Record<string, string>): void {
    this.message = 'Les valeurs sont saisies. Aucun enregistrement n’est envoyé tant que le service REST Java n’est pas défini.';
  }

  annuler(): void {
    void this.router.navigate(['/commune/communes']);
  }
}
