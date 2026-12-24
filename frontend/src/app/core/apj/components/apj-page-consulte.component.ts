import { Component, Input, OnChanges, OnDestroy } from '@angular/core';
import { apiProblemMessage } from '../../api/api-error';
import { ApiProblem } from '../../api/api.models';
import { ApjFicheComponent } from '../../affichage/apj-fiche.component';
import { PageConsulte, ResourceMeta } from '../models';
import { ApjPageState, ApjResourceService } from '../services';
import { ficheAffichage } from './apj-field-mapping';

@Component({
  selector: 'apj-page-consulte',
  standalone: true,
  imports: [ApjFicheComponent],
  template: `
    @if (state.loading()) {
      <p role="status">Chargement…</p>
    }
    @if (state.error(); as error) {
      <p class="error" role="alert">{{ messageErreur(error) }}</p>
    }
    @if (state.value(); as row) {
      <header class="heading">
        <h1>{{ titre(row) }}</h1>
      </header>
      <section class="page-card"><apj-fiche [champs]="champs(row)" /></section>
    }
  `,
  styles: [
    `
      :host {
        display: block;
        max-width: 72rem;
        margin: 0 auto;
        padding: 2rem 1.25rem;
      }
      .page-card {
        margin: 1rem 0;
        padding: 1.25rem;
        border: 1px solid #e2e8f0;
        border-radius: 0.65rem;
        background: #fff;
      }
      .error {
        color: #991b1b;
      }
    `,
  ],
})
export class ApjPageConsulteComponent<T extends object> implements OnChanges, OnDestroy {
  @Input({ required: true }) resource!: ResourceMeta<T>;
  @Input({ required: true }) id!: string;
  readonly state = new ApjPageState<T>();

  constructor(private readonly resources: ApjResourceService) {}

  ngOnChanges(): void {
    this.state.reinitialiser();
    if (this.resource && this.id) {
      this.state.executer(this.resources.obtenir(this.resource, this.id));
    }
  }

  ngOnDestroy(): void {
    this.state.annuler();
  }

  titre(row: T): string {
    const title = this.page.title;
    return typeof title === 'function' ? title(row) : title;
  }

  champs(row: T) {
    return ficheAffichage(this.resource, row, this.page.fields);
  }

  messageErreur(problem: ApiProblem): string {
    return apiProblemMessage(problem);
  }

  private get page(): PageConsulte<T> {
    const definition = this.resource.pages.consulte;
    if (!definition) {
      throw new Error(`Page de consultation absente pour "${this.resource.name}".`);
    }
    return definition;
  }
}
