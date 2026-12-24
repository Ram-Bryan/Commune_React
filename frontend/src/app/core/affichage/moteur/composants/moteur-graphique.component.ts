import { Component, computed, input } from '@angular/core';
import type {
  DefinitionGraphique,
  SerieGraphique,
} from '../modeles';

const PALETTE_GRAPHIQUE = [
  '#2563eb',
  '#16a34a',
  '#d97706',
  '#7c3aed',
  '#db2777',
  '#0891b2',
  '#ea580c',
  '#4f46e5',
];

interface BarreRendue {
  pourcentage: number;
  couleur: string;
  texte: string;
  titre: string;
}

interface GroupeBarres {
  libelle: string;
  barres: readonly BarreRendue[];
}

interface PointTrace {
  x: number;
  y: number;
  titre: string;
}

interface TraceGraphique {
  nom: string;
  couleur: string;
  points: string;
  pointsDonnees: readonly PointTrace[];
}

interface PartCirculaire {
  libelle: string;
  valeur: number;
  pourcentage: number;
  couleur: string;
}

interface LegendeGraphique {
  libelle: string;
  couleur: string;
}

/**
 * Graphique déclaratif (`PageGraph`, `Graphe`, `Charts`, `ChartOption`,
 * `ObjectChart`, `Couleur`, `GraphJS`) : barres, lignes, camembert et anneau
 * rendus sans dépendance externe ni script généré. Alternative accessible en
 * tableau de données repliable.
 */
