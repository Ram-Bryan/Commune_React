import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  inject,
  signal,
} from '@angular/core';
import { Router } from '@angular/router';
import { map } from 'rxjs';
import { apiProblemMessage } from '../../api/api-error';
import { ApiProblem } from '../../api/api.models';
import { RouterLink } from '@angular/router';
import { ApjFicheComponent } from '../../affichage/apj-fiche.component';
import { FicheAffichage } from '../../affichage/affichage.models';
import { ActionMeta, PageConsulte, ResourceMeta } from '../models';
import { ApjMetaService, ApjPageState, ApjResourceService } from '../services';
import { actionsSelonCapacites, ficheAffichage } from './apj-field-mapping';
import { ApjActionBarComponent } from './apj-action-bar.component';

@Component({
  selector: 'apj-page-consulte',
  standalone: true,
  imports: [ApjFicheComponent, ApjActionBarComponent, RouterLink],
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
        @if (resource.capabilities?.update === true && page.editHref) {
          <a [routerLink]="hrefModification(row)">Modifier</a>
        }
      </header>
      <section class="page-card">
        <apj-fiche [champs]="champs(row)" />
        @for (liste of page.lists ?? []; track liste.title) {
          @let items = liste.items(row);
          <section class="detail-list" [attr.aria-label]="liste.title">
            <h2>{{ liste.title }}</h2>
            @if (items.length) {
              <ul>
                @for (item of items; track item.detail ?? item.label) {
                  <li>
                    <span>{{ item.label }}</span>
                    @if (item.detail) {
                      <small>{{ item.detail }}</small>
                    }
                  </li>
                }
              </ul>
            } @else {
              <p>{{ liste.emptyMessage }}</p>
            }
          </section>
        }
      </section>
      @if (resource.masterDetail) {
        <section class="page-card detail-list" [attr.aria-label]="detailTitre">
          <h2>{{ detailTitre }}</h2>
          @if (details().length) {
            <ul>
              @for (ligne of details(); track $index) {
                <li>
                  @for (champ of champsDetail(ligne); track champ.label) {
                    <span>{{ champ.label }} : {{ champ.value ?? '—' }}</span>
                  }
                </li>
              }
            </ul>
          } @else {
            <p>Aucun détail.</p>
          }
        </section>
      }
      <apj-action-bar
        [actions]="actions"
        [ligne]="row"
        [id]="id"
        (succes)="actionTerminee($event)"
      />
    }
  `,
  styles: [
    `
      :host {
        display: block;
        max-width: none;
        margin: 0;
        padding: 28px 28px 46px;
        color: var(--ink, #191c19);
        background: var(--paper, #f8faf4);
      }
      .page-card {
        margin: 1rem 0;
        padding: 22px;
        border: 1px solid var(--line, #c0c9be);
        border-radius: 7px;
        background: var(--surface, #fff);
      }
      .detail-list {
        margin-top: 24px;
        border-top: 1px solid var(--line, #c0c9be);
      }
      .detail-list h2 {
        margin: 18px 0 10px;
        font-size: 1.05rem;
      }
      .detail-list ul {
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .detail-list li {
        display: flex;
        justify-content: space-between;
        gap: 12px;
        padding: 10px 0;
        border-bottom: 1px solid var(--line, #c0c9be);
      }
      .detail-list small {
        color: var(--muted, #404941);
      }
      .detail-list p {
        color: var(--muted, #404941);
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
  @Output() actionReussie = new EventEmitter<ActionMeta<T>>();
  readonly state = new ApjPageState<T>();
  readonly details = signal<readonly Record<string, unknown>[]>([]);
  private readonly router = inject(Router);
  private readonly metadata = inject(ApjMetaService);

  constructor(private readonly resources: ApjResourceService) {}

  ngOnChanges(): void {
    this.details.set([]);
    this.state.reinitialiser();
    if (this.resource && this.id) {
      this.charger();
    }
  }

  ngOnDestroy(): void {
    this.state.annuler();
  }

  private charger(): void {
    if (this.resource.masterDetail) {
      this.state.executer(
        this.resources.obtenirMaitreDetail(this.resource, this.id).pipe(
          map((reponse) => {
            this.details.set(reponse.details);
            return reponse.parent as T;
          }),
        ),
      );
      return;
    }
    this.details.set([]);
    this.state.executer(this.resources.obtenir(this.resource, this.id));
  }

  get detailTitre(): string {
    const relation = this.resource.masterDetail;
    if (!relation) return 'Détails';
    return (
      this.resource.pages.insertMultiple?.detailTitle
      ?? this.metadata.trouver(relation.detailResource)?.label
      ?? 'Détails'
    );
  }

  champsDetail(ligne: Record<string, unknown>): FicheAffichage[] {
    const relation = this.resource.masterDetail;
    if (!relation) return [];
    const meta = this.metadata.trouver<Record<string, unknown>>(relation.detailResource);
    if (!meta) return [];
    const resultat: FicheAffichage[] = [];
    for (const champ of meta.fields) {
      if (
        champ.type === 'hidden'
        || champ.name === 'id'
        || champ.name === relation.parentLinkField
      ) {
        continue;
      }
      const valeur = Reflect.get(ligne, champ.name);
      resultat.push({
        label: champ.label,
        value: typeof valeur === 'string' || typeof valeur === 'number' ? valeur : null,
      });
    }
    return resultat;
  }

  titre(row: T): string {
    const title = this.page.title;
    return typeof title === 'function' ? title(row) : title;
  }

  champs(row: T) {
    return ficheAffichage(this.resource, row, this.page.fields);
  }

  hrefModification(row: T): string {
    const href = this.page.editHref;
    if (!href) throw new Error('URL de modification absente.');
    return typeof href === 'function' ? href(row) : href;
  }

  messageErreur(problem: ApiProblem): string {
    return apiProblemMessage(problem);
  }

  actionTerminee(action: ActionMeta<T>): void {
    if (action.method === 'DELETE' && this.page.returnHref) {
      void this.router.navigateByUrl(this.page.returnHref);
      return;
    }
    if (action.method === 'DELETE') {
      this.actionReussie.emit(action);
      return;
    }
    this.actionReussie.emit(action);
    this.charger();
  }

  get page(): PageConsulte<T> {
    const definition = this.resource.pages.consulte;
    if (!definition) {
      throw new Error(`Page de consultation absente pour "${this.resource.name}".`);
    }
    return definition;
  }

  get actions(): readonly ActionMeta<T>[] {
    return actionsSelonCapacites(this.resource, this.page.actions);
  }
}
