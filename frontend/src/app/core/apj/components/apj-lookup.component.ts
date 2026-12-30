import {
  ChangeDetectorRef,
  Component,
  DestroyRef,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  inject,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, defer, finalize, of, Subject, switchMap } from 'rxjs';
import { ApiProblem } from '../../api/api.models';
import { toApiProblem } from '../../api/api-error';
import { LookupMeta } from '../models';
import { ApjLookupOption, ApjLookupService } from '../services';

@Component({
  selector: 'apj-lookup',
  standalone: true,
  template: `
    <label class="field">
      <span>{{ label }}@if (required) { <span class="required">*</span> }</span>
      <span class="lookup-control">
        <input
          type="search"
          role="combobox"
          aria-autocomplete="list"
          [attr.aria-expanded]="resultats.length > 0"
          [value]="texte"
          [placeholder]="placeholder"
          [required]="required"
          [disabled]="disabled || readOnly"
          (input)="chercher($event)"
        />
        @if (resultats.length) {
          <ul role="listbox">
            @for (option of resultats; track option.value) {
              <li>
                <button
                  type="button"
                  role="option"
                  [attr.aria-selected]="option.value === valeur"
                  [disabled]="disabled || readOnly"
                  (click)="selectionner(option)"
                >
                  {{ option.label }}
                </button>
              </li>
            }
          </ul>
        }
      </span>
      @if (chargement) {
        <small aria-live="polite">Recherche…</small>
      } @else if (erreur) {
        <small class="error" role="alert">{{ erreur }}</small>
      } @else if (!contexteComplet) {
        <small>Sélectionnez d’abord les éléments nécessaires.</small>
      } @else if (terme.length >= (lookup.minChars ?? 2) && !resultats.length) {
        <small aria-live="polite">Aucun résultat.</small>
      }
    </label>
  `,
  styles: [
    `
      .field {
        display: grid;
        gap: 0.35rem;
      }
      .lookup-control {
        position: relative;
        display: block;
        min-width: 0;
      }
      input,
      button {
        font: inherit;
        padding: 0.55rem 0.7rem;
        border: 1px solid var(--line);
        border-radius: 4px;
        background: var(--surface);
        color: var(--ink);
      }
      input {
        width: 100%;
      }
      ul {
        position: absolute;
        top: calc(100% + 4px);
        right: 0;
        left: 0;
        z-index: 30;
        max-height: 14rem;
        overflow-y: auto;
        list-style: none;
        margin: 0;
        padding: 0.25rem;
        border: 1px solid var(--line);
        border-radius: 4px;
        background: var(--surface);
        box-shadow: none;
        outline: 1px solid var(--line);
      }
      button {
        width: 100%;
        border: 0;
        background: transparent;
        text-align: left;
        cursor: pointer;
      }
      button:hover {
        background: var(--surface-low);
      }
      .error {
        color: var(--danger);
      }
      .required {
        margin-left: 0.25rem;
        color: var(--danger-ink);
      }
    `,
  ],
})
export class ApjLookupComponent implements OnChanges {
  @Input({ required: true }) lookup!: LookupMeta;
  @Input() label = '';
  @Input() placeholder = 'Rechercher…';
  @Input() valeur: unknown = null;
  @Input() initialLabel = '';
  @Input() contextValues: Readonly<Record<string, unknown>> = {};
  @Input() required = false;
  @Input() disabled = false;
  @Input() readOnly = false;
  @Output() valeurChange = new EventEmitter<unknown>();
  @Output() optionChange = new EventEmitter<ApjLookupOption | null>();

  private readonly lookupService = inject(ApjLookupService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly cd = inject(ChangeDetectorRef);
  private readonly recherches = new Subject<string>();
  private valeurCourante: unknown = null;
  private selectionFaite = false;
  private cleContexte = '';
  private contexteInitialise = false;

  texte = '';
  terme = '';
  resultats: readonly ApjLookupOption[] = [];
  chargement = false;
  erreur = '';

  constructor() {
    this.recherches
      .pipe(
        switchMap((query) => {
          this.terme = query;
          this.erreur = '';
          this.resultats = [];
          if (query.trim().length < (this.lookup?.minChars ?? 2)
              || !this.contexteComplet) {
            this.chargement = false;
            return of(null);
          }
          this.chargement = true;
          return defer(() => this.lookupService.rechercher(
            this.lookup, query, this.contextValues,
          )).pipe(
            catchError((error: unknown) => {
              const problem: ApiProblem = toApiProblem(error);
              this.erreur = problem.detail ?? problem.title;
              return of(null);
            }),
            finalize(() => {
              this.chargement = false;
              this.cd.markForCheck();
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((options) => {
        if (options) this.resultats = options;
        this.cd.markForCheck();
      });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (this.valeur !== this.valeurCourante) {
      this.valeurCourante = this.valeur;
      if (!this.selectionFaite) {
        this.texte = this.initialLabel || (this.valeur == null ? '' : String(this.valeur));
      }
      this.selectionFaite = false;
      this.resultats = [];
    } else if (changes['initialLabel'] && this.initialLabel && !this.terme) {
      this.texte = this.initialLabel;
    }
    if (changes['contextValues']) {
      const nouvelleCle = this.calculerCleContexte();
      if (this.contexteInitialise && nouvelleCle !== this.cleContexte) {
        this.terme = '';
        this.texte = '';
        this.resultats = [];
        this.selectionFaite = false;
        this.recherches.next('');
        if (this.valeurCourante != null) {
          this.valeurCourante = null;
          this.optionChange.emit(null);
          this.valeurChange.emit(null);
        }
      }
      this.cleContexte = nouvelleCle;
      this.contexteInitialise = true;
    }
  }

  get contexteComplet(): boolean {
    for (const champ of Object.values(this.lookup?.contextFields ?? {})) {
      const valeur = this.contextValues[champ];
      if (
        (typeof valeur !== 'string' && typeof valeur !== 'number') ||
        !String(valeur).trim()
      ) {
        return false;
      }
    }
    return true;
  }

  private calculerCleContexte(): string {
    const contexte = Object.entries(this.lookup?.contextFields ?? {})
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([parametre, champ]) => [parametre, this.contextValues[champ] ?? null]);
    return JSON.stringify(contexte);
  }

  chercher(event: Event): void {
    if (!(event.target instanceof HTMLInputElement)) {
      throw new TypeError('Événement de recherche de lookup invalide.');
    }
    this.texte = event.target.value;
    this.terme = this.texte;
    this.valeurCourante = null;
    this.optionChange.emit(null);
    this.valeurChange.emit(null);
    this.recherches.next(this.texte);
    this.cd.markForCheck();
  }

  selectionner(option: ApjLookupOption): void {
    this.valeurCourante = option.value;
    this.selectionFaite = true;
    this.texte = option.label;
    this.terme = '';
    this.resultats = [];
    this.optionChange.emit(option);
    this.valeurChange.emit(option.value);
    this.cd.markForCheck();
  }
}
