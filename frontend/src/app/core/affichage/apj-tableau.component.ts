import { Component, EventEmitter, Input, Output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ColonneAffichage, LienAffichage, PageResult } from './affichage.models';
import { ActionMeta } from '../apj/models';
import { ApjActionBarComponent } from '../apj/components/apj-action-bar.component';

@Component({
  selector: 'apj-tableau',
  standalone: true,
  imports: [RouterLink, ApjActionBarComponent],
  template: `
    @if (erreur) {
      <p class="error" role="alert">{{ erreur }}</p>
    }
    <div class="table-tools">
      <label>
        <span>Résultats par page</span>
        <select [value]="page.pageSize" (change)="changerTaille($event)">
          @for (taille of taillesPage; track taille) {
            <option [value]="taille">{{ taille }}</option>
          }
        </select>
      </label>
    </div>
    <div class="table-scroll">
      <table>
        <thead>
          <tr>
            @for (colonne of colonnes; track colonne.key) {
              <th
                scope="col"
                [style.width]="colonne.width ?? null"
                [class.align-center]="colonne.align === 'center'"
                [class.align-right]="colonne.align === 'right'"
                [attr.aria-sort]="ariaSort(colonne)"
              >
                @if (colonne.sortable) {
                  <button type="button" class="sort" (click)="tri(String(colonne.key))">
                    {{ colonne.label }}
                    @if (triColonne === String(colonne.key)) {
                      <span aria-hidden="true">{{ sensTri === 'asc' ? '▲' : '▼' }}</span>
                    }
                  </button>
                } @else {
                  {{ colonne.label }}
                }
              </th>
            }
            @if (liens.length || actions.length) {
              <th scope="col">Actions</th>
            }
          </tr>
        </thead>
        <tbody>
          @for (ligne of page.rows; track cle(ligne)) {
            <tr>
              @for (colonne of colonnes; track colonne.key) {
                <td
                  [class.align-center]="colonne.align === 'center'"
                  [class.align-right]="colonne.align === 'right'"
                >
                  {{ valeur(ligne, colonne) }}
                </td>
              }
              @if (liens.length || actions.length) {
                <td class="actions">
                  @for (lien of liens; track lien.label) {
                    <a [routerLink]="lien.href(ligne)">{{ lien.label }}</a>
                  }
                  <apj-action-bar
                    [actions]="actions"
                    [ligne]="ligne"
                    [id]="cleDeTexte(ligne)"
                    (succes)="actionSuccess.emit($event)"
                  />
                </td>
              }
            </tr>
          } @empty {
            @if (!chargement) {
              <tr>
                <td
                  class="empty"
                  [attr.colspan]="colonnes.length + (liens.length || actions.length ? 1 : 0)"
                >
                  {{ messageVide }}
                </td>
              </tr>
            }
          }
        </tbody>
      </table>
    </div>
    <footer class="table-footer">
      <span>
        Affichage de {{ page.rows.length }} résultat{{ page.rows.length === 1 ? '' : 's' }} sur
        {{ page.total }}
      </span>
      <span>Page {{ page.page }} / {{ nombrePages }}</span>
    </footer>
    <nav class="pagination" aria-label="Pagination">
      <button type="button" [disabled]="page.page <= 1" (click)="changer(-1)">Précédent</button>
      <button type="button" [disabled]="page.page >= nombrePages" (click)="changer(1)">
        Suivant
      </button>
    </nav>
  `,
  styles: [
    `
      .error {
        margin: 0;
        padding: 12px 16px;
        border-bottom: 1px solid var(--danger-border);
        background: var(--danger-surface);
        color: var(--danger-ink);
        font-size: 0.875rem;
      }
      .table-tools {
        display: flex;
        justify-content: flex-end;
        padding: 12px 16px;
        background: var(--surface-low);
      }
      .table-tools label {
        display: flex;
        align-items: center;
        gap: 8px;
        color: var(--muted);
        font-size: 0.8125rem;
        font-weight: 600;
      }
      select {
        min-height: 40px;
        font: inherit;
        padding: 0 10px;
        border: 1px solid var(--outline);
        border-radius: var(--radius-row);
        background: var(--surface);
        color: var(--ink);
        font-size: 1rem;
      }
      .table-scroll {
        overflow-x: auto;
      }
      table {
        width: 100%;
        border-collapse: collapse;
      }
      th,
      td {
        padding: 12px 16px;
        border-bottom: 1px solid var(--separator);
        text-align: left;
        font-size: 0.875rem;
      }
      th {
        padding-top: 4px;
        padding-bottom: 4px;
        font-weight: 600;
        background: var(--surface-low);
        color: var(--muted);
        font-size: 0.75rem;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        white-space: nowrap;
      }
      tbody tr:last-child td { border-bottom: 0; }
      th.align-center,
      td.align-center {
        text-align: center;
      }
      th.align-right,
      td.align-right {
        text-align: right;
      }
      .sort {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        min-height: var(--control-height);
        padding: 0 4px;
        border: 0;
        background: transparent;
        font: inherit;
        font-size: inherit;
        font-weight: 600;
        letter-spacing: inherit;
        text-transform: inherit;
        color: var(--link);
        cursor: pointer;
      }
      .sort:hover {
        text-decoration: underline;
      }
      .actions {
        white-space: nowrap;
      }
      .actions a {
        display: inline-flex;
        align-items: center;
        min-height: var(--control-height);
        margin-right: 8px;
        color: var(--link);
        font-size: 0.8125rem;
        font-weight: 600;
      }
      .empty {
        padding: 32px 16px;
        text-align: center;
        color: var(--muted);
        font-size: 0.9375rem;
      }
      .pagination {
        display: flex;
        justify-content: flex-end;
        align-items: center;
        gap: 8px;
        padding: 12px 16px 16px;
      }
      .table-footer {
        display: flex;
        justify-content: space-between;
        gap: 16px;
        padding: 12px 16px;
        border-top: 1px solid var(--separator);
        background: var(--surface-low);
        color: var(--muted);
        font-size: 0.8125rem;
      }
      .pagination button {
        min-height: var(--control-height);
        padding: 0 14px;
        border: 1px solid var(--outline);
        border-radius: var(--radius-row);
        background: var(--surface);
        color: var(--ink);
        font: inherit;
        font-size: 0.875rem;
        font-weight: 600;
        cursor: pointer;
      }
      .pagination button:hover:not(:disabled) {
        background: var(--surface-low);
      }
      .pagination button:disabled {
        cursor: default;
        opacity: 0.55;
      }
      @media (pointer: coarse) {
        select { min-height: var(--control-height); }
      }
      @media (max-width: 640px) {
        .table-tools {
          justify-content: flex-start;
        }
        .table-footer {
          flex-wrap: wrap;
        }
        .pagination {
          justify-content: flex-start;
          flex-wrap: wrap;
        }
      }
    `,
  ],
})
export class ApjTableauComponent<T extends object> {
  @Input({ required: true }) page!: PageResult<T>;
  @Input() colonnes: readonly ColonneAffichage<T>[] = [];
  @Input() liens: readonly LienAffichage<T>[] = [];
  @Input() messageVide = 'Aucun résultat.';
  @Input() cleLigne: keyof T | null = 'id' as keyof T;
  @Input() triColonne: string | null = null;
  @Input() sensTri: 'asc' | 'desc' = 'asc';
  @Input() taillesPage: readonly number[] = [25, 50, 100, 200];
  @Input() chargement = false;
  @Input() erreur = '';
  @Input() actions: readonly ActionMeta<T>[] = [];
  @Output() pageChange = new EventEmitter<number>();
  @Output() triChange = new EventEmitter<string>();
  @Output() taillePageChange = new EventEmitter<number>();
  @Output() actionSuccess = new EventEmitter<ActionMeta<T>>();