@Component({
  selector: 'apj-moteur-graphique',
  standalone: true,
  template: `
    <section class="graphique" [attr.aria-label]="definition().titre">
      <header class="graphique-entete">
        <div>
          @if (definition().rubrique) {
            <p class="eyebrow">{{ definition().rubrique }}</p>
          }
          <h2>{{ definition().titre }}</h2>
          @if (definition().description) {
            <p class="description">{{ definition().description }}</p>
          }
        </div>
        @if (afficherLegende() && legendes().length > 0) {
          <ul
            class="graphique-legendes"
            [attr.aria-label]="'Légende de ' + definition().titre">
            @for (legende of legendes(); track legende.libelle) {
              <li>
                <span class="pastille" [style.background]="legende.couleur"></span>
                {{ legende.libelle }}
              </li>
            }
          </ul>
        }
      </header>

      @if (donneesVides() || (estCirculaire() && totalCamembert() === 0)) {
        <p class="graphique-vide" role="status">
          {{ definition().messageVide ?? 'Aucune donnée à afficher.' }}
        </p>
      } @else {
        @switch (typeGraphique()) {
          @case ('barres') {
            <div
              class="barres"
              [class.horizontales]="horizontal()"
              role="img"
              [attr.aria-label]="resume()"
              [style.min-height.px]="hauteur()">
              @for (groupe of groupesBarres(); track groupe.libelle) {
                <div class="groupe-barres">
                  <div class="barres-groupe">
                    @for (barre of groupe.barres; track $index) {
                      <div
                        class="barre"
                        [class.horizontale]="horizontal()"
                        [style.height.%]="horizontal() ? null : barre.pourcentage"
                        [style.width.%]="horizontal() ? barre.pourcentage : null"
                        [style.background]="barre.couleur"
                        [attr.title]="barre.titre">
                        @if (afficherValeurs()) {
                          <span class="barre-valeur">{{ barre.texte }}</span>
                        }
                      </div>
                    }
                  </div>
                  <span class="etiquette-categorie">{{ groupe.libelle }}</span>
                </div>
              }
            </div>
          }
          @case ('lignes') {
            <div class="lignes" role="img" [attr.aria-label]="resume()">
              <svg viewBox="0 0 600 240" preserveAspectRatio="none" aria-hidden="true">
                <line x1="40" y1="220" x2="560" y2="220" stroke="#cbd5e1" />
                @for (trace of traces(); track trace.nom) {
                  <polyline
                    [attr.points]="trace.points"
                    fill="none"
                    [attr.stroke]="trace.couleur"
                    stroke-width="3"
                    stroke-linejoin="round" />
                  @for (point of trace.pointsDonnees; track $index) {
                    <circle
                      [attr.cx]="point.x"
                      [attr.cy]="point.y"
                      r="4"
                      [attr.fill]="trace.couleur">
                      <title>{{ point.titre }}</title>
                    </circle>
                  }
                }
              </svg>
              <div class="lignes-categories">
                @for (categorie of categories(); track $index) {
                  <span>{{ categorie }}</span>
                }
              </div>
            </div>
          }
          @default {
            <div class="camembert-zone">
              <div
                class="camembert"
                [class.anneau]="typeGraphique() === 'anneau'"
                [style.background]="degradeCamembert()"
                role="img"
                [attr.aria-label]="resume()"></div>
              <ul
                class="camembert-legendes"
                [attr.aria-label]="'Répartition de ' + definition().titre">
                @for (part of partsCamembert(); track part.libelle) {
                  <li>
                    <span class="pastille" [style.background]="part.couleur"></span>
                    <span>{{ part.libelle }}</span>
                    <strong>
                      {{ valeurAvecUnite(part.valeur) }} ({{ formaterPourcentage(part.pourcentage) }})
                    </strong>
                  </li>
                }
              </ul>
            </div>
          }
        }

        <details class="graphique-donnees">
          <summary>Voir les données</summary>
          <table>
            <thead>
              <tr>
                <th scope="col">Catégorie</th>
                @for (serie of series(); track serie.nom) {
                  <th scope="col">{{ serie.nom }}</th>
                }
              </tr>
            </thead>
            <tbody>
              @for (categorie of categories(); track $index) {
                <tr>
                  <th scope="row">{{ categorie }}</th>
                  @for (serie of series(); track serie.nom) {
                    <td>{{ valeurAvecUnite(valeur(serie, $index)) }}</td>
                  }
                </tr>
              }
            </tbody>
          </table>
        </details>
      }
    </section>
  `,
  styles: [`
    :host { display: block; min-width: 0; }
    .graphique { padding: 1rem; border: 1px solid #e2e8f0; border-radius: .65rem; background: #fff; color: #172033; }
    .graphique-entete { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: .5rem; margin-bottom: .75rem; }
    .eyebrow { margin: 0 0 .2rem; color: #64748b; text-transform: uppercase; font-size: .72rem; letter-spacing: .08em; }
    .graphique h2 { margin: 0; font-size: 1.05rem; }
    .description { margin: .35rem 0 0; color: #64748b; font-size: .85rem; }
    .graphique-legendes { display: flex; flex-wrap: wrap; gap: .5rem .75rem; margin: 0; padding: 0; list-style: none; font-size: .78rem; color: #475569; }
    .graphique-legendes li, .camembert-legendes li { display: flex; align-items: center; gap: .35rem; }
    .pastille { width: .65rem; height: .65rem; border-radius: 50%; flex: 0 0 auto; }
    .graphique-vide { margin: 0; padding: .75rem; border: 1px dashed #cbd5e1; border-radius: .5rem; color: #64748b; font-size: .85rem; }
    .barres { display: flex; align-items: stretch; gap: .75rem; overflow-x: auto; padding-top: 1rem; }
    .barres.horizontales { flex-direction: column; gap: .6rem; overflow: visible; }
    .groupe-barres { flex: 1 1 0; min-width: 3.5rem; display: flex; flex-direction: column; align-items: center; gap: .35rem; }
    .barres.horizontales .groupe-barres { flex-direction: row; align-items: center; gap: .5rem; }
    .barres-groupe { flex: 1; width: 100%; display: flex; align-items: flex-end; justify-content: center; gap: .2rem; min-height: 8rem; }
    .barres.horizontales .barres-groupe { width: auto; flex: 1; min-height: 1.6rem; align-items: center; justify-content: flex-start; }
    .barre { position: relative; flex: 1; max-width: 2.5rem; min-height: 2px; border-radius: .25rem .25rem 0 0; display: flex; align-items: flex-start; justify-content: center; }
    .barre.horizontale { height: 1.35rem; max-width: none; min-width: 2px; border-radius: 0 .25rem .25rem 0; align-items: center; justify-content: flex-end; }
    .barre-valeur { padding: .05rem .2rem; color: #334155; font-size: .68rem; font-variant-numeric: tabular-nums; }
    .etiquette-categorie { color: #64748b; font-size: .72rem; text-align: center; white-space: nowrap; }
    .barres.horizontales .etiquette-categorie { flex: 0 0 5.5rem; text-align: right; }
    .lignes svg { display: block; width: 100%; height: 14rem; }
    .lignes-categories { display: flex; justify-content: space-between; gap: .25rem; padding: 0 1.5rem; color: #64748b; font-size: .72rem; }
    .camembert-zone { display: flex; flex-wrap: wrap; align-items: center; gap: 1rem; }
    .camembert { position: relative; flex: 0 0 auto; width: 11rem; height: 11rem; border-radius: 50%; }
    .camembert.anneau::after { content: ''; position: absolute; inset: 24%; border-radius: 50%; background: #fff; }
    .camembert-legendes { flex: 1; min-width: 10rem; display: flex; flex-direction: column; gap: .35rem; margin: 0; padding: 0; list-style: none; font-size: .78rem; color: #475569; }
    .camembert-legendes strong { margin-left: auto; color: #172033; font-weight: 600; font-variant-numeric: tabular-nums; }
    .graphique-donnees { margin-top: .75rem; font-size: .78rem; color: #475569; }
    .graphique-donnees summary { cursor: pointer; color: #1d4ed8; }
    .graphique-donnees table { width: 100%; margin-top: .5rem; border-collapse: collapse; }
    .graphique-donnees th, .graphique-donnees td { padding: .25rem .4rem; border: 1px solid #e2e8f0; text-align: left; }
  `],
})
export class MoteurGraphiqueComponent {
  readonly definition = input.required<DefinitionGraphique>();

