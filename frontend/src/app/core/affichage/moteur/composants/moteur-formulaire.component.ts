import { Component, OnInit, computed, input, output, signal } from '@angular/core';
import {
  appliquerChampsCalcules,
  champEstLectureSeule,
  champEstVisible,
  construireValeursInitiales,
  creerContexte,
  erreursServeur,
  messageErreur,
  serialiserValeurs,
  tousChampsFormulaire,
  validerChamps,
} from '../engine';
import type {
  ActionFormulaire,
  ChampDefinition,
  DefinitionFormulaire,
  ModeEcran,
  OngletFormulaire,
  OptionChamp,
  SectionFormulaire,
} from '../modeles';

interface ChampRendu {
  definition: ChampDefinition;
  lectureSeule: boolean;
  obligatoire: boolean;
  options: readonly OptionChamp[];
  optionsEnChargement: boolean;
  optionsErreur: string;
  valeurEnChargement: boolean;
  erreurValeur: string;
}

interface SectionRendue {
  id: string;
  titre?: string;
  description?: string;
  champs: ChampRendu[];
}

@Component({
  selector: 'apj-moteur-formulaire',
  standalone: true,
  template: `
    <main class="page-shell">
      @if (afficherEntete()) {
        <header class="page-heading">
          <div>
            <p class="eyebrow">{{ definition().rubrique ?? 'Registres' }}</p>
            <h1>{{ definition().titre }}</h1>
            @if (definition().description) {
              <p class="description">{{ definition().description }}</p>
            }
          </div>
        </header>
      }

      @if (erreurGlobale()) {
        <p class="error" role="alert">{{ erreurGlobale() }}</p>
      }

      <form class="page-card moteur-form" (submit)="soumettre(); $event.preventDefault()">
        @if (aDesOnglets()) {
          <div class="moteur-onglets" role="tablist" aria-label="Sections du formulaire">
            @for (onglet of ongletsVisibles(); track onglet.id) {
              <button
                type="button"
                role="tab"
                class="onglet"
                [class.actif]="ongletActifId() === onglet.id"
                [attr.aria-selected]="ongletActifId() === onglet.id"
                (click)="activerOnglet(onglet.id)">
                {{ onglet.titre }}
              </button>
            }
          </div>
        }

        @for (section of sectionsVisibles(); track section.id) {
          <section class="moteur-section">
            @if (section.titre) {
              <h2>{{ section.titre }}</h2>
            }
            @if (section.description) {
              <p class="section-description">{{ section.description }}</p>
            }
            <div class="moteur-champs">
              @for (champ of section.champs; track champ.definition.nom) {
                <div class="moteur-champ">
                  @if (champ.definition.type === 'checkbox') {
                    <label class="moteur-checkbox">
                      <input
                        type="checkbox"
                        [attr.name]="champ.definition.nom"
                        [checked]="valeurBooleenne(champ.definition.nom)"
                        [disabled]="champ.lectureSeule"
                        (change)="majBooleen(champ.definition.nom, $event)" />
                      <span>
                        {{ champ.definition.libelle }}
                        @if (champ.obligatoire) { <span class="requis">*</span> }
                      </span>
                    </label>
                  } @else if (champ.definition.type === 'compteur') {
                    <span class="moteur-libelle">{{ champ.definition.libelle }}</span>
                    <output class="moteur-compteur">
                      {{ valeurTexte(champ.definition.nom) || '—' }}
                    </output>
                  } @else {
                    <label>
                      <span class="moteur-libelle">
                        {{ champ.definition.libelle }}
                        @if (champ.obligatoire) { <span class="requis">*</span> }
                      </span>
                      @switch (champ.definition.type ?? 'text') {
                        @case ('select') {
                          <select
                            [attr.name]="champ.definition.nom"
                            [value]="valeurTexte(champ.definition.nom)"
                            [disabled]="champ.lectureSeule || champ.optionsEnChargement"
                            [attr.aria-invalid]="erreurChamp(champ.definition.nom) ? 'true' : null"
                            [attr.aria-describedby]="erreurChamp(champ.definition.nom) ? 'erreur-' + champ.definition.nom : null"
                            (change)="majTexte(champ.definition.nom, $event)">
                            <option value="">Sélectionner…</option>
                            @for (option of champ.options; track option.value) {
                              <option [value]="option.value">{{ option.label }}</option>
                            }
                          </select>
                        }
                        @case ('textarea') {
                          <textarea
                            [attr.name]="champ.definition.nom"
                            [value]="valeurTexte(champ.definition.nom)"
                            [placeholder]="champ.definition.placeholder ?? ''"
                            [readonly]="champ.lectureSeule"
                            [attr.aria-invalid]="erreurChamp(champ.definition.nom) ? 'true' : null"
                            [attr.aria-describedby]="erreurChamp(champ.definition.nom) ? 'erreur-' + champ.definition.nom : null"
                            (input)="majTexte(champ.definition.nom, $event)"></textarea>
                        }
                        @case ('upload') {
                          <input
                            type="file"
                            [attr.name]="champ.definition.nom"
                            [disabled]="champ.lectureSeule"
                            (change)="majFichier(champ.definition.nom, $event)" />
                        }
                        @case ('autocomplete') {
                          <input
                            type="text"
                            [attr.name]="champ.definition.nom"
                            [value]="valeurTexte(champ.definition.nom)"
                            [attr.list]="'moteur-options-' + champ.definition.nom"
                            [placeholder]="champ.definition.placeholder ?? ''"
                            [readonly]="champ.lectureSeule"
                            [attr.aria-invalid]="erreurChamp(champ.definition.nom) ? 'true' : null"
                            [attr.aria-describedby]="erreurChamp(champ.definition.nom) ? 'erreur-' + champ.definition.nom : null"
                            (input)="majTexte(champ.definition.nom, $event)" />
                          <datalist [id]="'moteur-options-' + champ.definition.nom">
                            @for (option of champ.options; track option.value) {
                              <option [value]="option.value">{{ option.label }}</option>
                            }
                          </datalist>
                        }
                        @default {
                          <input
                            [type]="typeInput(champ.definition)"
                            [attr.name]="champ.definition.nom"
                            [value]="valeurTexte(champ.definition.nom)"
                            [placeholder]="champ.definition.placeholder ?? ''"
                            [attr.min]="champ.definition.min ?? null"
                            [attr.max]="champ.definition.max ?? null"
                            [attr.step]="champ.definition.type === 'number' ? 'any' : null"
                            [readonly]="champ.lectureSeule || champ.definition.type === 'computed'"
                            [disabled]="champ.lectureSeule"
                            [attr.aria-invalid]="erreurChamp(champ.definition.nom) ? 'true' : null"
                            [attr.aria-describedby]="erreurChamp(champ.definition.nom) ? 'erreur-' + champ.definition.nom : null"
                            (input)="majTexte(champ.definition.nom, $event)" />
                        }
                      }
                    </label>
                  }

                  @if (champ.optionsEnChargement) {
                    <p class="aide" role="status">Chargement des options…</p>
                  }
                  @if (champ.optionsErreur) {
                    <p class="erreur-champ" role="alert">{{ champ.optionsErreur }}</p>
                  }
                  @if (champ.valeurEnChargement && champ.definition.type === 'compteur') {
                    <p class="aide" role="status">Calcul en cours…</p>
                  }
                  @if (champ.erreurValeur) {
                    <p class="erreur-champ" role="alert">{{ champ.erreurValeur }}</p>
                  }
                  @if (champ.definition.aide) {
                    <p class="aide">{{ champ.definition.aide }}</p>
                  }
                  @if (erreurChamp(champ.definition.nom)) {
                    <p
                      class="erreur-champ"
                      role="alert"
                      [attr.id]="'erreur-' + champ.definition.nom">
                      {{ erreurChamp(champ.definition.nom) }}
                    </p>
                  }
                </div>
              }
            </div>
          </section>
        }

        <div class="actions">
          <button type="submit" [disabled]="chargement()">
            {{ chargement() ? 'Enregistrement…' : (definition().libelleEnregistrer ?? 'Enregistrer') }}
          </button>
          @for (action of actionsVisibles(); track action.id) {
            <button
              type="button"
              [class]="action.ton === 'primaire' ? '' : (action.ton ?? 'secondaire')"
              [disabled]="chargement()"
              (click)="executerAction(action)">
              {{ action.libelle }}
            </button>
          }
          <button type="button" class="secondaire" (click)="annuler.emit()">Annuler</button>
        </div>
      </form>
    </main>
  `,
  styles: [`
    .page-shell { max-width: 72rem; margin: 0 auto; padding: 2rem 1.25rem; color: #172033; }
    .page-heading { margin-bottom: 1.5rem; }
    .eyebrow { margin: 0 0 .35rem; color: #64748b; text-transform: uppercase; font-size: .8rem; letter-spacing: .08em; }
    h1 { margin: 0; font-size: 1.8rem; }
    .description { color: #64748b; }
    .page-card { padding: 1.25rem; border: 1px solid #e2e8f0; border-radius: .65rem; background: #fff; }
    .moteur-form { display: grid; gap: 1.25rem; }
    .moteur-onglets { display: flex; flex-wrap: wrap; gap: .4rem; border-bottom: 1px solid #e2e8f0; padding-bottom: .5rem; }
    .onglet { padding: .5rem .9rem; border: 1px solid transparent; border-radius: .4rem; background: transparent; color: #475569; cursor: pointer; font: inherit; }
    .onglet.actif { background: #eff6ff; border-color: #bfdbfe; color: #1d4ed8; font-weight: 600; }
    .moteur-section { display: grid; gap: .75rem; min-width: 0; }
    .moteur-section h2 { margin: 0; font-size: 1.05rem; }
    .section-description { margin: 0; color: #64748b; font-size: .9rem; }
    .moteur-champs { display: grid; grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr)); gap: 1rem; }
    .moteur-champ { display: grid; gap: .35rem; align-content: start; }
    .moteur-libelle { display: block; margin-bottom: .35rem; font-size: .9rem; color: #334155; }
    input, select, textarea { width: 100%; box-sizing: border-box; font: inherit; padding: .6rem; border: 1px solid #cbd5e1; border-radius: .4rem; background: #fff; }
    textarea { min-height: 6rem; resize: vertical; }
    input[readonly], input:disabled, select:disabled, textarea:readonly { background: #f1f5f9; color: #64748b; }
    input[aria-invalid="true"], select[aria-invalid="true"], textarea[aria-invalid="true"] { border-color: #b91c1c; }
    .moteur-checkbox { display: flex; align-items: center; gap: .5rem; }
    .moteur-checkbox input { width: auto; }
    .moteur-compteur { display: block; padding: .6rem; border: 1px solid #e2e8f0; border-radius: .4rem; background: #f8fafc; font-weight: 600; }
    .requis { color: #b91c1c; }
    .aide { margin: 0; color: #64748b; font-size: .8rem; }
    .erreur-champ, .error { margin: 0; padding: .5rem .75rem; border-radius: .4rem; background: #fee2e2; color: #991b1b; }
    .error { margin-bottom: 1rem; }
    .actions { display: flex; gap: .6rem; padding-top: .5rem; }
    button { font: inherit; padding: .6rem .9rem; border: 0; border-radius: .4rem; cursor: pointer; background: #1d4ed8; color: #fff; }
    button:disabled { opacity: .6; cursor: not-allowed; }
    .secondaire { background: #e2e8f0; color: #172033; }
    .danger { background: #b91c1c; color: #fff; }
  `],
})
export class MoteurFormulaireComponent<T extends object> implements OnInit {
  readonly definition = input.required<DefinitionFormulaire<T>>();
  readonly id = input<string | null>(null);
  /** Affiche l'en-tête de page ; à désactiver lors d'une intégration en popup. */
  readonly afficherEntete = input(true);
  readonly enregistrer = output<T | Partial<T>>();
  readonly annuler = output<void>();
  readonly actionExecutee = output<{ action: ActionFormulaire<T>; valeurs: Partial<T> }>();

