import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApjFichePageComponent } from '../../core/affichage/apj-fiche-page.component';
import { communeFiche } from './commune-affichages.config';

@Component({
  selector: 'commune-detail-page',
  standalone: true,
  imports: [ApjFichePageComponent],
  template: `
    <apj-fiche-page
      titre="Fiche commune"
      description="Détails de la commune sélectionnée."
      [champs]="champs"
      [modifiable]="true"
      (modifier)="modifier()" />
    <p class="api-note">Le détail complet attend le chargement depuis le service REST Java.</p>
  `,
  styles: [`
    .api-note { max-width:72rem; margin:0 auto 2rem; padding:0 1.25rem; color:#64748b; font-size:.9rem; }
  `],
})
export class CommuneDetailPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly id = this.route.snapshot.paramMap.get('id') ?? '';
  readonly champs = communeFiche({ id: this.id });

  modifier(): void {
    void this.router.navigate(['/commune/communes', this.id, 'modifier']);
  }
}
