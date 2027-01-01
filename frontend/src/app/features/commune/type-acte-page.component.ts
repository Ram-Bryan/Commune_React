import { Component, OnDestroy, ViewChild, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin, map } from 'rxjs';
import { ApiProblem } from '../../core/api/api.models';
import { apiProblemMessage } from '../../core/api/api-error';
import {
  ApjFormulaireComponent,
} from '../../core/apj/components';
import { formulaireValeurs } from '../../core/apj/components/apj-field-mapping';
import { ChampVue } from '../../core/apj/models';
import {
  ApjMetaService,
  ApjPageState,
  ApjResourceService,
} from '../../core/apj/services';
import { typeActeChampNoms } from './type-acte-champ.meta';
import {
  TypeActeChampDto,
  TypeActeChampNom,
  TypeActeConfigurationResponse,
  TypeActeConfigurationWrite,
  TypeActeDto,
  TypeActeNecessaireDto,
  TypeActeParentWrite,
} from './models';

interface LigneChamp {
  cle: number;
  nomchamp: TypeActeChampNom | '';
  obligatoire: 0 | 1;
  erreurs: readonly string[];
}

interface LigneNecessaire {
  cle: number;
  idtyperequis: string;
  erreurs: readonly string[];
}

interface DonneesTypeActe {
  parent: TypeActeDto | null;
  champs: readonly TypeActeChampDto[];
  necessaires: readonly TypeActeNecessaireDto[];
  types: readonly TypeActeDto[];
}

const EMPTY_CHILD_ERRORS: readonly string[] = [];
const VALEURS_PARENT_CREATION: Readonly<Record<string, unknown>> = {
  prix: 0,
  personnesmin: 1,
  ciblepossible: 0,
};

