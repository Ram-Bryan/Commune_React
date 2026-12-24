import { Component, OnInit, computed, input, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  BorneIntervalle,
  champEstVisible,
  cleCritereIntervalle,
  creerContexte,
  demandePage,
  messageErreur,
  pageVide,
  totaliserColonnes,
} from '../engine';
import type {
  ActionGroupeeDefinition,
  ChampDefinition,
  ColonneDefinition,
  DefinitionListe,
  OptionChamp,
  ResultatPage,
  TriDefinition,
} from '../modeles';
import { MoteurTableauComponent } from './moteur-tableau.component';

interface CritereRendu {
  definition: ChampDefinition;
  obligatoire: boolean;
  options: readonly OptionChamp[];
  optionsEnChargement: boolean;
  optionsErreur: string;
}

interface RecapitulatifRendu {
  titre: string;
  nombre: number;
  sommes: readonly { cle: string; libelle: string; valeur: number }[];
}

/**
 * Liste déclarative du moteur d'affichage : critères de recherche, tableau
 * (`apj-moteur-tableau`), tri, pagination, actions conditionnelles,
 * groupements/sommes, filtres d'affichage et actions groupées sur sélection.
 */
@Component({
  selector: 'apj-moteur-liste',
  standalone: true,
  imports: [MoteurTableauComponent, RouterLink],
  template: `
    <main class="page-shell">
      <header class="page-heading">
        <div>
          <p class="eyebrow">{{ definition().rubrique ?? 'Registres' }}</p>
          <h1>{{ definition().titre }}</h1>
          @if (definition().description) {
            <p class="description">{{ definition().description }}</p>
          }
        </div>
        @if (definition().creerHref) {
          <a class="create-link" [routerLink]="definition().creerHref">
            {{ definition().creerLibelle ?? 'Nouvelle entrée' }}
          </a>
        }
      </header>

      @if (criteresDefinis()) {
        <section class="page-card" aria-labelledby="recherche-title">
          <h2 id="recherche-title">Recherche</h2>
          <form class="moteur-recherche" (submit)="rechercher(); $event.preventDefault()">
            @for (critere of criteresVisibles(); track critere.definition.nom) {
              @if (critere.definition.intervalle) {
                <fieldset class="critere-intervalle">
                  <legend class="moteur-libelle">{{ critere.definition.libelle }}</legend>
                  <div class="bornes">
                    <input
                      [type]="typeCritere(critere.definition)"
                      [attr.aria-label]="critere.definition.libelle + ' (min)'"
                      placeholder="Min"
                      [attr.min]="critere.definition.min ?? null"
                      [attr.max]="critere.definition.max ?? null"
                      [attr.step]="critere.definition.type === 'number' ? 'any' : null"
                      [value]="valeurCritereBorne(critere.definition.nom, 'min')"
                      (input)="majCritereBorne(critere.definition.nom, 'min', $event)" />
                    <input
                      [type]="typeCritere(critere.definition)"
                      [attr.aria-label]="critere.definition.libelle + ' (max)'"
                      placeholder="Max"
                      [attr.min]="critere.definition.min ?? null"
                      [attr.max]="critere.definition.max ?? null"
                      [attr.step]="critere.definition.type === 'number' ? 'any' : null"
                      [value]="valeurCritereBorne(critere.definition.nom, 'max')"
                      (input)="majCritereBorne(critere.definition.nom, 'max', $event)" />
                  </div>
                </fieldset>
              } @else {
                <label>
                  <span class="moteur-libelle">
                    {{ critere.definition.libelle }}
                    @if (critere.obligatoire) { <span class="requis">*</span> }
                  </span>
                  @if (critere.definition.type === 'select') {
                    <select
                      [value]="valeurCritere(critere.definition.nom)"
                      [disabled]="critere.optionsEnChargement"
                      (change)="majCritere(critere.definition.nom, $event)">
                      <option value="">Sélectionner…</option>
                      @for (option of critere.options; track option.value) {
                        <option [value]="option.value">{{ option.label }}</option>
                      }
                    </select>
                  } @else {
                    <input
                      [type]="typeCritere(critere.definition)"
                      [value]="valeurCritere(critere.definition.nom)"
                      [placeholder]="critere.definition.placeholder ?? ''"
                      [attr.min]="critere.definition.min ?? null"
                      [attr.max]="critere.definition.max ?? null"
                      [attr.step]="critere.definition.type === 'number' ? 'any' : null"
                      (input)="majCritere(critere.definition.nom, $event)" />
                  }
                  @if (critere.optionsEnChargement) {
                    <span class="aide" role="status">Chargement des options…</span>
                  }
                  @if (critere.optionsErreur) {
                    <span class="erreur-champ" role="alert">{{ critere.optionsErreur }}</span>
                  }
                </label>
              }
            }
            <div class="form-actions">
              <button type="submit" [disabled]="chargement()">Rechercher</button>
              @if (aDesCriteres()) {
                <button type="button" class="secondaire" (click)="reinitialiser()">
                  Réinitialiser
                </button>
              }
            </div>
          </form>
        </section>
      }

      @if (recapitulatif(); as recap) {
        <section class="page-card recap" aria-labelledby="recap-title">
          <h2 id="recap-title">{{ recap.titre }}</h2>
          <p class="recap-ligne">
            <span class="recap-total">Total</span>
            <span>Nombre : {{ recap.nombre }}</span>
            @for (somme of recap.sommes; track somme.cle) {
              <span>{{ somme.libelle }} : {{ formaterNombre(somme.valeur) }}</span>
            }
          </p>
        </section>
      }

      <section class="page-card" aria-labelledby="resultats-title">
        <h2 id="resultats-title">
          Résultats <span class="count">({{ page().total }})</span>
        </h2>

        @if (definition().colonnesSelection) {
          <details class="selecteur-colonnes">
            <summary>
              Colonnes affichées ({{ colonnesVisibles().length }} / {{ definition().colonnes.length }})
            </summary>
            <div class="liste-colonnes">
              @for (colonne of definition().colonnes; track colonne.cle) {
                <label>
                  <input
                    type="checkbox"
                    [checked]="estColonneVisible(colonne.cle)"
                    [disabled]="
                      colonneEstObligatoire(colonne.cle) ||
                      (estColonneVisible(colonne.cle) && colonnesVisibles().length === 1)
                    "
                    (change)="basculerColonne(colonne.cle, $event)" />
                  {{ colonne.libelle }}
                </label>
              }
            </div>
          </details>
        }

        @if (selectionActivee()) {
          <div class="zone-selection">
            @if (selection().length > 0) {
              <div class="barre-selection" role="region" aria-label="Actions sur la sélection">
                <span class="selection-compte">
                  {{ selection().length }} ligne{{ selection().length > 1 ? 's' : '' }}
                  sélectionnée{{ selection().length > 1 ? 's' : '' }}
                </span>
                @for (action of actionsGroupeesVisibles(); track action.id) {
                  <button
                    type="button"
                    [class]="'action-groupee action-' + (action.ton ?? 'secondaire')"
                    [disabled]="actionGroupeeEnCours() !== null"
                    (click)="executerActionGroupee(action)">
                    {{ actionGroupeeEnCours() === action.id ? 'Traitement…' : action.libelle }}
                  </button>
                }
                <button
                  type="button"
                  class="secondaire"
                  [disabled]="actionGroupeeEnCours() !== null"
                  (click)="effacerSelection()">
                  Tout désélectionner
                </button>
              </div>
            }
            @if (erreurActionGroupee()) {
              <p class="erreur-action" role="alert">{{ erreurActionGroupee() }}</p>
            }
          </div>
        }

        <apj-moteur-tableau
          [colonnes]="colonnesVisibles()"
          [lignes]="page().rows"
          [actions]="definition().actions ?? []"
          [groupement]="definition().groupement"
          [tri]="tri()"
          [cleLigne]="definition().cleLigne ?? null"
          [selectionMultiple]="selectionActivee()"
          [filtresColonnes]="filtresAffichage()"
          [chargement]="chargement()"
          [erreur]="erreur()"
          [messageVide]="definition().messageVide ?? 'Aucun résultat.'"
          [page]="page().page"
          [total]="page().total"
          [pageSize]="taillePage()"
          [tailles]="taillesPage()"
          (triChange)="changerTri($event)"
          (pageChange)="changerPage($event)"
          (tailleChange)="changerTaille($event)"
          (reessayer)="reessayer()"
          (selectionChange)="selection.set($event)" />
      </section>
    </main>
  `,
  styles: [`
    .page-shell { max-width: 72rem; margin: 0 auto; padding: 2rem 1.25rem; color: #172033; }
    .page-heading { display: flex; justify-content: space-between; align-items: center; gap: 1rem; margin-bottom: 1.5rem; }
    .eyebrow { margin: 0 0 .35rem; color: #64748b; font-size: .8rem; text-transform: uppercase; letter-spacing: .08em; }
    h1 { margin: 0; font-size: 1.8rem; }
    .description { margin: .45rem 0 0; color: #64748b; }
    .page-card { margin: 1rem 0; padding: 1.25rem; border: 1px solid #e2e8f0; border-radius: .65rem; background: #fff; }
    h2 { margin: 0 0 1rem; font-size: 1.1rem; }
    .count { color: #64748b; font-weight: 400; }
    .create-link { padding: .65rem .9rem; border-radius: .4rem; background: #1d4ed8; color: #fff; text-decoration: none; white-space: nowrap; }
    .moteur-recherche { display: flex; flex-wrap: wrap; align-items: flex-end; gap: .9rem; }
    .moteur-recherche label { display: grid; gap: .35rem; min-width: 14rem; flex: 1 1 14rem; }
    .critere-intervalle { display: grid; gap: .35rem; min-width: 14rem; flex: 1 1 14rem; margin: 0; padding: 0; border: 0; }
    .bornes { display: flex; gap: .5rem; }
    .bornes input { min-width: 0; }
    .moteur-libelle { font-size: .9rem; color: #334155; }
    .recap-ligne { display: flex; flex-wrap: wrap; gap: 1rem; margin: 0; }
    .recap-total { font-weight: 600; }
    .selecteur-colonnes { margin-bottom: .9rem; font-size: .9rem; color: #334155; }
    .selecteur-colonnes summary { cursor: pointer; }
    .liste-colonnes { display: flex; flex-wrap: wrap; gap: .75rem; margin-top: .5rem; }
    .liste-colonnes label { display: inline-flex; align-items: center; gap: .35rem; }
    .liste-colonnes input { width: auto; }
    input, select { width: 100%; box-sizing: border-box; font: inherit; padding: .6rem; border: 1px solid #cbd5e1; border-radius: .4rem; background: #fff; }
    .requis { color: #b91c1c; }
    .aide { color: #64748b; font-size: .8rem; }
    .erreur-champ { color: #991b1b; font-size: .8rem; }
    .form-actions { display: flex; gap: .6rem; }
    button { font: inherit; padding: .6rem .9rem; border: 0; border-radius: .4rem; cursor: pointer; background: #1d4ed8; color: #fff; }
    button:disabled { opacity: .6; cursor: not-allowed; }
    .secondaire { background: #e2e8f0; color: #172033; }
    .zone-selection { display: grid; gap: .5rem; margin-bottom: .9rem; }
    .barre-selection {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: .6rem;
      padding: .65rem .8rem;
      border: 1px solid #bfdbfe;
      border-radius: .45rem;
      background: #eff6ff;
      color: #1e3a8a;
    }
    .selection-compte { font-weight: 600; }
    .action-groupee.action-danger { background: #b91c1c; color: #fff; }
    .action-groupee.action-secondaire { background: #e2e8f0; color: #172033; }
    .erreur-action {
      margin: 0;
      padding: .55rem .75rem;
      border-radius: .4rem;
      background: #fee2e2;
      color: #991b1b;
    }
  `],
})
export class MoteurListeComponent<T extends object> implements OnInit {
  readonly definition = input.required<DefinitionListe<T>>();

