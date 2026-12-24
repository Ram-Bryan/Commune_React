import { Component, computed, effect, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  ChampFicheRendu,
  actionEstVisible,
  champsDeFiche,
  messageErreur,
  valeurAffichee,
} from '../engine';
import type {
  ActionDefinition,
  ColonneDefinition,
  DefinitionConsultationMultiple,
  SectionFiche,
  TableEnfantDefinition,
} from '../modeles';

interface SectionFicheRendue {
  id: string;
  titre?: string;
  description?: string;
  champs: ChampFicheRendu[];
}

interface EtatTableEnfant {
  chargement: boolean;
  erreur: string;
  lignes: readonly Record<string, unknown>[];
  total: number;
}

interface TableEnfantRendue<T extends object> {
  definition: TableEnfantDefinition<T>;
  chargement: boolean;
  erreur: string;
  lignes: readonly Record<string, unknown>[];
  total: number;
}

const ETAT_TABLE_INITIAL: EtatTableEnfant = {
  chargement: true,
  erreur: '',
  lignes: [],
  total: 0,
};

/**
 * Consultation multi-tables (`PageConsulteMultiple`) : affiche l'enregistrement
 * parent (champs, sections et liens de consultation) puis une ou plusieurs
 * tables liées chargées à partir de critères dérivés du parent.
 */
@Component({
  selector: 'apj-moteur-consulte-multiple',
  standalone: true,
  imports: [RouterLink],
  template: `
    @if (erreur()) {
      <p class="moteur-erreur" role="alert">{{ erreur() }}</p>
    }
    @if (chargement()) {
      <p class="moteur-chargement" role="status">Chargement…</p>
    } @else if (donnee()) {
      <main class="page-shell">
        <header class="page-heading">
          <div>
            <p class="eyebrow">{{ definition().rubrique ?? 'Registres' }}</p>
            <h1>{{ titre() }}</h1>
            @if (definition().description) {
              <p class="description">{{ definition().description }}</p>
            }
          </div>
        </header>

        @for (section of sectionsFiche(); track section.id) {
          <section class="page-card">
            @if (section.titre) {
              <h2>{{ section.titre }}</h2>
            }
            @if (section.description) {
              <p class="section-description">{{ section.description }}</p>
            }
            <dl class="fiche-grid">
              @for (champ of section.champs; track champ.label) {
                <div>
                  <dt>{{ champ.label }}</dt>
                  <dd>
                    @if (champ.href) {
                      <a [routerLink]="champ.href">{{ afficherValeur(champ.value) }}</a>
                    } @else {
                      {{ afficherValeur(champ.value) }}
                    }
                  </dd>
                </div>
              }
            </dl>
          </section>
        }

        @for (table of tablesRendues(); track table.definition.id) {
          <section class="page-card" [attr.aria-labelledby]="'table-' + table.definition.id">
            <h2 [id]="'table-' + table.definition.id">
              {{ table.definition.titre }}
              <span class="count">({{ table.total }})</span>
            </h2>
            @if (table.definition.description) {
              <p class="section-description">{{ table.definition.description }}</p>
            }

            @if (table.erreur) {
              <div class="etat-erreur" role="alert">
                <span>{{ table.erreur }}</span>
                <button type="button" (click)="rechargerTable(table.definition.id)">
                  Réessayer
                </button>
              </div>
            } @else if (table.chargement) {
              <p class="etat-chargement" role="status">Chargement…</p>
            } @else if (table.lignes.length === 0) {
              <p class="etat-vide">
                {{ table.definition.messageVide ?? 'Aucun élément lié.' }}
              </p>
            } @else {
              <div class="table-scroll">
                <table>
                  <thead>
                    <tr>
                      @for (colonne of table.definition.colonnes; track colonne.cle) {
                        <th scope="col">{{ colonne.libelle }}</th>
                      }
                      @if (aDesActions(table.definition)) {
                        <th scope="col">Actions</th>
                      }
                    </tr>
                  </thead>
                  <tbody>
                    @for (ligne of table.lignes; track $index) {
                      <tr>
                        @for (colonne of table.definition.colonnes; track colonne.cle) {
                          <td>
                            @if (lienColonne(ligne, colonne); as href) {
                              <a class="lien-cellule" [routerLink]="href">
                                {{ valeur(ligne, colonne) }}
                              </a>
                            } @else {
                              {{ valeur(ligne, colonne) }}
                            }
                          </td>
                        }
                        @if (aDesActions(table.definition)) {
                          <td class="actions">
                            @for (action of actionsLigne(table.definition, ligne); track action.id) {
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
                  </tbody>
                </table>
              </div>
            }
          </section>
        }
      </main>
    }
  `,
  styles: [`
    :host { display: block; }
    .moteur-erreur {
      max-width: 72rem;
      margin: 0 auto 1rem;
      padding: .75rem 1rem;
      border-radius: .4rem;
      background: #fee2e2;
      color: #991b1b;
    }
    .moteur-chargement { max-width: 72rem; margin: 0 auto; padding: 2rem 1.25rem; color: #64748b; }
    .page-shell { max-width: 72rem; margin: 0 auto; padding: 2rem 1.25rem; color: #172033; }
    .page-heading { margin-bottom: 1.5rem; }
    .eyebrow { margin: 0 0 .35rem; color: #64748b; text-transform: uppercase; font-size: .8rem; letter-spacing: .08em; }
    h1 { margin: 0; font-size: 1.8rem; }
    .description { margin: .45rem 0 0; color: #64748b; }
    .page-card { margin: 1rem 0; padding: 1.25rem; border: 1px solid #e2e8f0; border-radius: .65rem; background: #fff; }
    .page-card h2 { margin: 0 0 .75rem; font-size: 1.05rem; }
    .count { color: #64748b; font-weight: 400; }
    .section-description { margin: 0 0 .75rem; color: #64748b; font-size: .9rem; }
    .fiche-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr)); gap: .85rem; margin: 0; }
    dt { color: #64748b; font-size: .85rem; }
    dd { margin: .2rem 0 0; font-weight: 600; overflow-wrap: anywhere; }
    dd a, .lien-cellule { color: #1d4ed8; }
    .table-scroll { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; }
    th, td { padding: .7rem; border-bottom: 1px solid #e2e8f0; text-align: left; vertical-align: top; }
    th { font-weight: 600; white-space: nowrap; }
    .actions { display: flex; flex-wrap: wrap; gap: .6rem; }
    .action { text-decoration: none; color: #1d4ed8; }
    button.action { padding: 0; border: 0; background: transparent; font: inherit; cursor: pointer; }
    .action-primaire { font-weight: 600; }
    .action-danger { color: #b91c1c; }
    .etat-vide { margin: 0; color: #64748b; }
    .etat-chargement { margin: 0; color: #64748b; font-size: .9rem; }
    .etat-erreur {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: .75rem;
      padding: .65rem .9rem;
      border-radius: .4rem;
      background: #fee2e2;
      color: #991b1b;
    }
    .etat-erreur button {
      padding: .35rem .65rem;
      border: 1px solid currentColor;
      border-radius: .35rem;
      background: transparent;
      color: inherit;
      font: inherit;
      cursor: pointer;
    }
  `],
})
export class MoteurConsulteMultipleComponent<T extends object> {
  readonly definition = input.required<DefinitionConsultationMultiple<T>>();
  readonly id = input.required<string>();

