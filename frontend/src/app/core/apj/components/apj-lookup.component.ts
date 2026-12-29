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
    <div class="field">
      <label class="field-label" [attr.for]="inputId">
        {{ label }}
        @if (required) {
          <span class="required" aria-hidden="true">*</span>
        }
      </label>
      <span class="lookup-control">
        <input
          [id]="inputId"
          type="search"
          role="combobox"
          autocomplete="off"
          aria-autocomplete="list"
          [attr.aria-expanded]="resultats.length > 0"
          [attr.aria-controls]="resultats.length ? listboxId : null"
          [attr.aria-activedescendant]="optionActiveId"
          [attr.aria-describedby]="descriptionId"
          [attr.aria-invalid]="erreur ? 'true' : null"
          [value]="texte"
          [placeholder]="placeholder"
          [required]="required"
          [disabled]="disabled || readOnly"
          (input)="chercher($event)"
          (keydown)="touche($event)"
        />
        @if (resultats.length) {
          <ul role="listbox" [id]="listboxId" aria-label="Suggestions">
            @for (option of resultats; track option.value; let index = $index) {
              <li role="presentation">
                <button
                  type="button"
                  role="option"
                  [id]="optionId(index)"
                  [attr.aria-selected]="option.value === valeur"
                  [class.actif]="index === indexActif"
                  (mousedown)="$event.preventDefault()"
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
        <small [id]="aideId" aria-live="polite">Recherche…</small>
      } @else if (erreur) {
        <small [id]="aideId" class="error" role="alert">{{ erreur }}</small>
      } @else if (terme.length >= (lookup.minChars ?? 2) && !resultats.length) {
        <small [id]="aideId" aria-live="polite">Aucun résultat.</small>
      }
    </div>
  `,
  styles: [
    `
      .field {
        display: grid;
        gap: 6px;
        min-width: 0;
        color: var(--ink);
        font-size: 0.8125rem;
        font-weight: 600;
      }
      .field-label {
        display: block;
      }
      .lookup-control {
        position: relative;
        display: block;
        min-width: 0;
      }
      input {
        width: 100%;
        min-height: var(--control-height);
        font: inherit;
        font-size: 1rem;
        font-weight: 400;
        padding: 0 12px;
        border: 1px solid var(--outline);
        border-radius: var(--radius-control);
        background: var(--surface);
        color: var(--ink);
      }
      input:disabled {
        background: var(--surface-low);
        opacity: 0.65;
      }
      ul {
        position: absolute;
        top: calc(100% + 6px);
        right: 0;
        left: 0;
        z-index: 30;
        max-height: 16rem;
        overflow-y: auto;
        list-style: none;
        margin: 0;
        padding: 4px;
        border: 1px solid var(--separator);
        border-radius: 12px;
        background: var(--surface);
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.14), 0 1px 3px rgba(0, 0, 0, 0.08);
      }
      button {
        width: 100%;
        min-height: var(--control-height);
        font: inherit;
        font-size: 0.9375rem;
        font-weight: 400;
        padding: 0 12px;
        border: 0;
        border-radius: var(--radius-row);
        background: transparent;
        color: var(--ink);
        text-align: left;
        cursor: pointer;
      }
      button:hover,
      button.actif {
        background: var(--surface-low);
      }
      button[aria-selected='true'] {
        font-weight: 600;
      }
      small {
        color: var(--muted);
        font-size: 0.8125rem;
        font-weight: 400;
        line-height: 1.4;
      }
      .error {
        color: var(--danger);
      }
      .required {
        margin-left: 0.25rem;
        color: var(--danger);
        font-weight: 400;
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
  private static prochainIdentifiant = 0;
  readonly inputId = `apj-lookup-${++ApjLookupComponent.prochainIdentifiant}`;
  readonly listboxId = `${this.inputId}-listbox`;
  readonly aideId = `${this.inputId}-aide`;

  texte = '';
  terme = '';
  resultats: readonly ApjLookupOption[] = [];
  indexActif = -1;
  chargement = false;
  erreur = '';

  constructor() {
    this.recherches
      .pipe(
        switchMap((query) => {
          this.terme = query;
          this.erreur = '';
          this.resultats = [];
          if (query.trim().length < (this.lookup?.minChars ?? 2)) {
            this.chargement = false;
            return of(null);
          }
          this.chargement = true;
          return defer(() => this.lookupService.rechercher(this.lookup, query)).pipe(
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
        this.indexActif = -1;
        this.cd.markForCheck();
      });
  }

  get optionActiveId(): string | null {
    return this.indexActif >= 0 && this.indexActif < this.resultats.length
      ? this.optionId(this.indexActif)
      : null;
  }

  get descriptionId(): string | null {
    const aideVisible = this.chargement
      || Boolean(this.erreur)
      || (this.terme.length >= (this.lookup?.minChars ?? 2) && !this.resultats.length);
    return aideVisible ? this.aideId : null;
  }

  optionId(index: number): string {
    return `${this.listboxId}-option-${index}`;
  }

  ngOnChanges(changes: SimpleChanges): void {
    this.indexActif = -1;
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
  }

  chercher(event: Event): void {
    if (!(event.target instanceof HTMLInputElement)) {
      throw new TypeError('Événement de recherche de lookup invalide.');
    }
    this.texte = event.target.value;
    this.terme = this.texte;
    this.indexActif = -1;
    this.valeurCourante = null;
    this.optionChange.emit(null);
    this.valeurChange.emit(null);
    this.recherches.next(this.texte);
    this.cd.markForCheck();
  }

  touche(event: KeyboardEvent): void {
    if (event.key === 'ArrowDown' && this.resultats.length) {
      event.preventDefault();
      this.indexActif = (this.indexActif + 1) % this.resultats.length;
      this.cd.markForCheck();
      return;
    }
    if (event.key === 'ArrowUp' && this.resultats.length) {
      event.preventDefault();
      this.indexActif = this.indexActif <= 0
        ? this.resultats.length - 1
        : this.indexActif - 1;
      this.cd.markForCheck();
      return;
    }
    if (event.key === 'Enter' && this.indexActif >= 0 && this.resultats[this.indexActif]) {
      event.preventDefault();
      this.selectionner(this.resultats[this.indexActif]);
      return;
    }
    if (event.key === 'Escape' && this.resultats.length) {
      event.preventDefault();
      this.resultats = [];
      this.indexActif = -1;
      this.cd.markForCheck();
      return;
    }
    if (event.key === 'Tab') {
      this.resultats = [];
      this.indexActif = -1;
    }
  }

  selectionner(option: ApjLookupOption): void {
    this.valeurCourante = option.value;
    this.selectionFaite = true;
    this.texte = option.label;
    this.terme = '';
    this.resultats = [];
    this.indexActif = -1;
    this.optionChange.emit(option);
    this.valeurChange.emit(option.value);
    this.cd.markForCheck();
  }
}
