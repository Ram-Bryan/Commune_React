import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ChampFicheRendu, champsDeFiche, messageErreur } from '../engine';
import type { ActionFiche, DefinitionFiche, SectionFiche } from '../modeles';

interface SectionFicheRendue {
  id: string;
  titre?: string;
  description?: string;
  champs: ChampFicheRendu[];
}

/** Fiche déclarative du moteur : sections titrées et actions de page. */
@Component({
  selector: 'apj-moteur-fiche',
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
          <div class="actions-page">
            @if (definition().modifiable) {
              <button type="button" (click)="modifier.emit()">Modifier</button>
            }
            @for (action of actionsVisibles(); track action.id) {
              @if (hrefAction(action); as href) {
                <a
                  [class]="'bouton action-' + (action.ton ?? 'secondaire')"
                  [routerLink]="href">
                  {{ action.libelle }}
                </a>
              } @else {
                <button
                  type="button"
                  [class]="'action-' + (action.ton ?? 'secondaire')"
                  [disabled]="actionEnCours() !== null"
                  (click)="executer(action)">
                  {{ actionEnCours() === action.id ? 'Traitement…' : action.libelle }}
                </button>
              }
            }
          </div>
        </header>

        @if (erreurAction()) {
          <p class="moteur-erreur" role="alert">{{ erreurAction() }}</p>
        }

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
      </main>
    }
  `,
  styles: [`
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
    .page-heading { display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem; margin-bottom: 1.5rem; }
    .eyebrow { margin: 0 0 .35rem; color: #64748b; text-transform: uppercase; font-size: .8rem; letter-spacing: .08em; }
    h1 { margin: 0; font-size: 1.8rem; }
    .description { margin: .45rem 0 0; color: #64748b; }
    .actions-page { display: flex; flex-wrap: wrap; gap: .6rem; }
    .page-card { margin: 1rem 0; padding: 1.25rem; border: 1px solid #e2e8f0; border-radius: .65rem; background: #fff; }
    .page-card h2 { margin: 0 0 .75rem; font-size: 1.05rem; }
    .section-description { margin: 0 0 .75rem; color: #64748b; font-size: .9rem; }
    .fiche-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr)); gap: .85rem; margin: 0; }
    dt { color: #64748b; font-size: .85rem; }
    dd { margin: .2rem 0 0; font-weight: 600; overflow-wrap: anywhere; }
    dd a { color: #1d4ed8; }
    button, .bouton {
      display: inline-flex;
      align-items: center;
      padding: .6rem .9rem;
      border: 0;
      border-radius: .4rem;
      font: inherit;
      text-decoration: none;
      cursor: pointer;
      background: #1d4ed8;
      color: #fff;
    }
    button:disabled { opacity: .6; cursor: not-allowed; }
    .action-secondaire { background: #e2e8f0; color: #172033; }
    .action-danger { background: #b91c1c; color: #fff; }
  `],
})
export class MoteurFicheComponent<T extends object> implements OnInit {
  readonly definition = input.required<DefinitionFiche<T>>();
  readonly id = input.required<string>();
  readonly modifier = output<void>();
  readonly actionExecutee = output<{ action: ActionFiche<T>; donnee: T }>();

  readonly donnee = signal<T | null>(null);
  readonly chargement = signal(false);
  readonly erreur = signal('');
  readonly erreurAction = signal('');
  readonly actionEnCours = signal<string | null>(null);

  private readonly router = inject(Router);

  readonly titre = computed(() => {
    const definition = this.definition();
    if (typeof definition.titre === 'function') {
      const donnee = this.donnee();
      return donnee ? definition.titre(donnee) : '';
    }
    return definition.titre;
  });

  readonly actionsVisibles = computed<readonly ActionFiche<T>[]>(() => {
    const donnee = this.donnee();
    if (!donnee) {
      return [];
    }
    return (this.definition().actions ?? []).filter(
      (action) => !action.visibleSi || action.visibleSi(donnee),
    );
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

  ngOnInit(): void {
    const source = this.definition().source;
    if (!source.charger) {
      this.erreur.set('Source de chargement non configurée pour cette fiche.');
      return;
    }
    void this.charger(this.id());
  }

  hrefAction(action: ActionFiche<T>): string | null {
    const donnee = this.donnee();
    return donnee && action.href && !action.executer ? action.href(donnee) : null;
  }

  afficherValeur(valeur: ChampFicheRendu['value']): string {
    return valeur === null || valeur === undefined || valeur === '' ? '—' : String(valeur);
  }

  async executer(action: ActionFiche<T>): Promise<void> {
    const donnee = this.donnee();
    if (!donnee) {
      return;
    }
    if (action.confirmer && !window.confirm(action.confirmer)) {
      return;
    }
    if (action.href && !action.executer) {
      await this.router.navigateByUrl(action.href(donnee));
      return;
    }
    if (!action.executer) {
      return;
    }
    this.actionEnCours.set(action.id);
    this.erreurAction.set('');
    try {
      await action.executer(donnee);
      this.actionExecutee.emit({ action, donnee });
    } catch (error: unknown) {
      this.erreurAction.set(messageErreur(error, 'L’action a échoué.'));
    } finally {
      this.actionEnCours.set(null);
    }
  }

  private async charger(id: string): Promise<void> {
    const source = this.definition().source;
    if (!source.charger) {
      return;
    }
    this.chargement.set(true);
    this.erreur.set('');
    try {
      this.donnee.set(await source.charger(id));
    } catch (error: unknown) {
      this.erreur.set(messageErreur(error, 'Impossible de charger la fiche.'));
    } finally {
      this.chargement.set(false);
    }
  }
}