  readonly categories = computed(() => this.definition().categories);
  readonly series = computed(() => this.definition().series);
  readonly typeGraphique = computed(() => this.definition().typeGraphique);
  readonly horizontal = computed(() => this.definition().horizontal === true);
  readonly hauteur = computed(() => this.definition().hauteur ?? 180);
  readonly afficherLegende = computed(
    () => this.definition().afficherLegende !== false,
  );
  readonly afficherValeurs = computed(
    () => this.definition().afficherValeurs === true,
  );
  readonly estCirculaire = computed(
    () =>
      this.typeGraphique() === 'camembert' ||
      this.typeGraphique() === 'anneau',
  );
  readonly donneesVides = computed(
    () => this.categories().length === 0 || this.series().length === 0,
  );

  readonly maxValeur = computed(() => {
    let maximum = 0;
    for (const serie of this.series()) {
      for (const valeur of serie.valeurs) {
        if (Number.isFinite(valeur)) {
          maximum = Math.max(maximum, Math.max(0, valeur));
        }
      }
    }
    return maximum;
  });

  readonly legendes = computed<readonly LegendeGraphique[]>(() => {
    if (this.estCirculaire()) {
      return this.categories().map((libelle, index) => ({
        libelle,
        couleur: this.couleurCategorie(index),
      }));
    }
    return this.series().map((serie, index) => ({
      libelle: serie.nom,
      couleur: this.couleurSerie(index, serie),
    }));
  });

  readonly groupesBarres = computed<readonly GroupeBarres[]>(() => {
    const maximum = this.maxValeur();
    const categories = this.categories();
    const series = this.series();
    return categories.map((libelle, indexCategorie) => ({
      libelle,
      barres: series.map((serie, indexSerie) => {
        const valeur = this.valeur(serie, indexCategorie);
        const positive = Math.max(0, Number.isFinite(valeur) ? valeur : 0);
        const pourcentage =
          maximum > 0 ? Math.max(positive > 0 ? 2 : 0, (positive / maximum) * 100) : 0;
        return {
          pourcentage,
          couleur: this.couleurSerie(indexSerie, serie),
          texte: this.valeurAvecUnite(valeur),
          titre: `${serie.nom} : ${this.valeurAvecUnite(valeur)}`,
        };
      }),
    }));
  });

