import { Component, computed, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import type {
  ActionDefinition,
  ColonneKanbanDefinition,
  DefinitionKanban,
} from '../modeles';

const PALETTE_KANBAN = [
  '#27C475',
  '#3498DB',
  '#9B59B6',
  '#F39C12',
  '#1ABC9C',
  '#E67E22',
  '#E84393',
  '#2ECC71',
  '#34495E',
  '#16A085',
];

interface SectionKanban<T extends object> {
  colonne: ColonneKanbanDefinition;
  cartes: readonly T[];
  couleur: string;
  ouverte: boolean;
}

/**
 * Tableau kanban déclaratif (`Kanban`, `IKanban`) : colonnes déclarées,
 * regroupement des cartes par colonne, compteurs, couleurs de section,
 * sections repliables, filtre de période, liens et actions de carte. Aucun
 * HTML en chaîne ni script : composant chargé paresseusement.
 */
@Component({
  selector: 'apj-moteur-kanban',
  standalone: true,
  imports: [RouterLink],
  template: `
    <main class="kanban">
      <header class="kanban-entete-page">
        <p class="eyebrow">{{ definition().rubrique ?? 'Suivi' }}</p>
        <h1>{{ definition().titre }}</h1>
        @if (definition().description) {
          <p class="description">{{ definition().description }}</p>
        }
      </header>

      @if (definition().filtreDates && definition().dateCarte) {
        <form class="kanban-filtre" (submit)="appliquerFiltre($event)">
          <label>
            Début
            <input
              type="date"
              [value]="brouillonDebut()"
              (input)="brouillonDebut.set(valeurChamp($event))" />
          </label>
          <label>
            Fin
            <input
              type="date"
              [value]="brouillonFin()"
              (input)="brouillonFin.set(valeurChamp($event))" />
          </label>
          <button type="submit">Filtrer</button>
          <button type="button" class="secondaire" (click)="reinitialiserFiltre()">
            Réinitialiser
          </button>
        </form>
        @if (messageFiltre(); as message) {
          <p class="kanban-message-filtre" role="status">{{ message }}</p>
        }
      }

      @if (totalCartes() === 0) {
        <p class="kanban-vide" role="status">
          {{ definition().messageVide ?? 'Aucune carte à afficher.' }}
        </p>
      } @else {
        <div class="kanban-tableau">
          @for (section of sections(); track section.colonne.id) {
            <section
              class="kanban-section"
              [attr.aria-label]="section.colonne.libelle"
              [style.width]="definition().largeurSection ?? null">
              <header class="kanban-entete-section">
                <div
                  class="kanban-titre-section"
                  [style.background]="section.couleur">
                  <h2>{{ section.colonne.libelle }}</h2>
                  @if (definition().afficherCompteur !== false) {
                    <span class="kanban-compteur">{{ section.cartes.length }}</span>
                  }
                </div>
                <button
                  type="button"
                  class="kanban-replier"
                  [attr.aria-expanded]="section.ouverte"
                  [attr.aria-label]="
                    (section.ouverte ? 'Replier' : 'Déplier') +
                    ' la section ' +
                    section.colonne.libelle
                  "
                  (click)="basculerSection(section.colonne.id)">
                  {{ section.ouverte ? '▾' : '▸' }}
                </button>
              </header>

              @if (section.ouverte) {
                <div
                  class="kanban-cartes"
                  [style.maxHeight]="definition().hauteurSection ?? null">
                  @for (carte of section.cartes; track $index) {
                    <article class="kanban-carte">
                      @if (lienCarte(carte); as lien) {
                        <a class="kanban-carte-titre" [routerLink]="lien">
                          {{ titreCarte(carte) }}
                        </a>
                      } @else {
                        <h3 class="kanban-carte-titre">{{ titreCarte(carte) }}</h3>
                      }
                      @if (definition().afficherContenu !== false) {
                        @if (descriptionCarte(carte); as description) {
                          <p class="kanban-carte-description">{{ description }}</p>
                        }
                      }
                      @if (dateCarte(carte); as date) {
                        <p class="kanban-carte-date">{{ date }}</p>
                      }
                      @if (actionsVisibles(carte).length > 0) {
                        <footer class="kanban-carte-actions">
                          @for (action of actionsVisibles(carte); track action.id) {
                            @if (hrefAction(action, carte); as lienAction) {
                              <a [routerLink]="lienAction">{{ action.libelle }}</a>
                            } @else {
                              <button
                                type="button"
                                [class]="'action-' + (action.ton ?? 'secondaire')"
                                (click)="executer(action, carte)">
                                {{ action.libelle }}
                              </button>
                            }
                          }
                        </footer>
                      }
                    </article>
                  } @empty {
                    <p class="kanban-section-vide">Aucune carte</p>
                  }
                </div>
              }
            </section>
          }
        </div>
      }

      @if (erreurAction()) {
        <p class="kanban-erreur" role="alert">{{ erreurAction() }}</p>
      }
    </main>
  `,
  styles: [`
    :host { display: block; }
    .kanban { max-width: 72rem; margin: 0 auto; padding: 1.5rem 1.25rem 2rem; color: #172033; }
    .eyebrow { margin: 0 0 .35rem; color: #64748b; text-transform: uppercase; font-size: .8rem; letter-spacing: .08em; }
    h1 { margin: 0; font-size: 1.8rem; }
    .description { margin: .45rem 0 0; color: #64748b; }
    .kanban-filtre { display: flex; flex-wrap: wrap; align-items: flex-end; gap: .6rem; margin: 1rem 0 0; }
    .kanban-filtre label { display: flex; flex-direction: column; gap: .2rem; color: #475569; font-size: .8rem; }
    .kanban-filtre input, .kanban-filtre button {
      padding: .4rem .65rem; border: 1px solid #cbd5e1; border-radius: .4rem; background: #fff; color: #172033; font: inherit;
    }
    .kanban-filtre button { background: #1d4ed8; border-color: #1d4ed8; color: #fff; cursor: pointer; }
    .kanban-filtre button.secondaire { background: #e2e8f0; border-color: #cbd5e1; color: #172033; }
    .kanban-message-filtre { margin: .75rem 0 0; padding: .5rem .75rem; border-radius: .4rem; background: #f1f5f9; color: #475569; font-size: .85rem; }
    .kanban-vide { margin-top: 1rem; padding: 1rem; border: 1px dashed #cbd5e1; border-radius: .5rem; color: #64748b; }
    .kanban-tableau { display: flex; align-items: flex-start; gap: 1rem; margin-top: 1.25rem; overflow-x: auto; padding-bottom: .5rem; }
    .kanban-section { flex: 0 0 min(18rem, 82vw); min-width: 0; }
    .kanban-entete-section { display: flex; align-items: center; gap: .35rem; margin-bottom: .6rem; }
    .kanban-titre-section { flex: 1; display: flex; align-items: center; justify-content: space-between; gap: .5rem; padding: .55rem .75rem; border-radius: .5rem; color: #0f172a; }
    .kanban-titre-section h2 { margin: 0; font-size: .95rem; }
    .kanban-compteur { padding: .15rem .5rem; border-radius: 999px; background: rgba(15, 23, 42, .18); font-size: .78rem; font-weight: 700; }
    .kanban-replier { width: 2rem; height: 2rem; border: 0; border-radius: .4rem; background: transparent; color: #475569; font-size: 1rem; cursor: pointer; }
    .kanban-replier:hover { background: #e2e8f0; }
    .kanban-cartes { display: flex; flex-direction: column; gap: .6rem; overflow-y: auto; }
    .kanban-carte { padding: .75rem; border: 1px solid #e2e8f0; border-radius: .55rem; background: #e7f3fe; }
    .kanban-carte-titre { display: block; margin: 0; color: #172033; font-size: .92rem; font-weight: 700; text-decoration: none; }
    a.kanban-carte-titre { color: #1d4ed8; }
    .kanban-carte-description { margin: .35rem 0 0; color: #475569; font-size: .82rem; white-space: pre-line; }
    .kanban-carte-date { margin: .35rem 0 0; color: #64748b; font-size: .75rem; }
    .kanban-carte-actions { display: flex; flex-wrap: wrap; gap: .4rem; margin-top: .55rem; }
    .kanban-carte-actions button, .kanban-carte-actions a {
      padding: .25rem .5rem; border: 0; border-radius: .35rem; background: #e2e8f0; color: #172033; font: inherit; font-size: .78rem; text-decoration: none; cursor: pointer;
    }
    .kanban-carte-actions .action-primaire { background: #1d4ed8; color: #fff; }
    .kanban-carte-actions .action-danger { background: #b91c1c; color: #fff; }
    .kanban-section-vide { margin: 0; padding: .6rem; border: 1px dashed #cbd5e1; border-radius: .4rem; color: #94a3b8; font-size: .82rem; text-align: center; }
    .kanban-erreur { margin-top: .75rem; padding: .65rem .85rem; border-radius: .4rem; background: #fee2e2; color: #991b1b; }
  `],
})
export class MoteurKanbanComponent<T extends object> {
  readonly definition = input.required<DefinitionKanban<T>>();

  readonly brouillonDebut = signal('');
  readonly brouillonFin = signal('');
  readonly filtreDebut = signal<string | null>(null);
  readonly filtreFin = signal<string | null>(null);
  readonly sectionsFermees = signal<ReadonlySet<string>>(new Set());
  readonly erreurAction = signal('');

  readonly cartesFiltrees = computed<readonly T[]>(() => {
    const definition = this.definition();
    const debut = this.filtreDebut();
    const fin = this.filtreFin();
    if (!debut && !fin) {
      return definition.cartes;
    }
    const lireDate = definition.dateCarte;
    if (!lireDate) {
      return definition.cartes;
    }
    return definition.cartes.filter((carte) => {
      const date = lireDate(carte);
      if (!date) {
        return false;
      }
      if (debut && date < debut) {
        return false;
      }
      if (fin && date > fin) {
        return false;
      }
      return true;
    });
  });

  readonly totalCartes = computed(() => this.cartesFiltrees().length);

  readonly messageFiltre = computed(() => {
    const debut = this.filtreDebut();
    const fin = this.filtreFin();
    if (!debut && !fin) {
      return null;
    }
    if (debut && fin) {
      return `Résultats filtrés entre le ${debut} et le ${fin}.`;
    }
    if (debut) {
      return `Résultats filtrés à partir du ${debut}.`;
    }
    return `Résultats filtrés jusqu'au ${fin}.`;
  });

  readonly sections = computed<readonly SectionKanban<T>[]>(() => {
    const definition = this.definition();
    const cartes = this.cartesFiltrees();
    const fermees = this.sectionsFermees();
    const colonnes: ColonneKanbanDefinition[] = [...definition.colonnes];
    for (const carte of cartes) {
      const id = String(definition.colonne(carte));
      if (!colonnes.some((colonne) => colonne.id === id)) {
        colonnes.push({ id, libelle: id });
      }
    }
    const indexConnu = new Map(
      definition.colonnes.map((colonne, index) => [colonne.id, index]),
    );
    return colonnes.map((colonne, rangColonne) => {
      const rang = indexConnu.get(colonne.id) ?? rangColonne;
      const couleur =
        colonne.couleur ??
        (definition.couleursDifferentes === false
          ? PALETTE_KANBAN[0]
          : PALETTE_KANBAN[rang % PALETTE_KANBAN.length]);
      return {
        colonne,
        cartes: cartes.filter(
          (carte) => String(definition.colonne(carte)) === colonne.id,
        ),
        couleur,
        ouverte: !fermees.has(colonne.id),
      };
    });
  });

  valeurChamp(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  appliquerFiltre(event: Event): void {
    event.preventDefault();
    this.filtreDebut.set(this.brouillonDebut().trim() || null);
    this.filtreFin.set(this.brouillonFin().trim() || null);
  }

  reinitialiserFiltre(): void {
    this.brouillonDebut.set('');
    this.brouillonFin.set('');
    this.filtreDebut.set(null);
    this.filtreFin.set(null);
  }

  basculerSection(id: string): void {
    const suivantes = new Set(this.sectionsFermees());
    if (suivantes.has(id)) {
      suivantes.delete(id);
    } else {
      suivantes.add(id);
    }
    this.sectionsFermees.set(suivantes);
  }

  titreCarte(carte: T): string {
    return this.definition().titreCarte(carte);
  }

  descriptionCarte(carte: T): string | null {
    const texte = this.definition().descriptionCarte?.(carte);
    return typeof texte === 'string' && texte.trim() !== '' ? texte : null;
  }

  dateCarte(carte: T): string | null {
    return this.definition().dateCarte?.(carte) ?? null;
  }

  lienCarte(carte: T): string | null {
    return this.definition().lienCarte?.(carte) ?? null;
  }

  actionsVisibles(carte: T): readonly ActionDefinition<T>[] {
    return (this.definition().actions ?? []).filter(
      (action) => action.visibleSi?.(carte) ?? true,
    );
  }

  hrefAction(action: ActionDefinition<T>, carte: T): string | null {
    return action.href?.(carte) ?? null;
  }

  executer(action: ActionDefinition<T>, carte: T): void {
    if (!action.executer) {
      return;
    }
    this.erreurAction.set('');
    try {
      const resultat = action.executer(carte);
      if (resultat instanceof Promise) {
        void resultat.catch((erreur: unknown) => {
          this.erreurAction.set(
            erreur instanceof Error ? erreur.message : 'Action impossible.',
          );
        });
      }
    } catch (erreur) {
      this.erreurAction.set(
        erreur instanceof Error ? erreur.message : 'Action impossible.',
      );
    }
  }
}