@Component({
  selector: 'type-acte-page',
  standalone: true,
  imports: [ApjFormulaireComponent],
  template: `
    <header class="heading">
      <h1>{{ titre() }}</h1>
      <p>Les champs marqués d’un astérisque (*) sont obligatoires.</p>
    </header>

    @if (chargement()) {
      <p class="status" role="status">Chargement du type d’acte…</p>
    }
    @if (erreurChargement()) {
      <p class="error" role="alert">{{ erreurChargement() }}</p>
    }
    @if (erreursGlobales().length) {
      <div class="page-card global-errors" role="alert">
        @for (message of erreursGlobales(); track $index) {
          <p>{{ message }}</p>
        }
      </div>
    }

    @if (pret()) {
      <section class="page-card">
        <h2>Informations générales</h2>
        <apj-formulaire
          #formulaireParent
          [resource]="metaParent"
          [champs]="champsParent()"
          [valeurs]="valeursParent()"
          [serverErrors]="erreursParent()"
          [modeEdition]="!!id"
          [envoiEnCours]="envoiEnCours()"
          [afficherActions]="false"
          (enregistrer)="enregistrer($event)"
          (valeursChange)="valeursParent.set($event)"
        />
      </section>

      <section class="page-card">
        <header class="section-heading">
          <div>
            <h2>Champs configurés</h2>
            <p>Champs demandés lors de la saisie d’un acte de ce type.</p>
          </div>
          <button type="button" class="secondary" (click)="ajouterChamp()">
            <span aria-hidden="true">+</span> Ajouter un champ
          </button>
        </header>
        @if (!lignesChamps().length) {
          <p class="vide">Aucun champ configuré pour ce type d’acte.</p>
        }
        @for (ligne of lignesChamps(); track ligne.cle; let index = $index) {
          <fieldset class="ligne">
            <legend>Champ {{ index + 1 }}</legend>
            @if (ligne.erreurs.length) {
              <ul class="field-errors" role="alert">
                @for (message of ligne.erreurs; track $index) {
                  <li>{{ message }}</li>
                }
              </ul>
            }
            <div class="ligne-grid champ-grid">
              <label class="champ">
                <span>Champ</span>
                <select (change)="modifierNomChamp(index, valeurChamp($event))">
                  <option value="" [selected]="ligne.nomchamp === ''">
                    Sélectionner un champ…
                  </option>
                  @for (option of optionsChamps(); track option.value) {
                    <option [value]="option.value" [selected]="option.value === ligne.nomchamp">
                      {{ option.label }}
                    </option>
                  }
                </select>
              </label>
              <label class="champ">
                <span>Obligatoire</span>
                <select
                  (change)="modifierObligatoireChamp(index, valeurChamp($event))"
                >
                  <option value="0" [selected]="ligne.obligatoire !== 1">Non</option>
                  <option value="1" [selected]="ligne.obligatoire === 1">Oui</option>
                </select>
              </label>
              <button
                type="button"
                class="delete-ligne"
                [attr.aria-label]="'Supprimer le champ ' + (index + 1)"
                (click)="supprimerChamp(index)"
              >
                <span aria-hidden="true">×</span>
              </button>
            </div>
          </fieldset>
        }
      </section>

      <section class="page-card">
        <header class="section-heading">
          <div>
            <h2>Actes nécessaires</h2>
            <p>Types d’actes qui doivent exister avant la saisie de celui-ci.</p>
          </div>
          <button type="button" class="secondary" (click)="ajouterNecessaire()">
            <span aria-hidden="true">+</span> Ajouter un acte nécessaire
          </button>
        </header>
        @if (!lignesNecessaires().length) {
          <p class="vide">Aucun acte nécessaire déclaré.</p>
        }
        @for (ligne of lignesNecessaires(); track ligne.cle; let index = $index) {
          <fieldset class="ligne">
            <legend>Acte nécessaire {{ index + 1 }}</legend>
            @if (ligne.erreurs.length) {
              <ul class="field-errors" role="alert">
                @for (message of ligne.erreurs; track $index) {
                  <li>{{ message }}</li>
                }
              </ul>
            }
            <div class="ligne-grid necessaire-grid">
              <label class="champ">
                <span>Type d’acte requis</span>
                <select (change)="modifierNecessaire(index, valeurChamp($event))">
                  <option value="" [selected]="ligne.idtyperequis === ''">
                    Sélectionner un type d’acte…
                  </option>
                  @for (option of optionsNecessaires(); track option.id) {
                    <option [value]="option.id" [selected]="option.id === ligne.idtyperequis">
                      {{ libelleTypeActe(option) }}
                    </option>
                  }
                </select>
              </label>
              <button
                type="button"
                class="delete-ligne"
                [attr.aria-label]="'Supprimer l’acte nécessaire ' + (index + 1)"
                (click)="supprimerNecessaire(index)"
              >
                <span aria-hidden="true">×</span>
              </button>
            </div>
          </fieldset>
        }
      </section>

      <div class="actions">
        <button type="button" [disabled]="envoiEnCours()" (click)="soumettre()">
          {{ envoiEnCours() ? 'Enregistrement…' : libelleEnregistrer() }}
        </button>
        <button type="button" class="secondary" (click)="annuler()">Annuler</button>
      </div>
    }
  `,
  styles: [
    `
      :host {
        display: block;
        padding: 28px 24px 46px;
        color: var(--ink);
        background: var(--paper);
      }
      .heading {
        margin: 0 0 16px;
      }
      h1 {
        margin: 0;
        font-family: var(--font-display);
        font-size: 28px;
        line-height: 34px;
      }
      .heading p,
      .section-heading p,
      .vide {
        margin: 4px 0 0;
        color: var(--muted);
        font-size: 12px;
      }
      .status {
        margin: 0 0 12px;
        font-size: 13px;
      }
      .error,
      .field-errors {
        color: var(--danger);
      }
      .error {
        margin: 0 0 12px;
        font-size: 13px;
      }
      .page-card {
        width: min(900px, 100%);
        margin: 16px 0;
        padding: 18px 22px;
        border: 1px solid var(--line);
        border-radius: 6px;
        background: var(--surface);
      }
      .page-card h2 {
        margin: 0 0 12px;
        font-size: 16px;
      }
      .global-errors {
        border-color: var(--danger-border);
        background: var(--danger-surface);
      }
      .global-errors p {
        margin: 0.25rem 0;
        color: var(--danger-ink);
        font-size: 13px;
      }
      .section-heading {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
        margin-bottom: 12px;
      }
      .section-heading h2 {
        margin: 0;
      }
      .section-heading button span {
        margin-right: 0.35rem;
        font-size: 15px;
      }
      fieldset.ligne {
        margin: 12px 0 0;
        padding: 14px 16px;
        border: 1px solid var(--line);
        border-radius: 4px;
        background: var(--surface-low);
      }
      legend {
        padding: 0 0.35rem;
        color: var(--ink);
        font-size: 13px;
        font-weight: 700;
      }
      .field-errors {
        margin: 0 0 0.5rem;
        padding-left: 1.1rem;
        font-size: 12px;
      }
      .ligne-grid {
        display: grid;
        align-items: end;
        gap: 12px;
      }
      .champ-grid {
        grid-template-columns: minmax(0, 1fr) minmax(130px, 180px) 40px;
      }
      .necessaire-grid {
        grid-template-columns: minmax(0, 1fr) 40px;
      }
      .champ {
        display: grid;
        gap: 6px;
        min-width: 0;
        color: var(--ink);
        font-size: 12px;
        font-weight: 600;
      }
      select {
        min-width: 0;
        min-height: 38px;
        width: 100%;
        padding: 8px 12px;
        border: 1px solid var(--line);
        border-radius: 4px;
        background: var(--surface);
        color: var(--ink);
        font: inherit;
        font-size: 13px;
        font-weight: 400;
      }
      button {
        font: inherit;
        min-height: 38px;
        padding: 8px 12px;
        border: 1px solid transparent;
        border-radius: 4px;
        background: var(--forest);
        color: var(--primary-contrast);
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
      }
      button:disabled {
        cursor: wait;
        opacity: 0.65;
      }
      .secondary {
        border-color: var(--line);
        background: var(--surface);
        color: var(--ink);
      }
      .delete-ligne {
        width: 40px;
        padding: 0;
        border-color: var(--danger-border);
        background: var(--danger-surface);
        color: var(--danger-ink);
        font-size: 18px;
      }
      .actions {
        position: sticky;
        bottom: 0;
        z-index: 5;
        display: flex;
        justify-content: flex-end;
        gap: 0.6rem;
        width: min(900px, 100%);
        margin-top: 8px;
        padding: 18px 0 4px;
        border-top: 1px solid var(--line);
        background: var(--paper);
      }
      @media (max-width: 760px) {
        :host {
          padding: 20px 16px 36px;
        }
        .section-heading {
          flex-direction: column;
        }
        .champ-grid,
        .necessaire-grid {
          grid-template-columns: minmax(0, 1fr) 40px;
        }
        .champ-grid .champ:last-of-type {
          grid-column: 1 / -1;
        }
        .necessaire-grid .delete-ligne,
        .champ-grid .delete-ligne {
          grid-column: 2;
          grid-row: 1;
        }
        .actions {
          position: static;
        }
      }
    `,
  ],
})
export class TypeActePageComponent implements OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly resources = inject(ApjResourceService);
  private readonly metadata = inject(ApjMetaService);

  readonly id = this.route.snapshot.paramMap.get('id');
  readonly metaParent = this.metadata.obtenir<TypeActeDto>('types-actes');

  private readonly state = new ApjPageState<DonneesTypeActe>();
  private readonly enregistrement = new ApjPageState<TypeActeConfigurationResponse>();
  readonly chargement = this.state.loading;
  readonly envoiEnCours = this.enregistrement.loading;

  readonly pret = signal(false);
  readonly valeursParent = signal<Readonly<Record<string, unknown>>>({});
  readonly erreursParent = signal<Readonly<Record<string, readonly string[]>>>({});
  readonly erreursGlobales = signal<readonly string[]>([]);
  readonly lignesChamps = signal<readonly LigneChamp[]>([]);
  readonly lignesNecessaires = signal<readonly LigneNecessaire[]>([]);
  readonly optionsNecessaires = signal<readonly TypeActeDto[]>([]);

  @ViewChild('formulaireParent')
  formulaireParent?: ApjFormulaireComponent<TypeActeDto>;

  private prochaineCle = 0;

  readonly champsParent = computed<readonly ChampVue[]>(() => {
    const page = this.metaParent.pages.insert;
    if (!page) {
      throw new Error('Page de saisie absente pour "types-actes".');
    }
    const formulaire = this.id && page.editForm ? page.editForm : page.form;
    return formulaire.sections?.length
      ? formulaire.sections.flatMap((section) => section.fields)
      : formulaire.fields;
  });

  readonly optionsChamps = computed<readonly { value: string; label: string }[]>(() => {
    const meta = this.metadata.trouver<TypeActeChampDto>('types-actes-champs');
    const champ = meta?.fields.find((item) => item.name === 'nomchamp');
    return champ?.options ?? typeActeChampNoms;
  });

  readonly titre = computed(() => {
    const page = this.metaParent.pages.insert;
    if (this.id) {
      return page?.editTitle ?? 'Modifier le type d’acte';
    }
    return page?.title ?? "Nouveau type d'acte";
  });

  readonly libelleEnregistrer = computed(() =>
    this.id ? 'Enregistrer les modifications' : "Enregistrer le type d'acte",
  );

  readonly erreurChargement = computed(() => {
    const problem = this.state.error();
    return problem ? apiProblemMessage(problem) : '';
  });

  constructor() {
    this.charger();
  }

  ngOnDestroy(): void {
    this.state.annuler();
    this.enregistrement.annuler();
  }

  charger(): void {
    const metaChamps = this.metadata.obtenir<TypeActeChampDto>('types-actes-champs');
    const metaNecessaires =
      this.metadata.obtenir<TypeActeNecessaireDto>('types-actes-necessaires');
    const types$ = this.resources.rechercherTout<TypeActeDto>(this.metaParent);
    this.pret.set(false);
    if (this.id) {
      const id = this.id;
      this.state.executer(
        forkJoin({
          parent: this.resources.obtenir<TypeActeDto>(this.metaParent, id),
          champs: this.resources.rechercherTout<TypeActeChampDto>(
            metaChamps,
            { idtypeacte: id },
          ),
          necessaires: this.resources.rechercherTout<TypeActeNecessaireDto>(
            metaNecessaires,
            { idtypemere: id },
          ),
          types: types$,
        }),
        (donnees) => this.initialiser(donnees),
      );
      return;
    }
    this.state.executer(
      types$.pipe(map((types): DonneesTypeActe => ({
        parent: null,
        champs: [],
        necessaires: [],
        types,
      }))),
      (donnees) => this.initialiser(donnees),
    );
  }

  valeurChamp(event: Event): string {
    if (
      !(event.target instanceof HTMLSelectElement) &&
      !(event.target instanceof HTMLInputElement)
    ) {
      throw new TypeError('Événement de sélection invalide.');
    }
    return event.target.value;
  }

  libelleTypeActe(type: TypeActeDto): string {
    const nom = typeof type.nom === 'string' ? type.nom.trim() : '';
    const id = typeof type.id === 'string' ? type.id.trim() : '';
    if (!nom) return id;
    if (!id || nom === id) return nom;
    return `${nom} (${id})`;
  }

  ajouterChamp(): void {
    this.lignesChamps.update((lignes) => [
      ...lignes,
      this.creerLigneChamp('', 0),
    ]);
  }

  supprimerChamp(index: number): void {
    if (!Number.isInteger(index) || index < 0 || index >= this.lignesChamps().length) {
      throw new RangeError('Indice de champ configuré invalide.');
    }
    this.lignesChamps.update((lignes) => lignes.filter((_, i) => i !== index));
  }

  modifierNomChamp(index: number, nomchamp: string): void {
    this.modifierLigneChamp(index, (ligne) => ({
      ...ligne,
      nomchamp: nomchamp as TypeActeChampNom | '',
      erreurs: [],
    }));
  }

  modifierObligatoireChamp(index: number, obligatoire: string | number): void {
    const valeur = Number(obligatoire) === 1 ? 1 : 0;
    this.modifierLigneChamp(index, (ligne) => ({
      ...ligne,
      obligatoire: valeur,
      erreurs: [],
    }));
  }

  ajouterNecessaire(): void {
    this.lignesNecessaires.update((lignes) => [
      ...lignes,
      this.creerLigneNecessaire(''),
    ]);
  }

  supprimerNecessaire(index: number): void {
    if (
      !Number.isInteger(index) ||
      index < 0 ||
      index >= this.lignesNecessaires().length
    ) {
      throw new RangeError('Indice d’acte nécessaire invalide.');
    }
    this.lignesNecessaires.update((lignes) => lignes.filter((_, i) => i !== index));
  }

  modifierNecessaire(index: number, idtyperequis: string): void {
    this.modifierLigneNecessaire(index, (ligne) => ({
      ...ligne,
      idtyperequis,
      erreurs: [],
    }));
  }

  soumettre(): void {
    if (this.envoiEnCours()) return;
    this.formulaireParent?.soumettre();
  }

  enregistrer(parentValues: Record<string, unknown>): void {
    if (this.envoiEnCours()) return;
    this.valeursParent.set({ ...parentValues });
    this.erreursParent.set({});
    this.erreursGlobales.set([]);
    this.enregistrement.effacerErreur();
    if (!this.validerLignes()) return;

    const payload: TypeActeConfigurationWrite = {
      parent: { ...parentValues } as unknown as TypeActeParentWrite,
      champs: this.lignesChamps().map((ligne) => ({
        nomchamp: ligne.nomchamp as TypeActeChampNom,
        obligatoire: ligne.obligatoire,
      })),
      necessaires: this.lignesNecessaires().map((ligne) => ({
        idtyperequis: ligne.idtyperequis,
      })),
    };

    this.enregistrement.executer(
      this.resources.executerAction<TypeActeConfigurationResponse>(
        this.metaParent,
        'enregistrer',
        payload,
        this.id,
      ),
      (reponse) => {
        const id = reponse.parent?.id || this.id || '';
        void this.router.navigate(
          id ? ['/apj/types-actes', id] : ['/apj/types-actes'],
        );
      },
      (problem) => this.appliquerErreursServeur(problem),
    );
  }

  annuler(): void {
    void this.router.navigate(
      this.id ? ['/apj/types-actes', this.id] : ['/apj/types-actes'],
    );
  }

  private initialiser(donnees: DonneesTypeActe): void {
    this.optionsNecessaires.set([...donnees.types]);
    this.erreursParent.set({});
    this.erreursGlobales.set([]);
    if (this.id && donnees.parent) {
      this.valeursParent.set(formulaireValeurs(donnees.parent, this.champsParent()));
    } else if (this.id) {
      this.valeursParent.set({});
    } else {
      this.valeursParent.set({ ...VALEURS_PARENT_CREATION });
    }
    this.lignesChamps.set(
      donnees.champs.map((champ) =>
        this.creerLigneChamp(champ.nomchamp, champ.obligatoire === 1 ? 1 : 0),
      ),
    );
    this.lignesNecessaires.set(
      donnees.necessaires.map((necessaire) =>
        this.creerLigneNecessaire(necessaire.idtyperequis),
      ),
    );
    this.pret.set(true);
  }

  private creerLigneChamp(
    nomchamp: TypeActeChampNom | '',
    obligatoire: 0 | 1,
  ): LigneChamp {
    this.prochaineCle += 1;
    return {
      cle: this.prochaineCle,
      nomchamp,
      obligatoire,
      erreurs: EMPTY_CHILD_ERRORS,
    };
  }

  private creerLigneNecessaire(idtyperequis: string): LigneNecessaire {
    this.prochaineCle += 1;
    return {
      cle: this.prochaineCle,
      idtyperequis,
      erreurs: EMPTY_CHILD_ERRORS,
    };
  }

  private modifierLigneChamp(
    index: number,
    transformation: (ligne: LigneChamp) => LigneChamp,
  ): void {
    const lignes = this.lignesChamps();
    if (!Number.isInteger(index) || index < 0 || index >= lignes.length) {
      throw new RangeError('Indice de champ configuré invalide.');
    }
    this.lignesChamps.set(
      lignes.map((ligne, i) => (i === index ? transformation(ligne) : ligne)),
    );
    this.erreursGlobales.set([]);
  }

  private modifierLigneNecessaire(
    index: number,
    transformation: (ligne: LigneNecessaire) => LigneNecessaire,
  ): void {
    const lignes = this.lignesNecessaires();
    if (!Number.isInteger(index) || index < 0 || index >= lignes.length) {
      throw new RangeError('Indice d’acte nécessaire invalide.');
    }
    this.lignesNecessaires.set(
      lignes.map((ligne, i) => (i === index ? transformation(ligne) : ligne)),
    );
    this.erreursGlobales.set([]);
  }

  private validerLignes(): boolean {
    const champs = this.lignesChamps();
    const erreursChamps: string[][] = champs.map(() => []);
    const vusChamps = new Map<string, number[]>();
    champs.forEach((champ, index) => {
      if (!champ.nomchamp) {
        erreursChamps[index].push('Choisissez un champ.');
        return;
      }
      const indices = vusChamps.get(champ.nomchamp) ?? [];
      indices.push(index);
      vusChamps.set(champ.nomchamp, indices);
    });
    for (const indices of vusChamps.values()) {
      if (indices.length < 2) continue;
      for (const index of indices) {
        erreursChamps[index].push('Ce champ est déjà configuré pour ce type d’acte.');
      }
    }

    const necessaires = this.lignesNecessaires();
    const erreursNecessaires: string[][] = necessaires.map(() => []);
    const vusNecessaires = new Map<string, number[]>();
    necessaires.forEach((necessaire, index) => {
      if (!necessaire.idtyperequis) {
        erreursNecessaires[index].push('Choisissez un type d’acte requis.');
        return;
      }
      if (this.id && necessaire.idtyperequis === this.id) {
        erreursNecessaires[index].push(
          'Un type d’acte ne peut pas dépendre de lui-même.',
        );
      }
      const indices = vusNecessaires.get(necessaire.idtyperequis) ?? [];
      indices.push(index);
      vusNecessaires.set(necessaire.idtyperequis, indices);
    });
    for (const indices of vusNecessaires.values()) {
      if (indices.length < 2) continue;
      for (const index of indices) {
        erreursNecessaires[index].push('Cet acte nécessaire est déjà déclaré.');
      }
    }

    let valide = true;
    this.lignesChamps.set(
      champs.map((champ, index) => {
        if (!erreursChamps[index].length) return champ;
        valide = false;
        return { ...champ, erreurs: [...erreursChamps[index]] };
      }),
    );
    this.lignesNecessaires.set(
      necessaires.map((necessaire, index) => {
        if (!erreursNecessaires[index].length) return necessaire;
        valide = false;
        return { ...necessaire, erreurs: [...erreursNecessaires[index]] };
      }),
    );
    return valide;
  }

  private appliquerErreursServeur(problem: ApiProblem): void {
    const erreurs = problem.errors ?? {};
    const parent: Record<string, string[]> = {};
    const globales: string[] = [];
    const champs = this.lignesChamps();
    const necessaires = this.lignesNecessaires();
    const erreursChamps: string[][] = champs.map(() => []);
    const erreursNecessaires: string[][] = necessaires.map(() => []);
    const nomsParent = new Set(this.champsParent().map((champ) => champ.name));

    const ajouter = (cible: Record<string, string[]>, cle: string, messages: readonly string[]) => {
      const existants = cible[cle] ?? [];
      cible[cle] = [...existants, ...messages];
    };

    for (const [cle, messages] of Object.entries(erreurs)) {
      if (!messages?.length) continue;
      if (cle.startsWith('parent.')) {
        const champ = cle.slice('parent.'.length);
        if (nomsParent.has(champ)) ajouter(parent, champ, messages);
        else globales.push(...messages);
        continue;
      }
      if (cle === 'parent') {
        globales.push(...messages);
        continue;
      }
      const champMatch = /^champs\[(\d+)\](?:\.(.+))?$/.exec(cle);
      if (champMatch) {
        const index = Number(champMatch[1]);
        if (Number.isInteger(index) && index >= 0 && index < champs.length) {
          erreursChamps[index].push(...messages);
        } else {
          globales.push(...messages);
        }
        continue;
      }
      const necessaireMatch = /^necessaires\[(\d+)\](?:\.(.+))?$/.exec(cle);
      if (necessaireMatch) {
        const index = Number(necessaireMatch[1]);
        if (Number.isInteger(index) && index >= 0 && index < necessaires.length) {
          erreursNecessaires[index].push(...messages);
        } else {
          globales.push(...messages);
        }
        continue;
      }
      globales.push(...messages);
    }

    this.lignesChamps.set(
      champs.map((ligne, index) => ({
        ...ligne,
        erreurs: erreursChamps[index].length ? [...erreursChamps[index]] : EMPTY_CHILD_ERRORS,
      })),
    );
    this.lignesNecessaires.set(
      necessaires.map((ligne, index) => ({
        ...ligne,
        erreurs: erreursNecessaires[index].length
          ? [...erreursNecessaires[index]]
          : EMPTY_CHILD_ERRORS,
      })),
    );
    this.erreursParent.set(parent);
    if (Object.keys(erreurs).length === 0) {
      globales.push(apiProblemMessage(problem));
    }
    this.erreursGlobales.set(globales);
  }
}
