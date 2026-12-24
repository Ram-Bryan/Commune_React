import { Component, EventEmitter, Input, OnChanges, OnDestroy, Output } from '@angular/core';
import { ApiProblem } from '../../api/api.models';
import { apiProblemMessage } from '../../api/api-error';
import { ApjFormulaireComponent } from '../../affichage/apj-formulaire.component';
import { ResourceMeta } from '../models';
import { ApjPageState, ApjResourceService } from '../services';
import { champsFormulaire, formulaireValeurs } from './apj-field-mapping';

@Component({
  selector: 'apj-page-insert',
  standalone: true,
  imports: [ApjFormulaireComponent],
  template: `
    @if (state.loading()) {
      <p role="status">Chargement ou enregistrement…</p>
    }
    @if (state.error(); as error) {
      <p class="error" role="alert">{{ messageErreur(error) }}</p>
    }
    <header class="heading">
      <h1>{{ definition.title }}</h1>
    </header>
    <section class="page-card">
      <apj-formulaire
        [champs]="champs"
        [valeurs]="valeurs"
        [envoiEnCours]="state.loading()"
        [libelleAction]="definition.submitLabel ?? 'Enregistrer'"
        (enregistrer)="enregistrer($event)"
        (annuler)="annuler.emit()"
      />
    </section>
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
export class ApjPageInsertComponent<T extends object> implements OnChanges, OnDestroy {
  @Input({ required: true }) resource!: ResourceMeta<T>;
  @Input() id: string | null = null;
  @Output() sauvegarde = new EventEmitter<T>();
  @Output() annuler = new EventEmitter<void>();

  readonly state = new ApjPageState<T>();
  private valeursFormulaire: Record<string, string> = {};

  constructor(private readonly resources: ApjResourceService) {}

  get definition() {
    const definition = this.resource.pages.insert;
    if (!definition) {
      throw new Error(`Page de saisie absente pour "${this.resource.name}".`);
    }
    return definition;
  }

  get champs() {
    return champsFormulaire(this.resource, this.champsVueFormulaire, this.valeursFormulaire);
  }

  private get champsVueFormulaire() {
    return this.definition.form.sections?.length
      ? this.definition.form.sections.flatMap((section) => section.fields)
      : this.definition.form.fields;
  }

  get valeurs(): Record<string, string> {
    return this.valeursFormulaire;
  }

  ngOnChanges(): void {
    this.state.reinitialiser();
    this.valeursFormulaire = {};
    if (this.resource && this.id) {
      this.state.executer(
        this.resources.obtenir(this.resource, this.id),
        (row) => (this.valeursFormulaire = formulaireValeurs(row, this.champsVueFormulaire)),
      );
    }
  }

  ngOnDestroy(): void {
    this.state.annuler();
  }

  enregistrer(values: Record<string, string>): void {
    this.valeursFormulaire = { ...values };
    const request = this.id
      ? this.resources.modifier(this.resource, this.id, values)
      : this.resources.creer(this.resource, values);
    this.state.executer(request, (result) => {
      this.valeursFormulaire = formulaireValeurs(result, this.champsVueFormulaire);
      this.sauvegarde.emit(result);
    });
  }

  messageErreur(problem: ApiProblem): string {
    return apiProblemMessage(problem);
  }
}