  readonly valeurs = signal<Record<string, unknown>>({});
  readonly erreurs = signal<Record<string, string>>({});
  readonly chargement = signal(false);
  readonly erreurGlobale = signal('');
  readonly ongletActif = signal<string | null>(null);
  readonly optionsDynamiques = signal<Record<string, readonly OptionChamp[]>>({});
  readonly chargementOptions = signal<Record<string, boolean>>({});
  readonly erreurOptions = signal<Record<string, string>>({});
  readonly chargementValeurs = signal<Record<string, boolean>>({});
  readonly erreurValeurs = signal<Record<string, string>>({});

  readonly tousChamps = computed(() => tousChampsFormulaire(this.definition()));

  readonly mode = computed<ModeEcran>(() => {
    const definition = this.definition();
    if (definition.mode) {
      return definition.mode;
    }
    return this.id() ? 'modification' : 'creation';
  });

  readonly ongletsVisibles = computed<readonly OngletFormulaire[]>(() => {
    const contexte = creerContexte(this.valeurs(), this.mode());
    return (this.definition().onglets ?? []).filter(
      (onglet) => !onglet.visibleSi || onglet.visibleSi(contexte),
    );
  });

  readonly aDesOnglets = computed(() => this.ongletsVisibles().length > 0);

  readonly actionsVisibles = computed<readonly ActionFormulaire<T>[]>(() => {
    const actions = this.definition().actions ?? [];
    if (actions.length === 0) {
      return [];
    }
    const contexte = creerContexte(this.valeurs(), this.mode());
    return actions.filter((action) => !action.visibleSi || action.visibleSi(contexte));
  });

