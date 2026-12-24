import { HttpClient } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { USE_MOCK_API } from '../../core/api/api.config';
import {
  DefinitionListe,
  MoteurListeComponent,
} from '../../core/affichage/moteur';
import { CommuneDto } from './commune-api.models';
import {
  definitionListeCommunes,
  sourceCommunes,
} from './commune-moteur.definitions';

@Component({
  selector: 'commune-communes-page',
  standalone: true,
  imports: [MoteurListeComponent],
  template: `
    <apj-moteur-liste [definition]="definition" />
    @if (modeMock) {
      <p class="api-note">Mode démonstration : les données proviennent du mock local.</p>
    }
  `,
  styles: [`
    .api-note { max-width:72rem; margin:0 auto 2rem; padding:0 1.25rem; color:#64748b; font-size:.9rem; }
    .api-error { color:#991b1b; }
  `],
})
export class CommunesPageComponent {
  private readonly http = inject(HttpClient);
  readonly modeMock = USE_MOCK_API;
  readonly definition: DefinitionListe<CommuneDto> = definitionListeCommunes(
    sourceCommunes(this.http),
    { basePath: '/commune/communes' },
  );
}
