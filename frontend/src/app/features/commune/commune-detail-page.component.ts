import { HttpClient } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  DefinitionFiche,
  MoteurFicheComponent,
} from '../../core/affichage/moteur';
import { CommuneDto } from './commune-api.models';
import {
  definitionFicheCommune,
  sourceCommunes,
} from './commune-moteur.definitions';

@Component({
  selector: 'commune-detail-page',
  standalone: true,
  imports: [MoteurFicheComponent, RouterLink],
  template: `
    <apj-moteur-fiche
      [definition]="definition"
      [id]="id"
      (modifier)="modifier()" />
    <p class="api-note"><a routerLink="/commune/communes">Retour à la liste</a></p>
  `,
  styles: [`
    .api-note { max-width:72rem; margin:0 auto 2rem; padding:0 1.25rem; color:#64748b; font-size:.9rem; }
    .api-error { color:#991b1b; }
    .api-note a { color:#1d4ed8; }
  `],
})
export class CommuneDetailPageComponent {
  private readonly http = inject(HttpClient);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly id = this.route.snapshot.paramMap.get('id') ?? '';
  readonly definition: DefinitionFiche<CommuneDto> = definitionFicheCommune(
    sourceCommunes(this.http),
    { basePath: '/commune/communes' },
  );

  modifier(): void {
    void this.router.navigate(['/commune/communes', this.id, 'modifier']);
  }

}
