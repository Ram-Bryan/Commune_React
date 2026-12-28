import { Component, inject } from '@angular/core';
import { ActivatedRoute, Data, Router } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { combineLatest, map } from 'rxjs';
import { ApjResourceDefinition, ApjMetaService } from '../services';
import { ApjPageConsulteComponent } from './apj-page-consulte.component';
import { ApjPageInsertComponent } from './apj-page-insert.component';
import { ApjPageInsertMultipleComponent } from './apj-page-insert-multiple.component';
import { ApjPageRechercheComponent } from './apj-page-recherche.component';

type ApjVue = 'list' | 'create' | 'detail' | 'edit';

@Component({
  selector: 'apj-resource-page',
  standalone: true,
  imports: [
    ApjPageConsulteComponent,
    ApjPageInsertComponent,
    ApjPageInsertMultipleComponent,
    ApjPageRechercheComponent,
  ],
  template: `
    @if (resource; as definition) {
      @for (cleVue of [identiteVue]; track cleVue) {
        @switch (vue()) {
          @case ('list') {
            <apj-page-recherche [resource]="definition" />
          }
          @case ('create') {
            @if (definition.pages.insertMultiple) {
              <apj-page-insert-multiple
                [resource]="definition"
                (sauvegarde)="enregistrer($event)"
                (annuler)="annuler()"
              />
            } @else {
              <apj-page-insert
                [resource]="definition"
                (sauvegarde)="enregistrer($event)"
                (annuler)="annuler()"
              />
            }
          }
          @case ('detail') {
            <apj-page-consulte [resource]="definition" [id]="id() ?? ''" />
          }
          @case ('edit') {
            @if (definition.pages.insertMultiple) {
              <apj-page-insert-multiple
                [resource]="definition"
                [id]="id()"
                (sauvegarde)="enregistrer($event)"
                (annuler)="annuler()"
              />
            } @else {
              <apj-page-insert
                [resource]="definition"
                [id]="id()"
                (sauvegarde)="enregistrer($event)"
                (annuler)="annuler()"
              />
            }
          }
        }
      }
    }
  `,
})
export class ApjResourcePageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly metadata = inject(ApjMetaService);

  readonly resourceName = toSignal(
    combineLatest([this.route.paramMap, this.route.data]).pipe(
      map(([params, data]) => params.get('resource') ?? ressourceConfiguree(data)),
    ),
    {
      initialValue:
        this.route.snapshot.paramMap.get('resource') ?? ressourceConfiguree(this.route.snapshot.data),
    },
  );
  readonly id = toSignal(
    this.route.paramMap.pipe(map((params) => params.get('id'))),
    { initialValue: this.route.snapshot.paramMap.get('id') },
  );
  readonly vue = toSignal(
    this.route.data.pipe(map((data) => modeValide(data['apjView']))),
    { initialValue: modeValide(this.route.snapshot.data['apjView']) },
  );

  get resource(): ApjResourceDefinition | undefined {
    return this.metadata.trouver<never>(this.resourceName());
  }

  get identiteVue(): string {
    return `${this.resourceName()}:${this.vue()}`;
  }

  enregistrer(resultat: unknown): void {
    const id = lireId(resultat);
    const destination = id ? ['/apj', this.resourceName(), id] : ['/apj', this.resourceName()];
    void this.router.navigate(destination);
  }

  annuler(): void {
    const id = this.vue() === 'edit' ? this.id() : null;
    const destination = id
      ? ['/apj', this.resourceName(), id]
      : ['/apj', this.resourceName()];
    void this.router.navigate(destination);
  }
}

function ressourceConfiguree(data: Data): string {
  const value = data['apjResource'];
  return typeof value === 'string' ? value : '';
}

function modeValide(value: unknown): ApjVue {
  if (value === 'list' || value === 'create' || value === 'detail' || value === 'edit') {
    return value;
  }
  throw new Error('Mode de page APJ non configuré.');
}

function lireId(value: unknown): string | null {
  if (typeof value !== 'object' || value === null || !('id' in value)) return null;
  const id = Reflect.get(value, 'id');
  return typeof id === 'string' && id ? id : typeof id === 'number' ? String(id) : null;
}