  readonly page = signal<ResultatPage<T>>(pageVide<T>());
  readonly criteres = signal<Record<string, string>>({});
  readonly chargement = signal(false);
  readonly erreur = signal('');
  readonly tri = signal<TriDefinition | null>(null);
  readonly taillePage = signal(25);
  readonly selection = signal<readonly T[]>([]);
  readonly actionGroupeeEnCours = signal<string | null>(null);
  readonly erreurActionGroupee = signal('');
  readonly colonnesSelectionnees = signal<ReadonlySet<string> | null>(null);

  private readonly tableau = viewChild(MoteurTableauComponent);

  readonly criteresDefinis = computed(() => (this.definition().criteres?.length ?? 0) > 0);

  readonly selectionActivee = computed(() => this.definition().selection !== undefined);

  readonly filtresAffichage = computed(() => this.definition().filtresAffichage ?? []);

  readonly colonnesVisibles = computed<readonly ColonneDefinition<T>[]>(() => {
    const colonnes = this.definition().colonnes;
    const selection = this.colonnesSelectionnees();
    if (!selection || !this.definition().colonnesSelection) {
      return colonnes;
    }
    const visibles = colonnes.filter((colonne) => selection.has(colonne.cle));
    return visibles.length > 0 ? visibles : colonnes;
  });