  readonly ongletActifId = computed<string | null>(() => {
    const onglets = this.ongletsVisibles();
    const courant = this.ongletActif();
    return onglets.find((onglet) => onglet.id === courant)?.id ?? onglets[0]?.id ?? null;
  });

  readonly sectionsVisibles = computed<SectionRendue[]>(() => {
    const definition = this.definition();
    const onglets = this.ongletsVisibles();

    if (onglets.length > 0) {
      const actif = onglets.find((onglet) => onglet.id === this.ongletActifId());
      if (!actif) {
        return [];
      }
      return this.rendreSections(actif.sections, actif.champs, actif.description);
    }

    if ((definition.sections ?? []).length > 0) {
      const sections = this.rendreSections(definition.sections, definition.champs);
      if ((definition.champs ?? []).length > 0) {
        const racine = this.rendreSections(
          [{
            id: 'racine',
            champs: definition.champs ?? [],
          }],
        );
        return [...racine, ...sections];
      }
      return sections;
    }

    return this.rendreSections(
      [{
        id: 'principale',
        champs: definition.champs ?? [],
      }],
    );
  });

  private readonly sequencesOptions = new Map<string, number>();
  private readonly sequencesValeurs = new Map<string, number>();

  ngOnInit(): void {
    const definition = this.definition();
    const champs = this.tousChamps();
    const valeursInitiales = construireValeursInitiales(
      champs,
      definition.valeursInitiales as Readonly<Record<string, unknown>> | undefined,
    );
    this.valeurs.set(appliquerChampsCalcules(champs, valeursInitiales, this.mode()));

    const id = this.id();
    if (id && definition.source.charger) {
      void this.charger(id);
    } else {
      this.chargerSourcesDynamiques();
    }
  }

