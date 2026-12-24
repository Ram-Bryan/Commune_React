import { HttpClient } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
  DefinitionFormulaire,
  MoteurFormulaireComponent,
} from '../../core/affichage/moteur';
import { CommuneDto } from './commune-api.models';
import {
  definitionFormulaireCommune,
  sourceCommunes,
} from './commune-moteur.definitions';

@Component({
  selector: 'commune-form-page',
  standalone: true,
  imports: [MoteurFormulaireComponent],
  template: `
    <apj-moteur-formulaire
      [definition]="definition"
      [id]="id"
      (enregistrer)="enregistrer($event)"
      (annuler)="annuler()" />
  `,
  styles: [`
    .api-note { max-width:72rem; margin:2rem auto; padding:0 1.25rem; color:#64748b; font-size:.9rem; }
  `],
})
export class CommuneFormPageComponent {
  private readonly http = inject(HttpClient);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly id = this.route.snapshot.paramMap.get('id') ?? null;
  readonly definition: DefinitionFormulaire<CommuneDto> =
    definitionFormulaireCommune(
      sourceCommunes(this.http),
      this.id ? 'modification' : 'creation',
      { basePath: '/commune/communes' },
    );

  enregistrer(commune: CommuneDto | Partial<CommuneDto>): void {
    const id = typeof commune.id === 'string' && commune.id ? commune.id : this.id;
    void this.router.navigate(
      id ? ['/commune/communes', id] : ['/commune/communes'],
    );
  }

  annuler(): void {
    void this.router.navigate(
      this.id ? ['/commune/communes', this.id] : ['/commune/communes'],
    );
  }
}