  readonly recapitulatif = computed<RecapitulatifRendu | null>(() => {
    const recap = this.definition().recapitulatif;
    if (!recap) {
      return null;
    }
    const page = this.page();
    const cles = recap.sommes ?? [];
    const totaux = page.totaux ?? totaliserColonnes(page.rows, cles);
    return {
      titre: recap.titre ?? 'Récapitulation',
      nombre: page.total,
      sommes: cles.map((cle) => ({
        cle,
        libelle: recap.libelles?.[cle] ?? cle,
        valeur: totaux[cle] ?? 0,
      })),
    };
  });

  readonly actionsGroupeesVisibles = computed<readonly ActionGroupeeDefinition<T>[]>(() => {
    const lignes = this.selection();
    if (lignes.length === 0) {
      return [];
    }
    return (this.definition().selection?.actions ?? []).filter(
      (action) => !action.visibleSi || action.visibleSi(lignes),
    );
  });

  readonly optionsDynamiques = signal<Record<string, readonly OptionChamp[]>>({});
  readonly chargementOptions = signal<Record<string, boolean>>({});
  readonly erreurOptions = signal<Record<string, string>>({});

  readonly criteresVisibles = computed<CritereRendu[]>(() => {
    const contexte = creerContexte(this.criteres(), 'consultation');
    return (this.definition().criteres ?? [])
      .filter((critere) => champEstVisible(critere, contexte))
      .map((critere) => {
        const nom = critere.nom;
        return {
          definition: critere,
          obligatoire: critere.requis ?? false,
          options: this.optionsDynamiques()[nom] ?? critere.options ?? [],
          optionsEnChargement: this.chargementOptions()[nom] === true,
          optionsErreur: this.erreurOptions()[nom] ?? '',
        };
      });
  });