  typeInput(champ: ChampDefinition): string {
    switch (champ.type) {
      case 'number':
      case 'date':
      case 'email':
        return champ.type;
      default:
        return 'text';
    }
  }

  valeurTexte(nom: string): string {
    const valeur = this.valeurs()[nom];
    return valeur === null || valeur === undefined ? '' : String(valeur);
  }

  valeurBooleenne(nom: string): boolean {
    return this.valeurs()[nom] === true;
  }

  erreurChamp(nom: string): string {
    return this.erreurs()[nom] ?? '';
  }

  activerOnglet(id: string): void {
    this.ongletActif.set(id);
  }

  majTexte(nom: string, event: Event): void {
    const cible = event.target as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | null;
    this.maj(nom, cible?.value ?? '');
  }

  majBooleen(nom: string, event: Event): void {
    const cible = event.target as HTMLInputElement | null;
    this.maj(nom, cible?.checked ?? false);
  }

  majFichier(nom: string, event: Event): void {
    const cible = event.target as HTMLInputElement | null;
    this.maj(nom, cible?.files?.[0] ?? null);
  }

  async soumettre(): Promise<void> {
    const definition = this.definition();
    const champs = this.tousChamps();
    const mode = this.mode();
    const erreurs = validerChamps(champs, this.valeurs(), mode);
    this.erreurs.set(erreurs);
    if (Object.keys(erreurs).length > 0) {
      this.afficherPremierOngletEnErreur(Object.keys(erreurs));
      return;
    }

    const donnees = serialiserValeurs(
      champs,
      this.valeurs(),
      mode,
    ) as Partial<T>;
    const fichiers: Record<string, File> = {};
    for (const champ of champs) {
      if (champ.type !== 'upload') {
        continue;
      }
      const valeur = this.valeurs()[champ.nom];
      delete (donnees as Record<string, unknown>)[champ.nom];
      if (valeur instanceof File) {
        fichiers[champ.nom] = valeur;
      }
    }

    const { envoyerUpload, enregistrer } = definition.source;
    const aDesFichiers = Object.keys(fichiers).length > 0;
    if (!aDesFichiers && !enregistrer) {
      this.enregistrer.emit(donnees);
      return;
    }

    this.chargement.set(true);
    this.erreurGlobale.set('');
    try {
      let enregistre: T | Partial<T>;
      if (aDesFichiers) {
        if (!envoyerUpload) {
          throw new Error('Envoi de fichier non configuré pour cette source.');
        }
        enregistre = await envoyerUpload({
          donnees,
          fichiers,
          id: this.id() ?? undefined,
        });
      } else if (enregistrer) {
        enregistre = await enregistrer(donnees, this.id() ?? undefined);
      } else {
        enregistre = donnees;
      }
      this.enregistrer.emit(enregistre);
    } catch (error: unknown) {
      const serveur = erreursServeur(error, 'Impossible d’enregistrer les données.');
      this.erreurGlobale.set(serveur.global);
      this.erreurs.set(serveur.champs);
      this.afficherPremierOngletEnErreur(Object.keys(serveur.champs));
    } finally {
      this.chargement.set(false);
    }
  }