  readonly donnee = signal<T | null>(null);
  readonly chargement = signal(false);
  readonly erreur = signal('');
  readonly etatsTables = signal<Record<string, EtatTableEnfant>>({});

  private sequence = 0;

  constructor() {
    effect(() => {
      const definition = this.definition();
      const id = this.id();
      void this.charger(definition, id);
    });
  }

  readonly titre = computed(() => {
    const definition = this.definition();
    if (typeof definition.titre === 'function') {
      const donnee = this.donnee();
      return donnee ? definition.titre(donnee) : '';
    }
    return definition.titre;
  });

  readonly sectionsFiche = computed<SectionFicheRendue[]>(() => {
    const definition = this.definition();
    const donnee = this.donnee();
    if (!donnee) {
      return [];
    }
    const source = donnee as Readonly<Record<string, unknown>>;
    const sections: SectionFicheRendue[] = [];

    const champsRacine = definition.champs ?? [];
    if (champsRacine.length > 0) {
      const champs = champsDeFiche(champsRacine, source, 'consultation');
      if (champs.length > 0) {
        sections.push({ id: 'principale', champs });
      }
    }

    (definition.sections ?? []).forEach((section: SectionFiche<T>, index) => {
      if (section.visibleSi && !section.visibleSi(donnee)) {
        return;
      }
      const champs = champsDeFiche(section.champs, source, 'consultation');
      if (champs.length === 0) {
        return;
      }
      sections.push({
        id: section.id ?? `section-${index}`,
        titre: section.titre,
        description: section.description,
        champs,
      });
    });

    return sections;
  });