  readonly traces = computed<readonly TraceGraphique[]>(() => {
    const categories = this.categories();
    const maximum = this.maxValeur() || 1;
    const nombre = categories.length;
    return this.series().map((serie, indexSerie) => {
      const pointsDonnees = categories.map((categorie, index) => {
        const valeur = this.valeur(serie, index);
        const x =
          nombre <= 1
            ? 300
            : 40 + (index / (nombre - 1)) * (600 - 80);
        const y =
          220 -
          (Math.max(0, Number.isFinite(valeur) ? valeur : 0) / maximum) *
            (220 - 20);
        return {
          x: Number(x.toFixed(1)),
          y: Number(y.toFixed(1)),
          titre: `${categorie} — ${serie.nom} : ${this.valeurAvecUnite(valeur)}`,
        };
      });
      return {
        nom: serie.nom,
        couleur: this.couleurSerie(indexSerie, serie),
        points: pointsDonnees
          .map((point) => `${point.x},${point.y}`)
          .join(' '),
        pointsDonnees,
      };
    });
  });

  readonly partsCamembert = computed<readonly PartCirculaire[]>(() => {
    const serie = this.series()[0];
    const categories = this.categories();
    if (!serie) {
      return [];
    }
    const valeurs = categories.map((_, index) =>
      Math.max(0, this.valeur(serie, index)),
    );
    const total = valeurs.reduce((somme, valeur) => somme + valeur, 0);
    return categories.map((libelle, index) => ({
      libelle,
      valeur: valeurs[index] ?? 0,
      pourcentage:
        total > 0 ? ((valeurs[index] ?? 0) / total) * 100 : 0,
      couleur: this.couleurCategorie(index),
    }));
  });

  readonly totalCamembert = computed(() =>
    this.partsCamembert().reduce((somme, part) => somme + part.valeur, 0),
  );

  readonly degradeCamembert = computed(() => {
    const parts = this.partsCamembert();
    if (this.totalCamembert() <= 0) {
      return '#e2e8f0';
    }
    let curseur = 0;
    const segments: string[] = [];
    for (const part of parts) {
      if (part.valeur <= 0) {
        continue;
      }
      const debut = curseur;
      curseur += part.pourcentage;
      segments.push(
        `${part.couleur} ${debut.toFixed(3)}% ${Math.min(100, curseur).toFixed(3)}%`,
      );
    }
    return `conic-gradient(${segments.join(', ')})`;
  });

  readonly resume = computed(() => {
    const parties = this.categories().map((categorie, index) => {
      const valeurs = this.series()
        .map(
          (serie) =>
            `${serie.nom} ${this.valeurAvecUnite(this.valeur(serie, index))}`,
        )
        .join(', ');
      return `${categorie} : ${valeurs}`;
    });
    return `${this.definition().titre} — ${parties.join(' ; ')}`;
  });

  valeur(serie: SerieGraphique, index: number): number {
    const valeur = serie.valeurs[index] ?? 0;
    return Number.isFinite(valeur) ? valeur : 0;
  }

  valeurAvecUnite(valeur: number): string {
    const unite = this.definition().unite ?? '';
    return unite ? `${valeur} ${unite}` : String(valeur);
  }

  formaterPourcentage(valeur: number): string {
    return `${valeur.toFixed(1)} %`;
  }

  couleurSerie(index: number, serie: SerieGraphique): string {
    return serie.couleur ?? PALETTE_GRAPHIQUE[index % PALETTE_GRAPHIQUE.length];
  }

  couleurCategorie(index: number): string {
    return PALETTE_GRAPHIQUE[index % PALETTE_GRAPHIQUE.length];
  }
}
