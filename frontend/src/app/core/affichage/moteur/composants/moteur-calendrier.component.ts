import {
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import type {
  DefinitionCalendrier,
  EvenementCalendrier,
  LegendeCalendrier,
  VueCalendrier,
} from '../modeles';

const JOURS_COURTS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
const FORMAT_MOIS_ANNEE = new Intl.DateTimeFormat('fr-FR', {
  month: 'long',
  year: 'numeric',
});
const FORMAT_DATE_LONGUE = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});
const FORMAT_DATE_COURTE = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'short',
});

function dateDepuisYMD(valeur: string | null | undefined): Date | null {
  if (!valeur) {
    return null;
  }
  const parties = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valeur.trim());
  if (!parties) {
    return null;
  }
  const date = new Date(Number(parties[1]), Number(parties[2]) - 1, Number(parties[3]));
  return Number.isNaN(date.getTime()) ? null : date;
}

function versYMD(date: Date): string {
  const mois = String(date.getMonth() + 1).padStart(2, '0');
  const jour = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${mois}-${jour}`;
}

function ajouterJours(date: Date, jours: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + jours);
}

function lundiDeLaSemaine(date: Date): Date {
  const jour = date.getDay();
  const decalage = jour === 0 ? -6 : 1 - jour;
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + decalage);
}

function numeroSemaine(date: Date): number {
  const copie = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  copie.setDate(copie.getDate() + 3 - ((copie.getDay() + 6) % 7));
  const premiereSemaine = new Date(copie.getFullYear(), 0, 4);
  return (
    1 +
    Math.round(
      ((copie.getTime() - premiereSemaine.getTime()) / 86400000 -
        3 +
        ((premiereSemaine.getDay() + 6) % 7)) /
        7,
    )
  );
}

function minutesDepuisHeure(heure: string | undefined): number | null {
  if (!heure || !/^\d{2}:\d{2}$/.test(heure.trim())) {
    return null;
  }
  const [h, m] = heure.trim().split(':').map(Number);
  if (h > 23 || m > 59) {
    return null;
  }
  return h * 60 + m;
}

function estTouteLaJournee(evenement: EvenementCalendrier): boolean {
  return evenement.touteLaJournee === true || !evenement.heureDebut;
}

function trierEvenements(
  evenements: readonly EvenementCalendrier[],
): EvenementCalendrier[] {
  return [...evenements].sort((a, b) => {
    const journeeA = estTouteLaJournee(a) ? 0 : 1;
    const journeeB = estTouteLaJournee(b) ? 0 : 1;
    if (journeeA !== journeeB) {
      return journeeA - journeeB;
    }
    return (a.heureDebut ?? '').localeCompare(b.heureDebut ?? '');
  });
}

interface CaseMois {
  ymd: string;
  numero: number;
  horsMois: boolean;
  aujourdHui: boolean;
  evenements: readonly EvenementCalendrier[];
  visibles: readonly EvenementCalendrier[];
  caches: readonly EvenementCalendrier[];
}

interface SemaineMois {
  numero: number;
  jours: readonly CaseMois[];
}

interface JourSemaine {
  ymd: string;
  libelle: string;
  numero: number;
  aujourdHui: boolean;
}

/**
 * Calendrier déclaratif (`Calendrier`, `CalendrierElement`, `PageCalendrier`) :
 * vues jour, semaine et mois, navigation par période, sélection de date,
 * légende, détail d'un événement et accent par thème/statut. Aucun script ni
 * HTML en chaîne : le composant est chargé paresseusement.
 */
@Component({
  selector: 'apj-moteur-calendrier',
  standalone: true,
  imports: [RouterLink],
  template: `
    <main class="calendrier">
      <header class="calendrier-entete">
        <div>
          <p class="eyebrow">{{ definition().rubrique ?? 'Calendrier' }}</p>
          <h1>{{ definition().titre }}</h1>
          @if (definition().description) {
            <p class="description">{{ definition().description }}</p>
          }
        </div>
        <div class="calendrier-outils">
          <input
            type="date"
            aria-label="Date sélectionnée"
            [value]="dateYMD()"
            (change)="changerDate($event)" />
          <div class="calendrier-navigation" role="group" aria-label="Navigation dans le calendrier">
            <button type="button" aria-label="Période précédente" (click)="naviguer(-1)">‹</button>
            <button type="button" (click)="aujourdhui()">Aujourd’hui</button>
            <button type="button" aria-label="Période suivante" (click)="naviguer(1)">›</button>
          </div>
          <div class="calendrier-vues" role="group" aria-label="Vue du calendrier">
            @for (v of vues; track v.id) {
              <button
                type="button"
                [class.actif]="vue() === v.id"
                [attr.aria-pressed]="vue() === v.id"
                (click)="changerVue(v.id)">
                {{ v.libelle }}
              </button>
            }
          </div>
        </div>
      </header>

      <div class="calendrier-sous-entete">
        <h2>{{ titrePeriode() }}</h2>
        @if (legendes().length > 0) {
          <ul class="calendrier-legendes" aria-label="Légende">
            @for (legende of legendes(); track legende.theme) {
              <li>
                <span
                  class="pastille"
                  [style.background]="legende.couleur ?? '#0284c7'"></span>
                {{ legende.libelle }}
              </li>
            }
          </ul>
        }
      </div>

      @if (definition().evenements.length === 0) {
        <p class="calendrier-vide" role="status">
          {{ definition().messageVide ?? 'Aucun événement à afficher.' }}
        </p>
      }

      @switch (vue()) {
        @case ('mois') {
          <div class="grille-mois" role="grid" aria-label="Vue mensuelle">
            <div class="grille-mois-ligne entete" role="row">
              <span role="columnheader">Semaine</span>
              @for (jour of joursCourts; track jour) {
                <span role="columnheader">{{ jour }}</span>
              }
            </div>
            @for (semaine of grilleMois(); track semaine.numero) {
              <div class="grille-mois-ligne" role="row">
                <span class="semaine-numero" role="rowheader">S{{ semaine.numero }}</span>
                @for (jour of semaine.jours; track jour.ymd) {
                  <div
                    class="case-mois"
                    role="gridcell"
                    [class.hors-mois]="jour.horsMois"
                    [class.aujourd-hui]="jour.aujourdHui">
                    <button
                      type="button"
                      class="case-date"
                      [attr.aria-label]="'Sélectionner le ' + jour.ymd"
                      (click)="selectionnerDate(jour.ymd, 'jour')">
                      {{ jour.numero }}
                    </button>
                    @for (evenement of jour.visibles; track evenement.id) {
                      <button
                        type="button"
                        class="evenement etiquette"
                        [style.border-left-color]="evenement.couleur ?? '#0284c7'"
                        (click)="ouvrirEvenement(evenement)">
                        <span class="evenement-titre">{{ evenement.titre }}</span>
                        @if (evenement.heureDebut) {
                          <span class="evenement-heure">{{ evenement.heureDebut }}</span>
                        }
                      </button>
                    }
                    @if (jour.caches.length > 0) {
                      <button
                        type="button"
                        class="etiquette-plus"
                        (click)="selectionnerDate(jour.ymd, 'jour')">
                        +{{ jour.caches.length }} de plus...
                      </button>
                    }
                  </div>
                }
              </div>
            }
          </div>
        }
        @case ('semaine') {
          <div class="grille-temps" role="grid" aria-label="Vue hebdomadaire">
            <div class="grille-temps-ligne entete" role="row">
              <span class="colonne-heure" role="columnheader">Heure</span>
              @for (jour of joursSemaine(); track jour.ymd) {
                <span class="entete-jour" role="columnheader" [class.aujourd-hui]="jour.aujourdHui">
                  <span>{{ jour.libelle }}</span>
                  <strong>{{ jour.numero }}</strong>
                </span>
              }
            </div>
            <div class="grille-temps-ligne" role="row">
              <span class="colonne-heure" role="rowheader">Journée</span>
              @for (jour of joursSemaine(); track jour.ymd) {
                <div class="cellule-jour" role="gridcell">
                  @for (evenement of evenementsTouteLaJournee(jour.ymd); track evenement.id) {
                    <button
                      type="button"
                      class="evenement"
                      [style.border-left-color]="evenement.couleur ?? '#0284c7'"
                      (click)="ouvrirEvenement(evenement)">
                      <span class="evenement-titre">{{ evenement.titre }}</span>
                    </button>
                  }
                </div>
              }
            </div>
            @for (heure of heures(); track heure) {
              <div class="grille-temps-ligne" role="row">
                <span class="colonne-heure" role="rowheader">{{ heure }}:00</span>
                @for (jour of joursSemaine(); track jour.ymd) {
                  <div class="cellule-jour" role="gridcell">
                    @for (evenement of evenementsAHeure(jour.ymd, heure); track evenement.id) {
                      <button
                        type="button"
                        class="evenement"
                        [style.border-left-color]="evenement.couleur ?? '#0284c7'"
                        (click)="ouvrirEvenement(evenement)">
                        <span class="evenement-heure">{{ evenement.heureDebut }}</span>
                        <span class="evenement-titre">{{ evenement.titre }}</span>
                      </button>
                    }
                  </div>
                }
              </div>
            }
          </div>
        }
        @default {
          <div class="grille-temps jour" role="grid" aria-label="Vue journalière">
            <div class="grille-temps-ligne entete" role="row">
              <span class="colonne-heure" role="columnheader">Heure</span>
              <span class="entete-jour" role="columnheader" [class.aujourd-hui]="estAujourdHui(dateYMD())">
                <span>{{ libelleJourSelectionne() }}</span>
                <strong>{{ date().getDate() }}</strong>
              </span>
            </div>
            <div class="grille-temps-ligne" role="row">
              <span class="colonne-heure" role="rowheader">Journée</span>
              <div class="cellule-jour" role="gridcell">
                @for (evenement of evenementsTouteLaJournee(dateYMD()); track evenement.id) {
                  <button
                    type="button"
                    class="evenement"
                    [style.border-left-color]="evenement.couleur ?? '#0284c7'"
                    (click)="ouvrirEvenement(evenement)">
                    <span class="evenement-titre">{{ evenement.titre }}</span>
                  </button>
                }
              </div>
            </div>
            @for (heure of heures(); track heure) {
              <div class="grille-temps-ligne" role="row">
                <span class="colonne-heure" role="rowheader">{{ heure }}:00</span>
                <div class="cellule-jour" role="gridcell">
                  @for (evenement of evenementsAHeure(dateYMD(), heure); track evenement.id) {
                    <button
                      type="button"
                      class="evenement"
                      [style.border-left-color]="evenement.couleur ?? '#0284c7'"
                      (click)="ouvrirEvenement(evenement)">
                      <span class="evenement-heure">{{ formaterPlage(evenement) }}</span>
                      <span class="evenement-titre">{{ evenement.titre }}</span>
                    </button>
                  }
                </div>
              </div>
            }
          </div>
        }
      }

      @if (evenementSelectionne(); as evenement) {
        <div class="calendrier-overlay" (click)="fermerEvenement()">
          <section
            class="calendrier-detail"
            role="dialog"
            aria-modal="true"
            aria-labelledby="calendrier-detail-titre"
            (click)="$event.stopPropagation()">
            <header>
              <h3 id="calendrier-detail-titre">{{ evenement.titre }}</h3>
              <button
                type="button"
                aria-label="Fermer le détail"
                (click)="fermerEvenement()">
                ×
              </button>
            </header>
            <p class="detail-date">{{ formaterDate(evenement.date) }}</p>
            <p class="detail-heure">{{ formaterPlage(evenement) }}</p>
            @if (evenement.statutLibelle) {
              <p class="detail-statut">
                Statut : <strong>{{ evenement.statutLibelle }}</strong>
              </p>
            }
            @if (evenement.description) {
              <p class="detail-description">{{ evenement.description }}</p>
            }
            @if (evenement.lien) {
              <a class="detail-lien" [routerLink]="evenement.lien">Ouvrir le dossier</a>
            }
          </section>
        </div>
      }
    </main>
  `,
  styles: [`
    :host { display: block; }
    .calendrier { max-width: 72rem; margin: 0 auto; padding: 1.5rem 1.25rem 2rem; color: #172033; }
    .calendrier-entete { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 1rem; }
    .eyebrow { margin: 0 0 .35rem; color: #64748b; text-transform: uppercase; font-size: .8rem; letter-spacing: .08em; }
    h1 { margin: 0; font-size: 1.8rem; }
    .description { margin: .45rem 0 0; color: #64748b; }
    .calendrier-outils, .calendrier-navigation, .calendrier-vues { display: flex; flex-wrap: wrap; align-items: flex-start; gap: .4rem; }
    .calendrier-outils input, .calendrier-outils button {
      padding: .45rem .7rem; border: 1px solid #cbd5e1; border-radius: .4rem; background: #fff; color: #172033; font: inherit; cursor: pointer;
    }
    .calendrier-vues button.actif { border-color: #93c5fd; background: #eff6ff; color: #1d4ed8; font-weight: 600; }
    .calendrier-sous-entete { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .75rem; margin: 1.25rem 0 .75rem; }
    .calendrier-sous-entete h2 { margin: 0; font-size: 1.15rem; text-transform: capitalize; }
    .calendrier-legendes { display: flex; flex-wrap: wrap; gap: .75rem; margin: 0; padding: 0; list-style: none; font-size: .85rem; color: #475569; }
    .calendrier-legendes li { display: inline-flex; align-items: center; gap: .35rem; }
    .pastille { width: .7rem; height: .7rem; border-radius: 50%; }
    .calendrier-vide { padding: .75rem; border: 1px dashed #cbd5e1; border-radius: .5rem; color: #64748b; }
    .grille-mois, .grille-temps { border: 1px solid #e2e8f0; border-radius: .65rem; overflow: auto; background: #fff; }
    .grille-mois-ligne { display: grid; grid-template-columns: 4rem repeat(7, minmax(6.2rem, 1fr)); }
    .grille-mois-ligne > span, .case-mois { border-right: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0; padding: .35rem; }
    .grille-mois-ligne.entete > span { background: #f8fafc; color: #475569; font-size: .8rem; font-weight: 600; text-align: center; }
    .semaine-numero { color: #64748b; font-size: .8rem; }
    .case-mois { min-height: 6.5rem; display: flex; flex-direction: column; gap: .25rem; }
    .case-mois.hors-mois { background: #f8fafc; color: #94a3b8; }
    .case-mois.aujourd-hui { background: #eff6ff; }
    .case-date { align-self: flex-start; padding: .05rem .35rem; border: 0; border-radius: .3rem; background: transparent; color: inherit; font: inherit; font-weight: 600; cursor: pointer; }
    .case-date:hover { background: #dbeafe; }
    .evenement, .etiquette-plus {
      width: 100%; padding: .25rem .35rem; border: 0; border-left: 3px solid #0284c7; border-radius: .25rem;
      background: #f1f5f9; color: #172033; font: inherit; font-size: .78rem; text-align: left; cursor: pointer;
    }
    .evenement { display: flex; flex-direction: column; gap: .1rem; }
    .evenement:hover { background: #e2e8f0; }
    .evenement-titre { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .evenement-heure, .etiquette-plus { color: #475569; font-size: .72rem; }
    .etiquette-plus { border-left-color: transparent; background: transparent; color: #1d4ed8; }
    .grille-temps { display: grid; grid-template-columns: 4.5rem repeat(7, minmax(7rem, 1fr)); min-width: 52rem; }
    .grille-temps.jour { grid-template-columns: 4.5rem minmax(12rem, 1fr); min-width: 0; }
    .grille-temps-ligne { display: contents; }
    .grille-temps-ligne > span, .cellule-jour { border-right: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0; padding: .35rem; }
    .entete-jour, .colonne-heure { display: flex; flex-direction: column; align-items: center; gap: .1rem; font-size: .8rem; color: #475569; background: #f8fafc; }
    .entete-jour.aujourd-hui { color: #1d4ed8; background: #eff6ff; }
    .cellule-jour { min-height: 2.6rem; display: flex; flex-direction: column; gap: .25rem; }
    .calendrier-overlay { position: fixed; inset: 0; z-index: 100; display: grid; place-items: center; padding: 1rem; background: rgba(15, 23, 42, .45); }
    .calendrier-detail { width: min(28rem, 100%); padding: 1.1rem; border-radius: .65rem; background: #fff; box-shadow: 0 12px 32px rgba(15, 23, 42, .2); }
    .calendrier-detail header { display: flex; align-items: flex-start; justify-content: space-between; gap: .75rem; }
    .calendrier-detail h3 { margin: 0; font-size: 1.1rem; }
    .calendrier-detail header button { border: 0; background: transparent; font-size: 1.4rem; line-height: 1; cursor: pointer; }
    .detail-date { margin: .5rem 0 .15rem; color: #64748b; text-transform: capitalize; }
    .detail-heure, .detail-statut { margin: .15rem 0; font-size: .9rem; }
    .detail-description { margin: .75rem 0; white-space: pre-line; }
  `],
})
export class MoteurCalendrierComponent implements OnInit {
  readonly definition = input.required<DefinitionCalendrier>();

  readonly vues: readonly { id: VueCalendrier; libelle: string }[] = [
    { id: 'jour', libelle: 'Jour' },
    { id: 'semaine', libelle: 'Semaine' },
    { id: 'mois', libelle: 'Mois' },
  ];
  readonly joursCourts = JOURS_COURTS;

  readonly vue = signal<VueCalendrier>('mois');
  readonly date = signal(new Date());
  readonly evenementSelectionne = signal<EvenementCalendrier | null>(null);

  private readonly destroyRef = inject(DestroyRef);

  readonly dateYMD = computed(() => versYMD(this.date()));

  readonly legendes = computed<readonly LegendeCalendrier[]>(
    () => this.definition().legendes ?? [],
  );

  readonly evenementsParDate = computed(() => {
    const carte = new Map<string, EvenementCalendrier[]>();
    for (const evenement of this.definition().evenements) {
      const liste = carte.get(evenement.date) ?? [];
      liste.push(evenement);
      carte.set(evenement.date, liste);
    }
    for (const [date, liste] of carte) {
      carte.set(date, trierEvenements(liste));
    }
    return carte;
  });

  readonly heures = computed<readonly number[]>(() => {
    const definition = this.definition();
    const debut = Math.min(23, Math.max(0, Math.trunc(definition.heureDebut ?? 7)));
    const fin = Math.min(
      23,
      Math.max(debut + 1, Math.trunc(definition.heureFin ?? 21)),
    );
    return Array.from({ length: fin - debut + 1 }, (_, index) => debut + index);
  });

  readonly titrePeriode = computed(() => {
    const date = this.date();
    const vue = this.vue();
    if (vue === 'jour') {
      return `${FORMAT_DATE_LONGUE.format(date)} – Semaine ${numeroSemaine(date)}`;
    }
    if (vue === 'semaine') {
      const debut = lundiDeLaSemaine(date);
      const fin = ajouterJours(debut, 6);
      return `Semaine ${numeroSemaine(debut)} · ${FORMAT_DATE_COURTE.format(debut)} – ${FORMAT_DATE_COURTE.format(fin)}`;
    }
    return FORMAT_MOIS_ANNEE.format(date);
  });

  readonly joursSemaine = computed<readonly JourSemaine[]>(() => {
    const debut = lundiDeLaSemaine(this.date());
    return JOURS_COURTS.map((libelle, index) => {
      const jour = ajouterJours(debut, index);
      const ymd = versYMD(jour);
      return {
        ymd,
        libelle,
        numero: jour.getDate(),
        aujourdHui: this.estAujourdHui(ymd),
      };
    });
  });

  readonly libelleJourSelectionne = computed(() => {
    const jour = this.date().getDay();
    return JOURS_COURTS[(jour + 6) % 7];
  });

  readonly grilleMois = computed<readonly SemaineMois[]>(() => {
    const reference = this.date();
    const annee = reference.getFullYear();
    const mois = reference.getMonth();
    const premier = new Date(annee, mois, 1);
    let curseur = lundiDeLaSemaine(premier);
    const semaines: SemaineMois[] = [];
    for (let ligne = 0; ligne < 6; ligne += 1) {
      if (ligne === 5 && curseur.getMonth() !== mois) {
        break;
      }
      const numero = numeroSemaine(curseur);
      const jours: CaseMois[] = [];
      for (let colonne = 0; colonne < 7; colonne += 1) {
        const ymd = versYMD(curseur);
        const evenements = this.evenementsParDate().get(ymd) ?? [];
        jours.push({
          ymd,
          numero: curseur.getDate(),
          horsMois: curseur.getMonth() !== mois,
          aujourdHui: this.estAujourdHui(ymd),
          evenements,
          visibles: evenements.slice(0, 3),
          caches: evenements.slice(3),
        });
        curseur = ajouterJours(curseur, 1);
      }
      semaines.push({ numero, jours });
    }
    return semaines;
  });

  ngOnInit(): void {
    const definition = this.definition();
    this.vue.set(definition.vueInitiale ?? 'mois');
    this.date.set(dateDepuisYMD(definition.dateInitiale) ?? new Date());
    const ecouteur = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && this.evenementSelectionne() !== null) {
        this.fermerEvenement();
      }
    };
    document.addEventListener('keydown', ecouteur);
    this.destroyRef.onDestroy(() => document.removeEventListener('keydown', ecouteur));
  }

  estAujourdHui(ymd: string): boolean {
    return ymd === versYMD(new Date());
  }

  changerVue(vue: VueCalendrier): void {
    this.vue.set(vue);
  }

  naviguer(direction: -1 | 1): void {
    const date = new Date(this.date());
    const vue = this.vue();
    if (vue === 'jour') {
      date.setDate(date.getDate() + direction);
    } else if (vue === 'semaine') {
      date.setDate(date.getDate() + direction * 7);
    } else {
      const jour = date.getDate();
      date.setDate(1);
      date.setMonth(date.getMonth() + direction);
      const dernierJour = new Date(
        date.getFullYear(),
        date.getMonth() + 1,
        0,
      ).getDate();
      date.setDate(Math.min(jour, dernierJour));
    }
    this.date.set(date);
  }

  aujourdhui(): void {
    this.date.set(new Date());
  }

  changerDate(event: Event): void {
    const valeur = (event.target as HTMLInputElement).value;
    const date = dateDepuisYMD(valeur);
    if (date) {
      this.date.set(date);
    }
  }

  selectionnerDate(ymd: string, vue: VueCalendrier): void {
    const date = dateDepuisYMD(ymd);
    if (!date) {
      return;
    }
    this.date.set(date);
    this.vue.set(vue);
  }

  evenementsTouteLaJournee(ymd: string): readonly EvenementCalendrier[] {
    return (this.evenementsParDate().get(ymd) ?? []).filter(estTouteLaJournee);
  }

  evenementsAHeure(ymd: string, heure: number): readonly EvenementCalendrier[] {
    const heures = this.heures();
    const premiere = heures[0] ?? 0;
    const derniere = heures[heures.length - 1] ?? 23;
    return (this.evenementsParDate().get(ymd) ?? []).filter((evenement) => {
      if (estTouteLaJournee(evenement)) {
        return false;
      }
      const minutes = minutesDepuisHeure(evenement.heureDebut);
      if (minutes === null) {
        return false;
      }
      const heureEvenement = Math.min(
        derniere,
        Math.max(premiere, Math.floor(minutes / 60)),
      );
      return heureEvenement === heure;
    });
  }

  ouvrirEvenement(evenement: EvenementCalendrier): void {
    this.evenementSelectionne.set(evenement);
  }

  fermerEvenement(): void {
    this.evenementSelectionne.set(null);
  }

  formaterDate(ymd: string): string {
    const date = dateDepuisYMD(ymd);
    return date ? FORMAT_DATE_LONGUE.format(date) : ymd;
  }

  formaterPlage(evenement: EvenementCalendrier): string {
    if (estTouteLaJournee(evenement)) {
      return 'Toute la journée';
    }
    return evenement.heureFin
      ? `${evenement.heureDebut} – ${evenement.heureFin}`
      : (evenement.heureDebut ?? '');
  }
}