  readonly tablesRendues = computed<TableEnfantRendue<T>[]>(() => {
    const etats = this.etatsTables();
    return (this.definition().tables ?? []).map((definition) => {
      const etat = etats[definition.id] ?? ETAT_TABLE_INITIAL;
      return {
        definition,
        chargement: etat.chargement,
        erreur: etat.erreur,
        lignes: etat.lignes,
        total: etat.total,
      };
    });
  });

  afficherValeur(valeur: ChampFicheRendu['value']): string {
    return valeur === null || valeur === undefined || valeur === '' ? '—' : String(valeur);
  }

  valeur(
    ligne: Record<string, unknown>,
    colonne: ColonneDefinition<Record<string, unknown>>,
  ): string {
    return valeurAffichee(ligne, colonne);
  }

  lienColonne(
    ligne: Record<string, unknown>,
    colonne: ColonneDefinition<Record<string, unknown>>,
  ): string | null {
    const href = colonne.href?.(ligne);
    return href && href.trim() !== '' ? href : null;
  }

  aDesActions(table: TableEnfantDefinition<T>): boolean {
    return (table.actions?.length ?? 0) > 0;
  }

  actionsLigne(
    table: TableEnfantDefinition<T>,
    ligne: Record<string, unknown>,
  ): readonly ActionDefinition<Record<string, unknown>>[] {
    return (table.actions ?? []).filter((action) => actionEstVisible(action, ligne));
  }

  executerAction(
    action: ActionDefinition<Record<string, unknown>>,
    ligne: Record<string, unknown>,
  ): void {
    void action.executer?.(ligne);
  }

  rechargerTable(id: string): void {
    const parent = this.donnee();
    const table = this.definition().tables.find((candidate) => candidate.id === id);
    if (!parent || !table) {
      return;
    }
    this.majEtatTable(id, ETAT_TABLE_INITIAL);
    void this.chargerTable(table, parent, this.sequence);
  }

  private async charger(
    definition: DefinitionConsultationMultiple<T>,
    id: string,
  ): Promise<void> {
    const source = definition.source;
    if (!source.charger) {
      this.donnee.set(null);
      this.etatsTables.set({});
      this.erreur.set('Source de chargement non configurée pour cette consultation.');
      return;
    }
    const sequence = ++this.sequence;
    this.donnee.set(null);
    this.etatsTables.set({});
    this.chargement.set(true);
    this.erreur.set('');
    try {
      const parent = await source.charger(id);
      if (sequence !== this.sequence) {
        return;
      }
      const etats: Record<string, EtatTableEnfant> = {};
      for (const table of definition.tables ?? []) {
        etats[table.id] = ETAT_TABLE_INITIAL;
      }
      this.etatsTables.set(etats);
      this.donnee.set(parent);
      await Promise.all(
        (definition.tables ?? []).map((table) =>
          this.chargerTable(table, parent, sequence),
        ),
      );
    } catch (error: unknown) {
      if (sequence !== this.sequence) {
        return;
      }
      this.erreur.set(
        messageErreur(error, 'Impossible de charger la consultation multi-tables.'),
      );
    } finally {
      if (sequence === this.sequence) {
        this.chargement.set(false);
      }
    }
  }

  private async chargerTable(
    table: TableEnfantDefinition<T>,
    parent: T,
    sequence: number,
  ): Promise<void> {
    this.majEtatTable(table.id, {
      chargement: true,
      erreur: '',
      lignes: [],
      total: 0,
    });
    try {
      const resultat = await table.charger(parent);
      if (sequence !== this.sequence) {
        return;
      }
      this.majEtatTable(table.id, {
        chargement: false,
        erreur: '',
        lignes: resultat.rows,
        total: resultat.total,
      });
    } catch (error: unknown) {
      if (sequence !== this.sequence) {
        return;
      }
      this.majEtatTable(table.id, {
        chargement: false,
        erreur: messageErreur(
          error,
          `Impossible de charger la table « ${table.titre} ».`,
        ),
        lignes: [],
        total: 0,
      });
    }
  }

  private majEtatTable(id: string, etat: EtatTableEnfant): void {
    this.etatsTables.update((etats) => ({ ...etats, [id]: etat }));
  }
}
