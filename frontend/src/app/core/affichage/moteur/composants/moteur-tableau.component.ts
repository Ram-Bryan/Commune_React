import { Component, computed, input, linkedSignal, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  actionEstVisible,
  filtrerLignes,
  grouperLignes,
  nombrePages,
  totaliserColonnes,
  trierLignes,
  valeurAffichee,
} from '../engine';
import type {
  ActionDefinition,
  ColonneDefinition,
  FiltreAffichageDefinition,
  GroupementDefinition,
  GroupeLigne,
  SensTri,
  TriDefinition,
} from '../modeles';

const FORMAT_NOMBRE = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 });

/**
 * Tableau déclaratif du moteur d'affichage.
 *
 * Indépendant des composants historiques `ApjTableau` / `ApjListePage`, il gère
 * le tri par colonne, la pagination et la taille de page, les actions
 * conditionnelles par ligne (`visibleSi`), les groupements avec sommes, la
 * sélection multiple, les filtres d'affichage locaux ainsi que les états
 * chargement / vide / erreur.
 */
@Component({
  selector: 'apj-moteur-tableau',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="moteur-tableau" [attr.aria-busy]="chargement()">
      @if (erreur()) {
        <div class="etat-erreur" role="alert">
          <span>{{ erreur() }}</span>
          <button type="button" class="bouton-lien" (click)="reessayer.emit()">Réessayer</button>
        </div>
      }

      @if (chargement() && lignes().length > 0) {
        <p class="etat-chargement" role="status">Chargement…</p>
      }

      @if (filtresColonnes().length > 0) {
        <div class="filtres-affichage" role="search" aria-label="Filtres d’affichage">
          @for (filtre of filtresColonnes(); track filtre.colonne) {
            <label>
              <span>{{ libelleFiltre(filtre) }}</span>
              <input
                type="search"
                [value]="valeurFiltre(filtre.colonne)"
                [placeholder]="filtre.placeholder ?? 'Filtrer…'"
                (input)="majFiltre(filtre.colonne, $event)" />
            </label>
          }
          @if (aDesFiltresActifs()) {
            <button type="button" class="bouton-secondaire" (click)="effacerFiltres()">
              Effacer les filtres
            </button>
            <span class="filtres-info" role="status">
              {{ lignesFiltrees().length }} / {{ lignes().length }} ligne{{ lignes().length > 1 ? 's' : '' }}
              affichée{{ lignesFiltrees().length > 1 ? 's' : '' }}
            </span>
          }
        </div>
      }

      <div class="table-scroll">
        <table>
          <thead>
            <tr>
              @if (selectionMultiple()) {
                <th scope="col" class="col-selection">
                  <input
                    type="checkbox"
                    aria-label="Sélectionner toutes les lignes de la page"
                    [checked]="toutesSelectionnees()"
                    [attr.aria-checked]="selectionPartielle() ? 'mixed' : null"
                    [disabled]="lignesAffichees().length === 0"
                    (change)="basculerTout($event)" />
                </th>
              }
              @for (colonne of colonnes(); track colonne.cle) {
                <th scope="col" [attr.aria-sort]="ariaTri(colonne.cle)">
                  @if (estTriable(colonne)) {
                    <button
                      type="button"
                      class="entete-tri"
                      [class.actif]="tri()?.colonne === colonne.cle"
                      (click)="basculerTri(colonne.cle)">
                      {{ colonne.libelle }}
                      <span class="indicateur" aria-hidden="true">{{ indicateurTri(colonne.cle) }}</span>
                    </button>
                  } @else {
                    {{ colonne.libelle }}
                  }
                </th>
              }
              @if (actions().length > 0) {
                <th scope="col">Actions</th>
              }
            </tr>
          </thead>

          <tbody>
            @if (chargement() && lignes().length === 0) {
              <tr>
                <td class="etat-vide" [attr.colspan]="nombreColonnes()">Chargement…</td>
              </tr>
            } @else if (lignesFiltrees().length === 0) {
              <tr>
                <td class="etat-vide" [attr.colspan]="nombreColonnes()">{{ messageVideEffectif() }}</td>
              </tr>
            } @else if (modeGroupe()) {
              @for (groupe of groupes(); track groupe.valeur) {
                <tr class="ligne-groupe">
                  @if (selectionMultiple()) {
                    <td class="col-selection">
                      <input
                        type="checkbox"
                        [attr.aria-label]="'Sélectionner le groupe ' + groupe.valeur"
                        [checked]="groupeEntierementSelectionne(groupe)"
                        [attr.aria-checked]="groupePartiellementSelectionne(groupe) ? 'mixed' : null"
                        (change)="basculerSelectionGroupe(groupe, $event)" />
                    </td>
                  }
                  <td [attr.colspan]="nombreColonnes() - (selectionMultiple() ? 1 : 0)">
                    <span class="groupe-valeur">{{ groupe.valeur }}</span>
                    <span class="groupe-meta">
                      {{ groupe.effectif }} ligne{{ groupe.effectif > 1 ? 's' : '' }}
                    </span>
                    @for (colonne of colonnesSomme(); track colonne.cle) {
                      <span class="groupe-somme">
                        {{ colonne.libelle }} : {{ formaterSomme(somme(groupe.sommes, colonne.cle)) }}
                      </span>
                    }
                  </td>
                </tr>
                @for (ligne of groupe.lignes; track cleDeLigne(ligne)) {
                  <tr [class.ligne-selectionnee]="estSelectionnee(ligne)">
                    @if (selectionMultiple()) {
                      <td class="col-selection">
                        <input
                          type="checkbox"
                          [attr.aria-label]="'Sélectionner ' + cleDeLigne(ligne)"
                          [checked]="estSelectionnee(ligne)"
                          (change)="basculerSelection(ligne, $event)" />
                      </td>
                    }
                    @for (colonne of colonnes(); track colonne.cle) {
                      <td>
                        @if (lienColonne(ligne, colonne); as href) {
                          <a class="lien-cellule" [routerLink]="href">{{ valeur(ligne, colonne) }}</a>
                        } @else {
                          {{ valeur(ligne, colonne) }}
                        }
                      </td>
                    }
                    @if (actions().length > 0) {
                      <td class="actions">
                        @for (action of actionsLigne(ligne); track action.id) {
                          @if (action.href) {
                            <a
                              [routerLink]="action.href(ligne)"
                              [class]="'action action-' + (action.ton ?? 'secondaire')">
                              {{ action.libelle }}
                            </a>
                          } @else {
                            <button
                              type="button"
                              [class]="'action action-' + (action.ton ?? 'secondaire')"
                              (click)="executerAction(action, ligne)">
                              {{ action.libelle }}
                            </button>
                          }
                        }
                      </td>
                    }
                  </tr>
                }
              }
            } @else {
              @for (ligne of lignesTriees(); track cleDeLigne(ligne)) {
                <tr [class.ligne-selectionnee]="estSelectionnee(ligne)">
                  @if (selectionMultiple()) {
                    <td class="col-selection">
                      <input
                        type="checkbox"
                        [attr.aria-label]="'Sélectionner ' + cleDeLigne(ligne)"
                        [checked]="estSelectionnee(ligne)"
                        (change)="basculerSelection(ligne, $event)" />
                    </td>
                  }
                  @for (colonne of colonnes(); track colonne.cle) {
                    <td>
                      @if (lienColonne(ligne, colonne); as href) {
                        <a class="lien-cellule" [routerLink]="href">{{ valeur(ligne, colonne) }}</a>
                      } @else {
                        {{ valeur(ligne, colonne) }}
                      }
                    </td>
                  }
                  @if (actions().length > 0) {
                    <td class="actions">
                      @for (action of actionsLigne(ligne); track action.id) {
                        @if (action.href) {
                          <a
                            [routerLink]="action.href(ligne)"
                            [class]="'action action-' + (action.ton ?? 'secondaire')">
                            {{ action.libelle }}
                          </a>
                        } @else {
                          <button
                            type="button"
                            [class]="'action action-' + (action.ton ?? 'secondaire')"
                            (click)="executerAction(action, ligne)">
                            {{ action.libelle }}
                          </button>
                        }
                      }
                    </td>
                  }
                </tr>
              }
            }
          </tbody>

          @if (modeGroupe() && colonnesSomme().length > 0 && lignesFiltrees().length > 0) {
            <tfoot>
              <tr>
                <td [attr.colspan]="nombreColonnes()">
                  <span class="total-libelle">
                    Total général ({{ lignesFiltrees().length }} ligne{{ lignesFiltrees().length > 1 ? 's' : '' }})
                  </span>
                  @for (colonne of colonnesSomme(); track colonne.cle) {
                    <span class="groupe-somme">
                      {{ colonne.libelle }} : {{ formaterSomme(somme(totaux(), colonne.cle)) }}
                    </span>
                  }
                </td>
              </tr>
            </tfoot>
          }
        </table>
      </div>

      <nav class="pagination" aria-label="Pagination">
        <span>Page {{ page() }} / {{ nombrePages() }}</span>
        @if (tailles().length > 1) {
          <label class="taille-page">
            <span>Lignes par page</span>
            <select [value]="pageSize()" (change)="changerTaille($event)">
              @for (taille of tailles(); track taille) {
                <option [value]="taille" [selected]="taille === pageSize()">{{ taille }}</option>
              }
            </select>
          </label>
        }
        <div class="navigation">
          <button type="button" [disabled]="chargement() || page() <= 1" (click)="changerPage(-1)">
            Précédent
          </button>
          <button
            type="button"
            [disabled]="chargement() || page() >= nombrePages()"
            (click)="changerPage(1)">
            Suivant
          </button>
        </div>
      </nav>
    </div>
  `,
  styles: [`
    :host { display: block; }
    .table-scroll { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; }
    th, td { padding: .7rem; border-bottom: 1px solid #e2e8f0; text-align: left; vertical-align: top; }
    th { font-weight: 600; white-space: nowrap; }
    .entete-tri {
      display: inline-flex;
      align-items: center;
      gap: .35rem;
      padding: 0;
      border: 0;
      background: none;
      font: inherit;
      color: inherit;
      cursor: pointer;
    }
    .entete-tri.actif { color: #1d4ed8; }
    .indicateur { font-size: .75rem; color: #94a3b8; }
    .entete-tri.actif .indicateur { color: #1d4ed8; }
    .actions { display: flex; flex-wrap: wrap; gap: .6rem; }
    .action { text-decoration: none; color: #1d4ed8; }
    button.action { padding: 0; border: 0; background: transparent; font: inherit; cursor: pointer; }
    .lien-cellule { color: #1d4ed8; }
    .action-primaire { font-weight: 600; }
    .action-danger { color: #b91c1c; }
    .ligne-groupe td { background: #f1f5f9; border-top: 1px solid #cbd5e1; }
    .groupe-valeur { font-weight: 600; }
    .groupe-meta { margin-left: .6rem; color: #64748b; font-size: .85rem; }
    .groupe-somme { margin-left: .9rem; color: #334155; font-size: .85rem; white-space: nowrap; }
    .total-libelle { font-weight: 600; }
    tfoot td { background: #f8fafc; border-top: 1px solid #cbd5e1; font-weight: 500; }
    .etat-vide { text-align: center; color: #64748b; padding: 1.5rem .7rem; }
    .etat-chargement { margin: 0 0 .6rem; color: #64748b; font-size: .9rem; }
    .filtres-affichage {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      gap: .75rem;
      margin-bottom: .9rem;
      padding: .75rem;
      border: 1px solid #e2e8f0;
      border-radius: .45rem;
      background: #f8fafc;
    }
    .filtres-affichage label { display: grid; gap: .3rem; min-width: 12rem; flex: 1 1 12rem; }
    .filtres-affichage span { color: #475569; font-size: .85rem; }
    .filtres-affichage input {
      width: 100%;
      box-sizing: border-box;
      padding: .45rem .55rem;
      border: 1px solid #cbd5e1;
      border-radius: .35rem;
      background: #fff;
      font: inherit;
    }
    .bouton-secondaire {
      padding: .45rem .7rem;
      border: 1px solid #cbd5e1;
      border-radius: .35rem;
      background: #e2e8f0;
      color: #172033;
      font: inherit;
      cursor: pointer;
    }
    .filtres-info { color: #64748b; font-size: .85rem; }
    .col-selection { width: 2.2rem; text-align: center; }
    .col-selection input { cursor: pointer; }
    .ligne-selectionnee td { background: #eff6ff; }
    .etat-erreur {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: .75rem;
      margin-bottom: .9rem;
      padding: .65rem .9rem;
      border-radius: .4rem;
      background: #fee2e2;
      color: #991b1b;
    }
    .bouton-lien {
      padding: .3rem .6rem;
      border: 1px solid currentColor;
      border-radius: .35rem;
      background: transparent;
      color: inherit;
      font: inherit;
      cursor: pointer;
    }
    .pagination {
      display: flex;
      justify-content: flex-end;
      align-items: center;
      flex-wrap: wrap;
      gap: .9rem;
      padding-top: 1rem;
      color: #334155;
      font-size: .9rem;
    }
    .taille-page { display: inline-flex; align-items: center; gap: .4rem; }
    .taille-page select {
      padding: .3rem .4rem;
      border: 1px solid #cbd5e1;
      border-radius: .35rem;
      background: #fff;
      font: inherit;
    }
    .navigation { display: inline-flex; gap: .5rem; }
    .navigation button {
      padding: .4rem .75rem;
      border: 1px solid #cbd5e1;
      border-radius: .35rem;
      background: #fff;
      color: inherit;
      font: inherit;
      cursor: pointer;
    }
    .navigation button:disabled { opacity: .5; cursor: not-allowed; }
  `],
})
export class MoteurTableauComponent<T extends object> {
  readonly colonnes = input.required<readonly ColonneDefinition<T>[]>();
  readonly lignes = input.required<readonly T[]>();
  readonly actions = input<readonly ActionDefinition<T>[]>([]);
  readonly groupement = input<GroupementDefinition | undefined>(undefined);
  readonly tri = input<TriDefinition | null>(null);
  readonly triable = input(true);
  readonly cleLigne = input<string | null>(null);
  readonly chargement = input(false);
  readonly erreur = input('');
  readonly messageVide = input('Aucun résultat.');
  readonly page = input(1);
  readonly total = input(0);
  readonly pageSize = input(25);
  readonly tailles = input<readonly number[]>([25, 50, 100, 200]);
  readonly selectionMultiple = input(false);
  readonly filtresColonnes = input<readonly FiltreAffichageDefinition[]>([]);

  readonly triChange = output<TriDefinition>();
  readonly pageChange = output<number>();
  readonly tailleChange = output<number>();
  readonly reessayer = output<void>();
  readonly selectionChange = output<readonly T[]>();

  readonly filtres = signal<Record<string, string>>({});

  /** Réinitialise la sélection dès que la page de lignes change. */
  readonly selection = linkedSignal<readonly T[], ReadonlySet<string>>({
    source: () => this.lignes(),
    computation: () => new Set<string>(),
  });

  readonly lignesFiltrees = computed(() =>
    filtrerLignes(this.lignes(), this.filtres(), this.colonnes()),
  );

  readonly lignesTriees = computed(() =>
    trierLignes(this.lignesFiltrees(), this.tri()),
  );

  readonly lignesAffichees = computed(() => this.lignesTriees());

  readonly lignesSelectionnees = computed<readonly T[]>(() => {
    const selection = this.selection();
    if (selection.size === 0) {
      return [];
    }
    return this.lignesAffichees().filter((ligne) =>
      selection.has(this.cleDeLigne(ligne)),
    );
  });

  readonly modeGroupe = computed(
    () => (this.groupement()?.champs?.length ?? 0) > 0,
  );

  readonly groupes = computed(() => {
    const groupement = this.groupement();
    if (!groupement || groupement.champs.length === 0) {
      return [];
    }
    return grouperLignes(this.lignesTriees(), groupement);
  });

  readonly colonnesSomme = computed<readonly ColonneDefinition<T>[]>(() => {
    const noms = this.groupement()?.sommes ?? [];
    return noms.map(
      (nom) =>
        this.colonnes().find((colonne) => colonne.cle === nom) ?? {
          cle: nom,
          libelle: nom,
        },
    );
  });

  readonly totaux = computed(() =>
    totaliserColonnes(this.lignesFiltrees(), this.groupement()?.sommes),
  );

  readonly nombrePages = computed(() =>
    nombrePages({ pageSize: this.pageSize(), total: this.total() }),
  );

  readonly nombreColonnes = computed(
    () =>
      this.colonnes().length +
      (this.actions().length > 0 ? 1 : 0) +
      (this.selectionMultiple() ? 1 : 0),
  );

  readonly aDesFiltresActifs = computed(() =>
    Object.values(this.filtres()).some((valeur) => valeur.trim() !== ''),
  );

  readonly messageVideEffectif = computed(() =>
    this.lignes().length > 0 && this.aDesFiltresActifs()
      ? 'Aucune ligne ne correspond aux filtres d’affichage.'
      : this.messageVide(),
  );

  readonly toutesSelectionnees = computed(() => {
    const lignes = this.lignesAffichees();
    const selection = this.selection();
    return lignes.length > 0 && lignes.every((ligne) => selection.has(this.cleDeLigne(ligne)));
  });

  readonly selectionPartielle = computed(() => {
    const selection = this.selection();
    return selection.size > 0 && !this.toutesSelectionnees();
  });

  valeur(ligne: T, colonne: ColonneDefinition<T>): string {
    return valeurAffichee(ligne, colonne);
  }

  actionsLigne(ligne: T): readonly ActionDefinition<T>[] {
    return this.actions().filter((action) => actionEstVisible(action, ligne));
  }

  lienColonne(ligne: T, colonne: ColonneDefinition<T>): string | null {
    return colonne.href ? colonne.href(ligne) : null;
  }

  executerAction(action: ActionDefinition<T>, ligne: T): void {
    void action.executer?.(ligne);
  }

  estTriable(colonne: ColonneDefinition<T>): boolean {
    return this.triable() && colonne.triable !== false;
  }

  ariaTri(cle: string): 'ascending' | 'descending' | 'none' {
    const tri = this.tri();
    if (!tri || tri.colonne !== cle) {
      return 'none';
    }
    return tri.direction === 'asc' ? 'ascending' : 'descending';
  }

  indicateurTri(cle: string): string {
    const tri = this.tri();
    if (!tri || tri.colonne !== cle) {
      return '↕';
    }
    return tri.direction === 'asc' ? '↑' : '↓';
  }

  basculerTri(colonne: string): void {
    const courant = this.tri();
    const direction: SensTri =
      courant && courant.colonne === colonne && courant.direction === 'asc'
        ? 'desc'
        : 'asc';
    this.triChange.emit({ colonne, direction });
  }

  somme(valeurs: Readonly<Record<string, number>>, cle: string): number {
    return valeurs[cle] ?? 0;
  }

  formaterSomme(valeur: number): string {
    return FORMAT_NOMBRE.format(valeur);
  }

  cle(ligne: T, index: number): unknown {
    const cle = this.cleLigne();
    return cle ? (ligne as Record<string, unknown>)[cle] : index;
  }

  cleDeLigne(ligne: T): string {
    const cle = this.cleLigne();
    if (cle) {
      return String((ligne as Record<string, unknown>)[cle] ?? '');
    }
    return String(this.lignes().indexOf(ligne));
  }

  estSelectionnee(ligne: T): boolean {
    return this.selection().has(this.cleDeLigne(ligne));
  }

  basculerSelection(ligne: T, event: Event): void {
    const coche = (event.target as HTMLInputElement | null)?.checked ?? false;
    const cle = this.cleDeLigne(ligne);
    const suivante = new Set(this.selection());
    if (coche) {
      suivante.add(cle);
    } else {
      suivante.delete(cle);
    }
    this.majSelection(suivante);
  }

  basculerTout(event: Event): void {
    const coche = (event.target as HTMLInputElement | null)?.checked ?? false;
    const suivante = coche
      ? new Set(this.lignesAffichees().map((ligne) => this.cleDeLigne(ligne)))
      : new Set<string>();
    this.majSelection(suivante);
  }

  groupeEntierementSelectionne(groupe: GroupeLigne<T>): boolean {
    const selection = this.selection();
    return (
      groupe.lignes.length > 0 &&
      groupe.lignes.every((ligne) => selection.has(this.cleDeLigne(ligne)))
    );
  }

  groupePartiellementSelectionne(groupe: GroupeLigne<T>): boolean {
    const selection = this.selection();
    return (
      groupe.lignes.some((ligne) => selection.has(this.cleDeLigne(ligne))) &&
      !this.groupeEntierementSelectionne(groupe)
    );
  }

  basculerSelectionGroupe(groupe: GroupeLigne<T>, event: Event): void {
    const coche = (event.target as HTMLInputElement | null)?.checked ?? false;
    const suivante = new Set(this.selection());
    for (const ligne of groupe.lignes) {
      const cle = this.cleDeLigne(ligne);
      if (coche) {
        suivante.add(cle);
      } else {
        suivante.delete(cle);
      }
    }
    this.majSelection(suivante);
  }

  effacerSelection(): void {
    if (this.selection().size === 0) {
      return;
    }
    this.majSelection(new Set<string>());
  }

  libelleFiltre(filtre: FiltreAffichageDefinition): string {
    if (filtre.libelle) {
      return filtre.libelle;
    }
    const colonne = this.colonnes().find((candidate) => candidate.cle === filtre.colonne);
    return `Filtrer ${colonne?.libelle ?? filtre.colonne}`;
  }

  valeurFiltre(colonne: string): string {
    return this.filtres()[colonne] ?? '';
  }

  majFiltre(colonne: string, event: Event): void {
    const valeur = (event.target as HTMLInputElement | null)?.value ?? '';
    this.filtres.update((filtres) => ({ ...filtres, [colonne]: valeur }));
    this.effacerSelection();
  }

  effacerFiltres(): void {
    this.filtres.set({});
    this.effacerSelection();
  }

  private majSelection(selection: ReadonlySet<string>): void {
    this.selection.set(selection);
    this.selectionChange.emit(this.lignesSelectionnees());
  }

  changerPage(delta: number): void {
    const cible = this.page() + delta;
    if (cible < 1 || cible > this.nombrePages()) {
      return;
    }
    this.pageChange.emit(cible);
  }

  changerTaille(event: Event): void {
    const cible = event.target as HTMLSelectElement | null;
    const taille = Number(cible?.value);
    if (!Number.isFinite(taille) || taille <= 0 || taille === this.pageSize()) {
      return;
    }
    this.tailleChange.emit(taille);
  }
}
