import { Component, Input, OnDestroy, OnInit } from '@angular/core';
import { apiProblemMessage } from '../../api/api-error';
import { ApiProblem } from '../../api/api.models';
import { ApjListePageComponent } from '../../affichage/apj-liste-page.component';
import { PageResult } from '../../affichage/affichage.models';
import { ActionMeta, PageRecherche, ResourceMeta } from '../models';
import { ApjPageState, ApjResourceService } from '../services';
import {
  actionsSelonCapacites,
  champsDuMeta,
  colonnesAffichage,
  liensAffichage,
} from './apj-field-mapping';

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
      [creerHref]="creerHref"
      [creerLibelle]="definition.createLabel ?? 'Nouvelle entrée'"
      [cleLigne]="cleLigne"
      [triColonne]="triColonne"
      [sensTri]="sensTri"
      [taillesPage]="[25, 50, 100, 200]"
      [taillePage]="taillePageCourante"
      [chargement]="state.loading()"
      [erreur]="state.error() ? messageErreur(state.error()!) : ''"
      [actions]="actions"
      (recherche)="rechercher($event)"
      (pageDemandee)="allerPage($event)"
      (triChange)="trier($event)"
      (taillePageChange)="changerTaillePage($event)"
      (actionSuccess)="charger()"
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
  triColonne: string | null = null;
  sensTri: 'asc' | 'desc' = 'asc';
  taillePageCourante = 25;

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
    return colonnesAffichage(this.resource, this.definition.columns, this.criteresActuels);
  }

  get liens() {
    return liensAffichage(this.definition.links);
  }

  get actions(): readonly ActionMeta<T>[] {
    return actionsSelonCapacites(this.resource, this.definition.actions);
  }

  get creerHref(): string {
    return this.resource.capabilities?.create === true ? (this.definition.createHref ?? '') : '';
  }

  get pageAffichee(): PageResult<T> {
    return this.state.value() ?? this.pageVide;
  }

  ngOnInit(): void {
    this.taillePageCourante = this.definition.pageSize ?? 25;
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

  trier(colonne: string): void {
    if (this.triColonne === colonne) {
      this.sensTri = this.sensTri === 'asc' ? 'desc' : 'asc';
    } else {
      this.triColonne = colonne;
      this.sensTri = 'asc';
    }
    this.pageCourante = 1;
    this.charger();
  }

  changerTaillePage(pageSize: number): void {
    this.taillePageCourante = pageSize;
    this.pageCourante = 1;
    this.charger();
  }

  messageErreur(problem: ApiProblem): string {
    return apiProblemMessage(problem);
  }

  charger(): void {
    this.state.executer(
      this.resources.rechercher(
        this.resource,
        this.criteresActuels,
        this.pageCourante,
        this.taillePageCourante,
        this.triColonne ?? undefined,
        this.triColonne ? this.sensTri : undefined,
      ),
    );
  }
}