  async executerAction(action: ActionFormulaire<T>): Promise<void> {
    if (this.chargement()) {
      return;
    }
    if (action.confirmation && !window.confirm(action.confirmation)) {
      return;
    }
    this.erreurGlobale.set('');
    const valeurs = this.valeurs() as Partial<T>;
    if (!action.executer) {
      this.actionExecutee.emit({ action, valeurs });
      return;
    }
    this.chargement.set(true);
    try {
      await action.executer({ valeurs, id: this.id() ?? undefined });
    } catch (error: unknown) {
      this.erreurGlobale.set(messageErreur(error, 'L’action a échoué.'));
    } finally {
      this.chargement.set(false);
    }
  }

  private afficherPremierOngletEnErreur(nomsEnErreur: readonly string[]): void {
    if (!this.aDesOnglets()) {
      return;
    }
    for (const onglet of this.definition().onglets ?? []) {
      const champs = [
        ...(onglet.champs ?? []),
        ...(onglet.sections ?? []).flatMap((section) => section.champs),
      ];
      if (nomsEnErreur.some((nom) => champs.some((champ) => champ.nom === nom))) {
        this.ongletActif.set(onglet.id);
        return;
      }
    }
  }

  private rendreSections(
    sections: readonly SectionFormulaire[] | undefined,
    champsRacine?: readonly ChampDefinition[],
    descriptionOnglet?: string,
  ): SectionRendue[] {
    const contexte = creerContexte(this.valeurs(), this.mode());
    const source: readonly SectionFormulaire[] =
      sections && sections.length > 0
        ? sections
        : [{ id: 'contenu', titre: undefined, description: descriptionOnglet, champs: champsRacine ?? [] }];

    const rendues: SectionRendue[] = [];
    source.forEach((section, index) => {
      if (section.visibleSi && !section.visibleSi(contexte)) {
        return;
      }
      const champs = section.champs
        .filter((champ) => champEstVisible(champ, contexte))
        .map((champ) => this.rendreChamp(champ, contexte));
      if (champs.length === 0) {
        return;
      }
      rendues.push({
        id: section.id ?? `section-${index}`,
        titre: section.titre,
        description: section.description ?? descriptionOnglet,
        champs,
      });
    });
    return rendues;
  }

  private rendreChamp(
    champ: ChampDefinition,
    contexte: ReturnType<typeof creerContexte>,
  ): ChampRendu {
    const nom = champ.nom;
    return {
      definition: champ,
      lectureSeule: champEstLectureSeule(champ, contexte),
      obligatoire: champ.requis ?? false,
      options: this.optionsDynamiques()[nom] ?? champ.options ?? [],
      optionsEnChargement: this.chargementOptions()[nom] === true,
      optionsErreur: this.erreurOptions()[nom] ?? '',
      valeurEnChargement: this.chargementValeurs()[nom] === true,
      erreurValeur: this.erreurValeurs()[nom] ?? '',
    };
  }

