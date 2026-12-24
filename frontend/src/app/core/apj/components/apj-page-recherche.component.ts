import { Component, Input, OnDestroy, OnInit } from '@angular/core';
import { apiProblemMessage } from '../../api/api-error';
import { ApiProblem } from '../../api/api.models';
import { ApjListePageComponent } from '../../affichage/apj-liste-page.component';
import { PageResult } from '../../affichage/affichage.models';
import { PageRecherche, ResourceMeta } from '../models';
import { ApjPageState, ApjResourceService } from '../services';
import { champsDuMeta, colonnesAffichage, liensAffichage } from './apj-field-mapping';

@Component({
  selector: 'apj-page-recherche',
  standalone: true,
  imports: [ApjListePageComponent],
  template: `
    @if (state.loading()) {
      <p role="status">Chargement…</p>
    }
    @if (state.error(); as error) {
      <p class="error" role="alert">{{ messageErreur(error) }}</p>
    }
    <apj-liste-page
      [titre]="definition.title"
      [criteres]="criteres"
      [criteresActuels]="criteresActuels"
      [colonnes]="colonnes"
      [page]="pageAffichee"
      [liens]="liens"
      [creerHref]="definition.createHref ?? ''"
      [creerLibelle]="definition.createLabel ?? 'Nouvelle entrée'"
      [cleLigne]="cleLigne"
      (recherche)="rechercher($event)"
      (pageDemandee)="allerPage($event)"
    />
  `,
  styles: [
    `
      .error {
        color: #991b1b;
      }
    `,
  ],
})
export class ApjPageRechercheComponent<T extends object> implements OnInit, OnDestroy {
  @Input({ required: true }) resource!: ResourceMeta<T>;
  @Input() cleLigne: keyof T | null = null;

  readonly state = new ApjPageState<PageResult<T>>();
  readonly pageVide: PageResult<T> = { rows: [], page: 1, pageSize: 25, total: 0 };
  criteresActuels: Readonly<Record<string, string>> = {};
  private pageCourante = 1;

  constructor(private readonly resources: ApjResourceService) {}

  get definition(): PageRecherche<T> {
    const definition = this.resource.pages.recherche;
    if (!definition) {
      throw new Error(`Page de recherche absente pour "${this.resource.name}".`);
    }
    return definition;
  }

  get criteres() {
    return champsDuMeta(this.resource, this.definition.criteria ?? [], this.criteresActuels);
  }

  get colonnes() {
    return colonnesAffichage(this.resource, this.definition.columns);
  }

  get liens() {
    return liensAffichage(this.definition.links);
  }

  get pageAffichee(): PageResult<T> {
    return this.state.value() ?? this.pageVide;
  }

  ngOnInit(): void {
    this.charger();
  }

  ngOnDestroy(): void {
    this.state.annuler();
  }

  rechercher(criteres: Record<string, string>): void {
    this.criteresActuels = criteres;
    this.pageCourante = 1;
    this.charger();
  }

  allerPage(page: number): void {
    this.pageCourante = page;
    this.charger();
  }

  messageErreur(problem: ApiProblem): string {
    return apiProblemMessage(problem);
  }

  private charger(): void {
    this.state.executer(
      this.resources.rechercher(
        this.resource,
        this.criteresActuels,
        this.pageCourante,
        this.definition.pageSize ?? 25,
      ),
    );
  }
}
