import { Component, computed, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { DefinitionCarte, ElementCarte } from '../modeles';

interface PointCarte {
  element: ElementCarte;
  x: number;
  y: number;
  couleur: string;
}

const MARGE_POURCENT = 8;

/**
 * Carte géographique déclarative (`Carte`, `ElementCarte`) : marqueurs
 * positionnés par projection de leurs coordonnées, catégories et légende,
 * détail du point sélectionné et lien de consultation. Aucune bibliothèque
 * cartographique ni HTML en chaîne : composant chargé paresseusement.
 */
@Component({
  selector: 'apj-moteur-carte',
  standalone: true,
  imports: [RouterLink],
  template: `
    <main class="carte">
      <header class="carte-entete">
        <p class="eyebrow">{{ definition().rubrique ?? 'Carte' }}</p>
        <h1>{{ definition().titre }}</h1>
        @if (definition().description) {
          <p class="description">{{ definition().description }}</p>
        }
      </header>

      @if (points().length === 0) {
        <p class="carte-vide" role="status">
          {{ definition().messageVide ?? 'Aucun point à afficher sur la carte.' }}
        </p>
      } @else {
        <div class="carte-disposition">
          <div
            class="carte-zone"
            role="group"
            aria-label="Points de la carte"
            [style.height.px]="hauteur()">
            <div class="carte-grille" aria-hidden="true"></div>
            @for (point of points(); track point.element.id) {
              <button
                type="button"
                class="marqueur"
                [class.actif]="selection()?.id === point.element.id"
                [style.left.%]="point.x"
                [style.top.%]="point.y"
                [attr.aria-label]="point.element.libelle"
                [attr.aria-pressed]="selection()?.id === point.element.id"
                (click)="selectionner(point.element)">
                <span
                  class="marqueur-point"
                  [style.background]="point.couleur"></span>
                <span class="marqueur-libelle">{{ point.element.libelle }}</span>
              </button>
            }
            <span class="repere coin-hg" aria-hidden="true">N ↑</span>
            <span class="repere coin-bd" aria-hidden="true">
              {{ bornes().ouest }}° · {{ bornes().sud }}°
            </span>
          </div>

          <aside class="carte-cote">
            @if (definition().categories?.length) {
              <ul class="carte-legendes" aria-label="Légende de la carte">
                @for (categorie of definition().categories; track categorie.id) {
                  <li>
                    <span
                      class="pastille"
                      [style.background]="categorie.couleur"></span>
                    {{ categorie.libelle }}
                  </li>
                }
              </ul>
            }
            @if (selection(); as element) {
              <section class="carte-detail" aria-label="Détail du point">
                <header>
                  <h2>{{ element.libelle }}</h2>
                  <button
                    type="button"
                    aria-label="Fermer le détail"
                    (click)="fermerDetail()">
                    ×
                  </button>
                </header>
                @if (element.description) {
                  <p>{{ element.description }}</p>
                }
                <p class="carte-coordonnees">
                  {{ element.longitude }}, {{ element.latitude }}
                </p>
                @if (element.lien) {
                  <a [routerLink]="element.lien">Ouvrir la fiche</a>
                }
              </section>
            } @else {
              <p class="carte-aide">
                Sélectionnez un marqueur pour afficher son détail.
              </p>
            }
          </aside>
        </div>
      }
    </main>
  `,
  styles: [`
    :host { display: block; }
    .carte { max-width: 72rem; margin: 0 auto; padding: 1.5rem 1.25rem 2rem; color: #172033; }
    .eyebrow { margin: 0 0 .35rem; color: #64748b; text-transform: uppercase; font-size: .8rem; letter-spacing: .08em; }
    h1 { margin: 0; font-size: 1.8rem; }
    .description { margin: .45rem 0 0; color: #64748b; }
    .carte-vide { margin-top: 1rem; padding: 1rem; border: 1px dashed #cbd5e1; border-radius: .5rem; color: #64748b; }
    .carte-disposition { display: grid; grid-template-columns: minmax(0, 1fr) 16rem; gap: 1rem; margin-top: 1.25rem; align-items: start; }
    .carte-zone {
      position: relative; overflow: hidden; min-height: 16rem; border: 1px solid #cbd5e1; border-radius: .65rem;
      background: linear-gradient(145deg, #f0f9ff, #f8fafc); box-shadow: inset 0 0 0 1px #fff;
    }
    .carte-grille {
      position: absolute; inset: 0;
      background-image: linear-gradient(#e2e8f0 1px, transparent 1px), linear-gradient(90deg, #e2e8f0 1px, transparent 1px);
      background-size: 12.5% 25%; opacity: .7;
    }
    .marqueur {
      position: absolute; transform: translate(-50%, -50%); display: flex; flex-direction: column; align-items: center; gap: .2rem;
      padding: 0; border: 0; background: transparent; color: #172033; font: inherit; cursor: pointer; z-index: 2;
    }
    .marqueur-point {
      width: 1rem; height: 1rem; border: 2px solid #fff; border-radius: 50%; box-shadow: 0 1px 4px rgba(15, 23, 42, .35);
    }
    .marqueur-libelle {
      padding: .1rem .35rem; border-radius: .3rem; background: rgba(255, 255, 255, .9); color: #334155; font-size: .72rem; white-space: nowrap;
    }
    .marqueur:hover .marqueur-libelle, .marqueur.actif .marqueur-libelle { background: #1d4ed8; color: #fff; }
    .marqueur.actif .marqueur-point { outline: 3px solid rgba(29, 78, 216, .25); }
    .repere { position: absolute; z-index: 1; color: #64748b; font-size: .72rem; }
    .coin-hg { top: .5rem; left: .6rem; }
    .coin-bd { bottom: .5rem; right: .6rem; }
    .carte-cote { display: flex; flex-direction: column; gap: .75rem; }
    .carte-legendes { display: flex; flex-direction: column; gap: .35rem; margin: 0; padding: .75rem; list-style: none; border: 1px solid #e2e8f0; border-radius: .55rem; background: #fff; font-size: .85rem; color: #475569; }
    .carte-legendes li { display: flex; align-items: center; gap: .4rem; }
    .pastille { width: .7rem; height: .7rem; border-radius: 50%; }
    .carte-aide { margin: 0; padding: .75rem; border: 1px dashed #cbd5e1; border-radius: .55rem; color: #64748b; font-size: .85rem; }
    .carte-detail { padding: .85rem; border: 1px solid #bfdbfe; border-radius: .55rem; background: #eff6ff; }
    .carte-detail header { display: flex; align-items: flex-start; justify-content: space-between; gap: .5rem; }
    .carte-detail h2 { margin: 0; font-size: 1rem; }
    .carte-detail header button { border: 0; background: transparent; color: #334155; font-size: 1.3rem; line-height: 1; cursor: pointer; }
    .carte-detail p { margin: .5rem 0 0; color: #334155; font-size: .85rem; }
    .carte-coordonnees { color: #64748b; font-variant-numeric: tabular-nums; }
    .carte-detail a { display: inline-block; margin-top: .65rem; color: #1d4ed8; font-weight: 600; font-size: .88rem; }
    @media (max-width: 720px) {
      .carte-disposition { grid-template-columns: 1fr; }
    }
  `],
})
export class MoteurCarteComponent {
  readonly definition = input.required<DefinitionCarte>();
  readonly selection = signal<ElementCarte | null>(null);

  readonly hauteur = computed(() => this.definition().hauteur ?? 360);

  readonly bornes = computed(() => {
    const elements = this.definition().elements.filter(
      (element) =>
        Number.isFinite(element.longitude) &&
        Number.isFinite(element.latitude),
    );
    if (elements.length === 0) {
      return { ouest: 0, est: 0, sud: 0, nord: 0 };
    }
    const longitudes = elements.map((element) => element.longitude);
    const latitudes = elements.map((element) => element.latitude);
    let ouest = Math.min(...longitudes);
    let est = Math.max(...longitudes);
    let sud = Math.min(...latitudes);
    let nord = Math.max(...latitudes);
    if (ouest === est) {
      ouest -= 0.01;
      est += 0.01;
    }
    if (sud === nord) {
      sud -= 0.01;
      nord += 0.01;
    }
    return {
      ouest: Number(ouest.toFixed(4)),
      est: Number(est.toFixed(4)),
      sud: Number(sud.toFixed(4)),
      nord: Number(nord.toFixed(4)),
    };
  });

  readonly points = computed<readonly PointCarte[]>(() => {
    const elements = this.definition().elements;
    const valides = elements.filter(
      (element) =>
        Number.isFinite(element.longitude) &&
        Number.isFinite(element.latitude),
    );
    if (valides.length === 0) {
      return [];
    }
    const longitudes = valides.map((element) => element.longitude);
    const latitudes = valides.map((element) => element.latitude);
    let ouest = Math.min(...longitudes);
    let est = Math.max(...longitudes);
    let sud = Math.min(...latitudes);
    let nord = Math.max(...latitudes);
    if (ouest === est) {
      ouest -= 0.01;
      est += 0.01;
    }
    if (sud === nord) {
      sud -= 0.01;
      nord += 0.01;
    }
    const amplitude = 100 - MARGE_POURCENT * 2;
    return valides.map((element) => ({
      element,
      x:
        MARGE_POURCENT +
        ((element.longitude - ouest) / (est - ouest)) * amplitude,
      y:
        MARGE_POURCENT +
        ((nord - element.latitude) / (nord - sud)) * amplitude,
      couleur: this.couleurElement(element),
    }));
  });

  couleurElement(element: ElementCarte): string {
    if (element.couleur) {
      return element.couleur;
    }
    if (element.categorie) {
      const categorie = this.definition().categories?.find(
        (item) => item.id === element.categorie,
      );
      if (categorie) {
        return categorie.couleur;
      }
    }
    return '#0284c7';
  }

  selectionner(element: ElementCarte): void {
    this.selection.set(element);
  }

  fermerDetail(): void {
    this.selection.set(null);
  }
}