  private maj(nom: string, valeur: unknown): void {
    const champs = this.tousChamps();
    const mode = this.mode();
    this.valeurs.update((valeurs) =>
      appliquerChampsCalcules(champs, { ...valeurs, [nom]: valeur }, mode),
    );
    if (this.erreurs()[nom]) {
      this.erreurs.update((erreurs) => {
        const suivantes = { ...erreurs };
        delete suivantes[nom];
        return suivantes;
      });
    }
    this.rechargerSourcesDependantes(nom);
  }

  private rechargerSourcesDependantes(nomChange: string): void {
    for (const champ of this.tousChamps()) {
      if (!champ.dependDe?.includes(nomChange)) {
        continue;
      }
      if (champ.optionsSource) {
        void this.chargerOptions(champ);
      }
      if (champ.sourceValeur) {
        void this.chargerValeur(champ);
      }
    }
  }

  private chargerSourcesDynamiques(): void {
    for (const champ of this.tousChamps()) {
      if (champ.optionsSource) {
        void this.chargerOptions(champ);
      }
      if (champ.sourceValeur) {
        void this.chargerValeur(champ);
      }
    }
  }

  private async chargerOptions(champ: ChampDefinition): Promise<void> {
    const source = champ.optionsSource;
    if (!source) {
      return;
    }
    const nom = champ.nom;
    const requete = (this.sequencesOptions.get(nom) ?? 0) + 1;
    this.sequencesOptions.set(nom, requete);
    this.chargementOptions.update((etats) => ({ ...etats, [nom]: true }));
    this.erreurOptions.update((erreurs) => {
      const suivantes = { ...erreurs };
      delete suivantes[nom];
      return suivantes;
    });

    try {
      const options = await source(creerContexte(this.valeurs(), this.mode()));
      if (this.sequencesOptions.get(nom) !== requete) {
        return;
      }
      this.optionsDynamiques.update((toutes) => ({ ...toutes, [nom]: options }));
      if (champ.type === 'select') {
        const valeur = this.valeurs()[nom];
        if (
          typeof valeur === 'string' &&
          valeur !== '' &&
          !options.some((option) => String(option.value) === valeur)
        ) {
          this.valeurs.update((valeurs) =>
            appliquerChampsCalcules(
              this.tousChamps(),
              { ...valeurs, [nom]: '' },
              this.mode(),
            ),
          );
          this.rechargerSourcesDependantes(nom);
        }
      }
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

  private async chargerValeur(champ: ChampDefinition): Promise<void> {
    const source = champ.sourceValeur;
    if (!source) {
      return;
    }
    const nom = champ.nom;
    const requete = (this.sequencesValeurs.get(nom) ?? 0) + 1;
    this.sequencesValeurs.set(nom, requete);
    this.chargementValeurs.update((etats) => ({ ...etats, [nom]: true }));
    this.erreurValeurs.update((erreurs) => {
      const suivantes = { ...erreurs };
      delete suivantes[nom];
      return suivantes;
    });

    try {
      const valeur = await source(creerContexte(this.valeurs(), this.mode()));
      if (this.sequencesValeurs.get(nom) !== requete) {
        return;
      }
      this.valeurs.update((valeurs) =>
        appliquerChampsCalcules(
          this.tousChamps(),
          { ...valeurs, [nom]: valeur },
          this.mode(),
        ),
      );
    } catch (error: unknown) {
      if (this.sequencesValeurs.get(nom) !== requete) {
        return;
      }
      this.erreurValeurs.update((erreurs) => ({
        ...erreurs,
        [nom]: messageErreur(error, 'Impossible de calculer cette valeur.'),
      }));
    } finally {
      if (this.sequencesValeurs.get(nom) === requete) {
        this.chargementValeurs.update((etats) => ({ ...etats, [nom]: false }));
      }
    }
  }

  private async charger(id: string): Promise<void> {
    const definition = this.definition();
    if (!definition.source.charger) {
      return;
    }
    this.chargement.set(true);
    this.erreurGlobale.set('');
    try {
      const donnee = await definition.source.charger(id);
      const champs = this.tousChamps();
      const valeurs = construireValeursInitiales(
        champs,
        donnee as unknown as Readonly<Record<string, unknown>>,
      );
      this.valeurs.set(appliquerChampsCalcules(champs, valeurs, this.mode()));
      this.chargerSourcesDynamiques();
    } catch (error: unknown) {
      this.erreurGlobale.set(messageErreur(error, 'Impossible de charger les données.'));
    } finally {
      this.chargement.set(false);
    }
  }
}