  readonly aDesCriteres = computed(() =>
    Object.values(this.criteres()).some((valeur) => valeur.trim() !== ''),
  );

  readonly taillesPage = computed<readonly number[]>(() => {
    const pagination = this.definition().pagination;
    if (pagination?.tailles?.length) {
      return pagination.tailles;
    }
    const taille = pagination?.taille ?? 25;
    return taille === 25 ? [25, 50, 100, 200] : [taille];
  });

  private numeroRequete = 0;
  private readonly sequencesOptions = new Map<string, number>();

  ngOnInit(): void {
    const definition = this.definition();
    this.taillePage.set(definition.pagination?.taille ?? 25);
    this.tri.set(definition.triInitial ?? null);
    this.page.set(pageVide<T>(this.taillePage()));
    if (definition.colonnesSelection) {
      const toutes = definition.colonnes.map((colonne) => colonne.cle);
      const initiales = definition.colonnesSelection.initiales;
      const choisies = new Set<string>(
        initiales?.length
          ? initiales.filter((cle) => toutes.includes(cle))
          : toutes,
      );
      for (const cle of definition.colonnesSelection.obligatoires ?? []) {
        if (toutes.includes(cle)) {
          choisies.add(cle);
        }
      }
      if (choisies.size === 0 && toutes.length > 0) {
        choisies.add(toutes[0]);
      }
      this.colonnesSelectionnees.set(choisies);
    }
    for (const critere of definition.criteres ?? []) {
      if (critere.optionsSource) {
        void this.chargerOptionsCritere(critere);
      }
    }
    void this.chargerPage(1, {});
  }

