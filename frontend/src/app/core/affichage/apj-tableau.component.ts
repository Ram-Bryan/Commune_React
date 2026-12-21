import { Component, EventEmitter, Input, Output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ColonneAffichage, LienAffichage, PageRecherche } from './affichage.models';

@Component({
  selector: 'apj-tableau',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="table-scroll">
      <table>
        <thead><tr>
          @for (colonne of colonnes; track colonne.key) { <th scope="col">{{ colonne.label }}</th> }
          @if (liens.length) { <th scope="col">Actions</th> }
        </tr></thead>
        <tbody>
          @for (ligne of page.rows; track cle(ligne)) {
            <tr>
              @for (colonne of colonnes; track colonne.key) { <td>{{ valeur(ligne, colonne) }}</td> }
              @if (liens.length) { <td class="actions">
                @for (lien of liens; track lien.label) { <a [routerLink]="lien.href(ligne)">{{ lien.label }}</a> }
              </td> }
            </tr>
          } @empty {
            <tr><td class="empty" [attr.colspan]="colonnes.length + (liens.length ? 1 : 0)">{{ messageVide }}</td></tr>
          }
        </tbody>
      </table>
    </div>
    <nav class="pagination" aria-label="Pagination">
      <span>Page {{ page.page }} / {{ nombrePages }}</span>
      <button type="button" [disabled]="page.page <= 1" (click)="changer(-1)">Précédent</button>
      <button type="button" [disabled]="page.page >= nombrePages" (click)="changer(1)">Suivant</button>
    </nav>
  `,
  styles: [`
    .table-scroll { overflow-x:auto; } table { width:100%; border-collapse:collapse; }
    th, td { padding:.7rem; border-bottom:1px solid #e2e8f0; text-align:left; }
    th { font-weight:600; } .actions { display:flex; gap:.75rem; } .empty { text-align:center; color:#64748b; }
    .pagination { display:flex; justify-content:flex-end; align-items:center; gap:.6rem; padding-top:1rem; }
  `],
})
export class ApjTableauComponent<T extends object> {
  @Input({ required: true }) page!: PageRecherche<T>;
  @Input() colonnes: readonly ColonneAffichage<T>[] = [];
  @Input() liens: readonly LienAffichage<T>[] = [];
  @Input() messageVide = 'Aucun résultat.';
  @Input() cleLigne: keyof T | null = null;
  @Output() pageChange = new EventEmitter<number>();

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
}
