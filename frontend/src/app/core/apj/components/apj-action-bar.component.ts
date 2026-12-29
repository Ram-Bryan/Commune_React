import { Component, EventEmitter, Input, Output } from '@angular/core';
import { ApiProblem } from '../../api/api.models';
import { apiProblemMessage, toApiProblem } from '../../api/api-error';
import { ActionMeta, conditionChampVraie } from '../models';
import { ApjActionService } from '../services';

@Component({
  selector: 'apj-action-bar',
  standalone: true,
  template: `
    @for (action of actionsVisibles; track action.id) {
      <button
        type="button"
        [class.danger]="action.tone === 'danger'"
        [disabled]="chargement !== null || estDesactive(action)"
        (click)="executer(action)"
      >
        {{ chargement === action.id ? 'En cours…' : action.label }}
      </button>
    }
    @if (erreur) {
      <p role="alert">{{ messageErreur }}</p>
    }
  `,
  styles: [
    `
      :host {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
      }
      button {
        min-height: var(--control-height);
        font: inherit;
        font-size: 0.8125rem;
        font-weight: 600;
        padding: 0 14px;
        border: 1px solid transparent;
        border-radius: var(--radius-row);
        background: var(--primary);
        color: var(--primary-contrast);
        cursor: pointer;
        transition: background-color 150ms ease;
      }
      button:hover:not(:disabled) {
        background: var(--primary-hover);
        color: var(--primary-hover-contrast);
      }
      button:disabled {
        opacity: 0.6;
        cursor: not-allowed;
      }
      .danger {
        background: var(--danger);
        color: var(--danger-contrast);
      }
      .danger:hover:not(:disabled) {
        background: var(--danger);
        color: var(--danger-contrast);
        filter: brightness(0.92);
      }
      [role='alert'] {
        flex-basis: 100%;
        margin: 4px 0;
        color: var(--danger);
        font-size: 0.875rem;
      }
    `,
  ],
})
export class ApjActionBarComponent<T extends object> {
  @Input() actions: readonly ActionMeta<T>[] = [];
  @Input({ required: true }) ligne!: T;
  @Input({ required: true }) id!: string;
  @Output() succes = new EventEmitter<ActionMeta<T>>();

  chargement: string | null = null;
  erreur: ApiProblem | null = null;

  constructor(private readonly service: ApjActionService) {}

  get actionsVisibles(): readonly ActionMeta<T>[] {
    const valeurs = Object.fromEntries(
      Object.keys(this.ligne ?? {}).map((name) => [name, Reflect.get(this.ligne, name)]),
    );
    return this.actions.filter(
      (action) => !action.visibleSi || conditionChampVraie(action.visibleSi, valeurs),
    );
  }

  estDesactive(action: ActionMeta<T>): boolean {
    if (!action.disabledSi) return false;
    const valeurs = Object.fromEntries(
      Object.keys(this.ligne ?? {}).map((name) => [name, Reflect.get(this.ligne, name)]),
    );
    return conditionChampVraie(action.disabledSi, valeurs);
  }

  get messageErreur(): string {
    return this.erreur ? apiProblemMessage(this.erreur) : '';
  }

  executer(action: ActionMeta<T>): void {
    if (this.chargement) return;
    if (action.confirmation && !globalThis.confirm(action.confirmation)) return;

    // L’affichage conditionnel n’accorde aucune autorisation : le backend reste l’autorité.
    this.erreur = null;
    this.chargement = action.id;
    this.service.executer(action, this.id).subscribe({
      next: () => this.succes.emit(action),
      error: (error: unknown) => {
        this.erreur = toApiProblem(error);
        this.chargement = null;
      },
      complete: () => (this.chargement = null),
    });
  }
}