  typeCritere(critere: ChampDefinition): string {
    switch (critere.type) {
      case 'number':
      case 'date':
      case 'email':
        return critere.type;
      default:
        return 'text';
    }
  }

  valeurCritere(nom: string): string {
    return this.criteres()[nom] ?? '';
  }

  valeurCritereBorne(nom: string, borne: BorneIntervalle): string {
    return this.criteres()[cleCritereIntervalle(nom, borne)] ?? '';
  }

  majCritere(nom: string, event: Event): void {
    const cible = event.target as HTMLInputElement | HTMLSelectElement | null;
    this.criteres.update((criteres) => ({ ...criteres, [nom]: cible?.value ?? '' }));
    this.rechargerOptionsDependantes(nom);
  }

  majCritereBorne(nom: string, borne: BorneIntervalle, event: Event): void {
    const cle = cleCritereIntervalle(nom, borne);
    const cible = event.target as HTMLInputElement | null;
    this.criteres.update((criteres) => ({ ...criteres, [cle]: cible?.value ?? '' }));
    this.rechargerOptionsDependantes(nom);
    this.rechargerOptionsDependantes(cle);
  }

  estColonneVisible(cle: string): boolean {
    const selection = this.colonnesSelectionnees();
    return !selection || selection.has(cle);
  }

  colonneEstObligatoire(cle: string): boolean {
    return this.definition().colonnesSelection?.obligatoires?.includes(cle) ?? false;
  }

  basculerColonne(cle: string, event: Event): void {
    if (this.colonneEstObligatoire(cle)) {
      return;
    }
    const coche = (event.target as HTMLInputElement | null)?.checked ?? false;
    this.colonnesSelectionnees.update((courante) => {
      const suivante = new Set(
        courante ?? this.definition().colonnes.map((colonne) => colonne.cle),
      );
      if (coche) {
        suivante.add(cle);
      } else {
        suivante.delete(cle);
      }
      return suivante.size === 0 ? courante : suivante;
    });
  }

  formaterNombre(valeur: number): string {
    return valeur.toLocaleString('fr-FR', { maximumFractionDigits: 2 });
  }

  private rechargerOptionsDependantes(nom: string): void {
    for (const critere of this.definition().criteres ?? []) {
      if (critere.optionsSource && critere.dependDe?.includes(nom)) {
        void this.chargerOptionsCritere(critere);
      }
    }
  }

  rechercher(): void {
    const criteresNettoyes: Record<string, string> = {};
    for (const [nom, valeur] of Object.entries(this.criteres())) {
      if (valeur.trim() !== '') {
        criteresNettoyes[nom] = valeur;
      }
    }
    this.criteres.set(criteresNettoyes);
    void this.chargerPage(1, criteresNettoyes);
  }

  reinitialiser(): void {
    this.criteres.set({});
    void this.chargerPage(1, {});
  }

  changerPage(page: number): void {
    void this.chargerPage(page, this.criteresActifs());
  }

  changerTaille(taille: number): void {
    this.taillePage.set(taille);
    void this.chargerPage(1, this.criteresActifs());
  }

  changerTri(tri: TriDefinition): void {
    this.tri.set(tri);
    if (this.definition().triServeur) {
      void this.chargerPage(1, this.criteresActifs());
    }
  }

  reessayer(): void {
    void this.chargerPage(this.page().page, this.criteresActifs());
  }

