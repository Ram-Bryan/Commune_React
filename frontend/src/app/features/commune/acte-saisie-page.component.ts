import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import {
  ApjPageInsertMultipleComponent,
} from '../../core/apj/components';
import { ApjMetaService, ApjResourceService } from '../../core/apj/services';
import { ResourceMeta } from '../../core/apj/models';
import { ActeDto } from './models';
import { TypeActeDto } from './models/type-acte.model';
import { TypeActeChampDto } from './models/type-acte-champ.model';
import { TypeActeNecessaireDto } from './models/type-acte-necessaire.model';
import { acteMeta } from './acte.meta';
import { construireMetaActeSaisie, limitePersonnes } from './acte-saisie.config';

@Component({
  selector: 'acte-saisie-page',
  standalone: true,
  imports: [ApjPageInsertMultipleComponent],
  template: `
    <header class="heading">
      <h1>{{ id ? 'Modifier l’acte' : 'Saisie d’acte' }}</h1>
      @if (!id) {
        <p>Les champs marqués d’un astérisque (*) sont obligatoires.</p>
      }
    </header>
    @if (typeSelectionne; as type) {
      <aside class="acte-config" aria-label="Configuration du type d'acte">
        <strong>{{ type.nom }}</strong>
        <span>Tarif : {{ type.prix }} Ar</span>
        @if (type.ageminimum !== null) {
          <span>Âge minimum : {{ type.ageminimum }} ans</span>
        }
        <span>Personnes : {{ type.personnesmin }}–{{ limite(type) }}</span>
        <p>{{ aideOperation(type) }}</p>
        @if (actesNecessaires.length) {
          <p>
            Actes nécessaires :
            {{ actesNecessaires.join(', ') }}
          </p>
        }
      </aside>
    }

    <apj-page-insert-multiple
      [afficherTitre]="false"
      class="compact-layout"
      [resource]="meta"
      [id]="id"
      (parentChange)="chargerConfiguration($event)"
      (sauvegarde)="enregistrer($event)"
      (annuler)="annuler()"
    />
  `,
  styles: [
    `
      :host { display: block; }
      .heading {
        margin: 28px 24px 16px;
      }
      h1 {
        margin: 0;
        font-family: "Space Grotesk", "IBM Plex Sans", sans-serif;
        font-size: 28px;
        line-height: 34px;
      }
      .heading p {
        margin: 4px 0 0;
        color: var(--muted);
        font-size: 13px;
      }
      .acte-config {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 6px 16px;
        margin: 0 24px;
        padding: 14px 16px;
        border: 1px solid var(--line);
        border-radius: 6px;
        background: var(--surface-low);
      }
      .acte-config p { grid-column: 1 / -1; margin: 4px 0 0; }
      @media (max-width: 760px) {
        .heading { margin: 20px 16px 16px; }
        .acte-config { grid-template-columns: 1fr; margin: 0 16px; }
      }
    `,
  ],
})
export class ActeSaisiePageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly resources = inject(ApjResourceService);
  private readonly metadata = inject(ApjMetaService);

  readonly id = this.route.snapshot.paramMap.get('id');
  meta: ResourceMeta<ActeDto> = acteMeta;
  typeSelectionne: TypeActeDto | null = null;
  actesNecessaires: string[] = [];
  private signatureChargee = '';

  chargerConfiguration(parent: Record<string, unknown>): void {
    const idType = typeof parent['idtypeacte'] === 'string'
      ? parent['idtypeacte'].trim()
      : '';
    if (!idType) {
      this.signatureChargee = '';
      this.typeSelectionne = null;
      this.actesNecessaires = [];
      this.meta = acteMeta;
      return;
    }

    const types = this.metadata.obtenir<TypeActeDto>('types-actes');
    const champs = this.metadata.obtenir<TypeActeChampDto>('types-actes-champs');
    const necessaires = this.metadata.obtenir<TypeActeNecessaireDto>('types-actes-necessaires');

    const signature = `type:${idType}`;
    if (signature === this.signatureChargee) return;
    this.signatureChargee = signature;

    forkJoin({
      typesPage: this.resources.rechercher<TypeActeDto>(types, { id: idType }, 1, 100),
      champsPage: this.resources.rechercher<TypeActeChampDto>(
        champs,
        { idtypeacte: idType },
        1,
        100,
      ),
      necessairesPage: this.resources.rechercher<TypeActeNecessaireDto>(
        necessaires,
        { idtypemere: idType },
        1,
        100,
      ),
    }).subscribe({
      next: ({ typesPage, champsPage, necessairesPage }) => {
        const type = typesPage.rows.find((item) => item.id === idType)
          ?? typesPage.rows[0]
          ?? null;
        if (!type) {
          this.signatureChargee = '';
          return;
        }
        this.typeSelectionne = type;
        this.meta = construireMetaActeSaisie(champsPage.rows, type);

        const ids = necessairesPage.rows.map((item) => item.idtyperequis);
        if (!ids.length) {
          this.actesNecessaires = [];
          return;
        }
        this.resources.rechercher<TypeActeDto>(types, {}, 1, 100).subscribe({
          next: (page) => {
            this.actesNecessaires = ids.map((idRequis) =>
              page.rows.find((item) => item.id === idRequis)?.nom ?? idRequis,
            );
          },
        });
      },
    });
  }

  limite(type: TypeActeDto): string {
    return limitePersonnes(type)?.toString() ?? 'sans limite';
  }

  aideOperation(type: TypeActeDto): string {
    switch (type.operation) {
      case 'NAISSANCE':
        return 'Une naissance doit désigner exactement le nouveau-né.';
      case 'DECES':
        return 'Un décès doit désigner la personne concernée et sa date d’événement.';
      case 'MARIAGE':
        return 'Un mariage concerne deux conjoints distincts.';
      case 'DIVORCE':
        return 'Un divorce concerne les conjoints et termine l’union enregistrée.';
      case 'DEMENAGEMENT':
        return 'Un déménagement concerne une famille et requiert le logement de destination.';
      case 'CIN':
        return 'Une CIN concerne une personne vivante et majeure.';
      default:
        return 'Les contrôles détaillés restent exclusivement assurés par le serveur.';
    }
  }

  enregistrer(resultat: unknown): void {
    const id = typeof resultat === 'object' && resultat !== null
      && 'id' in resultat
      && typeof Reflect.get(resultat, 'id') === 'string'
      ? Reflect.get(resultat, 'id') as string
      : null;
    void this.router.navigate(id ? ['/apj/actes', id] : ['/apj/actes']);
  }

  annuler(): void {
    void this.router.navigate(
      this.id ? ['/apj/actes', this.id] : ['/apj/actes'],
    );
  }
}