  get nombrePages(): number {
    return Math.max(1, Math.ceil(this.page.total / this.page.pageSize));
  }

  valeur(ligne: T, colonne: ColonneAffichage<T>): string {
    if (colonne.format) return colonne.format(ligne);
    const value = (ligne as Record<string, unknown>)[String(colonne.key)];
    return value === null || value === undefined || value === '' ? '—' : String(value);
  }

  cle(ligne: T): unknown {
    return this.cleLigne ? (ligne as Record<string, unknown>)[String(this.cleLigne)] : ligne;
  }

  changer(delta: number): void {
    this.pageChange.emit(this.page.page + delta);
  }

  tri(colonne: string): void {
    this.triChange.emit(colonne);
  }

  changerTaille(event: Event): void {
    if (!(event.target instanceof HTMLSelectElement)) {
      throw new TypeError('Sélecteur de taille de page invalide.');
    }
    this.taillePageChange.emit(Number(event.target.value));
  }

  String(value: unknown): string {
    return String(value);
  }

  ariaSort(colonne: ColonneAffichage<T>): 'ascending' | 'descending' | 'none' | null {
    if (!colonne.sortable) return null;
    if (this.triColonne !== String(colonne.key)) return 'none';
    return this.sensTri === 'asc' ? 'ascending' : 'descending';
  }

  cleDeTexte(ligne: T): string {
    const cle = this.cleLigne ?? 'id';
    const value = (ligne as Record<string, unknown>)[String(cle)];
    return value === null || value === undefined ? '' : String(value);
  }
}