  /** Recharge la page courante avec les critères actifs (après une popup, etc.). */
  rafraichir(): void {
    this.erreurActionGroupee.set('');
    void this.chargerPage(this.page().page, this.criteresActifs());
  }

  effacerSelection(): void {
    this.tableau()?.effacerSelection();
    this.selection.set([]);
    this.erreurActionGroupee.set('');
  }

  async executerActionGroupee(action: ActionGroupeeDefinition<T>): Promise<void> {
    const lignes = [...this.selection()];
    if (lignes.length === 0 || this.actionGroupeeEnCours() !== null) {
      return;
    }
    if (action.visibleSi && !action.visibleSi(lignes)) {
      return;
    }
    const confirmation =
      typeof action.confirmation === 'function'
        ? action.confirmation(lignes)
        : action.confirmation;
    if (confirmation && !window.confirm(confirmation)) {
      return;
    }

    this.actionGroupeeEnCours.set(action.id);
    this.erreurActionGroupee.set('');
    try {
      await action.executer(lignes);
      this.tableau()?.effacerSelection();
      this.selection.set([]);
      await this.chargerPage(this.page().page, this.criteresActifs());
      if (this.page().rows.length === 0 && this.page().page > 1) {
        const dernierePage = Math.max(
          1,
          Math.ceil(this.page().total / Math.max(1, this.taillePage())),
        );
        await this.chargerPage(Math.min(this.page().page - 1, dernierePage), this.criteresActifs());
      }
    } catch (error: unknown) {
      this.erreurActionGroupee.set(
        messageErreur(error, 'L’action sur la sélection a échoué.'),
      );
    } finally {
      this.actionGroupeeEnCours.set(null);
    }
  }

  private async chargerOptionsCritere(critere: ChampDefinition): Promise<void> {
    const source = critere.optionsSource;
    if (!source) {
      return;
    }
    const nom = critere.nom;
    const requete = (this.sequencesOptions.get(nom) ?? 0) + 1;
    this.sequencesOptions.set(nom, requete);
    this.chargementOptions.update((etats) => ({ ...etats, [nom]: true }));
    this.erreurOptions.update((erreurs) => {
      const suivantes = { ...erreurs };
      delete suivantes[nom];
      return suivantes;
    });
    try {
      const options = await source(creerContexte(this.criteres(), 'consultation'));
      if (this.sequencesOptions.get(nom) !== requete) {
        return;
      }
      this.optionsDynamiques.update((toutes) => ({ ...toutes, [nom]: options }));
    } catch (error: unknown) {
      if (this.sequencesOptions.get(nom) !== requete) {
        return;
      }
      this.erreurOptions.update((erreurs) => ({
        ...erreurs,
        [nom]: messageErreur(error, 'Impossible de charger les options.'),
      }));
    } finally {
      if (this.sequencesOptions.get(nom) === requete) {
        this.chargementOptions.update((etats) => ({ ...etats, [nom]: false }));
      }
    }
  }

  private criteresActifs(): Record<string, string> {
    const actifs: Record<string, string> = {};
    for (const [nom, valeur] of Object.entries(this.criteres())) {
      if (valeur.trim() !== '') {
        actifs[nom] = valeur;
      }
    }
    return actifs;
  }

  private async chargerPage(page: number, criteres: Record<string, string>): Promise<void> {
    const source = this.definition().source;
    if (!source.rechercher) {
      this.erreur.set('Source de recherche non configurée pour cet écran.');
      return;
    }

    const requete = ++this.numeroRequete;
    this.chargement.set(true);
    this.erreur.set('');
    try {
      const resultat = await source.rechercher(
        criteres,
        demandePage(page, this.taillePage(), this.tri() ?? undefined),
      );
      if (requete !== this.numeroRequete) {
        return;
      }
      this.page.set(resultat);
      this.selection.set([]);
    } catch (error: unknown) {
      if (requete !== this.numeroRequete) {
        return;
      }
      this.erreur.set(messageErreur(error, 'Impossible de charger les données.'));
    } finally {
      if (requete === this.numeroRequete) {
        this.chargement.set(false);
      }
    }
  }
}
